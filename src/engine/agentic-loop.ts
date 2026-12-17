import type { Tool, Message, ToolResult, ToolUseBlock, LLMProvider, LLMConfig } from "./llm-types";
import { getLLMConfig, createProvider } from "./providers";
import { splitHistoryForSummary, summarizeOlderHistory } from "./history-summarizer";

const MAX_ITERATIONS = 6;
const MAX_TOOL_RESULT_CHARS = 8000;
const MAX_HISTORY_MESSAGES = 20;
// Read tools are calls to the host app's own API; cap how many hit it at once.
const MAX_PARALLEL_TOOLS = 4;
const LAST_STEP_INSTRUCTION =
  "This is your last step for this request: answer now with what you already have, and do not request more lookups. " +
  "Say what you could not check. You may still propose an action for approval.";
const STEP_LIMIT_NOTICE =
  "I reached the step limit before I finished. Ask me to continue, or narrow the question.";
const TRUNCATED_NOTICE = "This reply was cut off at the length limit. Ask me to continue.";

function appendNotice(text: string, notice: string): string {
  return text ? `${text}\n\n_${notice}_` : notice;
}

// Best-effort, cheap extraction of a human-readable progress line from a
// tool's raw JSON result — only worth it for the handful of tools whose
// result shape commonly answers "how far along is this." Anything else
// (including a parse failure) just falls back to no summary; the caller
// still has the tool name.
function summarizeToolResult(result: string): string | undefined {
  try {
    const parsed = JSON.parse(result);
    if (parsed && typeof parsed === "object") {
      const status = typeof parsed.status === "string" ? parsed.status : undefined;
      const completed = typeof parsed.completedCount === "number" ? parsed.completedCount : undefined;
      const total = typeof parsed.unitCount === "number" ? parsed.unitCount : undefined;
      const score = parsed.score && typeof parsed.score.overall === "number" ? parsed.score.overall : undefined;
      const parts: string[] = [];
      if (status) parts.push(status);
      if (completed !== undefined && total !== undefined) parts.push(`${completed}/${total} units done`);
      if (score !== undefined) parts.push(`score ${score}`);
      if (parts.length > 0) return parts.join(" — ");
    }
  } catch {
    // not JSON, or not the shape we know how to summarize — fine
  }
  return undefined;
}

function truncateResult(result: string): string {
  if (result.length <= MAX_TOOL_RESULT_CHARS) return result;
  return result.substring(0, MAX_TOOL_RESULT_CHARS) + "\n\n[... truncated — result too large. Show the user a summary of what you received.]";
}

export interface PendingAction {
  id: string;
  name: string;
  input: Record<string, unknown>;
  status: "pending";
}

export interface AgenticResult {
  text: string;
  pendingActions: PendingAction[];
}

export interface ToolProgress {
  toolName: string;
  isWrite: boolean;
  summary?: string;
}

export async function runAgenticLoop(
  systemPrompt: string,
  userMessage: string,
  history: Array<{ role: string; content: string }>,
  tools: Tool[],
  writeToolNames: Set<string>,
  executeReadTool: (
    name: string,
    input: Record<string, unknown>,
    ctx: any
  ) => Promise<string>,
  ctx: any,
  llmConfig?: LLMConfig,
  onProgress?: (progress: ToolProgress) => void
): Promise<AgenticResult> {
  const config = llmConfig ?? getLLMConfig();
  const provider: LLMProvider = createProvider(config);
  const pendingActions: PendingAction[] = [];
  let collectedText = "";

  // Build messages array — cap replayed history and summarize anything
  // dropped so long conversations don't overflow the model's context window.
  const { older, recent } = splitHistoryForSummary(history, MAX_HISTORY_MESSAGES);
  const summaryMessages: Message[] = [];
  if (older.length > 0) {
    const summary = await summarizeOlderHistory(older, config);
    summaryMessages.push({
      role: "user",
      content: `[CONVERSATION SUMMARY — earlier messages, condensed for context]\n${summary}`,
    });
  }

  const messages: Message[] = [
    ...summaryMessages,
    ...recent.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
    { role: "user" as const, content: userMessage },
  ];

  // WRITE tool: queue for approval, do NOT execute
  function queueWrite(toolCall: ToolUseBlock): ToolResult {
    onProgress?.({ toolName: toolCall.name, isWrite: true });
    pendingActions.push({
      id: toolCall.id,
      name: toolCall.name,
      input: toolCall.input,
      status: "pending",
    });
    return {
      tool_use_id: toolCall.id,
      content:
        "[SYSTEM] ACTION NOT EXECUTED — QUEUED FOR USER APPROVAL. " +
        "The action has NOT been performed yet. The user will see an Approve/Reject card in the UI. " +
        "You MUST tell the user: \"I've queued [action] for your approval.\" " +
        "NEVER say the action was completed, created, done, or successful.",
    };
  }

  // READ tool: execute immediately and feed result back
  async function runTool(toolCall: ToolUseBlock): Promise<ToolResult> {
    if (writeToolNames.has(toolCall.name)) return queueWrite(toolCall);
    try {
      const result = await executeReadTool(toolCall.name, toolCall.input, ctx);
      onProgress?.({
        toolName: toolCall.name,
        isWrite: false,
        summary: summarizeToolResult(result),
      });
      return { tool_use_id: toolCall.id, content: truncateResult(result) };
    } catch (err: any) {
      return {
        tool_use_id: toolCall.id,
        content: `Error executing ${toolCall.name}: ${err.message}`,
        is_error: true,
      };
    }
  }

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const lastStep = i === MAX_ITERATIONS - 1;
    const response = await provider.createMessage({
      model: config.model,
      maxTokens: config.maxTokens || 16384,
      // Tools stay declared: providers reject a history with tool blocks but no tools.
      system: lastStep ? `${systemPrompt}\n\n${LAST_STEP_INSTRUCTION}` : systemPrompt,
      tools,
      messages,
    });

    // Extract text blocks
    for (const block of response.content) {
      if (block.type === "text") {
        collectedText += block.text;
      }
    }

    // Check for tool use
    const toolUseBlocks = response.content.filter(
      (b): b is ToolUseBlock => b.type === "tool_use"
    );

    if (response.stopReason === "max_tokens") {
      // Response was truncated — return what we have, and say so
      collectedText = appendNotice(collectedText, TRUNCATED_NOTICE);
      break;
    }

    if (toolUseBlocks.length === 0 || response.stopReason !== "tool_use") {
      break; // No more tool calls, we're done
    }

    if (lastStep) {
      // Nothing can read another lookup, but a proposed action still needs approval.
      const writes = toolUseBlocks.filter((b) => writeToolNames.has(b.name));
      writes.forEach(queueWrite);
      if (writes.length < toolUseBlocks.length) {
        collectedText = appendNotice(collectedText, STEP_LIMIT_NOTICE);
      }
      break;
    }

    // Process tool calls: reads in parallel, results in the order the model asked
    const toolResults: ToolResult[] = [];
    for (let at = 0; at < toolUseBlocks.length; at += MAX_PARALLEL_TOOLS) {
      const batch = toolUseBlocks.slice(at, at + MAX_PARALLEL_TOOLS);
      toolResults.push(...(await Promise.all(batch.map(runTool))));
    }

    // Add assistant response + tool results to message history for next iteration
    messages.push({ role: "assistant", content: response.content });
    messages.push({
      role: "user",
      content: toolResults.map((r) => ({
        type: "tool_result" as const,
        tool_use_id: r.tool_use_id,
        content: r.content,
        ...(r.is_error ? { is_error: true } : {}),
      })),
    });
  }

  return { text: collectedText, pendingActions };
}

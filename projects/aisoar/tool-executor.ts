import { COPILOT_WRITE_TOOLS_ENABLED, SAFE_WRITE_TOOL_NAMES } from "./tools";
import {
  CONNECTOR_GOVERNED_TOOL_IDS,
  CONNECTOR_READ_TOOL_MAP,
  CONNECTOR_WRITE_TOOL_MAP,
  pickGovernedParams,
} from "./connector-tools";

export interface ToolExecutionContext {
  /** Raw `Cookie` header, forwarded for READ-tool HTTP calls only. */
  userToken: string;
  identity?: {
    userId?: string;
    userEmail?: string;
    userRole?: string;
    profileId?: string;
  };
  toolCallId?: string;
  config: {
    aisoarApiUrl: string;
    /**
     * Injected by AISOAR's mount wiring so WRITE tools that map to a governed
     * tool (sast.run, dast.run, report.generate) call it in-process instead of
     * round-tripping over HTTP. Absent for other copilot-engine consumers
     * (wordpress/zerotrusted), which have no governed executor to inject.
     */
    executeGovernedTool?: (
      toolId: string,
      params: Record<string, unknown>,
      ctx: Record<string, unknown>
    ) => Promise<unknown>;
    [key: string]: unknown;
  };
}

const COPILOT_AGENT_ID = "agent.copilot_chat_assistant";
const COPILOT_AGENT_NAME = "Copilot Chat Assistant";

/**
 * Governed tool ids Copilot's tools call via executeGovernedTool() — both the
 * approval-gated WRITE tools and the READ tools that route through the same
 * governed path (governedToolExecutor.ts honors each tool's own
 * `approvalRequired: false` and auto-executes, so a READ tool here still
 * satisfies copilot-engine's "READ tools execute immediately" contract).
 * Mirrored in AISOAR's shared/agentManifest.ts as this agent's capabilityEnvelope
 * so requireAutonomy() denies anything Copilot doesn't actually expose.
 */
export const COPILOT_GOVERNED_WRITE_TOOL_IDS = [
  "sast.run", "dast.run", "report.generate", "report.render",
  "iam.export.roles", "iam.session.revoke", "iam.mfa.audit", "iam.privilege.audit",
  "edr.isolate.host", "siem.query", "notification.email.send", "dynamic_tool.create",
  // get_crowdstrike_itdr_privileged_accounts has long called this governed tool, but the id was
  // never in this envelope, so requireAutonomy denied it (tool_not_in_capability_envelope).
  "crowdstrike.itdr.privilegedAccounts.export",
  // ServiceNow / Splunk / SAINT / CrowdStrike / Tenable / AWS tools (connector-tools.ts).
  ...CONNECTOR_GOVERNED_TOOL_IDS,
];

function buildGovernedCtx(ctx: ToolExecutionContext, toolName: string): Record<string, unknown> {
  return {
    agentId: COPILOT_AGENT_ID,
    agentName: COPILOT_AGENT_NAME,
    userId: ctx.identity?.userId,
    profileId: ctx.identity?.profileId,
    taskType: "copilot_tool_execute",
    description: `Copilot: ${toolName}`,
  };
}

function requireGovernedExecutor(
  ctx: ToolExecutionContext
): NonNullable<ToolExecutionContext["config"]["executeGovernedTool"]> {
  if (!ctx.config.executeGovernedTool) {
    throw new Error(
      "Governed tool executor not configured — this write tool requires AISOAR's mount wiring to inject config.executeGovernedTool"
    );
  }
  return ctx.config.executeGovernedTool;
}

// Cross-repo duplicate of client/src/pages/reports.tsx's SECTOR_REPORT_TEMPLATES
// (copilot-engine can't import AISOAR's client code). Keep ids in sync.
const SECTOR_REPORT_TEMPLATES: Record<
  string,
  { label: string; frameworks: string[]; modules: string[]; reportType: string }
> = {
  "executive-risk": { label: "Executive Risk Report", frameworks: ["NIST CSF", "ISO 31000"], modules: ["risks", "vulnerabilities", "incidents", "threatIntel"], reportType: "executive" },
  "banking-financial": { label: "Banking & Financial Services", frameworks: ["PCI DSS", "SOX", "GLBA"], modules: ["risks", "vulnerabilities", "suppliers", "incidents"], reportType: "compliance" },
  "health-hipaa": { label: "Healthcare / HIPAA", frameworks: ["HIPAA", "HITECH", "NIST SP 800-66"], modules: ["risks", "vulnerabilities", "poam", "incidents"], reportType: "compliance" },
  "government-fisma": { label: "Government / FISMA", frameworks: ["FISMA", "NIST SP 800-53", "FedRAMP"], modules: ["poam", "risks", "vulnerabilities", "incidents"], reportType: "compliance" },
  "cmmc-2": { label: "CMMC 2.0", frameworks: ["CMMC 2.0", "NIST SP 800-171", "NIST SP 800-172"], modules: ["poam", "risks", "vulnerabilities", "cspm"], reportType: "compliance" },
  "energy-nerc-cip": { label: "Energy / NERC CIP", frameworks: ["NERC CIP", "ICS-CERT"], modules: ["vulnerabilities", "risks", "incidents", "threatIntel"], reportType: "compliance" },
  "eu-ai-compliance": { label: "EU AI Compliance", frameworks: ["EU AI Act", "GDPR", "ISO 42001"], modules: ["risks", "vulnerabilities", "poam"], reportType: "compliance" },
  "japan-ai-compliance": { label: "Japan AI Compliance", frameworks: ["APPI", "Japan AI Guidelines"], modules: ["risks", "vulnerabilities", "poam"], reportType: "compliance" },
  "brazil-ai-compliance": { label: "Brazil AI Compliance", frameworks: ["LGPD", "Brazil AI Framework"], modules: ["risks", "vulnerabilities", "poam"], reportType: "compliance" },
  "fraud-detection": { label: "Fraud Detection", frameworks: ["ISO 27001", "PCI DSS"], modules: ["incidents", "threatIntel", "vulnerabilities", "risks"], reportType: "security_posture" },
  "aml-kyc": { label: "AML / KYC", frameworks: ["BSA/AML", "FATF", "FinCEN"], modules: ["risks", "incidents", "suppliers", "threatIntel"], reportType: "compliance" },
  "insurance": { label: "Insurance Compliance", frameworks: ["NAIC #668", "NY DFS 23 NYCRR 500", "GLBA"], modules: ["risks", "vulnerabilities", "suppliers", "incidents"], reportType: "compliance" },
  "soc2": { label: "SOC 2 Type II", frameworks: ["AICPA TSC", "CC1-CC9", "SOC 2 Type II"], modules: ["risks", "vulnerabilities", "poam", "incidents"], reportType: "compliance" },
  "iso42001": { label: "ISO/IEC 42001 AI Management", frameworks: ["ISO/IEC 42001", "NIST AI RMF", "ISO 27001"], modules: ["risks", "vulnerabilities", "poam", "threatIntel"], reportType: "compliance" },
};

const MAX_RESULT_SIZE = 8000; // Truncate to prevent token overflow
// Reserve room for the naive-fallback suffix below so its own output is guaranteed <= MAX_RESULT_SIZE —
// otherwise agentic-loop.ts's own MAX_TOOL_RESULT_CHARS cap re-truncates on top of this one, cutting the
// suffix off mid-string instead of leaving it as a clean, single truncation point.
const TRUNCATE_SUFFIX = '..."truncated"}';
const MAX_LEAF_STRING_SIZE = 600; // Cap any single string value when a payload needs shrinking
const MAX_ARRAY_ITEMS = 30;

/**
 * Recursively caps oversized string leaves (base64 blobs, rendered HTML, etc.) and long arrays,
 * instead of leaving them to be cut off by a raw end-of-string substring. A naive substring over
 * the final serialized JSON can both (a) produce invalid/unparseable JSON mid-object, and (b) if a
 * large field (e.g. report.render's embedded `pdfBase64`/`html`) happens to serialize before a
 * small-but-essential one (e.g. diagnose_launchpad_unit's `plan.steps`), silently drop the small
 * field entirely even though the real diagnostic signal would easily have fit in budget.
 */
function shrinkLargeValues(value: unknown, depth = 0): unknown {
  if (depth > 8) return value;
  if (typeof value === "string") {
    return value.length > MAX_LEAF_STRING_SIZE
      ? `${value.slice(0, MAX_LEAF_STRING_SIZE)}... [truncated, ${value.length} chars total]`
      : value;
  }
  if (Array.isArray(value)) {
    const shrunk = value.slice(0, MAX_ARRAY_ITEMS).map((item) => shrinkLargeValues(item, depth + 1));
    if (value.length > MAX_ARRAY_ITEMS) {
      shrunk.push(`... [${value.length - MAX_ARRAY_ITEMS} more items omitted]`);
    }
    return shrunk;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, shrinkLargeValues(v, depth + 1)])
    );
  }
  return value;
}

function truncate(json: string): string {
  if (json.length <= MAX_RESULT_SIZE) return json;
  try {
    const shrunk = JSON.stringify(shrinkLargeValues(JSON.parse(json)));
    if (shrunk.length <= MAX_RESULT_SIZE) return shrunk;
    // Still too large (e.g. very many small fields/items) — fall back to a hard cut, but at
    // least on the already-shrunk payload so as little real signal as possible is lost.
    return shrunk.substring(0, MAX_RESULT_SIZE - TRUNCATE_SUFFIX.length) + TRUNCATE_SUFFIX;
  } catch {
    // Not valid JSON (every call site passes JSON.stringify output, so this shouldn't happen) —
    // fall back to the previous naive behavior rather than fail the tool call outright.
    return json.substring(0, MAX_RESULT_SIZE - TRUNCATE_SUFFIX.length) + TRUNCATE_SUFFIX;
  }
}

interface ModuleDocPayload {
  id: string;
  name: string;
  domain: string;
  route?: string;
  overview?: string;
  howToUse?: string[];
  tools?: unknown[];
  dataSources?: unknown[];
  [key: string]: unknown;
}

// /api/module-docs expands tools and connectors into full definitions; names are enough here.
function compactModuleDoc(doc: ModuleDocPayload): ModuleDocPayload {
  const names = (items?: unknown[]) => items?.map((item) => (item as { name?: string }).name ?? item);
  return { ...doc, tools: names(doc.tools), dataSources: names(doc.dataSources) };
}

// The catalog must never be silently cut: a doc missing from the list looks like a feature
// that does not exist. When the list no longer fits, say so and ask for a query.
function listModuleDocs(docs: ModuleDocPayload[]): string {
  const list = JSON.stringify({ modules: docs.map((d) => ({ id: d.id, name: d.name })) });
  if (list.length <= MAX_RESULT_SIZE) return list;
  const domains: Record<string, number> = {};
  for (const d of docs) domains[d.domain] = (domains[d.domain] ?? 0) + 1;
  return JSON.stringify({ total: docs.length, domains, message: "Too many docs to list. Call get_module_doc again with a query." });
}

const SEARCH_FILLER_WORDS = new Set("a an and can do for how i in is it my of on or so the to with".split(" "));

function searchModuleDocs(docs: ModuleDocPayload[], query: string): string {
  const terms = (query.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((t) => !SEARCH_FILLER_WORDS.has(t));
  const score = (d: ModuleDocPayload) => {
    const title = `${d.id} ${d.name}`.toLowerCase();
    const summary = `${d.route ?? ""} ${d.overview ?? ""}`.toLowerCase();
    const steps = (d.howToUse ?? []).join(" ").toLowerCase();
    // Match at the start of a word, so "ai" does not hit "maintain" while "firewall" still hits "firewalls".
    return terms.reduce((sum, t) => {
      const word = new RegExp(`(^|[^a-z0-9])${t}`);
      return sum + (word.test(title) ? 10 : word.test(summary) ? 3 : word.test(steps) ? 1 : 0);
    }, 0);
  };
  const modules = docs
    .map((d) => ({ d, points: score(d) }))
    .filter((m) => m.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, 10)
    .map(({ d }) => ({ id: d.id, name: d.name, route: d.route, overview: (d.overview ?? "").slice(0, 200) }));
  return truncate(JSON.stringify({ modules }));
}

async function apiCall(
  url: string,
  options: RequestInit,
  cookies?: string
): Promise<string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  // Forward session cookie for AISOAR's session-based auth
  if (cookies) {
    headers["Cookie"] = cookies;
  }
  // Set Origin header to pass CSRF checks (server-to-server calls lack Origin by default)
  const baseUrl = new URL(url);
  headers["Origin"] = baseUrl.origin;

  const res = await fetch(url, { ...options, headers, credentials: "include" });
  const text = await res.text();

  if (!res.ok) {
    return JSON.stringify({
      error: true,
      status: res.status,
      message: `API call to ${url} failed (${res.status}): ${text.substring(0, 200)}`,
    });
  }

  return truncate(text);
}

// Same auth/CSRF handling as apiCall, but returns parsed JSON (or null on any
// failure) instead of a truncated string — for tools that need to chain two
// calls (e.g. resolve the latest runId, then read that run's state) without
// truncating the intermediate response before it's even parsed.
async function apiCallJson<T = any>(
  url: string,
  options: RequestInit,
  cookies?: string
): Promise<T | null> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (cookies) {
    headers["Cookie"] = cookies;
  }
  const baseUrl = new URL(url);
  headers["Origin"] = baseUrl.origin;

  const res = await fetch(url, { ...options, headers, credentials: "include" });
  if (!res.ok) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

// Same auth/CSRF handling as apiCallJson, but preserves {status, message} on
// failure instead of collapsing to null. Used only by diagnose_launchpad_unit
// below, which chains multiple lookups and must tell a genuine backend error
// (403/404/500, or a network failure) apart from a truly empty result —
// apiCallJson's null return conflates the two, which previously produced
// confidently-wrong messages ("no runs yet", "never dispatched") for what
// were actually auth/lookup failures.
async function apiCallJsonChecked<T = any>(
  url: string,
  options: RequestInit,
  cookies?: string
): Promise<{ data: T | null; status: number | null; message: string | null }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (cookies) headers["Cookie"] = cookies;
  const baseUrl = new URL(url);
  headers["Origin"] = baseUrl.origin;

  let res: Response;
  try {
    res = await fetch(url, { ...options, headers, credentials: "include" });
  } catch (err: any) {
    return { data: null, status: null, message: `Network error calling ${url}: ${err?.message ?? String(err)}` };
  }
  const text = await res.text();
  if (!res.ok) {
    return { data: null, status: res.status, message: `API call to ${url} failed (${res.status}): ${text.substring(0, 200)}` };
  }
  try {
    return { data: JSON.parse(text) as T, status: res.status, message: null };
  } catch {
    return { data: null, status: res.status, message: `API call to ${url} returned invalid JSON.` };
  }
}

// Mirrors missionIdFor() in AISOAR's server/services/launchpadWorkflowRuleRunner.ts —
// keep in sync if that format ever changes.
function launchpadMissionId(workflowId: string, runId: string, unitId: string): string {
  return `launchpad:${workflowId}:${runId}:${unitId}`;
}

// ─── READ Tool Executor ─────────────────────────────────────────────────────

export async function executeReadTool(
  toolName: string,
  input: Record<string, unknown>,
  ctx: ToolExecutionContext
): Promise<string> {
  const base = ctx.config.aisoarApiUrl;
  const cookies = ctx.userToken; // AISOAR uses session cookies, passed as the "token"

  switch (toolName) {
    case "search_support_tickets": {
      const params = new URLSearchParams();
      if (typeof input.query === "string" && input.query.trim()) params.set("q", input.query.trim().slice(0, 100));
      if (typeof input.status === "string" && input.status) params.set("status", input.status);
      const qs = params.toString();
      return apiCall(`${base}/api/support/tickets${qs ? `?${qs}` : ""}`, { method: "GET" }, cookies);
    }

    case "get_support_ticket": {
      const ticketId = String(input.ticketId ?? "").trim();
      if (!ticketId) return JSON.stringify({ error: true, message: "ticketId is required" });
      return apiCall(`${base}/api/support/tickets/${encodeURIComponent(ticketId)}`, { method: "GET" }, cookies);
    }

    case "get_dashboard_stats": {
      return apiCall(`${base}/api/admin/dashboard`, { method: "GET" }, cookies);
    }

    case "get_active_profile": {
      return apiCall(`${base}/api/profiles/active`, { method: "GET" }, cookies);
    }

    case "list_profiles": {
      return apiCall(`${base}/api/profiles`, { method: "GET" }, cookies);
    }

    case "get_inventory": {
      const profileId = input.profileId || "active";
      return apiCall(
        `${base}/api/profiles/${profileId}/inventory`,
        { method: "GET" },
        cookies
      );
    }

    case "get_poam_items": {
      return apiCall(`${base}/api/poam-items`, { method: "GET" }, cookies);
    }

    case "get_critical_findings": {
      return apiCall(
        `${base}/api/poam-items/critical`,
        { method: "GET" },
        cookies
      );
    }

    case "get_evidence": {
      return apiCall(`${base}/api/artifacts`, { method: "GET" }, cookies);
    }

    case "get_policies": {
      return apiCall(`${base}/api/policies`, { method: "GET" }, cookies);
    }

    case "get_scan_results": {
      const scanType = (input.scan_type as string) || "unified";
      return apiCall(
        `${base}/api/scan-engine/results?type=${scanType}`,
        { method: "GET" },
        cookies
      );
    }

    case "list_sast_batches": {
      return apiCall(`${base}/api/sast/batches`, { method: "GET" }, cookies);
    }

    case "get_sast_batch": {
      const batchId = String((input as Record<string, unknown>)?.batch_id ?? "").trim();
      if (!batchId) return JSON.stringify({ error: true, message: "batch_id is required" });
      return apiCall(
        `${base}/api/sast/batches/${encodeURIComponent(batchId)}`,
        { method: "GET" },
        cookies
      );
    }

    case "get_threat_intel": {
      return apiCall(
        `${base}/api/threat-intel/watchlist-stats`,
        { method: "GET" },
        cookies
      );
    }

    case "get_running_jobs": {
      return apiCall(
        `${base}/api/admin/kill-switch/running`,
        { method: "GET" },
        cookies
      );
    }

    case "list_ai_agents": {
      return apiCall(`${base}/api/ai-agents`, { method: "GET" }, cookies);
    }

    case "get_documents": {
      return apiCall(`${base}/api/documents`, { method: "GET" }, cookies);
    }

    case "get_generated_documents": {
      return apiCall(`${base}/api/generated`, { method: "GET" }, cookies);
    }

    case "get_audit_logs": {
      const limit = input.limit || 20;
      return apiCall(
        `${base}/api/admin/audit-log?limit=${limit}`,
        { method: "GET" },
        cookies
      );
    }

    case "get_admin_dashboard": {
      return apiCall(`${base}/api/admin/dashboard`, { method: "GET" }, cookies);
    }

    case "get_fraud_alerts": {
      return apiCall(`${base}/api/fraud/alerts`, { method: "GET" }, cookies);
    }

    case "get_fraud_scanner_configs": {
      return apiCall(`${base}/api/fraud/scanner-configs`, { method: "GET" }, cookies);
    }

    case "get_fraud_feedback_runs": {
      const configId = input.configId as string;
      const limit = input.limit || 10;
      return apiCall(
        `${base}/api/fraud/feedback/runs/${configId}?limit=${limit}`,
        { method: "GET" },
        cookies
      );
    }

    case "get_dark_web_findings": {
      return apiCall(`${base}/api/threat-intel/darkweb/findings`, { method: "GET" }, cookies);
    }

    case "get_fraud_scan_logs": {
      const configId = input.configId as string;
      const limit = input.limit || 20;
      return apiCall(
        `${base}/api/fraud/scanner/logs/${configId}?limit=${limit}`,
        { method: "GET" },
        cookies
      );
    }

    case "get_transaction_feedback": {
      const txnId = input.transactionId as string;
      return apiCall(
        `${base}/api/fraud/alert-feedback?transactionId=${encodeURIComponent(txnId)}`,
        { method: "GET" },
        cookies
      );
    }

    case "get_fraud_rule_effectiveness": {
      return apiCall(`${base}/api/fraud/alert-feedback/stats`, { method: "GET" }, cookies);
    }

    case "get_unified_findings": {
      const params = new URLSearchParams();
      for (const key of ["severity", "findingType", "status", "executorType", "since", "until", "category", "cveId", "sourceToolId", "limit"] as const) {
        const value = input[key];
        if (value !== undefined && value !== null && value !== "") {
          params.set(key, String(value));
        }
      }
      const qs = params.toString();
      return apiCall(
        `${base}/api/unified-findings${qs ? `?${qs}` : ""}`,
        { method: "GET" },
        cookies
      );
    }

    case "list_launchpad_projects": {
      return apiCall(`${base}/api/launchpad/projects`, { method: "GET" }, cookies);
    }

    case "list_launchpad_workflows": {
      const projectId = input.projectId as string;
      const workflows = await apiCallJson<{ workflows?: Array<Record<string, any>> }>(
        `${base}/api/launchpad/projects/${projectId}/workflows`,
        { method: "GET" },
        cookies
      );
      const summarized = (workflows?.workflows || []).map((w) => ({
        id: w.id,
        name: w.name,
        department: w.config?.scan?.department,
        status: w.status,
        lifecycleStage: w.lifecycleStage,
        stage: w.config?.stage,
      }));
      return truncate(JSON.stringify({ workflows: summarized }));
    }

    case "search_launchpad_workflows": {
      const q = encodeURIComponent(String(input.q ?? ""));
      return apiCall(`${base}/api/launchpad/workflow-search?q=${q}&mode=discover`, { method: "GET" }, cookies);
    }

    case "get_launchpad_workflow_readiness": {
      const workflowId = input.workflowId as string;
      return apiCall(`${base}/api/launchpad/workflows/${workflowId}`, { method: "GET" }, cookies);
    }

    case "get_remote_workflow_memory": {
      const ref = encodeURIComponent(String(input.ref ?? ""));
      const key = encodeURIComponent(String(input.key ?? ""));
      return apiCall(`${base}/api/launchpad/workflow-references/resolve?ref=${ref}&key=${key}`, { method: "GET" }, cookies);
    }

    case "get_launchpad_workflow_memory": {
      const workflowId = input.workflowId as string;
      const memory = await apiCallJson<{ entries?: Array<{ key: string; value: unknown; updatedBy: string; updatedAt: string }> }>(
        `${base}/api/launchpad/workflows/${workflowId}/memory`,
        { method: "GET" },
        cookies
      );
      const entries = memory?.entries || [];
      if (input.key) {
        const entry = entries.find((e) => e.key === input.key);
        return truncate(JSON.stringify({ key: input.key, value: entry?.value ?? null, found: Boolean(entry) }));
      }
      return truncate(JSON.stringify({ entries }));
    }

    case "get_launchpad_run_variable": {
      const workflowId = input.workflowId as string;
      const runId = input.runId as string;
      const name = input.name as string;
      const state = await apiCallJson<{ variables?: Record<string, unknown> }>(
        `${base}/api/launchpad/workflows/${workflowId}/runs/${runId}/variables`,
        { method: "GET" },
        cookies
      );
      const variables = state?.variables || {};
      const found = Object.prototype.hasOwnProperty.call(variables, name);
      return truncate(JSON.stringify({ name, value: found ? variables[name] : null, found }));
    }

    case "get_workflow_rule_run_status": {
      const workflowId = input.workflowId as string;
      const params = new URLSearchParams();
      if (input.runId) params.set("runId", String(input.runId));
      const qs = params.toString();
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/state${qs ? `?${qs}` : ""}`,
        { method: "GET" },
        cookies
      );
    }

    case "get_workflow_rule_runs": {
      const workflowId = input.workflowId as string;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/runs`,
        { method: "GET" },
        cookies
      );
    }

    case "get_workflow_rule_test_runs": {
      const workflowId = input.workflowId as string;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/test-runs`,
        { method: "GET" },
        cookies
      );
    }

    case "get_launchpad_dynamic_tools": {
      const workflowId = input.workflowId as string;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/dynamic-tools`,
        { method: "GET" },
        cookies
      );
    }

    case "list_active_dynamic_tools": {
      const kind = input.kind as string | undefined;
      const qs = kind ? `?kind=${encodeURIComponent(kind)}` : "";
      return apiCall(
        `${base}/api/launchpad/dynamic-tools${qs}`,
        { method: "GET" },
        cookies
      );
    }

    case "diagnose_launchpad_unit": {
      const workflowId = input.workflowId as string;
      const unitId = input.unitId as string;
      let runId = input.runId as string | undefined;
      let noRunsNote: string | undefined;

      if (!runId) {
        const runsResult = await apiCallJsonChecked<{ runs?: Array<{ runId: string }> }>(
          `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/runs`,
          { method: "GET" },
          cookies
        );
        if (runsResult.message) {
          return truncate(JSON.stringify({ error: true, message: `Could not look up runs for this workflow (backend error, not "no runs"): ${runsResult.message}` }));
        }
        runId = runsResult.data?.runs?.[0]?.runId;
        if (!runId) {
          // No run to diagnose, but the unit's authored plan (steps, bindResultTo aliases,
          // toolIds) lives in the project config independent of any run — fetch and return
          // that instead of giving up, so "where does step X's value come from" is answerable
          // before the workflow has ever executed.
          noRunsNote = "This project has no Workflow Rule runs yet — showing this unit's authored plan only; no run status/result/approval data is available.";
        }
      }

      // Force-generate the cached plain-language explanation (zeroItemsExplanation) before
      // reading state, so it's present on the first ask rather than requiring the user to
      // click "Explain in plain language" themselves first. Best-effort: state is still read
      // and returned even if this fails or the gateway declines. Only meaningful once a run
      // exists.
      if (runId) {
        await apiCallJson(
          `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/units/${encodeURIComponent(unitId)}/explain`,
          { method: "POST", body: JSON.stringify({ runId }) },
          cookies
        );
      }

      const [stateResult, projectResult] = await Promise.all([
        runId
          ? apiCallJsonChecked<{ units?: any[] }>(
              `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/state?runId=${encodeURIComponent(runId)}`,
              { method: "GET" },
              cookies
            )
          : Promise.resolve({ data: null, status: null, message: null } as { data: { units?: any[] } | null; status: number | null; message: string | null }),
        apiCallJsonChecked<{ config?: { workflowRule?: { plan?: { units?: any[] } } } }>(
          `${base}/api/launchpad/workflows/${workflowId}`,
          { method: "GET" },
          cookies
        ),
      ]);
      if (runId && stateResult.message) {
        return truncate(JSON.stringify({ error: true, message: `Could not load run state for run ${runId} (backend error): ${stateResult.message}` }));
      }
      const state = stateResult.data;
      const project = projectResult.data;
      // projectResult failing is non-fatal (plan/config is supplementary, same
      // as the existing null-safe optional chaining below) but still worth
      // surfacing rather than silently omitting the plan block.
      const planLookupWarning = projectResult.message
        ? `Note: could not load this workflow's plan/config, so step/agent details below may be incomplete: ${projectResult.message}`
        : undefined;

      const planUnit = project?.config?.workflowRule?.plan?.units?.find((u: any) => u.unitId === unitId);

      if (!runId) {
        if (!planUnit) {
          return truncate(
            JSON.stringify({
              error: true,
              message: `Unit ${unitId} was not found in this workflow's authored plan.`,
              ...(planLookupWarning ? { planLookupWarning } : {}),
            })
          );
        }
        return truncate(
          JSON.stringify({
            note: noRunsNote,
            ...(planLookupWarning ? { planLookupWarning } : {}),
            plan: {
              steps: planUnit.steps,
              forEach: planUnit.forEach,
              filter: planUnit.filter,
              matchedAgentId: planUnit.matchedAgentId,
              candidateAgentIds: planUnit.candidateAgentIds,
              unsatisfiedCapabilities: planUnit.unsatisfiedCapabilities,
              dependsOn: planUnit.dependsOn,
            },
          })
        );
      }

      const runtimeUnit = state?.units?.find((u) => u.unitId === unitId);
      if (!runtimeUnit) {
        // A real runId was given but this unit has no task instance in it — before giving up,
        // check whether the unit actually ran under a *different* run. Without this, a stale or
        // mismatched runId reads to the model as "no execution context", even when a real failure
        // (e.g. a tool_unattested governed-execution block) is sitting in a more recent run.
        const historyResult = await apiCallJsonChecked<{ history?: Array<{ runId: string; startedAt: string; taskStatus: string; error: string | null; result: unknown }> }>(
          `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/units/${encodeURIComponent(unitId)}/run-history?limit=5`,
          { method: "GET" },
          cookies
        );
        if (historyResult.message) {
          return truncate(JSON.stringify({ error: true, message: `Unit ${unitId} has no task in run ${runId}. Could not check its run history either (backend error): ${historyResult.message}` }));
        }
        const lastRun = historyResult.data?.history?.[0];
        if (lastRun) {
          return truncate(
            JSON.stringify({
              note: `Unit ${unitId} has no task in the requested run ${runId}; showing its most recent actual run (${lastRun.runId}) instead.`,
              runId: lastRun.runId,
              requestedRunId: runId,
              status: lastRun.taskStatus,
              error: lastRun.error,
              result: lastRun.result,
            })
          );
        }
        return truncate(
          JSON.stringify({
            error: true,
            message: `Unit ${unitId} has no task in run ${runId}, and no task in its last 5 runs either — it has never actually dispatched.`,
          })
        );
      }

      return truncate(
        JSON.stringify({
          runId,
          ...runtimeUnit,
          ...(planLookupWarning ? { planLookupWarning } : {}),
          plan: planUnit
            ? {
                steps: planUnit.steps,
                forEach: planUnit.forEach,
                filter: planUnit.filter,
                matchedAgentId: planUnit.matchedAgentId,
                candidateAgentIds: planUnit.candidateAgentIds,
                unsatisfiedCapabilities: planUnit.unsatisfiedCapabilities,
                dependsOn: planUnit.dependsOn,
              }
            : null,
        })
      );
    }

    case "get_launchpad_unit_run_history": {
      const workflowId = input.workflowId as string;
      const unitId = input.unitId as string;
      const params = new URLSearchParams();
      if (input.limit) params.set("limit", String(input.limit));
      const qs = params.toString();
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/units/${encodeURIComponent(unitId)}/run-history${qs ? `?${qs}` : ""}`,
        { method: "GET" },
        cookies
      );
    }

    case "validate_launchpad_unit_patch": {
      const { workflowId, unitId, testRunId, ...rest } = input;
      // Read-only regardless of COPILOT_WRITE_TOOLS_ENABLED — unlike patch_launchpad_unit_plan,
      // this never persists anything, so it needs no live-vs-draft write-mode gate; it validates
      // against whichever plan (live or the named test run's draft) the caller asks about.
      const runScoped = testRunId ? `/test-runs/${encodeURIComponent(testRunId as string)}` : "";
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule${runScoped}/units/${encodeURIComponent(unitId as string)}/steps/validate`,
        { method: "POST", body: JSON.stringify(rest) },
        cookies
      );
    }

    case "get_tool_registry_info": {
      const toolId = input.toolId as string;
      return apiCall(
        `${base}/api/tools/inventory/${encodeURIComponent(toolId)}`,
        { method: "GET" },
        cookies
      );
    }

    case "search_tool_registry": {
      const search = (input.search as string | undefined)?.trim().toLowerCase();
      const category = (input.category as string | undefined)?.trim().toLowerCase();
      if (!search && !category) {
        // No filter given — hand back categories (small, always safe) as a
        // browsing starting point rather than every one of the 400+ tools.
        return apiCall(`${base}/api/tools/categories`, { method: "GET" }, cookies);
      }
      const tools = await apiCallJson<any[]>(`${base}/api/tools/inventory`, { method: "GET" }, cookies);
      if (!tools) {
        return truncate(JSON.stringify({ error: "Could not load tool registry" }));
      }
      const matches = tools.filter((t) => {
        if (category && !String(t.category ?? "").toLowerCase().includes(category)) return false;
        if (search) {
          const haystack = `${t.id ?? ""} ${t.name ?? ""} ${t.description ?? ""}`.toLowerCase();
          if (!haystack.includes(search)) return false;
        }
        return true;
      });
      // Full tool records (commonParams/commonReturns/safetyConstraints etc.) are too large to
      // list many of at once within MAX_RESULT_SIZE — slim to the fields useful for picking the
      // right toolId, then call get_tool_registry_info for the full record on the chosen one.
      const MAX_LISTED = 25;
      const slim = matches.slice(0, MAX_LISTED).map((t) => ({
        id: t.id,
        name: t.name,
        category: t.category,
        description: t.description,
        executionState: t.executionState,
        supportsConnector: t.supportsConnector,
        allowedConnectors: t.allowedConnectors,
      }));
      return truncate(
        JSON.stringify({
          matchCount: matches.length,
          tools: slim,
          note: matches.length > MAX_LISTED ? `${matches.length - MAX_LISTED} more matched but were omitted — narrow the search or category to see them` : undefined,
        })
      );
    }

    case "check_tool_tenant_access": {
      const toolId = input.toolId as string;
      let customerId = input.customerId as string | undefined;
      if (!customerId) {
        // Mirrors deriveTenantForProfile()'s resolution in server's toolExecutor.ts —
        // system_profiles.customer_id is NOT NULL, so this is always present once an
        // active profile resolves.
        const profile = await apiCallJson<{ customerId?: string }>(
          `${base}/api/profiles/active`,
          { method: "GET" },
          cookies
        );
        customerId = profile?.customerId;
      }
      const params = new URLSearchParams();
      if (customerId) params.set("customerId", customerId);
      const qs = params.toString();
      return apiCall(
        `${base}/api/tenant-assignments/tools/${encodeURIComponent(toolId)}/access${qs ? `?${qs}` : ""}`,
        { method: "GET" },
        cookies
      );
    }

    case "list_pending_agent_access_requests": {
      const status = input.status as string | undefined;
      const rows = await apiCallJson<any[]>(`${base}/api/agent-access/requests`, { method: "GET" }, cookies);
      if (!rows) {
        return truncate(JSON.stringify({ error: "Could not load agent access requests" }));
      }
      const filtered = status ? rows.filter((r) => r.status === status) : rows;
      return truncate(JSON.stringify(filtered));
    }

    case "get_module_doc": {
      const id = input.id as string | undefined;
      if (id) {
        const { data: doc, status, message } = await apiCallJsonChecked<ModuleDocPayload>(
          `${base}/api/module-docs/${encodeURIComponent(id)}`,
          { method: "GET" },
          cookies
        );
        if (!doc) {
          return JSON.stringify({
            error: status === 404
              ? `No module doc "${id}". Call get_module_doc with a query to find the right id.`
              : `Could not load module doc "${id}" (${status ?? "no response"}): ${(message ?? "").slice(0, 200)}. This does not mean the doc is missing.`,
          });
        }
        return truncate(JSON.stringify(compactModuleDoc(doc)));
      }
      const catalog = await apiCallJson<{ modules?: ModuleDocPayload[] }>(
        `${base}/api/module-docs`,
        { method: "GET" },
        cookies
      );
      if (!catalog) return JSON.stringify({ error: "Could not load the module documentation catalog" });
      const modules = catalog.modules ?? [];
      const query = typeof input.query === "string" ? input.query.trim() : "";
      return query ? searchModuleDocs(modules, query) : listModuleDocs(modules);
    }

    case "get_launchpad_pending_approvals": {
      const workflowId = input.workflowId as string;
      const unitId = input.unitId as string;
      const runId = input.runId as string;
      const agentId = input.agentId as string | undefined;

      const missionId = launchpadMissionId(workflowId, runId, unitId);
      const missionApprovals = await apiCallJson<any[]>(
        `${base}/api/missions/${encodeURIComponent(missionId)}/approval-requests`,
        { method: "GET" },
        cookies
      );
      if (Array.isArray(missionApprovals) && missionApprovals.length > 0) {
        return truncate(JSON.stringify({ source: "mission", missionId, approvals: missionApprovals }));
      }

      if (agentId) {
        const agentApprovals = await apiCallJson<any[]>(
          `${base}/api/ai-agents/${encodeURIComponent(agentId)}/approval-requests?status=pending`,
          { method: "GET" },
          cookies
        );
        if (Array.isArray(agentApprovals) && agentApprovals.length > 0) {
          return truncate(
            JSON.stringify({
              source: "agent_fallback",
              missionId,
              note: "No pending approvals under this run's mission id, but this agent has pending approvals from another run/context — review the agentId/toolId on each to confirm relevance.",
              approvals: agentApprovals,
            })
          );
        }
      }

      return truncate(JSON.stringify({ source: agentId ? "mission_and_agent" : "mission_only", missionId, approvals: [] }));
    }

    // These four are governed tool ids (iamTools.ts / agentToolHandlers/siem.ts),
    // routed in-process through executeGovernedTool rather than a REST round
    // trip. Each has approvalRequired:false in toolRegistry.ts, so
    // governedToolExecutor auto-executes them — consistent with copilot-engine's
    // "READ tools execute immediately" contract despite going through the
    // governed path.
    case "get_crowdstrike_itdr_privileged_accounts": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      const result = await executeGovernedTool(
        "crowdstrike.itdr.privilegedAccounts.export",
        { limit: input.limit },
        buildGovernedCtx(ctx, toolName)
      );
      return truncate(JSON.stringify(result));
    }

    case "get_iam_role_export": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      const result = await executeGovernedTool("iam.export.roles", {}, buildGovernedCtx(ctx, toolName));
      return truncate(JSON.stringify(result));
    }

    case "get_iam_mfa_audit": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      const result = await executeGovernedTool("iam.mfa.audit", {}, buildGovernedCtx(ctx, toolName));
      return truncate(JSON.stringify(result));
    }

    case "get_iam_privilege_audit": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      const result = await executeGovernedTool("iam.privilege.audit", {}, buildGovernedCtx(ctx, toolName));
      return truncate(JSON.stringify(result));
    }

    case "query_siem": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      const result = await executeGovernedTool(
        "siem.query",
        { query: input.query, limit: input.limit },
        buildGovernedCtx(ctx, toolName)
      );
      return truncate(JSON.stringify(result));
    }

    default: {
      // Connector tools (connector-tools.ts): one data-driven path through the governed executor.
      // Only allowlisted arguments are forwarded; identity comes from the governed context.
      const mapped = CONNECTOR_READ_TOOL_MAP[toolName];
      if (mapped) {
        const executeGovernedTool = requireGovernedExecutor(ctx);
        const result = await executeGovernedTool(mapped.toolId, pickGovernedParams(input, mapped.params), buildGovernedCtx(ctx, toolName));
        return truncate(JSON.stringify(result));
      }
      return JSON.stringify({ error: `Unknown tool: ${toolName}` });
    }
  }
}

// ─── WRITE Tool Executor (called after user approval) ───────────────────────

export async function executeWriteTool(
  toolName: string,
  input: Record<string, unknown>,
  ctx: ToolExecutionContext
): Promise<any> {
  // Second enforcement layer for the COPILOT_WRITE_TOOLS_ENABLED switch (see
  // tools.ts) — belt-and-suspenders so a stale pending action, a cached tool
  // list, or a future regression can't slip a write through even if it was
  // never offered to the LLM in the first place. SAFE_WRITE_TOOL_NAMES is the
  // always-on carve-out (see tools.ts) — everything else still needs the
  // global switch.
  if (!COPILOT_WRITE_TOOLS_ENABLED && !SAFE_WRITE_TOOL_NAMES.has(toolName)) {
    return { error: true, message: "Copilot write actions are currently disabled." };
  }

  const base = ctx.config.aisoarApiUrl;
  const cookies = ctx.userToken;

  switch (toolName) {
    case "create_profile": {
      // Fill in all NOT NULL fields with defaults if not provided by the LLM
      const profileData = {
        name: input.name || "New Profile",
        description: input.description || "",
        systemName: (input.name as string) || "System",
        systemVersion: "1.0",
        organizationName: "Organization",
        ownerName: "System Owner",
        ownerTitle: "ISSO",
        ownerEmail: "owner@org.local",
        securityContactName: "Security Contact",
        securityContactEmail: "security@org.local",
        privacyContactName: "Privacy Contact",
        privacyContactEmail: "privacy@org.local",
        fipsImpactLevel: "High",
        isActive: false,
        ...input, // LLM-provided values override defaults
      };
      return apiCall(
        `${base}/api/profiles`,
        { method: "POST", body: JSON.stringify(profileData) },
        cookies
      );
    }

    case "create_poam_item": {
      return apiCall(
        `${base}/api/poam-items`,
        { method: "POST", body: JSON.stringify(input) },
        cookies
      );
    }

    case "close_poam_item": {
      const { id, ...rest } = input;
      return apiCall(
        `${base}/api/poam-items/${id}/close`,
        { method: "POST", body: JSON.stringify(rest) },
        cookies
      );
    }

    case "upload_evidence": {
      return apiCall(
        `${base}/api/artifacts`,
        { method: "POST", body: JSON.stringify(input) },
        cookies
      );
    }

    case "run_sast_scan": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      // sast.run never reads a "target" param — it reads targetUrl for a repository/website
      // scan or targetDir for a local path scan. Passing { target: ... } straight through (as
      // this used to) silently falls through to sast.run's own default-to-cwd behavior, so a
      // Copilot-requested "scan https://github.com/org/repo" scanned the platform's own source
      // instead. scanMode is deliberately left unset here: sast.run's own isSourceRepositoryUrl
      // check already distinguishes a real repo URL from an arbitrary website URL that belongs
      // on the web/KAT scan path instead.
      const target = typeof input.target === "string" ? input.target : "";
      const isUrl = /^https?:\/\//i.test(target);
      return executeGovernedTool(
        "sast.run",
        isUrl ? { targetUrl: target } : { targetDir: target },
        buildGovernedCtx(ctx, toolName)
      );
    }

    case "run_dast_scan": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      return executeGovernedTool(
        "dast.run",
        { targetUrl: input.targetUrl, scanType: input.scanType || "quick" },
        buildGovernedCtx(ctx, toolName)
      );
    }

    case "generate_report": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      const templateId = input.templateId as string | undefined;
      const template = templateId ? SECTOR_REPORT_TEMPLATES[templateId] : undefined;
      const reportType = (input.reportType as string) || template?.reportType || "security_posture";
      const modules = (input.modules as string[] | undefined) ?? template?.modules;
      const dateRangeStart = input.dateRangeStart as string | undefined;
      const dateRangeEnd = input.dateRangeEnd as string | undefined;

      const queryParts: string[] = [];
      if (template) {
        queryParts.push(`${template.label} report covering frameworks: ${template.frameworks.join(", ")}`);
      }
      if (modules?.length) {
        queryParts.push(`focused on data modules: ${modules.join(", ")}`);
      }
      if (dateRangeStart || dateRangeEnd) {
        queryParts.push(`for the period ${dateRangeStart ?? "earliest available"} to ${dateRangeEnd ?? "now"}`);
      }
      if (input.query) {
        queryParts.push(input.query as string);
      }
      if (input.title) {
        queryParts.push(`titled "${input.title as string}"`);
      }
      const query = queryParts.length
        ? queryParts.join("; ")
        : "security findings risks evidence recommendations";

      return executeGovernedTool(
        "report.generate",
        { query, reportType },
        buildGovernedCtx(ctx, toolName)
      );
    }

    case "render_report": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      return executeGovernedTool(
        "report.render",
        {
          title: input.title,
          bodyMarkdown: input.bodyMarkdown,
          theme: input.theme,
        },
        buildGovernedCtx(ctx, toolName)
      );
    }

    case "generate_document": {
      return apiCall(
        `${base}/api/generate`,
        { method: "POST", body: JSON.stringify(input) },
        cookies
      );
    }

    case "execute_agent_task": {
      return apiCall(
        `${base}/api/agent-tasks/run`,
        { method: "POST", body: JSON.stringify(input) },
        cookies
      );
    }

    case "create_integration": {
      return apiCall(
        `${base}/api/admin/integrations`,
        { method: "POST", body: JSON.stringify(input) },
        cookies
      );
    }

    case "connect_threat_feed": {
      return apiCall(
        `${base}/api/threat-intel/connect`,
        { method: "POST", body: JSON.stringify(input) },
        cookies
      );
    }

    case "create_fraud_scanner_config": {
      const configData = {
        scannerId: "blue-team-scanner-v1",
        scanSchedule: "hourly",
        riskThreshold: 40,
        batchSize: 50,
        isEnabled: true,
        bankApiBaseUrl: "http://localhost:3030",
        bankApiKey: "fraud-sim-key-2026",
        ...input,
      };
      return apiCall(
        `${base}/api/fraud/scanner-configs`,
        { method: "POST", body: JSON.stringify(configData) },
        cookies
      );
    }

    case "run_fraud_feedback": {
      const configId = input.configId as string;
      return apiCall(
        `${base}/api/fraud/feedback/run/${configId}`,
        { method: "POST", body: JSON.stringify({}) },
        cookies
      );
    }

    case "search_dark_web": {
      // Forward only the search fields. Tenant/profile come from the session on the server,
      // never from the model's arguments.
      const body: Record<string, unknown> = { kind: input.kind };
      if (input.value !== undefined) body.value = input.value;
      if (input.routingNumber !== undefined) body.routingNumber = input.routingNumber;
      if (input.accountNumber !== undefined) body.accountNumber = input.accountNumber;
      if (input.provider !== undefined) body.provider = input.provider;
      return apiCall(
        `${base}/api/threat-intel/darkweb/search`,
        { method: "POST", body: JSON.stringify(body) },
        cookies
      );
    }

    case "run_fraud_scan": {
      const configId = input.configId as string;
      return apiCall(
        `${base}/api/fraud/scanner/run/${configId}`,
        { method: "POST", body: JSON.stringify({}) },
        cookies
      );
    }

    case "submit_alert_feedback": {
      return apiCall(
        `${base}/api/fraud/alert-feedback`,
        { method: "POST", body: JSON.stringify(input) },
        cookies
      );
    }

    case "create_rule_from_feedback": {
      const { transactionId, ruleDescription, category, riskScoreImpact } = input;
      // Create a rule directly via the rules endpoint
      return apiCall(
        `${base}/api/fraud/rules`,
        {
          method: "POST",
          body: JSON.stringify({
            ruleId: `ANALYST-${Date.now()}`,
            name: `[Analyst] ${(ruleDescription as string).slice(0, 80)}`,
            description: ruleDescription,
            category: category || "behavioral",
            action: "alert",
            riskScoreImpact: riskScoreImpact || 50,
            priority: 70,
            isEnabled: true,
            conditions: {
              source: "analyst_feedback",
              sourceTransactionId: transactionId,
              createdAt: new Date().toISOString(),
            },
          }),
        },
        cookies
      );
    }

    case "propose_workflow_rule": {
      const { workflowId, ...rest } = input;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/propose`,
        { method: "POST", body: JSON.stringify(rest) },
        cookies
      );
    }

    // Same propose endpoint as propose_workflow_rule, but returns the parsed
    // result untruncated (via apiCallJsonChecked, not apiCall's 8000-char
    // truncate) because the client renders candidatePlan/clarifyingQuestions
    // structurally instead of just glancing at a prose summary — truncation
    // would silently corrupt a multi-unit plan mid-JSON. apiCallJsonChecked
    // (not the plain apiCallJson used elsewhere) so a real backend failure
    // surfaces a message instead of collapsing to a bare null, matching why
    // diagnose_launchpad_unit moved off apiCallJson for the same reason.
    //
    // advisoryOnly: true is load-bearing, not decoration — this tool is
    // documented as never creating or running anything, but shares this same
    // route with propose_workflow_rule, which DOES persist onto the live
    // workflow. Without this flag, a manual-guide chat turn on an
    // already-accepted workflow silently overwrites its live plan and resets
    // acceptedAt/acceptedBy to null (confirmed incident: CSPM 7's accepted
    // plan was wiped this way after a multi-turn manual-guide conversation).
    case "propose_workflow_rule_manual_guide": {
      const { workflowId, ...rest } = input;
      const { data, status, message } = await apiCallJsonChecked(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/propose`,
        { method: "POST", body: JSON.stringify({ ...rest, advisoryOnly: true }) },
        cookies
      );
      if (data === null) {
        return { error: true, status, message: message ?? "Failed to propose workflow rule." };
      }
      return data;
    }

    case "apply_similar_workflow_rule": {
      const { workflowId, sourceWorkflowId, mode } = input;
      const source = await apiCallJson<{ id?: string; name?: string; config?: { workflowRule?: { plan?: unknown } | null } }>(
        `${base}/api/launchpad/workflows/${sourceWorkflowId}`,
        { method: "GET" },
        cookies
      );
      if (mode === "reuse") {
        return truncate(JSON.stringify({
          reused: true,
          workflowId: source?.id ?? sourceWorkflowId,
          workflowName: source?.name ?? null,
          message: `No changes made here — go to workflow "${source?.name ?? sourceWorkflowId}" (id ${source?.id ?? sourceWorkflowId}) to work with it directly.`,
        }));
      }
      const plan = source?.config?.workflowRule?.plan;
      if (!plan) {
        return truncate(JSON.stringify({ error: true, message: "That workflow rule has no plan to clone." }));
      }
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule`,
        { method: "PATCH", body: JSON.stringify({ plan }) },
        cookies
      );
    }

    case "accept_workflow_rule": {
      const { workflowId, ...rest } = input;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/accept`,
        { method: "POST", body: JSON.stringify(rest) },
        cookies
      );
    }

    case "run_workflow_rule": {
      const { workflowId, ...rest } = input;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/run`,
        { method: "POST", body: JSON.stringify(rest) },
        cookies
      );
    }

    case "dismiss_launchpad_capability_gap": {
      const { workflowId, unitId, testRunId, ...rest } = input;
      // testRunId set: edits ONLY that test run's staged draft plan (never the real one) — see
      // launchpadWorkflowRuleRunner.ts's TestModeRunState / the /test-runs/:runId/... routes.
      const runScoped = testRunId ? `/test-runs/${encodeURIComponent(testRunId as string)}` : "";
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule${runScoped}/units/${encodeURIComponent(unitId as string)}/dismiss-capability`,
        { method: "PATCH", body: JSON.stringify(rest) },
        cookies
      );
    }

    case "reassign_launchpad_unit_agent": {
      const { workflowId, unitId, agentId, testRunId } = input;
      const runScoped = testRunId ? `/test-runs/${encodeURIComponent(testRunId as string)}` : "";
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule${runScoped}/units/${encodeURIComponent(unitId as string)}/agent`,
        { method: "PATCH", body: JSON.stringify({ agentId: agentId ?? null }) },
        cookies
      );
    }

    case "patch_launchpad_unit_plan": {
      const { workflowId, unitId, testRunId, ...rest } = input;
      // When only the SAFE_WRITE_TOOL_NAMES carve-out applies (full write mode
      // off), this tool may only ever touch a test run's draft plan — never
      // the live accepted plan. Without this, an LLM omitting testRunId would
      // silently patch production, exactly the failure mode that caused the
      // COPILOT_WRITE_TOOLS_ENABLED lockdown in the first place.
      if (!COPILOT_WRITE_TOOLS_ENABLED && !testRunId) {
        return {
          error: true,
          message:
            "Copilot can only patch a unit's plan for a specific test run right now — pass testRunId. Patching the live production plan directly requires full write access, which is currently disabled.",
        };
      }
      const runScoped = testRunId ? `/test-runs/${encodeURIComponent(testRunId as string)}` : "";
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule${runScoped}/units/${encodeURIComponent(unitId as string)}/steps`,
        { method: "PATCH", body: JSON.stringify(rest) },
        cookies
      );
    }

    case "run_workflow_rule_test": {
      const { workflowId, ...rest } = input;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/run-test`,
        { method: "POST", body: JSON.stringify(rest) },
        cookies
      );
    }

    case "resolve_test_run_destructive_step": {
      const { workflowId, runId, ...rest } = input;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/test-runs/${encodeURIComponent(runId as string)}/destructive-decision`,
        { method: "POST", body: JSON.stringify(rest) },
        cookies
      );
    }

    case "apply_test_run_patches_to_production": {
      const { workflowId, runId } = input;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/workflow-rule/test-runs/${encodeURIComponent(runId as string)}/apply-to-production`,
        { method: "POST" },
        cookies
      );
    }

    case "create_launchpad_workflow": {
      return apiCall(
        `${base}/api/launchpad/workflows`,
        { method: "POST", body: JSON.stringify(input) },
        cookies
      );
    }

    case "set_launchpad_project_visibility": {
      const { projectId, visibility } = input;
      return apiCall(
        `${base}/api/launchpad/projects/${projectId}`,
        { method: "PATCH", body: JSON.stringify({ visibility }) },
        cookies
      );
    }

    case "set_agent_data_classification": {
      const { agentId, dataClassification } = input;
      return apiCall(
        `${base}/api/ai-agents/${agentId}`,
        { method: "PATCH", body: JSON.stringify({ dataClassification }) },
        cookies
      );
    }

    case "set_launchpad_workflow_memory": {
      const { workflowId, key, value } = input;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/memory/${encodeURIComponent(key as string)}`,
        { method: "PUT", body: JSON.stringify({ value }) },
        cookies
      );
    }

    case "set_launchpad_run_variable": {
      const { workflowId, runId, name, value } = input;
      return apiCall(
        `${base}/api/launchpad/workflows/${workflowId}/runs/${runId}/variables/${encodeURIComponent(name as string)}`,
        { method: "PATCH", body: JSON.stringify({ value }) },
        cookies
      );
    }

    case "create_support_ticket": {
      // customerId is never sent: AISOAR derives the tenant from the session cookie.
      const footer = "\n\n— Raised from AISOAR Copilot (first-line support).";
      const description = String(input.description ?? "").slice(0, 8000 - footer.length) + footer;
      return apiCall(
        `${base}/api/support/tickets`,
        {
          method: "POST",
          body: JSON.stringify({
            subject: String(input.subject ?? "").slice(0, 200),
            description,
            category: input.category,
            priority: input.priority,
            pagePath: "copilot-chat",
          }),
        },
        cookies
      );
    }

    case "reply_to_support_ticket": {
      const ticketId = String(input.ticketId ?? "").trim();
      if (!ticketId) return { error: true, message: "ticketId is required" };
      return apiCall(
        `${base}/api/support/tickets/${encodeURIComponent(ticketId)}/replies`,
        { method: "POST", body: JSON.stringify({ body: String(input.body ?? "").slice(0, 8000) }) },
        cookies
      );
    }

    case "schedule_test": {
      return apiCall(
        `${base}/api/test-scheduler`,
        { method: "POST", body: JSON.stringify(input) },
        cookies
      );
    }

    case "isolate_edr_host": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      return executeGovernedTool(
        "edr.isolate.host",
        { host: input.host, deviceId: input.deviceId, action: input.action || "isolate" },
        buildGovernedCtx(ctx, toolName)
      );
    }

    case "revoke_iam_sessions": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      return executeGovernedTool(
        "iam.session.revoke",
        { user_id: input.user_id, email: input.email, session_id: input.session_id, reason: input.reason },
        buildGovernedCtx(ctx, toolName)
      );
    }

    case "send_email_notification": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      return executeGovernedTool(
        "notification.email.send",
        { to: input.to, subject: input.subject, body: input.body, csvContent: input.csvContent, csvFilename: input.csvFilename },
        buildGovernedCtx(ctx, toolName)
      );
    }

    case "test_dynamic_tool": {
      const dynamicToolId = input.dynamicToolId as string;
      return apiCall(
        `${base}/api/launchpad/dynamic-tools/${dynamicToolId}/test`,
        { method: "POST" },
        cookies
      );
    }

    case "create_dynamic_tool": {
      const executeGovernedTool = requireGovernedExecutor(ctx);
      return executeGovernedTool(
        "dynamic_tool.create",
        {
          capabilityDescription: input.capabilityDescription,
          unitContext: input.unitContext,
          sourceProjectId: input.sourceProjectId,
          sourceUnitId: input.sourceUnitId,
        },
        buildGovernedCtx(ctx, toolName)
      );
    }

    default: {
      // Approval-gated connector writes (connector-tools.ts). Already behind the global
      // COPILOT_WRITE_TOOLS_ENABLED guard at the top of this function.
      const mapped = CONNECTOR_WRITE_TOOL_MAP[toolName];
      if (mapped) {
        const executeGovernedTool = requireGovernedExecutor(ctx);
        return executeGovernedTool(mapped.toolId, pickGovernedParams(input, mapped.params), buildGovernedCtx(ctx, toolName));
      }
      throw new Error(`Unknown write tool: ${toolName}`);
    }
  }
}

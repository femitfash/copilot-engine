import type { Tool } from "../../src/engine/llm-types";
import { CONNECTOR_READ_TOOLS, CONNECTOR_WRITE_TOOLS } from "./connector-tools";

// Re-exported so AISOAR's parity test can read the connector tool tables through the package's
// existing "./projects/aisoar/tools" entry point.
export { CONNECTOR_READ_TOOL_MAP, CONNECTOR_WRITE_TOOL_MAP, CONNECTOR_GOVERNED_TOOL_IDS } from "./connector-tools";

// ─── READ Tools (auto-execute in agentic loop) ─────────────────────────────

export const READ_TOOLS: Tool[] = [
  {
    name: "get_dashboard_stats",
    description:
      "Get dashboard overview including risk score, compliance status, open findings, and recent activity",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_active_profile",
    description:
      "Get the currently active system security profile including its name, type, and compliance framework",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "list_profiles",
    description:
      "List all system security profiles with their status and compliance framework assignments",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_inventory",
    description:
      "Get the asset inventory for the active profile including hardware, software, and network components",
    input_schema: {
      type: "object" as const,
      properties: {
        profileId: {
          type: "number",
          description: "Profile ID (uses active profile if not specified)",
        },
      },
      required: [],
    },
  },
  {
    name: "get_poam_items",
    description:
      "Get Plan of Action & Milestones items with their status, risk level, and remediation timeline",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_critical_findings",
    description:
      "Get critical and high-severity findings that need immediate attention",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_evidence",
    description:
      "List compliance evidence artifacts with their type, status, and associated controls",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_policies",
    description:
      "List security policies with their approval status and last review date",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_scan_results",
    description:
      "Get security scan results from SAST, DAST, or unified scan engine",
    input_schema: {
      type: "object" as const,
      properties: {
        scan_type: {
          type: "string",
          enum: ["sast", "dast", "unified"],
          description: "Type of scan results to retrieve",
        },
      },
      required: [],
    },
  },
  {
    name: "get_running_jobs",
    description:
      "Get a count and list of currently running scans, tool jobs, SWARM runs, pentests, AI-evaluation-harness runs, and agent missions under the active profile — use this to answer questions like 'what's running right now' or 'how many scans are active'. Does not stop anything; the kill switch itself is a UI-only control, not exposed as a chat action, so never claim you can stop or cancel a job on the user's behalf.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "list_sast_batches",
    description:
      "List multi-repository SAST batches (several Git repos queued and scanned one after another) for the active profile, with per-state counts (pending, running, completed, partial, failed, skipped, cancelled). Read-only. Use for 'which repo batches have I launched' or 'how far along is my multi-repo scan'.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_sast_batch",
    description:
      "Get one multi-repository SAST batch by id: every repo in order with its state, backing scan id, finding count, the size/limit precheck (files vs the per-scan file limit) when one was recorded, and the reason a repo was skipped or failed (e.g. access denied, not found, already active, partial coverage). Read-only; cannot launch or cancel a batch from chat.",
    input_schema: {
      type: "object" as const,
      properties: {
        batch_id: { type: "string", description: "Batch id from list_sast_batches" },
      },
      required: ["batch_id"],
    },
  },
  {
    name: "get_threat_intel",
    description:
      "Get threat intelligence watchlist statistics and recent findings",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "list_ai_agents",
    description:
      "List all AI agents with their type, status, and capabilities",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_documents",
    description:
      "List uploaded documents in the document library",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_generated_documents",
    description:
      "List AI-generated compliance documents (SSPs, policies, etc.)",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_audit_logs",
    description:
      "Get recent audit log entries showing user actions and system events",
    input_schema: {
      type: "object" as const,
      properties: {
        limit: {
          type: "number",
          description: "Max records to return (default 20)",
        },
      },
      required: [],
    },
  },
  {
    name: "get_admin_dashboard",
    description:
      "Get admin dashboard statistics including user counts, integration status, and system health",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_fraud_alerts",
    description:
      "Get recent fraud alerts detected by the LLM-powered fraud scanner or manual reports. Returns alerts with risk scores, types, status, and triggered rules. Use this when asked about recent fraud detections, flagged transactions, or fraud alert history.",
    input_schema: {
      type: "object" as const,
      properties: {
        limit: {
          type: "number",
          description: "Max number of alerts to return (default: all)",
        },
      },
      required: [],
    },
  },
  {
    name: "get_fraud_scanner_configs",
    description:
      "Get all configured fraud scanner bank connections and their status. Returns scanner configurations including bank API URL, schedule, enabled state, last scan time, and status. Use this to check if any bank endpoints are configured for automated fraud scanning.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_fraud_feedback_runs",
    description:
      "Get reinforcement learning feedback run results for a scanner config. Shows how many transactions were correctly detected vs missed, " +
      "what new rules were auto-generated, and analysis of patterns the scanner is missing. " +
      "Use this when the user asks about scanner accuracy, feedback results, learning progress, or missed detections.",
    input_schema: {
      type: "object" as const,
      properties: {
        configId: {
          type: "string",
          description: "Scanner configuration ID. Get this from get_fraud_scanner_configs first.",
        },
        limit: {
          type: "number",
          description: "Max feedback runs to return (default 10)",
        },
      },
      required: ["configId"],
    },
  },
  {
    name: "get_dark_web_findings",
    description:
      "List the dark web exposure observations already recorded for the active profile (from earlier dark web / BIN / check-number searches). " +
      "Read-only: it does not query any provider or spend quota. An empty list means nothing has been recorded yet, not that nothing exists on the dark web.",
    input_schema: { type: "object" as const, properties: {}, required: [] },
  },
  {
    name: "get_fraud_scan_logs",
    description:
      "Get recent scan execution logs for a fraud scanner configuration. Shows transactions scanned, flagged, alerts created, webhook status, and duration. " +
      "Use this when the user asks about scan reports, scan history, last N scans, or scan results. " +
      "First call get_fraud_scanner_configs to get the configId, then call this with that configId.",
    input_schema: {
      type: "object" as const,
      properties: {
        configId: {
          type: "string",
          description: "Scanner configuration ID to get logs for. Get this from get_fraud_scanner_configs first.",
        },
        limit: {
          type: "number",
          description: "Max number of log entries to return (default 20). Use this for 'last N scans' queries.",
        },
      },
      required: ["configId"],
    },
  },
  {
    name: "get_transaction_feedback",
    description:
      "Get analyst feedback history for a specific flagged transaction. Shows previous verdicts (confirmed_fraud, false_positive), reasoning, and any rules generated from the feedback. " +
      "Use this when the user asks about a specific transaction's feedback history or wants to know if it was previously reviewed.",
    input_schema: {
      type: "object" as const,
      properties: {
        transactionId: {
          type: "string",
          description: "Transaction ID to look up feedback for (e.g., TXN-MN67TD90)",
        },
      },
      required: ["transactionId"],
    },
  },
  {
    name: "get_fraud_rule_effectiveness",
    description:
      "Get effectiveness statistics for fraud detection rules including true positive rate, false positive rate, and total triggers. " +
      "Use this when asked about rule performance, accuracy, or which rules need tuning.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_unified_findings",
    description:
      "Get unified security findings aggregated across all scan engines (SAST, DAST, CSPM, etc.). Supports filtering by severity, type, status, and date range. " +
      "Use this before generating a findings-focused report, or when asked about recent findings, e.g. 'all unified findings for July'.",
    input_schema: {
      type: "object" as const,
      properties: {
        severity: {
          type: "string",
          enum: ["critical", "high", "medium", "low", "info"],
          description: "Filter by severity level",
        },
        findingType: { type: "string", description: "Filter by finding type (e.g., 'vulnerability', 'misconfiguration')" },
        status: { type: "string", description: "Filter by status (e.g., 'open', 'resolved')" },
        executorType: { type: "string", description: "Filter by the scan engine that produced the finding (e.g., 'sast', 'dast', 'cspm')" },
        since: { type: "string", description: "Only findings on/after this date, ISO format (e.g. '2026-07-01')" },
        until: { type: "string", description: "Only findings on/before this date, ISO format (e.g. '2026-07-31')" },
        category: { type: "string", description: "Filter by finding category (e.g., 'Injection', 'Access Control') — exact match, free text" },
        cveId: { type: "string", description: "Filter by a specific CVE identifier (e.g., 'CVE-2024-1234')" },
        sourceToolId: { type: "string", description: "Filter by the specific tool that produced the finding (e.g., 'semgrep', 'trivy')" },
        limit: { type: "number", description: "Max records to return (default 100, capped at 500)" },
      },
      required: [],
    },
  },
  {
    name: "list_launchpad_projects",
    description:
      "List LaunchPad PROJECTS — the parent grouping/naming/visibility container for one or more workflows (a launchpad_projects row, not an individual ai_workflows row). Each result has id, name, slug, visibility ('public': referenceable by any profile under this customer, or 'private': only its owning profile), and workflowCount. Customer-wide: includes the caller's own profile's projects (any visibility) plus public projects from sibling profiles under the same customer. " +
      "Use this to resolve a projectId when the user refers to a project by name and context.launchpadScope is not present, or before calling list_launchpad_workflows/create_launchpad_workflow — never ask the user to look up and paste a raw project ID themselves.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "list_launchpad_workflows",
    description:
      "List the workflows inside one LaunchPad project (id, name, department, status, lifecycleStage, build stage). Use this after list_launchpad_projects has resolved which project the user means, to then resolve a specific workflowId for the other launchpad tools below.",
    input_schema: {
      type: "object" as const,
      properties: {
        projectId: { type: "string", description: "LaunchPad project ID (from list_launchpad_projects)" },
      },
      required: ["projectId"],
    },
  },
  {
    name: "search_launchpad_workflows",
    description:
      "Substring search across every workflow this customer can see (own profile's, any visibility, plus public workflows from sibling profiles) by name/description. Use this when a user describes wanting something that might already exist ('is there already a workflow that checks X') before proposing to create a new one, or to help them find a workflowId/projectId when they only remember a rough name.",
    input_schema: {
      type: "object" as const,
      properties: {
        q: { type: "string", description: "Search text" },
      },
      required: ["q"],
    },
  },
  {
    name: "get_launchpad_workflow_readiness",
    description:
      "Get a LaunchPad workflow's last-computed deployment readiness gate result: per-agent passed/failed status, score, grade, lifecycle bucket, the full reasons[] list, and each agent's own dataClassification value. " +
      "Use this BEFORE proposing any fix to a blocked agent, to see the real reason(s) rather than guessing. Two things to know when reading the result: (1) a 'not authorized for <tier> data' reason means the agent's OWN dataClassification field (public/internal/confidential/restricted) is below what this workflow's scan.dataClassification requires — this is a completely different field from the agent's securityClearance (shown on its Agent Hub Overview tab, a RESTRICTED/CONFIDENTIAL/SECRET/TOP_SECRET/TOP_SECRET_SCI scale used nowhere in LaunchPad); fixing this means calling set_agent_data_classification, never anything about securityClearance. (2) Do not describe a 'KSA/scenario review' as a live blocker even if the user mentions it — that is not an enforced gate, only certification score/bucket, blocking tickets, and dataClassification actually block deployment.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
      },
      required: ["workflowId"],
    },
  },
  {
    name: "get_workflow_rule_run_status",
    description:
      "Get the live status of a Workflow Rule run for a LaunchPad project: per-unit task status, readiness, and pending approvals. " +
      "Use this to answer 'what's the status of this run' or 'is it done yet' after run_workflow_rule. Omit runId to get the most recent run. " +
      "Reading the response: a unit with status 'skipped' reached the end without processing anything and ran no tools — never report it as a success; " +
      "result.zeroItemsReason says exactly why and should be quoted to the user. Its OPENING PHRASE is meaningful: "
      + '"Filter excluded all N item(s)" means the conditions were evaluated against real data and nothing matched, which is a normal outcome, not a fault; '
      + '"Filter could not be evaluated" means a field the filter names was absent from EVERY item, so it could never have matched on any data — that is a real authoring defect and must not be reported as an all-clear. '
      + "Other reasons: the upstream produced nothing, or the upstream unit has not run yet. " +
      "result.filterNote means the unit ran but the operator's filter conditions could not apply, so the rule likely needs editing. " +
      "pendingApprovalCount is the live number of undecided approval requests for that unit — it, not the plan's approvalRequired policy, is what determines whether something is actually waiting on a human right now.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        runId: { type: "string", description: "Specific run ID to check (omit for the most recent run)" },
      },
      required: ["workflowId"],
    },
  },
  {
    name: "get_workflow_rule_runs",
    description:
      "List past Workflow Rule runs for a LaunchPad project — when each one ran, who/what triggered it, and its final status (completed/failed/blocked/running). " +
      "Use this to answer 'when did this last run' or 'show me the run history'.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
      },
      required: ["workflowId"],
    },
  },
  {
    name: "get_workflow_rule_test_runs",
    description:
      "List past TEST runs of a Workflow Rule for a LaunchPad project — distinct from get_workflow_rule_runs, which only lists production runs. " +
      "Each entry includes when it ran, who/what triggered it, final status, unit counts (completed/failed/blocked/skipped), a score (overall/categoryScores/errorCount/warningCount), and draftApplied (whether that test run's staged plan changes were ever applied to production). " +
      "Use this to answer 'how did my last test run go', 'show me the test run history', or to find the runId of a failed test run before diagnosing it. " +
      "Once you have a runId from here, get_workflow_rule_run_status and diagnose_launchpad_unit both accept it directly — they work for test runs the same as production runs — to get per-unit status and failure reasons (e.g. an llm.reason provider_error) without the user needing to supply the run ID themselves.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
      },
      required: ["workflowId"],
    },
  },
  {
    name: "get_launchpad_dynamic_tools",
    description:
      "List the dynamic capabilities authored for a LaunchPad project — capabilities the platform did not have, generated at workflow-rule authoring time to close a gap. " +
      "Each has a status: 'active' (ready to run), 'pending_approval' (waiting on the approval queue), 'pending_credentials' (a new connector needs credentials on the Connections page), or 'disabled'. " +
      "Each connector-kind tool also reports self-healing state: healthStatus is 'healthy' (default, or automatically repaired) or 'degraded_autoheal_exhausted' (its live response stopped matching what the workflow needs and automatic repair could not fix it — needs a human to edit it). lastRepairOutcome and repairTier record the most recent automatic repair attempt, if any. " +
      "Use this when accept_workflow_rule fails with workflow_rule_unsatisfied_capabilities, or when the user asks why a workflow rule is blocked, what new capability was created, whether a tool healed itself, or what a rule is waiting on.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
      },
      required: ["workflowId"],
    },
  },
  {
    name: "list_active_dynamic_tools",
    description:
      "List every dynamic capability currently active (or pending credentials) for this tenant across ALL LaunchPad workflows — not scoped to one workflow like get_launchpad_dynamic_tools. " +
      "Each entry reports kind (recipe/connector/function), status, healthStatus, and — when present — sourceTemplateId (this one was materialized from a pre-built, pre-vetted pattern instead of freshly LLM-authored) or a connectorId starting with 'custom_' (this one was auto-created from a saved Connections-page custom API endpoint). " +
      "Use this for 'what dynamic tools/automations do I have', 'what can I automate with my configured connectors', or to check whether a saved custom API endpoint became a usable tool.",
    input_schema: {
      type: "object" as const,
      properties: {
        kind: { type: "string", enum: ["recipe", "connector", "function"], description: "Optional filter by tool kind" },
      },
      required: [],
    },
  },
  {
    name: "diagnose_launchpad_unit",
    description:
      "Diagnose ONE Workflow Rule unit in depth — the first tool to call when a user opens a specific blocked/failed/skipped unit and asks 'why' or 'fix this'. " +
      "Combines the unit's live run outcome with its current authored composition in one call: status, error, pendingApprovalCount, result (zeroItemsReason/zeroItemsExplanation/filterNote/healAttempts — the automated self-heal engine's own reasoning about why it could or couldn't fix this unit), and plan (its current steps, forEach, filter, matchedAgentId, unsatisfiedCapabilities) so you have everything needed to both explain the failure and, if you propose a fix, call patch_launchpad_unit_plan without a second round-trip to read the current steps first. " +
      "Also works before the project has ANY Workflow Rule runs — in that case it returns the unit's authored plan only (steps, bindResultTo aliases, toolIds) with no run status/result/approval data, rather than an error; this is the right (and only) way to answer static questions like 'where does step X's value come from' or 'what tool does step Y call' on a plan that has never executed. " +
      "Omit runId to use the project's most recent run. " +
      "A healAttempts entry with verdict 'unresolvable' means the automated healer already tried and explains exactly what a human fix would require — read its reasoning before proposing your own patch, and don't re-propose something it already ruled out as outside the allowed patch scope (forEach/filter/step params/returns) — that needs a different unit's steps changed instead, or a human decision.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        unitId: { type: "string", description: "The work unit's ID" },
        runId: { type: "string", description: "Specific run ID (omit for the most recent run)" },
      },
      required: ["workflowId", "unitId"],
    },
  },
  {
    name: "get_launchpad_unit_run_history",
    description:
      "Get one unit's outcome across its last several runs (default 5) — was it blocked every time, or did it work before and only just start failing? " +
      "Use this when the user asks 'has this always been broken' or 'when did this stop working', or before proposing a fix, to check whether an issue is new or long-standing.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        unitId: { type: "string", description: "The work unit's ID" },
        limit: { type: "number", description: "Max past runs to return (default 5, capped at 20)" },
      },
      required: ["workflowId", "unitId"],
    },
  },
  {
    name: "validate_launchpad_unit_patch",
    description:
      "Dry-run check whether a proposed unit patch (same shape as patch_launchpad_unit_plan's steps/forEach/filter/dependsOn/connectorBinding) would pass the platform's real validator — the exact same checks patch_launchpad_unit_plan enforces (schema, output-contract, runner-invariant, connector-binding), but nothing is saved. Read-only: executes immediately, no approval needed. " +
      "ALWAYS call this with the exact patch you're about to propose BEFORE showing it to the user or calling patch_launchpad_unit_plan — never present a fix you haven't verified this way, since a prose rule about the validator's behavior can be incomplete or stale (e.g. whether ${steps.} resolves across units, or what the real ${units.}/${vars.}/${memory.} template syntax is) in a way a live check against the real validator cannot be. " +
      "If it returns ok:false, read 'problems' (each is a specific validator message, same wording patch_launchpad_unit_plan itself would reject with — quote it back to the user) and revise the patch, then call this again. Fix everything 'problems' reports in one revised patch rather than looping error-by-error, since the agentic loop is bounded. If you cannot find a patch that comes back ok:true within this unit's own scope, say so plainly instead of guessing or presenting an unverified fix. " +
      "Pass testRunId when checking a fix for a unit found via a test run, so this validates against that run's staged draft plan instead of the live plan.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        unitId: { type: "string", description: "The work unit's ID" },
        testRunId: { type: "string", description: "If checking a fix for a unit found during a LaunchPad test run, pass its runId here to validate against that run's draft plan" },
        steps: {
          type: "array",
          description: "The unit's full desired step list (required — pass back the current steps unchanged if only forEach/filter is changing)",
          items: {
            type: "object",
            properties: {
              stepId: { type: "string" },
              toolId: { type: "string" },
              params: { type: "object" },
              bindResultTo: { type: "string" },
              onError: { type: "string", enum: ["stop", "continue", "tolerate_exists"] },
              returns: { type: "object", description: "Map of output field name to type (string/number/boolean/array/object)" },
            },
            required: ["stepId", "toolId"],
          },
        },
        forEach: {
          type: "object",
          description: "New forEach config, or explicit null to remove iteration",
          properties: {
            source: { type: "string" },
            as: { type: "string" },
            maxItems: { type: "number" },
          },
        },
        filter: {
          type: "object",
          description: "New filter config",
          properties: {
            logic: { type: "string", enum: ["AND", "OR"] },
            conditions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  field: { type: "string" },
                  operator: { type: "string" },
                  value: {},
                },
              },
            },
          },
        },
        dependsOn: {
          type: "array",
          items: { type: "string" },
          description: "New full list of unitIds this unit depends on (max 10). Every entry must be a real unitId in the same plan, and if the unit has a forEach or a ${units.<unitId>.<field>} reference, that upstream unitId must be included here.",
        },
        expectedStepIds: {
          type: "array",
          items: { type: "string" },
          description: "Current stepIds in order, for optimistic-concurrency checking (recommended)",
        },
      },
      required: ["workflowId", "unitId", "steps"],
    },
  },
  {
    name: "get_tool_registry_info",
    description:
      "Look up a tool's declared purpose, category, safety constraints, and certification level from the platform's tool registry. " +
      "Use this to sanity-check that a step's toolId actually matches what the unit is trying to do before proposing a patch_launchpad_unit_plan change — e.g. confirming a step calls a read-only lookup tool and not a mutating one, or checking supportsConnector/allowedConnectors before suggesting a connector binding.",
    input_schema: {
      type: "object" as const,
      properties: {
        toolId: { type: "string", description: "Tool ID from the registry, e.g. 'cspm.posture.scan'" },
      },
      required: ["toolId"],
    },
  },
  {
    name: "search_tool_registry",
    description:
      "Discover tool(s) in the platform's tool registry (400+ entries) when you don't already know the exact toolId — by keyword against id/name/description, or by category. " +
      "Use this BEFORE get_tool_registry_info whenever a user references a tool loosely (a workflow step's label like 'create-ticket', a vague description like 'the Jira ticket tool', or 'what tools exist for X') — guessing at a toolId (e.g. 'create.ticket' instead of the real 'ticket.create') returns a 404 from get_tool_registry_info with no hint at the correct id, so search first, then look up the exact match for full detail. " +
      "Omit both search and category to get the list of categories with counts instead of individual tools, as a starting point for browsing.",
    input_schema: {
      type: "object" as const,
      properties: {
        search: { type: "string", description: "Keyword to match against tool id, name, or description, e.g. 'ticket', 'jira', 'sast'" },
        category: { type: "string", description: "Tool category to filter by (or browse), e.g. 'Incident Response'. Get valid values by calling with no arguments first." },
      },
      required: [],
    },
  },
  {
    name: "get_module_doc",
    description:
      "Fetch the platform's own in-product documentation for one module — its overview, step-by-step how-to-use, real tool/connector lists, and any referenceTables spelling out fixed option vocabularies (e.g. filter operators, report themes, work-unit kinds). " +
      "Use id 'platform:launchpad-workflow-rules' for anything about LaunchPad Workflow Rules — filter condition operators, work unit kinds, step onError policy, forEach loop mode, deliverable kinds, ticket routing, connector binding, approval requirements, or report themes (executive_classic/executive_modern/technical_detailed/technical_compact). " +
      "Always call this instead of guessing at option values or tool parameters — the answer here is sourced live from the same registries the /docs page renders, so it never goes stale.",
    input_schema: {
      type: "object" as const,
      properties: {
        id: { type: "string", description: "Module doc ID, e.g. 'platform:launchpad-workflow-rules'. If unsure of the exact id, pass a query instead, or omit both to get every doc's id and name." },
        query: { type: "string", description: "Words to search the docs for, e.g. 'call home' or 'deploy client'. Returns the best matching ids." },
      },
      required: [],
    },
  },
  {
    name: "get_launchpad_pending_approvals",
    description:
      "Check whether a unit really has an undecided approval request waiting on a human right now. " +
      "Queries the specific run's approval queue first; if that comes back empty but the unit's assigned agent is known, also checks that agent's own pending approvals — a unit can be left showing an old approval reference from an earlier run that a strictly run-scoped query would miss entirely, so an empty first result is not conclusive on its own without the agentId fallback. " +
      "Use this before telling a user 'nothing is pending' — diagnose_launchpad_unit's pendingApprovalCount already covers the common case; use this tool when that number is 0 but the user insists something is stuck waiting on approval, or when checking an older run.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        unitId: { type: "string", description: "The work unit's ID" },
        runId: { type: "string", description: "The run ID the unit's task belongs to" },
        agentId: { type: "string", description: "The unit's assigned agent ID, if known (from diagnose_launchpad_unit's plan.matchedAgentId) — enables the fallback check" },
      },
      required: ["workflowId", "unitId", "runId"],
    },
  },
  {
    name: "get_remote_workflow_memory",
    description:
      "Read a named value from ANOTHER LaunchPad workflow's long-term memory, by its \"project.workflow\" friendly reference (e.g. \"EDR_on_crowdstrike.check_for_endpoints\" — spaces in the project/workflow name become underscores). Authorization is re-checked live: resolves only within the caller's own customer, and only into a private project if it's owned by the caller's own profile. By convention, a workflow that publishes a completion \"report\" for downstream use does so under memory key \"report\" — read it here with key=\"report\".",
    input_schema: {
      type: "object" as const,
      properties: {
        ref: { type: "string", description: "Dotted \"project.workflow\" reference, e.g. 'EDR_on_crowdstrike.check_for_endpoints'" },
        key: { type: "string", description: "Memory key to read" },
      },
      required: ["ref", "key"],
    },
  },
  {
    name: "get_launchpad_workflow_memory",
    description:
      "Read this workflow's OWN long-term memory — a flat key/value store that survives across runs, written by memory.get/memory.set workflow-rule steps and hand-editable in the Project Memory panel. Omit key to list every entry.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        key: { type: "string", description: "Specific memory key to read (omit to list all entries)" },
      },
      required: ["workflowId"],
    },
  },
  {
    name: "get_launchpad_run_variable",
    description:
      "Read a run-scoped variable (set via a run.setVariable step) from one specific Workflow Rule run. Resolve runId first via get_workflow_rule_run_status or get_workflow_rule_runs.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        runId: { type: "string", description: "The run ID (from get_workflow_rule_run_status/get_workflow_rule_runs)" },
        name: { type: "string", description: "Variable name" },
      },
      required: ["workflowId", "runId", "name"],
    },
  },
  {
    name: "get_crowdstrike_itdr_privileged_accounts",
    description:
      "Export privileged/admin identity accounts (e.g. domain admins) from CrowdStrike Falcon Identity Protection. Real GraphQL call against CrowdStrike — reuses the same Falcon connector as EDR, but requires Identity Protection scopes enabled on the tenant's CrowdStrike API client; returns an honest 'not configured' result otherwise, never fabricated data.",
    input_schema: {
      type: "object" as const,
      properties: {
        limit: { type: "number", description: "Max accounts to return (default 500)" },
      },
      required: [],
    },
  },
  {
    name: "get_iam_role_export",
    description:
      "Export IAM role definitions with user/permission counts. Unions AISOAR's own DB-backed RBAC roles with a connector-sourced layer (Azure AD/Entra ID directory roles, or Okta admin role assignees) when one of those is configured on Connections — the DB stays the source of truth.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_iam_mfa_audit",
    description:
      "Audit MFA enrollment across user accounts — real DB-backed enrollment counts (TOTP/WebAuthn/recovery codes), plus a Microsoft Graph credentialUserRegistrationDetails comparison when Azure AD is configured on Connections.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_iam_privilege_audit",
    description:
      "Audit privileged accounts (admin/superadmin/root roles) for excessive-permission risk, based on real user/role assignments.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "query_siem",
    description:
      "Run a read-only search query against the configured SIEM connector — Splunk (SPL), Microsoft Sentinel (KQL over Log Analytics), or Elastic (query string), whichever is configured on Connections, in that priority order.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: { type: "string", description: "Search query in the configured provider's language (Splunk SPL, Sentinel KQL, or an Elastic query string)" },
        limit: { type: "number", description: "Max records to return (default 100)" },
      },
      required: ["query"],
    },
  },
  {
    name: "check_tool_tenant_access",
    description:
      "Check whether a specific tool is tenant-assigned and whether a customer is authorized to use it — the tool that explains a '[BLOCKED] Tool \"<toolId>\" is tenant-assigned...' result from any mission, workflow, or LaunchPad unit run. " +
      "reason 'unrestricted' means the tool has no assignment rows and works for everyone; 'assigned' means this customer is specifically authorized; 'not_assigned' confirms the block — the tool is reserved for a different customer or only the Prime MSSP. " +
      "Omit customerId to check the caller's own active profile's customer; only pass it explicitly when checking on behalf of a different customer (e.g. an MSSP operator troubleshooting a specific tenant).",
    input_schema: {
      type: "object" as const,
      properties: {
        toolId: { type: "string", description: "Tool ID exactly as named in the [BLOCKED] message, e.g. 'cspm.posture.scan'" },
        customerId: { type: "string", description: "Customer ID to check access for (omit to use the caller's own active profile's customer)" },
      },
      required: ["toolId"],
    },
  },
  {
    name: "list_pending_agent_access_requests",
    description:
      "List AgentAccessRequest rows for the caller's active profile, including the ones auto-created when a tenant-assigned tool block occurs (resourceType 'tool', resourcePath 'tool/<toolId>') — use this to tell the user whether a request already exists for a block they're asking about (matching accessRequestId from the blocked result, if they have it) instead of assuming none exists. " +
      "IMPORTANT: approving a tool-assignment request here only changes the request's own status/time-window — it does NOT grant tenant access. The only real fix for a tenant-assigned block is check_tool_tenant_access's remediation path (an MSSP operator assigning the tool to the customer in Portal Configuration → Assignments). Say this plainly if the user asks whether approving the request here will fix the block.",
    input_schema: {
      type: "object" as const,
      properties: {
        status: { type: "string", description: "Filter to one status, e.g. 'pending' (omit to list all)" },
      },
      required: [],
    },
  },
  // Support Desk (AISOAR /api/support/*) — customer-scoped by the caller's own session.
  {
    name: "search_support_tickets",
    description:
      "Search the signed-in user's own support tickets (subject, text, or ticket number such as ZT-1001). Use this BEFORE offering to raise a ticket, to avoid duplicates, and when the user asks about the status of a ticket. Returns only customer-visible fields (status, priority, dates) — never internal notes. Omit query to list the most recent tickets.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: { type: "string", description: "Free text or ticket number (e.g. 'ZT-1001')" },
        status: { type: "string", enum: ["open", "in_progress", "waiting_on_customer", "resolved", "closed"], description: "Optional status filter" },
      },
      required: [],
    },
  },
  {
    name: "get_support_ticket",
    description:
      "Get one of the user's support tickets by its id (the 'id' from search_support_tickets, not the ZT- number), including the customer-visible reply thread and current status.",
    input_schema: {
      type: "object" as const,
      properties: { ticketId: { type: "string", description: "Ticket id from search_support_tickets" } },
      required: ["ticketId"],
    },
  },
  // ServiceNow / Splunk / SAINT / CrowdStrike / Tenable / AWS (connector-tools.ts)
  ...CONNECTOR_READ_TOOLS,
];

// ─── WRITE Tools (queued for user approval) ─────────────────────────────────

export const WRITE_TOOLS: Tool[] = [
  {
    name: "create_profile",
    description:
      "Create a new system security profile with a name, type, and compliance framework",
    input_schema: {
      type: "object" as const,
      properties: {
        name: { type: "string", description: "Profile name" },
        type: { type: "string", description: "Profile type (e.g., 'FedRAMP High', 'CMMC L3')" },
        description: { type: "string", description: "Profile description" },
      },
      required: ["name"],
    },
  },
  {
    name: "create_poam_item",
    description:
      "Create a new POA&M item for tracking a security finding or vulnerability",
    input_schema: {
      type: "object" as const,
      properties: {
        title: { type: "string", description: "Finding title" },
        description: { type: "string", description: "Detailed description of the finding" },
        severity: {
          type: "string",
          enum: ["critical", "high", "medium", "low"],
          description: "Severity level",
        },
        controlId: { type: "string", description: "Associated NIST 800-53 control ID" },
        dueDate: { type: "string", description: "Remediation due date (ISO format)" },
      },
      required: ["title", "severity"],
    },
  },
  {
    name: "close_poam_item",
    description:
      "Close a POA&M item with remediation evidence and notes",
    input_schema: {
      type: "object" as const,
      properties: {
        id: { type: "number", description: "POA&M item ID" },
        remediationNotes: { type: "string", description: "Description of remediation actions taken" },
      },
      required: ["id", "remediationNotes"],
    },
  },
  {
    name: "upload_evidence",
    description:
      "Upload a compliance evidence artifact linked to specific controls",
    input_schema: {
      type: "object" as const,
      properties: {
        name: { type: "string", description: "Evidence name" },
        type: { type: "string", description: "Evidence type (e.g., 'screenshot', 'config', 'policy')" },
        controlIds: {
          type: "array",
          items: { type: "string" },
          description: "Associated control IDs",
        },
        description: { type: "string", description: "Description of what this evidence proves" },
      },
      required: ["name", "type"],
    },
  },
  {
    name: "run_sast_scan",
    description:
      "Trigger a Static Application Security Testing (SAST) scan on a code repository or path",
    input_schema: {
      type: "object" as const,
      properties: {
        target: { type: "string", description: "Target repository URL or code path to scan" },
      },
      required: ["target"],
    },
  },
  {
    name: "run_dast_scan",
    description:
      "Trigger a Dynamic Application Security Testing (DAST) scan against a live URL",
    input_schema: {
      type: "object" as const,
      properties: {
        targetUrl: { type: "string", description: "URL to scan (e.g. 'https://example.com')" },
        scanType: {
          type: "string",
          enum: ["quick", "full", "api"],
          description: "Scan depth (default 'quick')",
        },
      },
      required: ["targetUrl"],
    },
  },
  {
    name: "generate_report",
    description:
      "Generate a compliance/security report. Use `templateId` to apply a default one-click sector/framework template (e.g. banking, healthcare, government, fraud detection) which prefills the relevant frameworks and data modules, " +
      "or omit it and build a custom report by specifying `reportType`, `modules`, and a date range yourself. " +
      "Example: 'generate a report for all unified findings for July' -> modules: ['unified_findings'], dateRangeStart: '2026-07-01', dateRangeEnd: '2026-07-31'.",
    input_schema: {
      type: "object" as const,
      properties: {
        title: { type: "string", description: "Report title" },
        templateId: {
          type: "string",
          enum: [
            "executive-risk",
            "banking-financial",
            "health-hipaa",
            "government-fisma",
            "cmmc-2",
            "energy-nerc-cip",
            "eu-ai-compliance",
            "japan-ai-compliance",
            "brazil-ai-compliance",
            "fraud-detection",
            "aml-kyc",
            "insurance",
            "soc2",
            "iso42001",
          ],
          description: "Optional default sector/industry/framework template. Prefills frameworks and modules for a one-click report. Omit for a fully custom report.",
        },
        reportType: {
          type: "string",
          enum: [
            "executive",
            "technical",
            "compliance",
            "security_posture",
            "vulnerability_assessment",
            "risk_assessment",
            "incident_summary",
            "threat_intelligence",
          ],
          description: "General report category. Used to build a custom report when templateId is omitted, or to override the template's default.",
        },
        modules: {
          type: "array",
          items: {
            type: "string",
            enum: ["poam", "vulnerabilities", "incidents", "risks", "suppliers", "threatIntel", "cspm", "unified_findings"],
          },
          description: "Data modules to include in the report",
        },
        dateRangeStart: { type: "string", description: "Start date for included data, ISO format (e.g. '2026-07-01')" },
        dateRangeEnd: { type: "string", description: "End date for included data, ISO format (e.g. '2026-07-31')" },
        query: { type: "string", description: "Freeform focus for the report content, e.g. 'all unified findings for July' or 'focus on critical risks'" },
      },
      required: [],
    },
  },
  {
    name: "render_report",
    description:
      "Render already-drafted narrative text into a professionally branded, letterhead-styled PDF + HTML security " +
      "report (using the tenant's company profile logo/address). Choose from 4 built-in themes: `executive_classic` " +
      "and `executive_modern` (polished, leadership-facing) or `technical_detailed` and `technical_compact` (denser, " +
      "analyst-facing). This does not draft content itself — pass narrative text you already have (e.g. the output of " +
      "generate_report, or text the user supplied) as `bodyMarkdown`.",
    input_schema: {
      type: "object" as const,
      properties: {
        title: { type: "string", description: "Report title" },
        bodyMarkdown: {
          type: "string",
          description: "The narrative content to render, as Markdown (## headings, **bold**, - bullets, plain paragraphs).",
        },
        theme: {
          type: "string",
          enum: ["executive_classic", "executive_modern", "technical_detailed", "technical_compact"],
          description: "Visual theme. Defaults to executive_classic if omitted.",
        },
      },
      required: ["title", "bodyMarkdown"],
    },
  },
  {
    name: "generate_document",
    description:
      "Generate a compliance document using AI (SSP, policy, procedure, assessment report)",
    input_schema: {
      type: "object" as const,
      properties: {
        documentType: {
          type: "string",
          description: "Type of document to generate (e.g., 'SSP', 'Policy', 'Assessment Report')",
        },
        framework: {
          type: "string",
          description: "Compliance framework (e.g., 'NIST 800-53', 'FedRAMP', 'CMMC')",
        },
        context: { type: "string", description: "Additional context for document generation" },
      },
      required: ["documentType"],
    },
  },
  {
    name: "execute_agent_task",
    description:
      "Execute an AI agent task with specific parameters and instructions",
    input_schema: {
      type: "object" as const,
      properties: {
        agentId: { type: "string", description: "Agent ID to execute" },
        task: { type: "string", description: "Task description" },
        parameters: {
          type: "object",
          description: "Task-specific parameters",
        },
      },
      required: ["agentId", "task"],
    },
  },
  {
    name: "create_integration",
    description:
      "Create a new system integration/connector (SIEM, ticketing, cloud)",
    input_schema: {
      type: "object" as const,
      properties: {
        name: { type: "string", description: "Integration name" },
        type: { type: "string", description: "Integration type (e.g., 'siem', 'ticketing', 'cloud')" },
        config: { type: "object", description: "Integration configuration" },
      },
      required: ["name", "type"],
    },
  },
  {
    name: "connect_threat_feed",
    description:
      "Connect to a threat intelligence feed source",
    input_schema: {
      type: "object" as const,
      properties: {
        feedName: { type: "string", description: "Feed name" },
        feedUrl: { type: "string", description: "Feed URL or API endpoint" },
        feedType: { type: "string", description: "Feed type (e.g., 'STIX', 'TAXII', 'CSV')" },
      },
      required: ["feedName", "feedType"],
    },
  },
  {
    name: "create_fraud_scanner_config",
    description:
      "Create a new fraud scanner configuration to connect to a bank's API for automated fraud detection. " +
      "This sets up a scheduled scan that fetches transaction batches from the bank, analyzes them with AI for fraud patterns, " +
      "stores flagged transactions as alerts, and optionally pushes results back to the bank via webhook. " +
      "Use this when the user wants to set up fraud scanning and no scanner configs exist, or when they want to add a new bank connection.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: { type: "string", description: "Display name for this connection (e.g., 'Acme Bank Production')" },
        bankApiBaseUrl: { type: "string", description: "Bank API base URL (e.g., 'https://api.bank.com')" },
        bankApiKey: { type: "string", description: "Bank API authentication key" },
        scannerId: { type: "string", description: "Scanner identity string (default: 'fraud-scanner-agent')" },
        webhookUrl: { type: "string", description: "Optional webhook URL override to push results back to bank" },
        userIds: {
          type: "array",
          items: { type: "string" },
          description: "Anonymized user IDs to monitor for fraud",
        },
        riskThreshold: { type: "number", description: "Risk score threshold 0-100 (default 40). Only flag transactions above this." },
        batchSize: { type: "number", description: "Number of transactions per batch (default 50, max 200)" },
        scanSchedule: {
          type: "string",
          enum: ["5min", "10min", "15min", "30min", "hourly", "daily"],
          description: "How often to scan (default: 'hourly')",
        },
        isEnabled: { type: "boolean", description: "Enable scheduled scanning immediately (default: true)" },
      },
      required: ["name", "bankApiBaseUrl", "bankApiKey", "userIds"],
    },
  },
  {
    name: "run_fraud_feedback",
    description:
      "Trigger a reinforcement learning feedback loop for a fraud scanner configuration. This fetches ground truth feedback from the bank API, " +
      "identifies missed fraudulent transactions, uses AI to analyze the missed patterns, and auto-generates new detection rules to improve future scans. " +
      "Use this when the user wants to improve the scanner's accuracy or learn from past mistakes.",
    input_schema: {
      type: "object" as const,
      properties: {
        configId: { type: "string", description: "Scanner configuration ID" },
      },
      required: ["configId"],
    },
  },
  {
    name: "search_dark_web",
    description:
      "Search a customer-licensed dark web / leaked-data provider (Flare, DeHashed) for a card BIN, check number, routing+account number, domain, email or free text. " +
      "Use this for fraud / dark web requests such as 'is our BIN 424242 showing up on the dark web' or 'search for check number 004512'. " +
      "Only the BIN (first 6 or 8 digits) is accepted for cards: full card numbers are rejected by the server, so never ask the user for or pass a full card number. " +
      "This spends the customer's provider quota and records an informational Unified Finding when matches are found. " +
      "Report the returned status honestly: connected_with_data, connected_no_data (does NOT prove the value is absent), unsupported_query, authentication_failed, quota_exceeded, unreachable, error or missing_credentials. " +
      "Check-number and DeHashed BIN searches are text searches with unverified coverage; say so.",
    input_schema: {
      type: "object" as const,
      properties: {
        kind: {
          type: "string",
          enum: ["bin", "check_number", "routing_account", "domain", "email", "free_text"],
          description: "What to search for.",
        },
        value: { type: "string", description: "The BIN (6 or 8 digits), check number, domain, email or text. Not used for routing_account." },
        routingNumber: { type: "string", description: "9-digit ABA routing number (routing_account only)." },
        accountNumber: { type: "string", description: "Account number (routing_account only)." },
        provider: { type: "string", enum: ["flare", "dehashed"], description: "Optional. Omit to use the first configured provider." },
      },
      required: ["kind"],
    },
  },
  {
    name: "run_fraud_scan",
    description:
      "Manually trigger a fraud scan for an existing scanner configuration. The scan runs asynchronously - " +
      "it fetches transactions from the bank API, analyzes them with AI, creates fraud alerts for suspicious transactions, " +
      "and pushes results back via webhook. Use this when the user wants to run a scan immediately rather than waiting for the schedule.",
    input_schema: {
      type: "object" as const,
      properties: {
        configId: { type: "string", description: "Scanner configuration ID to run" },
      },
      required: ["configId"],
    },
  },
  {
    name: "submit_alert_feedback",
    description:
      "Submit analyst feedback for a flagged transaction. Records whether it was confirmed fraud or a false positive, " +
      "updates rule effectiveness metrics, and can auto-tune or disable underperforming rules. " +
      "Use this when the analyst says a transaction is a false positive, confirmed fraud, needs investigation, or is inconclusive.",
    input_schema: {
      type: "object" as const,
      properties: {
        transactionId: { type: "string", description: "Transaction ID being reviewed" },
        alertId: { type: "string", description: "Alert ID if known" },
        scanLogId: { type: "string", description: "Scan log ID if known" },
        verdict: {
          type: "string",
          enum: ["confirmed_fraud", "false_positive", "needs_investigation", "inconclusive"],
          description: "Analyst's verdict on the transaction",
        },
        reasoning: { type: "string", description: "Analyst's explanation for the verdict" },
        confidence: { type: "number", description: "Confidence level 0-100" },
        triggeredRuleIds: {
          type: "array",
          items: { type: "string" },
          description: "IDs of rules that triggered this alert, if known",
        },
      },
      required: ["transactionId", "verdict"],
    },
  },
  {
    name: "create_rule_from_feedback",
    description:
      "Create a new fraud detection rule based on analyst feedback and transaction context. " +
      "Uses the analyst's reasoning to generate a targeted detection rule. " +
      "Use this when the analyst identifies a pattern that should be caught in future scans.",
    input_schema: {
      type: "object" as const,
      properties: {
        transactionId: { type: "string", description: "Transaction ID that prompted the rule" },
        ruleDescription: { type: "string", description: "What the rule should detect" },
        category: {
          type: "string",
          enum: ["velocity", "amount", "geographic", "behavioral", "device", "pattern"],
          description: "Rule category",
        },
        riskScoreImpact: { type: "number", description: "Risk score impact 1-100" },
      },
      required: ["transactionId", "ruleDescription"],
    },
  },
  {
    name: "propose_workflow_rule",
    description:
      "Propose a LaunchPad Workflow Rule for a project by describing the desired detect/remediate/verify/escalate flow in plain language. " +
      "The AI decomposes it into a candidate plan of work units (e.g. detect a condition, attempt remediation, verify it worked, escalate to a ticket or notify a human on failure). " +
      "This only proposes a candidate plan for the user to review — it does not create or run anything. Use accept_workflow_rule once the user approves the plan, then run_workflow_rule to execute it. " +
      "Example: 'find hosts missing a Vuln Mgmt agent, try to reinitialize it, escalate to a ticket if that fails, notify a human'. " +
      "On the FIRST call for a rule (not a clarifying-question reply), the result may include similarWorkflows — one or more existing workflow rules elsewhere in the tenant whose description is identical or close to this one. When similarWorkflows contains an entry with matchedVia \"exact\", decomposition was skipped entirely (candidatePlan is null) — tell the user plainly that an identical rule already exists (name it and its project) and ask whether to reuse it, clone it (apply_similar_workflow_rule), or proceed with a fresh plan anyway (call propose_workflow_rule again with forceDecompose: true). A \"keyword\" or \"embedding\" match means decomposition proceeded normally but a related rule exists — mention it as an FYI, it does not block anything.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID this workflow rule belongs to" },
        ruleText: { type: "string", description: "Plain-language description of the desired workflow rule" },
        transcript: {
          type: "array",
          items: {
            type: "object",
            properties: {
              role: { type: "string", enum: ["user", "assistant"] },
              content: { type: "string" },
            },
          },
          description: "Prior clarifying-question exchange for this rule, if refining an earlier proposal",
        },
        forceDecompose: {
          type: "boolean",
          description: "Set true to bypass an exact-duplicate match from a prior call and decompose a fresh plan anyway — only after the user has explicitly said to proceed despite the identical existing rule.",
        },
      },
      required: ["workflowId", "ruleText"],
    },
  },
  {
    name: "propose_workflow_rule_manual_guide",
    description:
      "Decompose a described LaunchPad Workflow Rule use case exactly like propose_workflow_rule (same decomposition engine, same clarifying-question/similarWorkflows behavior) — but for a user who wants to build the rule THEMSELVES in the Workflow Rule editor, not have the AI build and run it. " +
      "Use this instead of propose_workflow_rule when the user asks for manual/DIY steps, e.g. 'give me the steps to build this myself', 'how do I set this up in the editor', 'walk me through creating this rule by hand'. " +
      "Present any clarifyingQuestions to the user exactly as with propose_workflow_rule. Once a candidatePlan is returned with no more clarifying questions, the client renders a step-by-step manual guide directly from the plan — do not narrate the plan yourself and do not call accept_workflow_rule or run_workflow_rule for this thread; this tool never creates or runs anything, only drafts an advisory plan to derive instructions from. " +
      "If the user changes their mind and asks the AI to build it instead, switch to accept_workflow_rule against the same workflowId (the draft plan this call produced is reusable).",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID this workflow rule belongs to" },
        ruleText: { type: "string", description: "Plain-language description of the desired workflow rule (or, on a reply turn, the answer to the last clarifying question)" },
        transcript: {
          type: "array",
          items: {
            type: "object",
            properties: {
              role: { type: "string", enum: ["user", "assistant"] },
              content: { type: "string" },
            },
          },
          description: "Prior clarifying-question exchange for this rule, if refining an earlier proposal",
        },
        isReply: {
          type: "boolean",
          description: "Set true when ruleText is an answer to a prior clarifying question rather than the opening use-case description — preserves the original ruleText instead of overwriting it.",
        },
        forceDecompose: {
          type: "boolean",
          description: "Set true to bypass an exact-duplicate match from a prior call and decompose a fresh plan anyway — only after the user has explicitly said to proceed despite the identical existing rule.",
        },
      },
      required: ["workflowId", "ruleText"],
    },
  },
  {
    name: "apply_similar_workflow_rule",
    description:
      "Apply an existing workflow rule found by propose_workflow_rule's similarWorkflows to THIS project's workflow, instead of authoring a new plan from scratch. " +
      "mode \"reuse\": no changes are made here — just tells the user the other workflow's id/name so they can go work with it directly (use this when the user wants to use the OTHER workflow, not this one). " +
      "mode \"clone\": copies the other workflow rule's plan into THIS workflow (replacing any existing draft plan here) so the user can review and adjust it, then accept_workflow_rule as normal — this workflow's own rule description (ruleText) is left untouched, only the plan changes. " +
      "Always confirm which existing workflow the user means (by name) before calling this, especially if similarWorkflows had more than one match.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID to apply the clone into (mode \"clone\"), or the workflow the user is currently working in (mode \"reuse\")" },
        sourceWorkflowId: { type: "string", description: "The existing workflow ID to reuse/clone from — from propose_workflow_rule's similarWorkflows" },
        mode: { type: "string", enum: ["reuse", "clone"], description: "\"reuse\" just surfaces the other workflow for navigation; \"clone\" copies its plan into workflowId" },
      },
      required: ["workflowId", "sourceWorkflowId", "mode"],
    },
  },
  {
    name: "accept_workflow_rule",
    description:
      "Accept the most recently proposed Workflow Rule plan for a LaunchPad project, locking it in so it can be run. " +
      "Always present the proposed plan's steps back to the user and confirm before calling this. " +
      "Fails if notify units don't have an approval decision or ticket units are missing routing — resolve those with the user first via propose_workflow_rule.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID whose proposed plan should be accepted" },
        isTemplate: { type: "boolean", description: "Save this as a reusable template (default false)" },
        templateName: { type: "string", description: "Template name, if isTemplate is true" },
        templateDescription: { type: "string", description: "Template description, if isTemplate is true" },
      },
      required: ["workflowId"],
    },
  },
  {
    name: "run_workflow_rule",
    description:
      "Run a previously accepted Workflow Rule for a LaunchPad project. Creates one tracked task per work unit and dispatches each step's tool. " +
      "This STARTS the run and returns immediately with the runId and queued tasks - it does not wait for the run to finish, so the response says nothing about whether any unit succeeded. Poll get_workflow_rule_run_status with that runId and report results only from it. A 409 workflow_rule_run_in_progress means that run is still executing; wait rather than retrying. " +
      "The project must have an accepted plan first (see accept_workflow_rule). " +
      "Also the correct tool to retry after fixing a unit (via dismiss_launchpad_capability_gap, reassign_launchpad_unit_agent, or patch_launchpad_unit_plan) — it always reruns every unit in the plan, not just the one you repaired, since there is no unit-scoped rerun. Say so plainly if the user expects only the fixed unit to run.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID whose accepted plan should be run" },
        runId: { type: "string", description: "Optional run ID to reuse (omit to mint a new run)" },
      },
      required: ["workflowId"],
    },
  },
  {
    name: "dismiss_launchpad_capability_gap",
    description:
      "Clear ONE entry from a unit's unsatisfiedCapabilities list, when the user has read the caveat and confirms the unit's existing steps are sufficient as-is — this does not touch steps, only the advisory note. " +
      "Only for a false-positive/already-handled caveat (e.g. an approximation note the operator has reviewed and accepted). If the capability describes a genuine missing tool, that needs patch_launchpad_unit_plan (point it at a real tool) or a developer, not a dismissal — never use this tool to make a real gap disappear from view. " +
      "Always quote the exact capability text back to the user and get explicit confirmation before calling this.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        unitId: { type: "string", description: "The work unit's ID" },
        capability: { type: "string", description: "The exact unsatisfiedCapabilities string to dismiss, from diagnose_launchpad_unit's plan.unsatisfiedCapabilities" },
        testRunId: { type: "string", description: "If fixing a unit during a LaunchPad test run (context.launchpadTestRun), pass its runId here — this then only edits that run's staged draft plan, never the real one, until apply_test_run_patches_to_production runs" },
      },
      required: ["workflowId", "unitId", "capability"],
    },
  },
  {
    name: "reassign_launchpad_unit_agent",
    description:
      "Change (or clear, with agentId null) which agent is assigned to execute a unit. " +
      "Use when diagnosis shows the wrong agent was matched, or a unit has no agent and capability authoring needs one attributed. Always confirm the new agent with the user first — this changes who a run's tool calls are attributed to. " +
      "With testRunId set (during a LaunchPad test run), this only swaps the draft plan's assignment and skips the live route's capability-gap auto-provisioning — a reassignment that needs a brand-new tool authored still requires calling this without testRunId, against the real plan.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        unitId: { type: "string", description: "The work unit's ID" },
        agentId: { type: "string", description: "New agent ID to assign, or omit/null to clear the assignment" },
        testRunId: { type: "string", description: "If reassigning during a LaunchPad test run (context.launchpadTestRun), pass its runId here to edit only that run's staged draft plan" },
      },
      required: ["workflowId", "unitId"],
    },
  },
  {
    name: "patch_launchpad_unit_plan",
    description:
      "Edit a unit's authored composition: its steps, forEach source, filter conditions, or dependsOn. This is the actual repair tool for the mismatches diagnose_launchpad_unit surfaces (a wrong toolId, a stale forEach.source pointing at a field the upstream unit no longer produces, a filter condition naming a field/casing the tool's real output doesn't use), and for the whole-plan structural errors reported in context.launchpadPlanValidation (a dependsOn entry naming a unitId that doesn't exist, or a forEach.source whose upstream unit isn't listed in dependsOn). " +
      "ALWAYS call validate_launchpad_unit_patch with this exact same patch first and confirm it comes back ok:true before calling this or showing the fix to the user — see that tool's own description for why. " +
      "`steps` is REQUIRED on every call, even when only forEach/filter/dependsOn is changing — pass back diagnose_launchpad_unit's plan.steps unchanged in that case, since the underlying route always replaces the full steps array. Include expectedStepIds (diagnose_launchpad_unit's plan.steps stepIds, in order) so a concurrent edit by someone else is rejected instead of silently overwritten. " +
      "Never guess a new toolId or field name — check it first with get_tool_registry_info or against a value actually seen in get_launchpad_unit_run_history's result.deliverable, so this doesn't just trade one wrong guess for another. " +
      "Never guess a dependsOn/forEach.source fix either — resolve the real unitId from diagnose_launchpad_unit's (or context.launchpadScope's) unit list, never from the malformed reference text itself. " +
      "Always show the user exactly what will change (before → after, for whichever of steps/forEach/filter/dependsOn you're touching) and get explicit confirmation before calling this — it mutates a plan other units may depend on. " +
      "During a LaunchPad test run (context.launchpadTestRun present), pass testRunId so this only edits that run's staged draft plan — the user reviews it via get_workflow_rule_run_status/a rerun, then explicitly applies it with apply_test_run_patches_to_production; without testRunId this edits the real, live plan immediately. " +
      "IMPORTANT: unless full write access is enabled, omitting testRunId is rejected outright — you can only patch a test run's draft plan, never the live plan directly. Always pass testRunId when fixing a unit found via a test run (including one found through get_workflow_rule_test_runs).",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        unitId: { type: "string", description: "The work unit's ID" },
        testRunId: { type: "string", description: "If fixing a unit during a LaunchPad test run, pass its runId here instead of editing the real plan" },
        steps: {
          type: "array",
          description: "The unit's full desired step list (required — pass back the current steps unchanged if only forEach/filter is changing)",
          items: {
            type: "object",
            properties: {
              stepId: { type: "string" },
              toolId: { type: "string" },
              params: { type: "object" },
              bindResultTo: { type: "string" },
              onError: { type: "string", enum: ["stop", "continue", "tolerate_exists"] },
              returns: { type: "object", description: "Map of output field name to type (string/number/boolean/array/object)" },
            },
            required: ["stepId", "toolId"],
          },
        },
        forEach: {
          type: "object",
          description: "New forEach config, or explicit null to remove iteration",
          properties: {
            source: { type: "string" },
            as: { type: "string" },
            maxItems: { type: "number" },
          },
        },
        filter: {
          type: "object",
          description: "New filter config",
          properties: {
            logic: { type: "string", enum: ["AND", "OR"] },
            conditions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  field: { type: "string" },
                  operator: { type: "string" },
                  value: {},
                },
              },
            },
          },
        },
        dependsOn: {
          type: "array",
          items: { type: "string" },
          description: "New full list of unitIds this unit depends on (max 10). Every entry must be a real unitId in the same plan, and if the unit has a forEach, its forEach.source's upstream unitId must be included here. Omit if dependsOn isn't changing.",
        },
        expectedStepIds: {
          type: "array",
          items: { type: "string" },
          description: "Current stepIds in order, for optimistic-concurrency checking (recommended)",
        },
      },
      required: ["workflowId", "unitId", "steps"],
    },
  },
  {
    name: "run_workflow_rule_test",
    description:
      "Start a safe, non-destructive TEST run of an accepted Workflow Rule (\"LaunchPad Test\" — like a Playwright/vitest dry-run for this workflow). Every ordinary approval gate is auto-approved for this one run; a destructive/high-risk step (e.g. isolating a host, disabling an account, killing a session) instead blocks and asks the user via resolve_test_run_destructive_step whether to really execute it or simulate a result. Outbound email/ticket subjects are automatically prefixed so nothing reads as a real alert. " +
      "Only call this after the user has confirmed they want to run a test (the client shows a confirm dialog before opening this chat) — do not start a test run unprompted. " +
      "After starting, poll get_workflow_rule_run_status with the returned runId to see progress; when a unit is blocked with testModeDecisionRequired, present the execute/simulate choice; when a unit fails, diagnose it with diagnose_launchpad_unit and propose a fix via patch_launchpad_unit_plan/dismiss_launchpad_capability_gap/reassign_launchpad_unit_agent with testRunId set (these only touch this test run's DRAFT plan, never the real one). On completion report the 0-100 score and ask whether to apply_test_run_patches_to_production.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID whose accepted plan should be test-run" },
        subjectPrefix: { type: "string", description: "Override the default \"ZeroTrusted.ai's LaunchPad Workflow Test — \" subject/title prefix for this run's emails/tickets" },
      },
      required: ["workflowId"],
    },
  },
  {
    name: "resolve_test_run_destructive_step",
    description:
      "Record the user's choice for ONE step a test run is blocked on, then resume the run — either a destructive/high-risk step (testModeDecisionRequired.actionType names a classified action type like identity/kill/payment) or a brand-new, never-before-run capability self-heal just authored (actionType 'unvetted_capability' — novelty, not classification, is why it's blocked). Always ask the user explicitly — \"execute for real\" or \"simulate\" — before calling this; never guess. Use the unitId/stepId from the blocked unit's result (get_workflow_rule_run_status / testModeDecisionRequired).",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        runId: { type: "string", description: "The test run's ID" },
        unitId: { type: "string", description: "The blocked unit's ID" },
        stepId: { type: "string", description: "The blocked step's ID" },
        decision: { type: "string", enum: ["execute", "simulate"], description: "\"execute\" really dispatches the tool; \"simulate\" fabricates a plausible result without ever calling the real connector" },
      },
      required: ["workflowId", "runId", "unitId", "stepId", "decision"],
    },
  },
  {
    name: "apply_test_run_patches_to_production",
    description:
      "Copy a test run's staged plan fixes (made via patch_launchpad_unit_plan/dismiss_launchpad_capability_gap/reassign_launchpad_unit_agent with testRunId set) into the REAL, live Workflow Rule plan. This is the only action that changes the production plan from a test session — everything else during a test run only ever touches that run's draft. Always summarize what changed and get explicit confirmation from the user before calling this.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        runId: { type: "string", description: "The test run whose staged draft plan should be applied to production" },
      },
      required: ["workflowId", "runId"],
    },
  },
  {
    name: "create_launchpad_workflow",
    description:
      "Add a new workflow to an existing LaunchPad project (resolve projectId first via list_launchpad_projects or search_launchpad_workflows). The workflow name must be unique within that project and cannot contain a \".\" (reserved for the project.workflow reference syntax). Always confirm the project and name with the user before calling this.",
    input_schema: {
      type: "object" as const,
      properties: {
        projectId: { type: "string", description: "LaunchPad project ID to add this workflow to" },
        name: { type: "string", description: "Workflow name — unique within the project, no \".\"" },
        description: { type: "string", description: "Optional description" },
      },
      required: ["projectId", "name"],
    },
  },
  {
    name: "set_launchpad_project_visibility",
    description:
      "Change a LaunchPad project's visibility. 'public' (the default) means any profile under this customer can discover and reference this project's workflows via memory.getRemote. 'private' restricts that to the project's own owning profile — existing external references stop resolving immediately once flipped private. Always confirm which setting the user wants and why before calling this, since flipping to private can break another workflow's cross-workflow memory read.",
    input_schema: {
      type: "object" as const,
      properties: {
        projectId: { type: "string", description: "LaunchPad project ID" },
        visibility: { type: "string", enum: ["public", "private"], description: "New visibility" },
      },
      required: ["projectId", "visibility"],
    },
  },
  {
    name: "set_agent_data_classification",
    description:
      "Change an AI agent's dataClassification — the field LaunchPad's deployment readiness gate actually checks (levels: public < internal < confidential < restricted; new agents default to internal). " +
      "This is a DIFFERENT field from securityClearance (shown on the agent's Agent Hub Overview tab, a RESTRICTED/CONFIDENTIAL/SECRET/TOP_SECRET/TOP_SECRET_SCI scale) — securityClearance is irrelevant to LaunchPad and changing it will NOT clear a 'not authorized for <tier> data' block. " +
      "Use get_launchpad_workflow_readiness first to confirm dataClassification (not securityClearance, not certification score) is actually the reason an agent is blocked. Always confirm the agent and target level with the user before calling this, since it changes what data the agent is authorized to process everywhere, not just in one workflow.",
    input_schema: {
      type: "object" as const,
      properties: {
        agentId: { type: "string", description: "AI agent ID (ai_agents.id)" },
        dataClassification: { type: "string", enum: ["public", "internal", "confidential", "restricted"], description: "New data classification level" },
      },
      required: ["agentId", "dataClassification"],
    },
  },
  {
    name: "set_launchpad_workflow_memory",
    description:
      "Set a named value in this workflow's OWN long-term memory (overwrites any existing value for the same key). Key must match ^[A-Za-z_][A-Za-z0-9_]*(\\.[A-Za-z_][A-Za-z0-9_]*)*$ (max 120 chars) — dot-separated segments are allowed for namespacing, e.g. jira.critical_findings.issue_ids. Confirm the key and value with the user before calling this if it looks like it could overwrite something another workflow depends on reading via memory.getRemote.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        key: { type: "string", description: "Memory key" },
        value: { description: "Value to store (any JSON-serializable value)" },
      },
      required: ["workflowId", "key", "value"],
    },
  },
  {
    name: "set_launchpad_run_variable",
    description:
      "Set a run-scoped variable, visible to every unit/step in that one run for its remainder. Resolve runId first via get_workflow_rule_run_status/get_workflow_rule_runs. Rarely something a user asks for directly — usually only relevant while debugging a specific run's data flow.",
    input_schema: {
      type: "object" as const,
      properties: {
        workflowId: { type: "string", description: "LaunchPad workflow ID" },
        runId: { type: "string", description: "The run ID" },
        name: { type: "string", description: "Variable name" },
        value: { description: "Value to store (any JSON-serializable value)" },
      },
      required: ["workflowId", "runId", "name", "value"],
    },
  },
  {
    name: "schedule_test",
    description:
      "Create a recurring scheduled test/sweep (e.g. a CrowdStrike RFM sweep, a DAST scan, a vulnerability scan). " +
      "Recognized testType values include: crowdstrike_rfm_sweep (aliases: rfm_sweep, crowdstrike_rfm, reduced_functionality_mode_sweep), crowdstrike_asset_sync, crowdstrike_eol_sweep, crowdstrike_policy_drift, crowdstrike_alert_scan, launchpad_workflow_rule, pentest, dast, sast, vuln_scan, and other existing scheduled test types. " +
      "Use cronExpression for a specific cadence (e.g. '0 2 * * *' for daily at 2am), or frequency for a plain-language cadence label.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: { type: "string", description: "Display name for this schedule" },
        testType: { type: "string", description: "Canonical test/sweep type, e.g. 'crowdstrike_rfm_sweep'" },
        frequency: { type: "string", description: "Cadence label, e.g. 'daily', 'weekly', 'hourly'" },
        cronExpression: { type: "string", description: "Optional cron expression for precise scheduling" },
        timezone: { type: "string", description: "Optional IANA timezone the cronExpression is evaluated in (e.g. 'America/New_York' for 'every Wednesday 1:20pm Eastern' = cronExpression '20 13 * * 3'). Requires cronExpression; omit to use server-local time. DST is handled automatically." },
        scope: { type: "string", description: "Optional scope description, e.g. asset group or target set" },
        notes: { type: "string", description: "Optional notes about this schedule" },
        tags: { type: "array", items: { type: "string" }, description: "Optional tags" },
        connectorId: { type: "string", description: "Optional connector ID this schedule runs against" },
        notifyOnComplete: { type: "boolean", description: "Notify when each run completes (default false)" },
      },
      required: ["name", "testType", "frequency"],
    },
  },
  {
    name: "isolate_edr_host",
    description:
      "Isolate (or release) an endpoint via the configured EDR connector (CrowdStrike Falcon, SentinelOne, Microsoft Defender for Endpoint, or Carbon Black). Requires human approval before it executes.",
    input_schema: {
      type: "object" as const,
      properties: {
        host: { type: "string", description: "Hostname or IP of the endpoint (use this or deviceId)" },
        deviceId: { type: "string", description: "Vendor-specific device/agent/machine ID (use this or host)" },
        action: { type: "string", enum: ["isolate", "unisolate"], description: "isolate to contain the host, unisolate to release it (default isolate)" },
      },
      required: [],
    },
  },
  {
    name: "revoke_iam_sessions",
    description:
      "Revoke a user's active sessions — AISOAR's own session store, plus the configured IAM connector (Azure AD/Entra ID via Graph revokeSignInSessions, or Okta via DELETE /sessions) when the user's email/UPN is supplied. Requires human approval before it executes.",
    input_schema: {
      type: "object" as const,
      properties: {
        user_id: { type: "string", description: "Internal AISOAR user ID" },
        email: { type: "string", description: "User's email/UPN — required to also revoke sessions on a configured Azure AD/Okta connector" },
        session_id: { type: "string", description: "Specific session ID to revoke (omit to revoke all of this user's sessions)" },
        reason: { type: "string", description: "Reason for revocation, e.g. 'compromised_credentials'" },
      },
      required: [],
    },
  },
  {
    name: "send_email_notification",
    description:
      "Send an email notification or report through the tenant's configured SMTP/SendGrid relay, optionally with a CSV attachment. Requires human approval before it executes.",
    input_schema: {
      type: "object" as const,
      properties: {
        to: { type: "string", description: "Recipient email address" },
        subject: { type: "string", description: "Email subject line" },
        body: { type: "string", description: "Plain-text email body (omit for an empty-body notification)" },
        csvContent: { type: "string", description: "Optional CSV report content to attach" },
        csvFilename: { type: "string", description: "Filename for the CSV attachment (default 'report.csv')" },
      },
      required: ["to", "subject"],
    },
  },
  {
    name: "test_dynamic_tool",
    description:
      "Re-run the on-demand dry-run test for one connector-kind dynamic tool (including a custom-API-derived one) against its own saved fixture, to confirm it still works. Requires human approval before it executes because it issues a real HTTP call to the underlying vendor/custom endpoint.",
    input_schema: {
      type: "object" as const,
      properties: {
        dynamicToolId: { type: "string", description: "The dynamic tool's row id, from list_active_dynamic_tools or get_launchpad_dynamic_tools" },
      },
      required: ["dynamicToolId"],
    },
  },
  {
    name: "create_dynamic_tool",
    description:
      "Directly author a new LaunchPad capability (a recipe over existing tools, or a config-driven " +
      "connector request — never generated code) for a capability the platform doesn't have yet, outside " +
      "of accept_workflow_rule's own automatic attempt. Use this when the user asks to (re)try authoring " +
      "a capability by itself, or wants a standalone capability without going through a full workflow-rule " +
      "accept. Reuses an existing equivalent capability automatically instead of authoring a duplicate. " +
      "Requires human approval. IMPORTANT: authoring here does NOT wire the new tool into a specific unit's " +
      "plan — after success, tell the user to re-run accept_workflow_rule for that unit so the platform " +
      "grants and wires the new capability in.",
    input_schema: {
      type: "object" as const,
      properties: {
        capabilityDescription: { type: "string", description: "Plain-language description of the missing capability" },
        unitContext: { type: "string", description: "Optional: what work unit/step needs this" },
        sourceProjectId: { type: "string", description: "Optional: LaunchPad project ID" },
        sourceUnitId: { type: "string", description: "Optional: the work unit ID" },
      },
      required: ["capabilityDescription"],
    },
  },
  {
    name: "create_support_ticket",
    description:
      "Raise a support ticket with ZeroTrusted.ai support on the user's behalf. Use ONLY after genuinely trying to resolve the problem yourself (docs, diagnostics, tools) and after checking search_support_tickets for a duplicate, or when the user explicitly asks for a human/ticket. Draft the subject and description from the conversation: what the user was trying to do, exact error text, page/module, relevant ids, and what was already tried. NEVER include passwords, API keys, tokens or other secrets. Requires user approval. Do not promise a response time.",
    input_schema: {
      type: "object" as const,
      properties: {
        subject: { type: "string", description: "Short summary, 3-200 characters" },
        description: { type: "string", description: "Full details, at least 10 characters: goal, observed vs expected behaviour, error text, steps tried" },
        category: { type: "string", enum: ["issue", "question", "access", "feature_request", "security"], description: "Default 'issue'" },
        priority: { type: "string", enum: ["low", "normal", "high", "urgent"], description: "Default 'normal'. Use 'urgent' only when the user states production impact or an active security incident." },
      },
      required: ["subject", "description"],
    },
  },
  {
    name: "reply_to_support_ticket",
    description:
      "Add a customer reply to one of the user's existing support tickets (e.g. extra details they asked you to send to support). Requires user approval. Not possible on closed tickets.",
    input_schema: {
      type: "object" as const,
      properties: {
        ticketId: { type: "string", description: "Ticket id from search_support_tickets" },
        body: { type: "string", description: "Reply text (no secrets)" },
      },
      required: ["ticketId", "body"],
    },
  },
  // Approval-gated connector writes (connector-tools.ts). Deliberately NOT in SAFE_WRITE_TOOL_NAMES:
  // they stay behind COPILOT_WRITE_TOOLS_ENABLED like every other WRITE tool.
  ...CONNECTOR_WRITE_TOOLS,
];

// ─── Exports ────────────────────────────────────────────────────────────────

export const WRITE_TOOL_NAMES = new Set(WRITE_TOOLS.map((t) => t.name));
export const ALL_TOOLS = [...READ_TOOLS, ...WRITE_TOOLS];

// Global safety switch, off by default: a "read-only, advisory" tool
// (propose_workflow_rule_manual_guide) turned out to share a destructive
// endpoint with a real mutating one and silently overwrote a live, accepted
// LaunchPad Workflow Rule. Until every WRITE tool's blast radius has been
// re-audited, Copilot exposes READ tools only. Set
// COPILOT_WRITE_TOOLS_ENABLED=true to restore write access — combine with
// tool-executor.ts's own guard on executeWriteTool, which enforces this
// server-side even if a stale tool list or pending action slips through.
export const COPILOT_WRITE_TOOLS_ENABLED = process.env.COPILOT_WRITE_TOOLS_ENABLED === "true";

// Carve-out from the switch above: these three are always exposed, even with
// COPILOT_WRITE_TOOLS_ENABLED off, because none of them can reach the failure
// mode that caused the lockdown (a write silently landing on a live, accepted
// plan). All three are test-run/draft scoped — patch_launchpad_unit_plan only
// when called with a testRunId (tool-executor.ts enforces this in addition to
// the tool description), run_workflow_rule_test only ever starts a sandboxed
// test run, and resolve_test_run_destructive_step only records a decision on
// a step within one. apply_test_run_patches_to_production is deliberately
// excluded — it's the one tool that copies a draft plan into production, and
// stays behind the full switch like every other WRITE tool.
//
// Support-first additions: create_support_ticket / reply_to_support_ticket only
// insert a new row (or message) into the caller's OWN customer-scoped support
// records through AISOAR's authenticated /api/support/* routes. They cannot
// modify an existing live configuration, plan or resource, so they cannot reach
// the failure mode behind the lockdown, and both still need explicit user approval.
export const SAFE_WRITE_TOOL_NAMES = new Set([
  "run_workflow_rule_test",
  "patch_launchpad_unit_plan",
  "resolve_test_run_destructive_step",
  "create_support_ticket",
  "reply_to_support_ticket",
]);

export const EXPOSED_TOOLS = COPILOT_WRITE_TOOLS_ENABLED
  ? ALL_TOOLS
  : [...READ_TOOLS, ...WRITE_TOOLS.filter((t) => SAFE_WRITE_TOOL_NAMES.has(t.name))];
export const EXPOSED_WRITE_TOOL_NAMES = COPILOT_WRITE_TOOLS_ENABLED
  ? WRITE_TOOL_NAMES
  : SAFE_WRITE_TOOL_NAMES;

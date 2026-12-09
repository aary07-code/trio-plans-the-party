import { formatINR, formatTime } from "../format";
import { runDevilsAdvocate } from "./devils-advocate";
import { runMastermind } from "./mastermind";
import { runWorkhorse } from "./workhorse";
import type {
  AuditArea,
  AuditReport,
  Correction,
  EventInput,
  OrchestrationResult,
  TrackedIssue,
  VerificationStatus,
  WorkflowStep,
  WorkhorseOutput,
} from "./types";

export const MAX_CORRECTION_ATTEMPTS = 2;

function mergeCorrections(existing: Correction[], incoming: Correction[]): Correction[] {
  const merged = new Map<Correction["type"], Correction>();
  for (const c of [...existing, ...incoming]) {
    const prev = merged.get(c.type);
    if (c.type === "ADD_TASKS" && prev?.type === "ADD_TASKS") {
      merged.set(c.type, { type: "ADD_TASKS", tasks: [...prev.tasks, ...c.tasks] });
    } else {
      merged.set(c.type, c);
    }
  }
  return [...merged.values()];
}

function scheduleSpan(plan: WorkhorseOutput): string {
  const first = plan.schedule[0];
  const last = plan.schedule[plan.schedule.length - 1];
  return first && last ? `${formatTime(first.startMin)} to ${formatTime(last.endMin)}` : "no activities";
}

/**
 * Runs the full collaboration: Mastermind → Workhorse → Devil's Advocate,
 * then up to MAX_CORRECTION_ATTEMPTS correction rounds between the last two.
 * Local mock orchestration — deterministic rules, no AI model is called.
 */
export function runOrchestration(input: EventInput, now: Date): OrchestrationResult {
  const steps: WorkflowStep[] = [];
  const tracked = new Map<string, TrackedIssue>();
  const audits: AuditReport[] = [];

  // --- Mastermind ---
  const brief = runMastermind(input);
  steps.push(
    { agent: "mastermind", taskIndex: 0, round: 0, tone: "info", message: `Analysing ${brief.summary} Budget ${formatINR(input.budget)}.` },
    { agent: "mastermind", taskIndex: 1, round: 0, tone: "info", message: `Broke the event into ${brief.tasks.length} tasks and ${brief.agenda.length} programme segments.` },
    { agent: "mastermind", taskIndex: 2, round: 0, tone: "info", message: `Marked ${brief.priorities.length} tasks as high priority.` },
    { agent: "mastermind", taskIndex: 3, round: 0, tone: "handoff", message: `Assigned owners across ${brief.teams.length} teams. Brief handed to Workhorse.` },
  );

  // --- Workhorse, first draft ---
  let corrections: Correction[] = [];
  let plan = runWorkhorse({ input, brief, corrections, revision: 1 });
  steps.push(
    { agent: "workhorse", taskIndex: 0, round: 0, tone: "info", message: `Drafted the schedule: ${plan.schedule.length} activities, ${scheduleSpan(plan)}.` },
    { agent: "workhorse", taskIndex: 1, round: 0, tone: "info", message: `Allocated ${formatINR(plan.budget.allocated)} across ${plan.budget.lines.length} categories.` },
    { agent: "workhorse", taskIndex: 2, round: 0, tone: "handoff", message: `Built a checklist of ${plan.checklist.length} tasks. Draft v1 sent to Devil's Advocate.` },
  );

  const audit = (round: number): AuditReport => {
    const report = runDevilsAdvocate({ input, plan, round, now });
    audits.push(report);

    const present = new Set(report.issues.map((i) => i.key));
    for (const [key, issue] of tracked) {
      if (issue.status === "open" && !present.has(key)) {
        tracked.set(key, { ...issue, status: "resolved", resolvedInRound: round });
      }
    }
    for (const issue of report.issues) {
      tracked.set(issue.key, {
        ...issue,
        status: issue.correction ? "open" : "advisory",
        foundInRound: tracked.get(issue.key)?.foundInRound ?? round,
        resolvedInRound: null,
      });
    }

    const prefix = round === 0 ? "" : `Re-audit of v${plan.revision}: `;
    const describe = (area: AuditArea, ok: string): Pick<WorkflowStep, "message" | "tone"> => {
      const found = report.issues.filter((i) => i.area === area);
      return found.length === 0
        ? { tone: "success", message: `${prefix}${ok}` }
        : { tone: "warning", message: `${prefix}${found.map((i) => i.title).join(". ")}.` };
    };
    const reservePct = input.budget > 0 ? (plan.budget.remaining / input.budget) * 100 : 0;
    steps.push(
      { agent: "devil", taskIndex: 0, round, ...describe("budget", `Budget adds up: ${formatINR(plan.budget.allocated)} of ${formatINR(input.budget)}, ${reservePct.toFixed(1)}% in reserve.`) },
      { agent: "devil", taskIndex: 1, round, ...describe("schedule", "No schedule conflicts found.") },
      { agent: "devil", taskIndex: 2, round, ...describe("checklist", "Checklist covers every essential task.") },
      { agent: "devil", taskIndex: 3, round, ...describe("risk", "No further risks flagged.") },
    );
    return report;
  };

  // --- Audit and correction loop ---
  let report = audit(0);
  let attempts = 0;
  while (report.corrections.length > 0 && attempts < MAX_CORRECTION_ATTEMPTS) {
    attempts += 1;
    const requested = report.corrections;
    steps.push({
      agent: "devil",
      taskIndex: 4,
      round: attempts - 1,
      tone: "handoff",
      message: `Sent ${requested.length} correction${requested.length === 1 ? "" : "s"} back to Workhorse (attempt ${attempts} of ${MAX_CORRECTION_ATTEMPTS}).`,
    });

    corrections = mergeCorrections(corrections, requested);
    plan = runWorkhorse({ input, brief, corrections, revision: attempts + 1 });

    const types = new Set(requested.map((c) => c.type));
    if (types.has("RESOLVE_OVERLAPS") || types.has("TRIM_SCHEDULE")) {
      steps.push({ agent: "workhorse", taskIndex: 0, round: attempts, tone: "info", message: `Rebuilt the schedule${types.has("TRIM_SCHEDULE") ? " with shorter activities" : " with changeover buffers"}: ${scheduleSpan(plan)}.` });
    }
    if (types.has("REBALANCE_BUDGET")) {
      steps.push({ agent: "workhorse", taskIndex: 1, round: attempts, tone: "info", message: `Rebalanced the budget: ${formatINR(plan.budget.allocated)} allocated, ${formatINR(plan.budget.remaining)} held in reserve.` });
    }
    steps.push({
      agent: "workhorse",
      taskIndex: 2,
      round: attempts,
      tone: "handoff",
      message: `${types.has("ADD_TASKS") ? `Checklist now has ${plan.checklist.length} tasks. ` : ""}Plan v${plan.revision} resubmitted for audit.`,
    });

    report = audit(attempts);
  }

  const issues = [...tracked.values()];
  const open = issues.filter((i) => i.status === "open").length;
  const advisories = issues.filter((i) => i.status === "advisory").length;
  const status: VerificationStatus =
    open > 0 ? "needs_attention" : advisories > 0 ? "verified_with_warnings" : "verified";

  steps.push({
    agent: "devil",
    taskIndex: 4,
    round: attempts,
    tone: open > 0 ? "warning" : "success",
    message:
      open > 0
        ? `Correction limit of ${MAX_CORRECTION_ATTEMPTS} reached. ${open} issue${open === 1 ? "" : "s"} left open for the organiser.`
        : `No corrections needed. Plan v${plan.revision} verified${advisories > 0 ? ` with ${advisories} risk${advisories === 1 ? "" : "s"} for the organiser to review` : ""}.`,
  });

  return { mode: "demo", approved: open === 0, input, brief, plan, audits, issues, steps, correctionAttempts: attempts, status };
}

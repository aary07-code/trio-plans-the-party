import { formatINR, formatTime, toLocalISODate } from "../../format";
import { MAX_CORRECTION_ATTEMPTS } from "../orchestrator";
import type {
  AuditArea,
  AuditReport,
  EventInput,
  MastermindOutput,
  OrchestrationResult,
  PlannedTask,
  TrackedIssue,
  VerificationStatus,
  WorkflowStep,
  WorkhorseOutput,
} from "../types";
import { computePlanFacts, timeline } from "./facts";
import type { AuditAI, AuditRequest, MastermindAI, WorkhorseAI, WorkhorseRequest } from "./schemas";

/** The three real model calls. Each one rejects when its agent fails. */
export interface AgentCallers {
  mastermind(input: EventInput): Promise<MastermindAI>;
  workhorse(request: WorkhorseRequest): Promise<WorkhorseAI>;
  audit(request: AuditRequest): Promise<AuditAI>;
}

/** An agent failure with a message that is safe to show the organiser. */
export class AgentFailure extends Error {}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const slug = (id: string) => id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "issue";

function toBrief(ai: MastermindAI): MastermindOutput {
  const titles = new Map(ai.tasks.map((t) => [t.id, t.title]));
  const tasks: PlannedTask[] = ai.tasks.map((t) => {
    const dependsOn = t.depends_on.flatMap((id) => titles.get(id) ?? []);
    return {
      id: t.id,
      tag: t.id,
      title: t.title,
      description: t.description,
      stage: t.stage,
      priority: t.priority,
      owner: t.owner,
      addedBy: "mastermind",
      ...(dependsOn.length > 0 ? { dependsOn } : {}),
    };
  });
  return {
    summary: ai.summary,
    objectives: ai.objectives,
    assumptions: ai.assumptions,
    priorities: tasks.filter((t) => t.priority === "high").map((t) => t.title),
    teams: ai.teams,
    tasks,
    // The AI Mastermind hands over strategy only; these mock-only fields stay empty.
    agenda: [],
    budgetCategories: [],
  };
}

const STAGE_ORDER = { foundation: 0, logistics: 1, "final-week": 2, "event-day": 3 } as const;
const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

function toPlan(
  input: EventInput,
  brief: MastermindOutput,
  ai: WorkhorseAI,
  revision: number,
  firstDraftIds: ReadonlySet<string> | null,
): WorkhorseOutput {
  const facts = computePlanFacts(input, ai);
  const briefTasks = new Map(brief.tasks.map((t) => [t.id, t]));
  const seen = new Set<string>();
  const checklist: PlannedTask[] = ai.checklist
    .map((t, i) => {
      const id = seen.has(t.id) ? `${t.id}-${i}` : t.id;
      seen.add(id);
      const dependsOn = briefTasks.get(t.id)?.dependsOn;
      return {
        id,
        tag: t.id,
        title: t.title,
        description: t.description,
        stage: t.stage,
        priority: t.priority,
        owner: t.owner,
        // A task that only appears after a rejected audit was added because of it.
        addedBy: briefTasks.has(t.id)
          ? ("mastermind" as const)
          : firstDraftIds && !firstDraftIds.has(t.id)
            ? ("devil" as const)
            : ("workhorse" as const),
        ...(dependsOn ? { dependsOn } : {}),
      };
    })
    .sort(
      (a, b) =>
        STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage] || PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
    );

  return {
    revision,
    applied: [],
    schedule: timeline(ai.schedule).map((item, i) => ({ id: `s-${i + 1}`, ...item })),
    budget: {
      total: input.budget,
      lines: ai.budget.map((l) => {
        const amount = Math.round(l.amount);
        return {
          name: l.category,
          amount,
          percent: Math.round((amount / input.budget) * 1000) / 10,
          perGuest: l.per_guest,
          ...(l.note.trim() ? { note: l.note.trim() } : {}),
        };
      }),
      allocated: facts.allocated,
      remaining: facts.remaining,
    },
    checklist,
    resources: ai.resources,
    changes: ai.changes_made,
  };
}

function span(plan: WorkhorseOutput): string {
  const first = plan.schedule[0];
  const last = plan.schedule[plan.schedule.length - 1];
  return first && last ? `${formatTime(first.startMin)} to ${formatTime(last.endMin)}` : "no activities";
}

/**
 * Runs the real collaboration, one model call at a time:
 * Mastermind → Workhorse → Devil's Advocate, then up to MAX_CORRECTION_ATTEMPTS
 * rounds in which the auditor's own instructions go back to Workhorse.
 * `onStep` fires as each thing actually happens, so the UI log is live.
 * The plan is reported as approved only when the last audit says so.
 */
export async function runAiOrchestration(
  input: EventInput,
  now: Date,
  call: AgentCallers,
  onStep: (step: WorkflowStep) => void,
): Promise<OrchestrationResult> {
  const steps: WorkflowStep[] = [];
  const emit = (step: WorkflowStep) => {
    steps.push(step);
    onStep(step);
  };
  const today = toLocalISODate(now);

  // --- Mastermind ---
  emit({ agent: "mastermind", taskIndex: 0, round: 0, tone: "info", message: `Reading the brief for ${input.eventName} (${input.eventType}, ${formatINR(input.budget)}, ${plural(input.guests, "guest")}).` });
  const briefAi = await call.mastermind(input);
  const brief = toBrief(briefAi);
  const withDeps = brief.tasks.filter((t) => t.dependsOn).length;
  emit({ agent: "mastermind", taskIndex: 1, round: 0, tone: "info", message: `Set ${plural(briefAi.objectives.length, "objective")} and broke the event into ${plural(brief.tasks.length, "task")}.` });
  emit({ agent: "mastermind", taskIndex: 2, round: 0, tone: "info", message: `Marked ${plural(brief.priorities.length, "task")} as high priority; ${withDeps} depend on other tasks.` });
  emit({ agent: "mastermind", taskIndex: 3, round: 0, tone: "handoff", message: `Assigned owners across ${plural(brief.teams.length, "team")}. Brief handed to Workhorse.` });

  // --- Workhorse, first draft ---
  emit({ agent: "workhorse", taskIndex: 0, round: 0, tone: "info", message: "Building the schedule, budget and checklist from Mastermind's brief." });
  let planAi = await call.workhorse({ input, brief: briefAi, correction: null });
  const firstDraftIds = new Set(planAi.checklist.map((t) => t.id));
  let plan = toPlan(input, brief, planAi, 1, null);
  emit({ agent: "workhorse", taskIndex: 0, round: 0, tone: "info", message: `Drafted the schedule: ${plan.schedule.length === 1 ? "1 activity" : `${plan.schedule.length} activities`}, ${span(plan)}.` });
  emit({ agent: "workhorse", taskIndex: 1, round: 0, tone: "info", message: `Allocated ${formatINR(plan.budget.allocated)} across ${`${plan.budget.lines.length} categories`}.` });
  emit({ agent: "workhorse", taskIndex: 2, round: 0, tone: "handoff", message: `Built a checklist of ${plural(plan.checklist.length, "task")} and listed ${plural(planAi.resources.length, "resource")}. Draft v1 sent to Devil's Advocate.` });

  const tracked = new Map<string, TrackedIssue>();
  const audits: AuditReport[] = [];

  const audit = async (round: number): Promise<AuditAI> => {
    emit({ agent: "devil", taskIndex: 0, round, tone: "info", message: `Auditing plan v${plan.revision} against the original brief.` });
    const previousIssues = [...tracked.values()]
      .filter((i) => i.status !== "resolved")
      .map((i) => ({ id: i.key, title: i.title }));
    const ai = await call.audit({ input, brief: briefAi, plan: planAi, round, today, previousIssues });

    const issues = new Map(
      ai.issues.map((i) => [
        slug(i.id),
        {
          key: slug(i.id),
          area: i.area,
          severity: i.severity,
          title: i.title,
          detail: i.detail,
          recommendation: i.recommendation,
          correction: null,
          fixable: i.fixable_by_workhorse,
        },
      ]),
    );
    for (const [key, issue] of tracked) {
      if (issue.status !== "resolved" && !issues.has(key)) {
        tracked.set(key, { ...issue, status: "resolved", resolvedInRound: round });
      }
    }
    for (const { fixable, ...issue } of issues.values()) {
      tracked.set(issue.key, {
        ...issue,
        status: fixable ? "open" : "advisory",
        foundInRound: tracked.get(issue.key)?.foundInRound ?? round,
        resolvedInRound: null,
      });
    }
    audits.push({
      round,
      revision: plan.revision,
      issues: [...issues.values()].map(({ fixable: _fixable, ...issue }) => issue),
      corrections: [],
      approved: ai.approved,
      summary: ai.audit_summary,
      instructions: ai.corrections_required,
    });

    const describe = (area: AuditArea, clear: string): Pick<WorkflowStep, "message" | "tone"> => {
      const found = ai.issues.filter((i) => i.area === area);
      return found.length === 0
        ? { tone: "success", message: clear }
        : { tone: "warning", message: `${found.map((i) => i.title).join(". ")}.` };
    };
    emit({ agent: "devil", taskIndex: 0, round, ...describe("budget", "Raised no budget issues.") });
    emit({ agent: "devil", taskIndex: 1, round, ...describe("schedule", "Raised no schedule issues.") });
    emit({ agent: "devil", taskIndex: 2, round, ...describe("checklist", "Raised no missing tasks.") });
    emit({ agent: "devil", taskIndex: 3, round, ...describe("risk", "Raised no further risks.") });
    return ai;
  };

  // --- Audit and correction loop ---
  let verdict = await audit(0);
  let attempts = 0;
  while (!verdict.approved && attempts < MAX_CORRECTION_ATTEMPTS) {
    attempts += 1;
    // Workhorse gets the auditor's instructions as written. If the auditor
    // rejected without any, its recommendations stand in for them.
    const instructions =
      verdict.corrections_required.length > 0
        ? verdict.corrections_required
        : verdict.issues.length > 0
          ? verdict.issues.map((i) => i.recommendation)
          : [verdict.audit_summary];
    emit({ agent: "devil", taskIndex: 4, round: attempts - 1, tone: "handoff", message: `Rejected plan v${plan.revision}. Sent ${plural(instructions.length, "correction")} back to Workhorse (attempt ${attempts} of ${MAX_CORRECTION_ATTEMPTS}).` });

    emit({ agent: "workhorse", taskIndex: 0, round: attempts, tone: "info", message: `Applying ${plural(instructions.length, "correction")} from Devil's Advocate.` });
    planAi = await call.workhorse({
      input,
      brief: briefAi,
      correction: { previousPlan: planAi, audit: { ...verdict, corrections_required: instructions } },
    });
    plan = toPlan(input, brief, planAi, attempts + 1, firstDraftIds);
    for (const change of planAi.changes_made.slice(0, 4)) {
      emit({ agent: "workhorse", taskIndex: 1, round: attempts, tone: "info", message: change });
    }
    emit({ agent: "workhorse", taskIndex: 2, round: attempts, tone: "handoff", message: `Plan v${plan.revision}: ${formatINR(plan.budget.allocated)} allocated, ${span(plan)}, ${plural(plan.checklist.length, "task")}. Resubmitted for audit.` });

    verdict = await audit(attempts);
  }

  // Arithmetic the code can verify itself. It can only withhold "verified",
  // never grant it: approval always comes from the auditor's own output.
  const facts = computePlanFacts(input, planAi);
  if (verdict.approved && facts.overBy > 0) {
    tracked.set("check-budget", {
      key: "check-budget",
      area: "budget",
      severity: "high",
      title: `Automatic check: budget lines exceed the budget by ${formatINR(facts.overBy)}`,
      detail: `The category amounts add up to ${formatINR(facts.allocated)} against ${formatINR(input.budget)}. This was found by adding the numbers up, not by an agent.`,
      recommendation: "Reduce one or more categories, or raise the budget, before using this plan.",
      correction: null,
      status: "open",
      foundInRound: attempts,
      resolvedInRound: null,
    });
  }
  if (verdict.approved && facts.overlaps.length > 0) {
    tracked.set("check-overlap", {
      key: "check-overlap",
      area: "schedule",
      severity: "high",
      title: `Automatic check: ${plural(facts.overlaps.length, "schedule overlap")}`,
      detail: `${facts.overlaps.slice(0, 3).join("; ")}. This was found by comparing the times, not by an agent.`,
      recommendation: "Move or shorten the overlapping activities before using this plan.",
      correction: null,
      status: "open",
      foundInRound: attempts,
      resolvedInRound: null,
    });
  }

  const issues = [...tracked.values()];
  const checksFailed = tracked.has("check-budget") || tracked.has("check-overlap");
  const unresolved = issues.filter((i) => i.status !== "resolved").length;
  const status: VerificationStatus =
    !verdict.approved || checksFailed ? "needs_attention" : unresolved > 0 ? "verified_with_warnings" : "verified";

  emit({
    agent: "devil",
    taskIndex: 4,
    round: attempts,
    tone: verdict.approved ? "success" : "warning",
    message: verdict.approved
      ? `Approved plan v${plan.revision}${unresolved > 0 ? ` with ${plural(unresolved, "point")} for the organiser to review` : ""}.`
      : `Did not approve plan v${plan.revision}. Correction limit of ${MAX_CORRECTION_ATTEMPTS} reached; the open issues go to the organiser.`,
  });

  return {
    mode: "ai",
    approved: verdict.approved,
    auditSummary: verdict.audit_summary,
    input,
    brief,
    plan,
    audits,
    issues,
    steps,
    correctionAttempts: attempts,
    status,
  };
}

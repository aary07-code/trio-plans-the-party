export const EVENT_TYPES = [
  "College Fest",
  "Workshop",
  "Birthday",
  "Corporate Event",
  "Wedding",
  "Other",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface EventInput {
  eventType: EventType;
  eventName: string;
  /** yyyy-mm-dd */
  date: string;
  /** HH:mm (24h) */
  startTime: string;
  /** INR */
  budget: number;
  guests: number;
  location: string;
  requirements: string;
}

export type AgentId = "mastermind" | "workhorse" | "devil";
export type Priority = "high" | "medium" | "low";
export type Stage = "foundation" | "logistics" | "final-week" | "event-day";

export interface PlannedTask {
  id: string;
  /** What the task covers; the auditor uses it to detect gaps. */
  tag: string;
  title: string;
  description: string;
  stage: Stage;
  priority: Priority;
  owner: string;
  addedBy: AgentId;
  /** Titles of the tasks this one waits on. Set by the AI Mastermind only. */
  dependsOn?: string[];
}

export interface Team {
  name: string;
  responsibility: string;
}

export interface AgendaItem {
  id: string;
  title: string;
  description: string;
  durationMin: number;
  owner: string;
}

export interface BudgetCategoryBrief {
  name: string;
  /** Share of the budget, all weights sum to 1. */
  weight: number;
  /** True for the food line, which scales with headcount. */
  perGuest: boolean;
}

/** Mastermind → Workhorse */
export interface MastermindOutput {
  summary: string;
  /** Set by the AI Mastermind only. */
  objectives?: string[];
  assumptions?: string[];
  priorities: string[];
  teams: Team[];
  tasks: PlannedTask[];
  agenda: AgendaItem[];
  budgetCategories: BudgetCategoryBrief[];
}

export interface ScheduleItem {
  id: string;
  title: string;
  description: string;
  owner: string;
  /** Minutes from midnight on the event day; may be negative or pass 1440. */
  startMin: number;
  endMin: number;
}

export interface BudgetLine {
  name: string;
  amount: number;
  percent: number;
  perGuest: boolean;
  note?: string;
}

export interface ResourceNeed {
  name: string;
  quantity: string;
  purpose: string;
}

export interface BudgetPlan {
  total: number;
  lines: BudgetLine[];
  allocated: number;
  remaining: number;
}

export type Correction =
  | { type: "REBALANCE_BUDGET"; reservePct: number }
  | { type: "RESOLVE_OVERLAPS"; bufferMin: number }
  | { type: "TRIM_SCHEDULE"; latestEndMin: number }
  | { type: "ADD_TASKS"; tasks: PlannedTask[] };

export interface WorkhorseInput {
  input: EventInput;
  brief: MastermindOutput;
  /** Every correction requested so far; an empty list produces the first draft. */
  corrections: Correction[];
  revision: number;
}

/** Workhorse → Devil's Advocate */
export interface WorkhorseOutput {
  revision: number;
  applied: Correction["type"][];
  schedule: ScheduleItem[];
  budget: BudgetPlan;
  checklist: PlannedTask[];
  /** Set by the AI Workhorse only. */
  resources?: ResourceNeed[];
  /** What the AI Workhorse says it changed in this revision. */
  changes?: string[];
}

export type Severity = "critical" | "high" | "medium" | "low";
export type AuditArea = "budget" | "schedule" | "checklist" | "risk";

export interface AuditIssue {
  key: string;
  area: AuditArea;
  severity: Severity;
  title: string;
  detail: string;
  recommendation: string;
  /** Set when Workhorse can fix it; null means the organiser has to decide. */
  correction: Correction | null;
}

export interface DevilsAdvocateInput {
  input: EventInput;
  plan: WorkhorseOutput;
  /** 0 for the first audit, then one per correction attempt. */
  round: number;
  now: Date;
}

/** Devil's Advocate → Workhorse (corrections) or → user (final) */
export interface AuditReport {
  round: number;
  revision: number;
  issues: AuditIssue[];
  corrections: Correction[];
  /** The auditor's own verdict, summary and correction instructions (AI mode). */
  approved?: boolean;
  summary?: string;
  instructions?: string[];
}

export type IssueStatus = "resolved" | "open" | "advisory";

export interface TrackedIssue extends AuditIssue {
  status: IssueStatus;
  foundInRound: number;
  resolvedInRound: number | null;
}

export type StepTone = "info" | "success" | "warning" | "handoff";

export interface WorkflowStep {
  agent: AgentId;
  /** Index into that agent's task list (see AGENTS in meta.ts). */
  taskIndex: number;
  message: string;
  tone: StepTone;
  /** 0 for the first pass, then the correction attempt number. */
  round: number;
}

export type VerificationStatus = "verified" | "verified_with_warnings" | "needs_attention";

/** "ai" = real model calls, "demo" = local rule-based mock. */
export type AgentMode = "ai" | "demo";

export interface OrchestrationResult {
  mode: AgentMode;
  /** True only when the final audit itself approved the plan. */
  approved: boolean;
  /** The auditor's closing summary, in its own words (AI mode). */
  auditSummary?: string;
  input: EventInput;
  brief: MastermindOutput;
  plan: WorkhorseOutput;
  audits: AuditReport[];
  issues: TrackedIssue[];
  steps: WorkflowStep[];
  correctionAttempts: number;
  status: VerificationStatus;
}

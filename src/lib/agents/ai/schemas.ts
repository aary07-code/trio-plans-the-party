import { z } from "zod";
import { EVENT_TYPES } from "../types";

/** Shown in the UI so AI mode names the model it runs on. */
export const AGENT_MODEL_LABEL = "Gemini 4 Hydrogen";

const text = (max: number) => z.string().trim().min(1).max(max);
const stage = z.enum(["foundation", "logistics", "final-week", "event-day"]);
const priority = z.enum(["high", "medium", "low"]);
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const eventInputSchema = z.object({
  eventType: z.enum(EVENT_TYPES),
  eventName: text(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: hhmm,
  budget: z.number().positive().max(1_000_000_000),
  guests: z.number().int().positive().max(100_000),
  location: text(120),
  requirements: z.string().max(500),
});

/** Agent 1 output: strategy only, no schedule or amounts. */
export const mastermindSchema = z.object({
  summary: text(600),
  objectives: z.array(text(400)).min(1).max(8),
  assumptions: z.array(text(400)).max(8),
  teams: z.array(z.object({ name: text(80), responsibility: text(300) })).min(1).max(8),
  tasks: z
    .array(
      z.object({
        id: text(16),
        title: text(160),
        description: text(400),
        stage,
        priority,
        owner: text(80),
        depends_on: z.array(text(16)).max(8),
      }),
    )
    .min(4)
    .max(24),
});
export type MastermindAI = z.infer<typeof mastermindSchema>;

/** Agent 2 output: the executable plan. */
export const workhorseSchema = z.object({
  schedule: z
    .array(
      z.object({
        title: text(160),
        description: text(400),
        owner: text(80),
        start_time: hhmm,
        end_time: hhmm,
        day_offset: z.number().int().min(-1).max(1),
      }),
    )
    .min(2)
    .max(30),
  budget: z
    .array(
      z.object({
        category: text(80),
        amount: z.number().nonnegative().max(1_000_000_000),
        per_guest: z.boolean(),
        note: z.string().max(300),
      }),
    )
    .min(2)
    .max(14),
  checklist: z
    .array(
      z.object({
        id: text(16),
        title: text(160),
        description: text(400),
        stage,
        priority,
        owner: text(80),
      }),
    )
    .min(4)
    .max(40),
  resources: z.array(z.object({ name: text(120), quantity: text(80), purpose: text(300) })).max(20),
  changes_made: z.array(text(400)).max(12),
});
export type WorkhorseAI = z.infer<typeof workhorseSchema>;

/** Agent 3 output: the verdict the UI reports, word for word. */
export const auditSchema = z.object({
  approved: z.boolean(),
  audit_summary: text(800),
  issues: z
    .array(
      z.object({
        id: text(40),
        area: z.enum(["budget", "schedule", "checklist", "risk"]),
        severity: z.enum(["low", "medium", "high"]),
        title: text(160),
        detail: text(600),
        recommendation: text(600),
        fixable_by_workhorse: z.boolean(),
      }),
    )
    .max(20),
  corrections_required: z.array(text(600)).max(12),
});
export type AuditAI = z.infer<typeof auditSchema>;

export const mastermindRequestSchema = z.object({ input: eventInputSchema });

export const workhorseRequestSchema = z.object({
  input: eventInputSchema,
  brief: mastermindSchema,
  /** Null for the first draft; otherwise the rejected plan and the audit that rejected it. */
  correction: z.object({ previousPlan: workhorseSchema, audit: auditSchema }).nullable(),
});
export type WorkhorseRequest = z.infer<typeof workhorseRequestSchema>;

export const auditRequestSchema = z.object({
  input: eventInputSchema,
  brief: mastermindSchema,
  plan: workhorseSchema,
  round: z.number().int().min(0).max(2),
  /** yyyy-mm-dd on the organiser's device, for lead-time checks. */
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  previousIssues: z.array(z.object({ id: text(40), title: text(160) })).max(40),
});
export type AuditRequest = z.infer<typeof auditRequestSchema>;

export type AgentReply<T> = { ok: true; data: T } | { ok: false; error: string };

import { parseTime } from "../format";
import { TEAM } from "./mastermind";
import type {
  BudgetPlan,
  Correction,
  PlannedTask,
  Priority,
  ScheduleItem,
  Stage,
  WorkhorseInput,
  WorkhorseOutput,
} from "./types";

type CorrectionOf<T extends Correction["type"]> = Extract<Correction, { type: T }>;

function find<T extends Correction["type"]>(
  corrections: Correction[],
  type: T,
): CorrectionOf<T> | undefined {
  return corrections.find((c): c is CorrectionOf<T> => c.type === type);
}

const round5 = (n: number) => Math.round(n / 5) * 5;

function buildSchedule({ input, brief, corrections }: WorkhorseInput): ScheduleItem[] {
  const start = parseTime(input.startTime);
  const resolve = find(corrections, "RESOLVE_OVERLAPS");
  const trim = find(corrections, "TRIM_SCHEDULE");

  const items: ScheduleItem[] = [
    {
      id: "setup",
      title: "Venue setup & tech check",
      description: "Layout, signage, sound, lights and screens tested before doors open.",
      owner: TEAM.venue,
      startMin: start - 90,
      endMin: start - 15,
    },
  ];

  if (!resolve && !trim) {
    // First draft: start times are snapped to half-hour slots for a tidy
    // looking timeline, which lets activities run into each other.
    let elapsed = 0;
    for (const a of brief.agenda) {
      const s = start + Math.floor(elapsed / 30) * 30;
      items.push({ ...a, startMin: s, endMin: s + a.durationMin });
      elapsed += a.durationMin;
    }
    return items;
  }

  // Corrected: pack activities one after another with a changeover buffer.
  const buffer = trim ? 5 : (resolve?.bufferMin ?? 10);
  let factor = 1;
  if (trim) {
    const total = brief.agenda.reduce((sum, a) => sum + a.durationMin, 0);
    const available = trim.latestEndMin - start - buffer * (brief.agenda.length - 1);
    factor = Math.min(1, Math.max(0.7, available / total));
  }
  let cursor = start;
  for (const a of brief.agenda) {
    const duration = Math.max(10, factor < 1 ? Math.floor((a.durationMin * factor) / 5) * 5 : a.durationMin);
    items.push({ ...a, startMin: cursor, endMin: cursor + duration });
    cursor = round5(cursor + duration + buffer);
  }
  return items;
}

const QUOTE_STEP = 500;

function buildBudget({ input, brief, corrections }: WorkhorseInput): BudgetPlan {
  const total = input.budget;
  const rebalance = find(corrections, "REBALANCE_BUDGET");
  const target = rebalance ? Math.floor(total * (1 - rebalance.reservePct / 100)) : total;

  const lines = brief.budgetCategories.map((c) => {
    const amount = rebalance
      ? // Corrected: round down so the lines can never add up past the target.
        Math.floor(target * c.weight)
      : // First draft: round each line up to a clean quote figure.
        Math.ceil(Math.round(total * c.weight) / QUOTE_STEP) * QUOTE_STEP;
    return {
      name: c.name,
      amount,
      percent: total > 0 ? Math.round((amount / total) * 1000) / 10 : 0,
      perGuest: c.perGuest,
    };
  });

  const allocated = lines.reduce((sum, l) => sum + l.amount, 0);
  return { total, lines, allocated, remaining: total - allocated };
}

const STAGE_ORDER: Record<Stage, number> = {
  foundation: 0,
  logistics: 1,
  "final-week": 2,
  "event-day": 3,
};
const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function buildChecklist({ brief, corrections }: WorkhorseInput): PlannedTask[] {
  const extra = find(corrections, "ADD_TASKS")?.tasks ?? [];
  return [...brief.tasks, ...extra].sort(
    (a, b) =>
      STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage] ||
      PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
  );
}

/**
 * Agent 2 — WORKHORSE (mock).
 * Turns Mastermind's brief into a schedule, budget and checklist, and applies
 * every correction the Devil's Advocate has requested so far.
 * Rule-based demo logic: no AI model is called.
 */
export function runWorkhorse(args: WorkhorseInput): WorkhorseOutput {
  return {
    revision: args.revision,
    applied: args.corrections.map((c) => c.type),
    schedule: buildSchedule(args),
    budget: buildBudget(args),
    checklist: buildChecklist(args),
  };
}

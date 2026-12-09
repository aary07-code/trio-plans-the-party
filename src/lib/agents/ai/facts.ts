import { formatTime, parseTime } from "../../format";
import type { EventInput } from "../types";
import type { WorkhorseAI } from "./schemas";

export interface TimedActivity {
  title: string;
  description: string;
  owner: string;
  startMin: number;
  endMin: number;
}

/** Converts the model's clock times to minutes from midnight on the event day, sorted by start. */
export function timeline(schedule: WorkhorseAI["schedule"]): TimedActivity[] {
  return schedule
    .map((s) => {
      const startMin = parseTime(s.start_time) + s.day_offset * 1440;
      let endMin = parseTime(s.end_time) + s.day_offset * 1440;
      if (endMin < startMin) endMin += 1440;
      return { title: s.title, description: s.description, owner: s.owner, startMin, endMin };
    })
    .sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);
}

export interface PlanFacts {
  allocated: number;
  remaining: number;
  /** Amount by which the lines exceed the budget, 0 when within it. */
  overBy: number;
  overlaps: string[];
}

/** Arithmetic recomputed by code, never taken from a model. */
export function computePlanFacts(input: EventInput, plan: WorkhorseAI): PlanFacts {
  const allocated = plan.budget.reduce((sum, l) => sum + Math.round(l.amount), 0);
  const items = timeline(plan.schedule);
  const overlaps: string[] = [];
  items.forEach((item, i) => {
    const next = items[i + 1];
    if (next && next.startMin < item.endMin) {
      overlaps.push(
        `"${next.title}" starts at ${formatTime(next.startMin)}, before "${item.title}" ends at ${formatTime(item.endMin)}`,
      );
    }
  });
  return {
    allocated,
    remaining: input.budget - allocated,
    overBy: Math.max(0, allocated - input.budget),
    overlaps,
  };
}

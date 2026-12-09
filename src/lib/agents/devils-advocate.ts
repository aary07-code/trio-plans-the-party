import { formatINR, formatTime } from "../format";
import { TEAM } from "./mastermind";
import type {
  AuditIssue,
  AuditReport,
  Correction,
  DevilsAdvocateInput,
  PlannedTask,
} from "./types";

export const MIN_RESERVE_PCT = 5;
export const TARGET_RESERVE_PCT = 8;
export const LATEST_END_MIN = 23 * 60;
const MIN_FOOD_PER_GUEST = 200;

function requiredTasks({ input }: DevilsAdvocateInput): PlannedTask[] {
  const required: PlannedTask[] = [
    {
      id: "d-backup",
      tag: "backup",
      title: "Prepare a backup plan for power, AV and vendor no-shows",
      description: "Standby generator or power bank, spare mic and a second contact for each vendor.",
      stage: "logistics",
      priority: "medium",
      owner: TEAM.venue,
      addedBy: "devil",
    },
    {
      id: "d-reconfirm",
      tag: "reconfirm",
      title: "Reconfirm every vendor 48 hours before",
      description: "Call each vendor to confirm arrival time, quantities and the on-site contact.",
      stage: "final-week",
      priority: "high",
      owner: TEAM.core,
      addedBy: "devil",
    },
  ];
  if (input.guests >= 50) {
    required.push({
      id: "d-safety",
      tag: "safety",
      title: "Arrange first aid and mark emergency exits",
      description: `With ${input.guests.toLocaleString("en-IN")} guests, keep a first-aid kit, a named responder and clear exit routes.`,
      stage: "final-week",
      priority: "high",
      owner: TEAM.venue,
      addedBy: "devil",
    });
  }
  if (input.guests >= 200 || input.eventType === "College Fest" || input.eventType === "Wedding") {
    required.push({
      id: "d-permits",
      tag: "permits",
      title: "Obtain permissions for sound, crowd and venue use",
      description: "Check what the venue, campus or local authority requires and apply early.",
      stage: "foundation",
      priority: "high",
      owner: TEAM.core,
      addedBy: "devil",
    });
  }
  return required;
}

/**
 * Agent 3 — DEVIL'S ADVOCATE (mock).
 * Recomputes the numbers, looks for clashes and gaps, and returns typed
 * corrections for Workhorse. Issues only the organiser can settle come back
 * without a correction.
 * Rule-based demo logic: no AI model is called.
 */
export function runDevilsAdvocate(args: DevilsAdvocateInput): AuditReport {
  const { input, plan, round, now } = args;
  const issues: AuditIssue[] = [];

  // 1. Budget calculations — recomputed from the lines, never trusted.
  const allocated = plan.budget.lines.reduce((sum, l) => sum + l.amount, 0);
  const reserve = input.budget - allocated;
  const reservePct = input.budget > 0 ? (reserve / input.budget) * 100 : 0;
  const rebalance: Correction = { type: "REBALANCE_BUDGET", reservePct: TARGET_RESERVE_PCT };
  if (allocated > input.budget) {
    issues.push({
      key: "budget-over",
      area: "budget",
      severity: "critical",
      title: `Budget over-allocated by ${formatINR(allocated - input.budget)}`,
      detail: `Category amounts add up to ${formatINR(allocated)} against a budget of ${formatINR(input.budget)}. Rounding each line up pushed the total past the limit.`,
      recommendation: `Scale every category down so the total stays within budget and keeps a ${TARGET_RESERVE_PCT}% reserve.`,
      correction: rebalance,
    });
  } else if (reservePct < MIN_RESERVE_PCT) {
    issues.push({
      key: "budget-reserve",
      area: "budget",
      severity: "high",
      title: "No contingency reserve",
      detail: `Only ${formatINR(reserve)} (${reservePct.toFixed(1)}%) is left unallocated. Any price change would break the budget.`,
      recommendation: `Hold back ${TARGET_RESERVE_PCT}% of the budget as a contingency reserve.`,
      correction: rebalance,
    });
  }

  // 2. Schedule conflicts.
  const sorted = [...plan.schedule].sort((a, b) => a.startMin - b.startMin);
  const overlaps: string[] = [];
  sorted.forEach((item, i) => {
    const next = sorted[i + 1];
    if (next && next.startMin < item.endMin) {
      overlaps.push(`"${next.title}" starts ${item.endMin - next.startMin} min before "${item.title}" ends`);
    }
  });
  if (overlaps.length > 0) {
    issues.push({
      key: "schedule-overlap",
      area: "schedule",
      severity: "high",
      title: `${overlaps.length} schedule overlap${overlaps.length === 1 ? "" : "s"}`,
      detail: `${overlaps.slice(0, 2).join("; ")}${overlaps.length > 2 ? `; and ${overlaps.length - 2} more` : ""}.`,
      recommendation: "Run activities one after another with a 10-minute changeover between them.",
      correction: { type: "RESOLVE_OVERLAPS", bufferMin: 10 },
    });
  }
  const last = sorted[sorted.length - 1];
  if (last && last.endMin > LATEST_END_MIN) {
    const alreadyTrimmed = plan.applied.includes("TRIM_SCHEDULE");
    issues.push({
      key: "schedule-late",
      area: "schedule",
      severity: "medium",
      title: `Programme ends at ${formatTime(last.endMin)}`,
      detail: `That is past ${formatTime(LATEST_END_MIN)}, when many venues and local sound rules require events to stop.`,
      recommendation: alreadyTrimmed
        ? "The schedule is already compressed. Start earlier or get written late-hours approval from the venue."
        : `Shorten activities and changeovers to finish by ${formatTime(LATEST_END_MIN)}.`,
      correction: alreadyTrimmed ? null : { type: "TRIM_SCHEDULE", latestEndMin: LATEST_END_MIN },
    });
  }

  // 3. Missing tasks.
  const covered = new Set(plan.checklist.map((t) => t.tag));
  const missing = requiredTasks(args).filter((t) => !covered.has(t.tag));
  if (missing.length > 0) {
    issues.push({
      key: "checklist-missing",
      area: "checklist",
      severity: "high",
      title: `${missing.length} essential task${missing.length === 1 ? "" : "s"} missing`,
      detail: `Not covered by the checklist: ${missing.map((t) => t.title).join("; ")}.`,
      recommendation: "Add these tasks to the checklist with an owner and a stage.",
      correction: { type: "ADD_TASKS", tasks: missing },
    });
  }

  // 4. Risks only the organiser can settle.
  const food = plan.budget.lines.find((l) => l.perGuest);
  if (food && input.guests > 0) {
    const perGuest = Math.floor(food.amount / input.guests);
    if (perGuest < MIN_FOOD_PER_GUEST) {
      issues.push({
        key: "risk-food",
        area: "risk",
        severity: perGuest < MIN_FOOD_PER_GUEST / 2 ? "high" : "medium",
        title: `Food budget is about ${formatINR(perGuest)} per guest`,
        detail: `${food.name} gets ${formatINR(food.amount)} for ${input.guests.toLocaleString("en-IN")} guests, which is tight for a full meal.`,
        recommendation: "Switch to snacks or a limited menu, find a food sponsor, or reduce the guest count.",
        correction: null,
      });
    }
  }
  const eventDay = new Date(`${input.date}T00:00:00`);
  const days = Math.ceil((eventDay.getTime() - now.getTime()) / 86_400_000);
  if (days < 21) {
    issues.push({
      key: "risk-lead-time",
      area: "risk",
      severity: days < 7 ? "high" : "medium",
      title: `Only ${days} day${days === 1 ? "" : "s"} until the event`,
      detail: "Venue, catering and vendor bookings usually need a few weeks of notice.",
      recommendation: "Start the Foundation tasks today and take whichever vendors can confirm in writing.",
      correction: null,
    });
  }
  if (/outdoor|open[- ]air|lawn|garden|ground|terrace|rooftop|beach/i.test(`${input.location} ${input.requirements}`)) {
    issues.push({
      key: "risk-weather",
      area: "risk",
      severity: "medium",
      title: "Outdoor venue is exposed to weather",
      detail: "Rain, heat or wind can stop an open-air event or damage equipment.",
      recommendation: "Reserve a covered fallback space or tenting, and decide the switch-over deadline in advance.",
      correction: null,
    });
  }
  if (input.guests >= 500) {
    issues.push({
      key: "risk-crowd",
      area: "risk",
      severity: "medium",
      title: "Large crowd needs entry and exit planning",
      detail: `${input.guests.toLocaleString("en-IN")} guests arriving together can create queues and unsafe crowding.`,
      recommendation: "Use several entry lanes, staggered arrival times and stewards at every exit.",
      correction: null,
    });
  }

  const corrections = issues.flatMap((i) => (i.correction ? [i.correction] : []));
  // Both budget findings ask for the same fix; send it once.
  const unique = corrections.filter((c, i) => corrections.findIndex((o) => o.type === c.type) === i);

  return { round, revision: plan.revision, issues, corrections: unique };
}

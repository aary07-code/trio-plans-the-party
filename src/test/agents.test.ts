import { describe, expect, it } from "vitest";
import { MAX_CORRECTION_ATTEMPTS, runOrchestration } from "@/lib/agents/orchestrator";
import { EVENT_TYPES, type EventInput } from "@/lib/agents/types";
import { EMPTY_EVENT_FORM, validateEventForm, type EventFormValues } from "@/lib/event-form";

const NOW = new Date("2026-12-09T10:00:00");

const base: EventInput = {
  eventType: "College Fest",
  eventName: "Synapse 2027",
  date: "2027-02-14",
  startTime: "10:00",
  budget: 480_000,
  guests: 600,
  location: "Main Auditorium",
  requirements: "",
};

const valid: EventFormValues = {
  ...EMPTY_EVENT_FORM,
  eventType: "Workshop",
  eventName: "Intro to Agents",
  date: "2026-12-20",
  startTime: "10:00",
  budget: "50000",
  guests: "40",
  location: "Lab 2",
};

describe("budget", () => {
  it("never allocates more than the budget", () => {
    for (const eventType of EVENT_TYPES) {
      for (const budget of [1, 7, 999, 50_000, 123_457, 480_000, 5_000_000]) {
        const { plan } = runOrchestration({ ...base, eventType, budget }, NOW);
        const sum = plan.budget.lines.reduce((s, l) => s + l.amount, 0);
        expect(sum).toBe(plan.budget.allocated);
        expect(plan.budget.allocated).toBeLessThanOrEqual(budget);
        expect(plan.budget.remaining).toBe(budget - plan.budget.allocated);
      }
    }
  });

  it("catches an over-allocated first draft and fixes it", () => {
    const result = runOrchestration(base, NOW);
    expect(result.audits[0]?.issues.some((i) => i.key === "budget-over")).toBe(true);
    expect(result.issues.find((i) => i.key === "budget-over")?.status).toBe("resolved");
  });
});

describe("correction loop", () => {
  it("allows at most two correction attempts", () => {
    for (const startTime of ["06:00", "10:00", "17:30", "19:00", "22:30", "23:45"]) {
      for (const eventType of EVENT_TYPES) {
        const result = runOrchestration({ ...base, eventType, startTime }, NOW);
        expect(result.correctionAttempts).toBeLessThanOrEqual(MAX_CORRECTION_ATTEMPTS);
        expect(result.audits).toHaveLength(result.correctionAttempts + 1);
      }
    }
  });

  it("leaves no overlapping activities in the final schedule", () => {
    const { plan } = runOrchestration(base, NOW);
    plan.schedule.forEach((item, i) => {
      const next = plan.schedule[i + 1];
      if (next) expect(next.startMin).toBeGreaterThanOrEqual(item.endMin);
    });
  });
});

describe("event form validation", () => {
  it("accepts a complete future event", () => {
    expect(validateEventForm(valid, NOW).ok).toBe(true);
  });

  it("requires every field except additional requirements", () => {
    const result = validateEventForm(EMPTY_EVENT_FORM, NOW);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(
        ["budget", "date", "eventName", "eventType", "guests", "location", "startTime"].sort(),
      );
    }
  });

  it("rejects a budget that is not greater than zero", () => {
    const result = validateEventForm({ ...valid, budget: "0" }, NOW);
    expect(result.ok ? null : result.errors.budget).toBe("Budget must be greater than zero");
  });

  it("rejects a guest count that is not greater than zero", () => {
    const result = validateEventForm({ ...valid, guests: "0" }, NOW);
    expect(result.ok ? null : result.errors.guests).toBe("Guest count must be greater than zero");
  });

  it("rejects today and past dates", () => {
    for (const date of ["2026-12-09", "2026-12-01"]) {
      const result = validateEventForm({ ...valid, date }, NOW);
      expect(result.ok ? null : result.errors.date).toBe("Event date must be in the future");
    }
    expect(validateEventForm({ ...valid, date: "2026-12-10" }, NOW).ok).toBe(true);
  });
});

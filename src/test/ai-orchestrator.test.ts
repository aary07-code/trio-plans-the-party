import { describe, expect, it, vi } from "vitest";
import { runAiOrchestration, type AgentCallers } from "@/lib/agents/ai/orchestrator";
import type { AuditAI, MastermindAI, WorkhorseAI } from "@/lib/agents/ai/schemas";
import type { EventInput } from "@/lib/agents/types";

const NOW = new Date("2026-12-09T10:00:00");

const input: EventInput = {
  eventType: "Workshop",
  eventName: "Intro to Agents",
  date: "2027-01-20",
  startTime: "10:00",
  budget: 50_000,
  guests: 40,
  location: "Lab 2",
  requirements: "",
};

const task = (id: string) => ({
  id,
  title: `Task ${id}`,
  description: "Do it.",
  stage: "logistics" as const,
  priority: "high" as const,
  owner: "Core",
});

const brief: MastermindAI = {
  summary: "A one-day workshop.",
  objectives: ["Teach the basics"],
  assumptions: [],
  teams: [{ name: "Core", responsibility: "Everything" }],
  tasks: ["t1", "t2", "t3", "t4"].map((id) => ({ ...task(id), depends_on: id === "t2" ? ["t1"] : [] })),
};

const plan = (amounts: number[], extra: string[] = []): WorkhorseAI => ({
  schedule: [
    { title: "Setup", description: "Set up.", owner: "Core", start_time: "09:00", end_time: "10:00", day_offset: 0 },
    { title: "Session", description: "Teach.", owner: "Core", start_time: "10:00", end_time: "12:00", day_offset: 0 },
  ],
  budget: amounts.map((amount, i) => ({ category: `Line ${i + 1}`, amount, per_guest: i === 0, note: "" })),
  checklist: ["t1", "t2", "t3", "t4", ...extra].map(task),
  resources: [],
  changes_made: [],
});

const reject: AuditAI = {
  approved: false,
  audit_summary: "Over budget.",
  issues: [
    {
      id: "budget-over",
      area: "budget",
      severity: "high",
      title: "Over budget",
      detail: "Lines exceed the budget.",
      recommendation: "Cut the venue line.",
      fixable_by_workhorse: true,
    },
  ],
  corrections_required: ["Cut the venue line to 20000."],
};

const approve: AuditAI = { approved: true, audit_summary: "All good.", issues: [], corrections_required: [] };

function callers(audits: AuditAI[], plans: WorkhorseAI[]): AgentCallers {
  const audit = vi.fn<AgentCallers["audit"]>();
  audits.forEach((a) => audit.mockResolvedValueOnce(a));
  const workhorse = vi.fn<AgentCallers["workhorse"]>();
  plans.forEach((p) => workhorse.mockResolvedValueOnce(p));
  return { mastermind: vi.fn<AgentCallers["mastermind"]>().mockResolvedValue(brief), workhorse, audit };
}

describe("AI collaboration", () => {
  it("stops after two correction attempts and never reports a rejected plan as approved", async () => {
    const over = plan([40_000, 30_000]);
    const call = callers([reject, reject, reject], [over, over, over]);
    const result = await runAiOrchestration(input, NOW, call, () => {});

    expect(call.workhorse).toHaveBeenCalledTimes(3);
    expect(call.audit).toHaveBeenCalledTimes(3);
    expect(result.correctionAttempts).toBe(2);
    expect(result.approved).toBe(false);
    expect(result.status).toBe("needs_attention");
    expect(result.steps.at(-1)?.message).toMatch(/^Did not approve/);
  });

  it("sends the auditor's own correction instructions back to Workhorse", async () => {
    const call = callers([reject, approve], [plan([40_000, 30_000]), plan([25_000, 20_000], ["w1"])]);
    const result = await runAiOrchestration(input, NOW, call, () => {});

    const second = vi.mocked(call.workhorse).mock.calls[1]?.[0];
    expect(second?.correction?.audit.corrections_required).toEqual(["Cut the venue line to 20000."]);
    expect(second?.correction?.previousPlan.budget.map((l) => l.amount)).toEqual([40_000, 30_000]);
    expect(result.correctionAttempts).toBe(1);
    expect(result.approved).toBe(true);
    expect(result.status).toBe("verified");
    expect(result.issues.find((i) => i.key === "budget-over")?.status).toBe("resolved");
    expect(result.plan.checklist.find((t) => t.id === "w1")?.addedBy).toBe("devil");
  });

  it("makes no correction call when the first audit approves", async () => {
    const call = callers([approve], [plan([25_000, 20_000])]);
    const result = await runAiOrchestration(input, NOW, call, () => {});

    expect(call.workhorse).toHaveBeenCalledTimes(1);
    expect(result.correctionAttempts).toBe(0);
    expect(result.plan.budget.allocated).toBe(45_000);
    expect(result.plan.budget.remaining).toBe(5_000);
    expect(result.status).toBe("verified");
  });

  it("does not show an approved plan as verified when its budget lines exceed the budget", async () => {
    const call = callers([approve], [plan([40_000, 30_000])]);
    const result = await runAiOrchestration(input, NOW, call, () => {});

    expect(result.approved).toBe(true);
    expect(result.status).toBe("needs_attention");
    expect(result.issues.some((i) => i.key === "check-budget" && i.status === "open")).toBe(true);
  });

  it("runs the agents one at a time, in order", async () => {
    const order: string[] = [];
    let running = 0;
    const tracked = <A, R>(name: string, value: R) => async (_: A): Promise<R> => {
      expect(running).toBe(0);
      running += 1;
      order.push(name);
      await Promise.resolve();
      running -= 1;
      return value;
    };
    await runAiOrchestration(
      input,
      NOW,
      { mastermind: tracked("mastermind", brief), workhorse: tracked("workhorse", plan([25_000, 20_000])), audit: tracked("audit", approve) },
      () => {},
    );
    expect(order).toEqual(["mastermind", "workhorse", "audit"]);
  });

  it("stops the run when an agent fails", async () => {
    const call = callers([], []);
    vi.mocked(call.workhorse).mockRejectedValueOnce(new Error("Workhorse could not reach the AI model."));
    await expect(runAiOrchestration(input, NOW, call, () => {})).rejects.toThrow("Workhorse could not reach");
    expect(call.audit).not.toHaveBeenCalled();
  });
});

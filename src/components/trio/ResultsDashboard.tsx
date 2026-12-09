import * as Tabs from "@radix-ui/react-tabs";
import {
  CalendarClock,
  CalendarDays,
  FileJson2,
  Clock,
  ListChecks,
  MapPin,
  PieChart,
  Plus,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import type { OrchestrationResult } from "@/lib/agents/types";
import { formatDate, formatINR, formatTime, parseTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ModeNotice } from "./Brand";
import { AgentOutputsTab } from "./results/AgentOutputsTab";
import { BudgetTab } from "./results/BudgetTab";
import { ChecklistTab } from "./results/ChecklistTab";
import { RiskTab, VERIFICATION } from "./results/RiskTab";
import { ScheduleTab } from "./results/ScheduleTab";

const TABS = [
  { id: "schedule", label: "Event Schedule", Icon: CalendarClock },
  { id: "budget", label: "Budget Breakdown", Icon: PieChart },
  { id: "checklist", label: "Task Checklist", Icon: ListChecks },
  { id: "risk", label: "Risk Analysis", Icon: ShieldCheck },
  { id: "outputs", label: "Agent Outputs", Icon: FileJson2 },
] as const;

interface ResultsDashboardProps {
  result: OrchestrationResult;
  onNewEvent: () => void;
}

export function ResultsDashboard({ result, onNewEvent }: ResultsDashboardProps) {
  const { input, plan } = result;
  const [completed, setCompleted] = useState<ReadonlySet<string>>(new Set());
  const v = VERIFICATION[result.status];
  // The demo agents have no extra output beyond the four plan tabs.
  const tabs = result.mode === "ai" ? TABS : TABS.filter((t) => t.id !== "outputs");
  const attention = result.issues.filter((i) => i.status !== "resolved").length;

  const toggle = (id: string) =>
    setCompleted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const facts = [
    { Icon: CalendarDays, text: formatDate(input.date) },
    { Icon: Clock, text: formatTime(parseTime(input.startTime)) },
    { Icon: MapPin, text: input.location },
    { Icon: Users, text: `${input.guests.toLocaleString("en-IN")} guests` },
    { Icon: Wallet, text: formatINR(input.budget) },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
      <p className="font-mono text-xs tracking-widest text-cyan uppercase">Step 3 of 3 · Final plan</p>
      <div className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">
              {input.eventType}
            </span>
            <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", v.className)}>
              <v.Icon className="size-3.5" aria-hidden="true" />
              {v.label}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight break-words sm:text-4xl">{input.eventName}</h1>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {facts.map((f) => (
              <li key={f.text} className="flex min-w-0 items-center gap-1.5">
                <f.Icon className="size-4 shrink-0 text-violet" aria-hidden="true" />
                <span className="truncate">{f.text}</span>
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={onNewEvent}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-border px-5 text-sm font-medium transition-colors hover:border-violet/50 hover:bg-violet/10"
        >
          <Plus className="size-4" aria-hidden="true" />
          New Event
        </button>
      </div>

      <ModeNotice mode={result.mode} className="mt-6" />

      <Tabs.Root defaultValue="schedule" className="mt-6">
        <Tabs.List
          aria-label="Plan sections"
          className={cn(
            "glass grid grid-cols-2 gap-1 rounded-2xl p-1.5",
            tabs.length === 5 ? "sm:grid-cols-3 lg:grid-cols-5" : "sm:grid-cols-4",
          )}
        >
          {tabs.map((tab) => (
            <Tabs.Trigger
              key={tab.id}
              value={tab.id}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-2 text-sm font-medium text-muted-foreground outline-hidden transition-all hover:text-foreground focus-visible:ring-3 focus-visible:ring-violet/40 data-[state=active]:bg-violet/15 data-[state=active]:text-foreground data-[state=active]:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--violet)_45%,transparent)]"
            >
              <tab.Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
              {tab.id === "risk" && attention > 0 && (
                <span className="rounded-full bg-amber/15 px-1.5 text-[11px] text-amber tabular-nums">
                  {attention}
                </span>
              )}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="schedule" className="animate-rise mt-6 outline-hidden">
          <ScheduleTab schedule={plan.schedule} />
        </Tabs.Content>
        <Tabs.Content value="budget" className="animate-rise mt-6 outline-hidden">
          <BudgetTab budget={plan.budget} />
        </Tabs.Content>
        <Tabs.Content value="checklist" className="animate-rise mt-6 outline-hidden">
          <ChecklistTab tasks={plan.checklist} completed={completed} onToggle={toggle} />
        </Tabs.Content>
        <Tabs.Content value="risk" className="animate-rise mt-6 outline-hidden">
          <RiskTab result={result} />
        </Tabs.Content>
        <Tabs.Content value="outputs" className="animate-rise mt-6 outline-hidden">
          <AgentOutputsTab result={result} />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}

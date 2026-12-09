import { ArrowRight, ClipboardList, Repeat2, ShieldCheck, Sparkles } from "lucide-react";
import { AGENTS } from "@/lib/agents/meta";
import { cn } from "@/lib/utils";
import { ModeNotice } from "./Brand";

const FLOW = [
  { Icon: ClipboardList, title: "You describe the event", text: "Type, date, budget, guests and location." },
  { Icon: Sparkles, title: "Mastermind plans", text: "Tasks, priorities and owners." },
  { Icon: ArrowRight, title: "Workhorse executes", text: "Schedule, budget and checklist." },
  { Icon: Repeat2, title: "Devil's Advocate audits", text: "Issues go back for correction, up to twice." },
  { Icon: ShieldCheck, title: "Verified plan", text: "Four tabs with the final result." },
];

export function Landing({ onStart }: { onStart: () => void }) {
  return (
    <div>
      <section className="mx-auto max-w-6xl px-5 pt-14 pb-16 text-center sm:pt-24 sm:pb-24">
        <p className="animate-rise mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-3.5 py-1.5 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-cyan" />
          AI Event Planner · PromptWars × Syntax Squad
        </p>
        <h1 className="animate-rise mx-auto mt-7 max-w-5xl text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl">
          Plan Smarter. Execute Better.{" "}
          <span className="text-gradient block pb-1">Leave Nothing to Chance.</span>
        </h1>
        <p className="animate-rise mx-auto mt-6 max-w-xl text-lg text-muted-foreground sm:text-xl">
          Three AI agents. One flawless event plan.
        </p>
        <div className="animate-rise mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onStart}
            className="btn-primary inline-flex h-12 items-center gap-2 rounded-full px-7 text-base font-medium"
          >
            Plan My Event
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
          <a
            href="#agents"
            className="inline-flex h-12 items-center rounded-full border border-border px-6 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
          >
            Meet the agents
          </a>
        </div>

        <div className="glass mx-auto mt-14 flex max-w-3xl flex-col items-stretch gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5">
          {AGENTS.map((agent, i) => (
            <div key={agent.id} className="contents">
              <div
                className={cn(
                  "flex flex-1 items-center gap-3 rounded-xl border bg-surface/60 px-4 py-3 text-left",
                  agent.border,
                )}
              >
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", agent.tint)}>
                  <agent.Icon className={cn("size-4.5", agent.text)} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{agent.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{agent.role}</span>
                </span>
              </div>
              {i < AGENTS.length - 1 &&
                (i === 0 ? (
                  <ArrowRight className="mx-auto size-4 shrink-0 rotate-90 text-muted-foreground sm:rotate-0" aria-hidden="true" />
                ) : (
                  <Repeat2 className="mx-auto size-4 shrink-0 rotate-90 text-muted-foreground sm:rotate-0" aria-hidden="true" />
                ))}
            </div>
          ))}
        </div>
      </section>

      <section id="agents" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-20">
        <div className="max-w-2xl">
          <p className="font-mono text-xs tracking-widest text-cyan uppercase">The trio</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Three roles that check each other
          </h2>
          <p className="mt-3 text-muted-foreground">
            One plans, one builds, one tries to break it. The plan you get has already survived an
            audit.
          </p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {AGENTS.map((agent, i) => (
            <article
              key={agent.id}
              className={cn(
                "glass group relative overflow-hidden rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-1",
              )}
            >
              <div className={cn("absolute inset-x-0 top-0 h-px", agent.dot)} />
              <div className={cn("absolute -top-16 -right-16 size-40 rounded-full opacity-40 blur-3xl transition-opacity group-hover:opacity-70", agent.tint)} />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <span className={cn("grid size-12 place-items-center rounded-xl border", agent.tint, agent.border)}>
                    <agent.Icon className={cn("size-6", agent.text)} aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">Agent 0{i + 1}</span>
                </div>
                <h3 className={cn("mt-6 text-sm font-semibold tracking-[0.16em] uppercase", agent.text)}>
                  {agent.name}
                </h3>
                <p className="mt-2 text-base leading-relaxed">{agent.description}</p>
                <ul className="mt-5 space-y-2 border-t border-border pt-5 text-sm text-muted-foreground">
                  {agent.tasks.map((task) => (
                    <li key={task} className="flex items-start gap-2.5">
                      <span className={cn("mt-2 size-1 shrink-0 rounded-full", agent.dot)} />
                      {task}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="glass rounded-2xl p-6 sm:p-8">
          <h2 className="text-xl font-semibold tracking-tight">How a plan gets made</h2>
          <ol className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {FLOW.map((step, i) => (
              <li key={step.title} className="relative">
                <div className="flex items-center gap-3">
                  <span className="grid size-8 place-items-center rounded-lg border border-border bg-surface font-mono text-xs text-muted-foreground">
                    {i + 1}
                  </span>
                  <step.Icon className="size-4 text-violet" aria-hidden="true" />
                </div>
                <p className="mt-3 text-sm font-medium">{step.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
          <ModeNotice mode="ai" className="mt-7" />
          <button
            type="button"
            onClick={onStart}
            className="btn-primary mt-6 inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-medium"
          >
            Plan My Event
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}

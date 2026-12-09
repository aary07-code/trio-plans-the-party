import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Plus } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { AgentWorkflow } from "@/components/trio/AgentWorkflow";
import { Brand } from "@/components/trio/Brand";
import { EventForm } from "@/components/trio/EventForm";
import { Landing } from "@/components/trio/Landing";
import { ResultsDashboard } from "@/components/trio/ResultsDashboard";
import { auditStep, mastermindStep, workhorseStep } from "@/lib/agents/ai/agents.functions";
import { AgentFailure, runAiOrchestration, type AgentCallers } from "@/lib/agents/ai/orchestrator";
import type { AgentReply } from "@/lib/agents/ai/schemas";
import { runOrchestration } from "@/lib/agents/orchestrator";
import type { AgentMode, EventInput, OrchestrationResult, WorkflowStep } from "@/lib/agents/types";

const TITLE = "The Agent Trio — AI Event Planner";
const DESCRIPTION =
  "Three AI agents. One flawless event plan. Mastermind plans, Workhorse executes and Devil's Advocate audits your schedule, budget and checklist.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type View = "landing" | "form" | "running" | "results";

/** One run of the three agents. Lives in local state only. */
interface Run {
  mode: AgentMode;
  input: EventInput;
  steps: WorkflowStep[];
  pending: boolean;
  error: string | null;
  result: OrchestrationResult | null;
}

async function unwrap<T>(reply: Promise<AgentReply<T>>): Promise<T> {
  const r = await reply;
  if (!r.ok) throw new AgentFailure(r.error);
  return r.data;
}

function Index() {
  const [view, setView] = useState<View>("landing");
  const [mode, setMode] = useState<AgentMode>("ai");
  const [run, setRun] = useState<Run | null>(null);
  // Bumped on every start and reset, so a superseded live run cannot write into the new one.
  const runId = useRef(0);
  const result = run?.result ?? null;

  const callMastermind = useServerFn(mastermindStep);
  const callWorkhorse = useServerFn(workhorseStep);
  const callAudit = useServerFn(auditStep);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);

  const startNew = () => {
    runId.current += 1;
    setRun(null);
    setView("form");
  };

  const start = (input: EventInput, runMode: AgentMode) => {
    const id = (runId.current += 1);
    setView("running");

    if (runMode === "demo") {
      const demo = runOrchestration(input, new Date());
      setRun({ mode: "demo", input, steps: demo.steps, pending: false, error: null, result: demo });
      return;
    }

    setRun({ mode: "ai", input, steps: [], pending: true, error: null, result: null });
    const update = (change: (r: Run) => Run) =>
      setRun((r) => (r && runId.current === id ? change(r) : r));
    const agents: AgentCallers = {
      mastermind: (eventInput) => unwrap(callMastermind({ data: { input: eventInput } })),
      workhorse: (request) => unwrap(callWorkhorse({ data: request })),
      audit: (request) => unwrap(callAudit({ data: request })),
    };
    runAiOrchestration(input, new Date(), agents, (step) =>
      update((r) => ({ ...r, steps: [...r.steps, step] })),
    ).then(
      (aiResult) => update((r) => ({ ...r, pending: false, result: aiResult })),
      (error: unknown) => {
        if (!(error instanceof AgentFailure)) console.error(error);
        update((r) => ({
          ...r,
          pending: false,
          error:
            error instanceof AgentFailure
              ? error.message
              : "The agents could not be reached. Check your connection and try again.",
        }));
      },
    );
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="bg-grid absolute inset-0 h-[720px]" />
        <div className="absolute -top-56 left-1/2 size-[720px] -translate-x-[70%] rounded-full bg-violet/20 blur-[140px]" />
        <div className="absolute -top-40 left-1/2 size-[560px] translate-x-[10%] rounded-full bg-cyan/10 blur-[140px]" />
      </div>

      <header className="sticky top-0 z-20 border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
          <button
            type="button"
            onClick={() => setView("landing")}
            aria-label="The Agent Trio home"
            className="rounded-md outline-hidden focus-visible:ring-3 focus-visible:ring-violet/40"
          >
            <Brand />
          </button>
          {view === "landing" ? (
            <button
              type="button"
              onClick={() => setView(result ? "results" : "form")}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-medium transition-colors hover:border-violet/50 hover:bg-violet/10"
            >
              {result ? "Back to my plan" : "Get started"}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          ) : view !== "form" ? (
            <button
              type="button"
              onClick={startNew}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-medium transition-colors hover:border-violet/50 hover:bg-violet/10"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>
                Reset<span className="hidden sm:inline"> and start over</span>
              </span>
            </button>
          ) : null}
        </div>
      </header>

      <main className="flex-1">
        {view === "landing" && <Landing onStart={() => setView("form")} />}
        {view === "form" && (
          <EventForm
            mode={mode}
            onModeChange={setMode}
            onSubmit={(input) => start(input, mode)}
            onBack={() => setView("landing")}
          />
        )}
        {view === "running" && run && (
          <AgentWorkflow
            // A new run starts its replay from the top.
            key={runId.current}
            input={run.input}
            mode={run.mode}
            steps={run.steps}
            pending={run.pending}
            error={run.error}
            result={run.result}
            onViewResults={() => setView("results")}
            onRetry={() => start(run.input, "ai")}
            onRunDemo={() => start(run.input, "demo")}
          />
        )}
        {view === "results" && result && <ResultsDashboard result={result} onNewEvent={startNew} />}
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <Brand className="text-foreground/80" />
          <p>Built for PromptWars × Syntax Squad Hackathon</p>
        </div>
      </footer>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { AgentWorkflow } from "@/components/trio/AgentWorkflow";
import { Brand } from "@/components/trio/Brand";
import { EventForm } from "@/components/trio/EventForm";
import { Landing } from "@/components/trio/Landing";
import { ResultsDashboard } from "@/components/trio/ResultsDashboard";
import { runOrchestration } from "@/lib/agents/orchestrator";
import type { EventInput, OrchestrationResult } from "@/lib/agents/types";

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

function Index() {
  const [view, setView] = useState<View>("landing");
  // The current generated plan lives in local state only.
  const [result, setResult] = useState<OrchestrationResult | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);

  const startNew = () => {
    setResult(null);
    setView("form");
  };

  const handleSubmit = (input: EventInput) => {
    setResult(runOrchestration(input, new Date()));
    setView("running");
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
        {view === "form" && <EventForm onSubmit={handleSubmit} onBack={() => setView("landing")} />}
        {view === "running" && result && (
          <AgentWorkflow result={result} onViewResults={() => setView("results")} />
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

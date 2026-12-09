import { ArrowRight, Check, CircleDashed, FastForward, Loader2, Repeat2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AGENTS, getAgent, type AgentMeta } from "@/lib/agents/meta";
import { MAX_CORRECTION_ATTEMPTS } from "@/lib/agents/orchestrator";
import type { OrchestrationResult, WorkflowStep } from "@/lib/agents/types";
import { cn } from "@/lib/utils";
import { DemoNotice } from "./Brand";

const STEP_MS = 620;

type TaskState = "pending" | "active" | "done";

const TONE_TEXT: Record<WorkflowStep["tone"], string> = {
  info: "text-foreground/85",
  success: "text-success",
  warning: "text-amber",
  handoff: "text-foreground",
};

function AgentCard({
  agent,
  index,
  played,
  active,
  finished,
}: {
  agent: AgentMeta;
  index: number;
  played: WorkflowStep[];
  active: WorkflowStep | undefined;
  finished: boolean;
}) {
  const mine = played.filter((s) => s.agent === agent.id);
  const isActive = active?.agent === agent.id;
  const status = isActive
    ? active.round > 0
      ? agent.correctionLabel
      : agent.activeLabel
    : mine.length === 0
      ? "Waiting"
      : finished
        ? "Done"
        : "Standing by";

  return (
    <article
      aria-label={`${agent.name}: ${status}`}
      className={cn(
        "glass relative rounded-2xl p-5 transition-all duration-500",
        isActive ? agent.glow : mine.length === 0 && "opacity-60",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-muted-foreground">Agent 0{index + 1}</p>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
            isActive ? cn(agent.border, agent.tint, agent.text) : "border-border text-muted-foreground",
          )}
        >
          <span className={cn("size-1.5 rounded-full", isActive ? cn(agent.dot, "animate-pulse") : status === "Done" ? "bg-success" : "bg-muted-foreground/50")} />
          {status}
        </span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl border", agent.tint, agent.border)}>
          <agent.Icon
            className={cn("size-5", agent.text, isActive && agent.id === "workhorse" && "animate-spin [animation-duration:3s]")}
            aria-hidden="true"
          />
        </span>
        <div className="min-w-0">
          <h2 className={cn("text-sm font-semibold tracking-[0.14em] uppercase", agent.text)}>{agent.name}</h2>
          <p className="text-xs text-muted-foreground">{agent.role}</p>
        </div>
      </div>

      <ul className="mt-5 space-y-2.5">
        {agent.tasks.map((task, i) => {
          const state: TaskState =
            isActive && active.taskIndex === i
              ? "active"
              : mine.some((s) => s.taskIndex === i)
                ? "done"
                : "pending";
          return (
            <li key={task} className="flex items-start gap-2.5 text-sm">
              {state === "done" ? (
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-label="Done" />
              ) : state === "active" ? (
                <Loader2 className={cn("mt-0.5 size-4 shrink-0 animate-spin", agent.text)} aria-label="In progress" />
              ) : (
                <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground/50" aria-label="Pending" />
              )}
              <span className={cn("transition-colors", state === "pending" ? "text-muted-foreground" : "text-foreground")}>
                {task}
              </span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function Connector({ lit, flowing, loop }: { lit: boolean; flowing: boolean; loop: string | null }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 lg:w-28" aria-hidden="true">
      <div className="relative h-8 w-px lg:h-px lg:w-full">
        <div className={cn("absolute inset-0 transition-colors duration-500", lit ? "bg-foreground/35" : "bg-border")} />
        {flowing && (
          <div className="animate-flow absolute inset-0 bg-linear-to-r from-transparent via-cyan to-transparent" />
        )}
      </div>
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap transition-colors",
          loop ? "border-ember/40 bg-ember/10 text-ember" : lit ? "border-border text-foreground/80" : "border-border text-muted-foreground/60",
        )}
      >
        {loop ? <Repeat2 className="size-3" /> : <ArrowRight className="size-3 rotate-90 lg:rotate-0" />}
        {loop ?? "Handoff"}
      </span>
    </div>
  );
}

const PHASES = ["Plan", "Execute", "Audit", "Verified"] as const;

interface AgentWorkflowProps {
  result: OrchestrationResult;
  onViewResults: () => void;
}

export function AgentWorkflow({ result, onViewResults }: AgentWorkflowProps) {
  const { steps } = result;
  const [count, setCount] = useState(0);
  const logRef = useRef<HTMLOListElement>(null);
  const finished = count > steps.length;

  useEffect(() => {
    if (count > steps.length) return;
    const id = window.setTimeout(() => setCount((c) => c + 1), count === 0 ? 350 : STEP_MS);
    return () => window.clearTimeout(id);
  }, [count, steps.length]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  const played = steps.slice(0, Math.min(count, steps.length));
  const active = finished ? undefined : played[played.length - 1];
  const progress = Math.round((Math.min(count, steps.length) / steps.length) * 100);
  const round = active?.round ?? (finished ? result.correctionAttempts : 0);
  const phase = finished ? 3 : active?.agent === "devil" ? 2 : active?.agent === "workhorse" ? 1 : 0;
  const hasPlayed = (id: WorkflowStep["agent"]) => played.some((s) => s.agent === id);
  const loopLabel =
    played.some((s) => s.round > 0) || (active?.agent === "devil" && active.taskIndex === 4 && active.tone === "handoff")
      ? `Correction ${Math.max(1, round)}/${MAX_CORRECTION_ATTEMPTS}`
      : null;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
      <p className="font-mono text-xs tracking-widest text-cyan uppercase">Step 2 of 3 · Collaboration</p>
      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {finished ? "Your plan is ready" : "Your agents are at work"}
          </h1>
          <p className="mt-2 truncate text-muted-foreground">
            {result.input.eventName} · {result.input.eventType}
          </p>
        </div>
        {finished ? (
          <button
            type="button"
            onClick={onViewResults}
            className="btn-primary inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-medium"
          >
            View Final Plan
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCount(steps.length + 1)}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-border px-5 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
          >
            <FastForward className="size-4" aria-hidden="true" />
            Skip animation
          </button>
        )}
      </div>

      <DemoNotice className="mt-6" />

      <section aria-label="Workflow progress" className="glass mt-6 rounded-2xl p-5">
        <div className="flex items-center justify-between gap-4 text-sm">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            {PHASES.map((label, i) => (
              <li key={label} className="flex items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    i < phase || finished
                      ? "border-success/30 bg-success/10 text-success"
                      : i === phase
                        ? "border-violet/40 bg-violet/10 text-foreground"
                        : "border-border text-muted-foreground",
                  )}
                >
                  {(i < phase || finished) && <Check className="size-3" aria-hidden="true" />}
                  {label}
                </span>
                {i < PHASES.length - 1 && <span className="hidden h-px w-4 bg-border sm:block" />}
              </li>
            ))}
          </ol>
          <span className="font-mono text-sm text-muted-foreground tabular-nums">{progress}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Workflow progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-linear-to-r from-violet to-cyan transition-[width] duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </section>

      <div className="mt-6 flex flex-col items-stretch lg:flex-row">
        {AGENTS.map((agent, i) => {
          const next = AGENTS[i + 1];
          return (
            <div key={agent.id} className="contents">
              <div className="lg:min-w-0 lg:flex-1">
                <AgentCard agent={agent} index={i} played={played} active={active} finished={finished} />
              </div>
              {next && (
                <Connector
                  lit={hasPlayed(next.id)}
                  flowing={active?.tone === "handoff"}
                  loop={i === 1 ? loopLabel : null}
                />
              )}
            </div>
          );
        })}
      </div>

      <section aria-label="Agent activity log" className="glass mt-6 overflow-hidden rounded-2xl">
        <header className="flex items-center justify-between border-b border-border px-5 py-3">
          <h2 className="text-sm font-medium">Agent activity log</h2>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {played.length}/{steps.length} events
          </span>
        </header>
        <ol
          ref={logRef}
          aria-live="polite"
          className="max-h-80 space-y-2.5 overflow-y-auto px-5 py-4 font-mono text-xs leading-relaxed"
        >
          {played.length === 0 && <li className="text-muted-foreground">Waking the agents…</li>}
          {played.map((step, i) => {
            const agent = getAgent(step.agent);
            return (
              <li key={i} className="animate-rise grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 sm:grid-cols-[2rem_9rem_minmax(0,1fr)]">
                <span className="hidden text-muted-foreground/60 tabular-nums sm:block">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className={cn("font-medium whitespace-nowrap", agent.text)}>
                  {agent.name}
                  {step.round > 0 && <span className="text-muted-foreground"> · r{step.round}</span>}
                </span>
                <span className={cn("col-span-2 sm:col-span-1", TONE_TEXT[step.tone])}>{step.message}</span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

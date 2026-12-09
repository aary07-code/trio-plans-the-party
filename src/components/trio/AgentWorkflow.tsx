import { ArrowRight, Check, CircleAlert, CircleDashed, FastForward, FlaskConical, Loader2, Repeat2, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AGENTS, getAgent, type AgentMeta } from "@/lib/agents/meta";
import { MAX_CORRECTION_ATTEMPTS } from "@/lib/agents/orchestrator";
import type { AgentId, AgentMode, EventInput, OrchestrationResult, WorkflowStep } from "@/lib/agents/types";
import { cn } from "@/lib/utils";
import { ModeNotice } from "./Brand";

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
  failed,
}: {
  agent: AgentMeta;
  index: number;
  played: WorkflowStep[];
  active: WorkflowStep | undefined;
  finished: boolean;
  failed: boolean;
}) {
  const mine = played.filter((s) => s.agent === agent.id);
  const isActive = active?.agent === agent.id;
  const status = failed
    ? "Failed"
    : isActive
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
          <span className={cn("size-1.5 rounded-full", isActive ? cn(agent.dot, "animate-pulse") : status === "Done" ? "bg-success" : failed ? "bg-destructive" : "bg-muted-foreground/50")} />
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

/** Rough progress for a live run, where the number of steps is not known ahead. */
function liveProgress(agent: AgentId | undefined, round: number): number {
  if (!agent) return 3;
  if (agent === "mastermind") return 12;
  const base = agent === "workhorse" ? 35 : 58;
  return Math.min(95, base + round * (agent === "workhorse" ? 30 : 15));
}

interface AgentWorkflowProps {
  input: EventInput;
  mode: AgentMode;
  /** Demo: the whole run, replayed. Live AI: grows as each agent really finishes a step. */
  steps: WorkflowStep[];
  /** True while a live run is still waiting on an agent. */
  pending: boolean;
  /** Set when a live run stopped on a failure. */
  error: string | null;
  result: OrchestrationResult | null;
  onViewResults: () => void;
  onRetry: () => void;
  onRunDemo: () => void;
}

export function AgentWorkflow({
  input,
  mode,
  steps,
  pending,
  error,
  result,
  onViewResults,
  onRetry,
  onRunDemo,
}: AgentWorkflowProps) {
  const [count, setCount] = useState(0);
  const [waited, setWaited] = useState(0);
  const logRef = useRef<HTMLOListElement>(null);
  const finished = count > steps.length;
  const waiting = pending && count >= steps.length;

  useEffect(() => {
    if (count > steps.length) return;
    // Caught up with a live run: hold on the last step until the next one arrives.
    if (count === steps.length && pending) return;
    const id = window.setTimeout(() => setCount((c) => c + 1), count === 0 ? 350 : STEP_MS);
    return () => window.clearTimeout(id);
  }, [count, steps.length, pending]);

  useEffect(() => {
    if (!waiting) return;
    setWaited(0);
    const id = window.setInterval(() => setWaited((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [waiting, steps.length]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  const played = steps.slice(0, Math.min(count, steps.length));
  const active = finished ? undefined : played[played.length - 1];
  const last = steps[steps.length - 1];
  const failedAgent = error && finished ? last?.agent : undefined;
  const complete = finished && result !== null;
  const attention = complete && result.status === "needs_attention";
  const progress = complete
    ? 100
    : mode === "ai"
      ? liveProgress(played[played.length - 1]?.agent, played[played.length - 1]?.round ?? 0)
      : Math.round((Math.min(count, steps.length) / Math.max(1, steps.length)) * 100);
  const round = active?.round ?? (finished ? (result?.correctionAttempts ?? last?.round ?? 0) : 0);
  // The last phase is only named "Verified" once an audit has actually passed.
  const phases = ["Plan", "Execute", "Audit", complete ? (attention ? "Needs attention" : "Verified") : "Verdict"];
  const current = (active ?? played[played.length - 1])?.agent;
  const phase = complete ? 3 : current === "devil" ? 2 : current === "workhorse" ? 1 : 0;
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
            {error && finished
              ? "The run stopped"
              : attention
                ? "Your plan needs attention"
                : complete
                  ? "Your plan is ready"
                  : "Your agents are at work"}
          </h1>
          <p className="mt-2 truncate text-muted-foreground">
            {input.eventName} · {input.eventType}
          </p>
        </div>
        {complete ? (
          <button
            type="button"
            onClick={onViewResults}
            className="btn-primary inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-medium"
          >
            View Final Plan
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        ) : mode === "ai" ? (
          !error && (
            <p className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-cyan/30 bg-cyan/5 px-5 text-sm font-medium text-cyan">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Live AI run
            </p>
          )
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

      <ModeNotice mode={mode} className="mt-6" />

      {error && finished && (
        <section role="alert" className="mt-6 rounded-2xl border border-destructive/40 bg-destructive/10 p-5">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-medium">{error}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                No plan was produced, and nothing below has been approved. You can run the agents again, or
                see the workflow with the rule-based demo instead.
              </p>
              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={onRetry}
                  className="btn-primary inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium"
                >
                  <RotateCw className="size-4" aria-hidden="true" />
                  Try again with AI
                </button>
                <button
                  type="button"
                  onClick={onRunDemo}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border px-5 text-sm font-medium transition-colors hover:border-amber/50 hover:bg-amber/10"
                >
                  <FlaskConical className="size-4 text-amber" aria-hidden="true" />
                  Run in demo mode
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section aria-label="Workflow progress" className="glass mt-6 rounded-2xl p-5">
        <div className="flex items-center justify-between gap-4 text-sm">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            {phases.map((label, i) => {
              const done = i < phase || (complete && !attention);
              return (
              <li key={i} className="flex items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    done
                      ? "border-success/30 bg-success/10 text-success"
                      : attention && i === 3
                        ? "border-amber/40 bg-amber/10 text-amber"
                      : i === phase
                        ? "border-violet/40 bg-violet/10 text-foreground"
                        : "border-border text-muted-foreground",
                  )}
                >
                  {done && <Check className="size-3" aria-hidden="true" />}
                  {label}
                </span>
                {i < phases.length - 1 && <span className="hidden h-px w-4 bg-border sm:block" />}
              </li>
              );
            })}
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
                <AgentCard agent={agent} index={i} played={played} active={active} finished={finished} failed={failedAgent === agent.id} />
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
            {pending ? `${played.length} events so far` : `${played.length}/${steps.length} events`}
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
          {waiting && last && (
            <li className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
              Waiting for {getAgent(last.agent).name}'s reply from the AI model… {waited}s
            </li>
          )}
        </ol>
      </section>
    </div>
  );
}

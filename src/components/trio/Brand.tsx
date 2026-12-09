import { FlaskConical, Sparkles } from "lucide-react";
import { AGENT_MODEL_LABEL } from "@/lib/agents/ai/schemas";
import type { AgentMode } from "@/lib/agents/types";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden="true">
      <path
        d="M16 7 7 24h18Z"
        fill="none"
        className="stroke-foreground/25"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="7" r="4" className="fill-violet" />
      <circle cx="7" cy="24" r="4" className="fill-cyan" />
      <circle cx="25" cy="24" r="4" className="fill-ember" />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BrandMark />
      <span className="text-sm font-semibold tracking-[0.18em]">THE AGENT TRIO</span>
    </span>
  );
}

/**
 * Says plainly whether the screen shows real AI output or the rule-based demo.
 * Every screen that shows agent output carries one.
 */
export function ModeNotice({ mode, className }: { mode: AgentMode; className?: string }) {
  const ai = mode === "ai";
  const Icon = ai ? Sparkles : FlaskConical;
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground",
        ai ? "border-cyan/25 bg-cyan/5" : "border-amber/25 bg-amber/5",
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-3.5 shrink-0", ai ? "text-cyan" : "text-amber")} aria-hidden="true" />
      {ai ? (
        <p>
          <span className="font-medium text-cyan">Live AI mode.</span> Each agent is a separate{" "}
          {AGENT_MODEL_LABEL} call with its own instructions, and the verdict is the Devil's Advocate's
          own. AI can be wrong, so check the plan before you rely on it.
        </p>
      ) : (
        <p>
          <span className="font-medium text-amber">Demonstration mode.</span> The three agents run on
          local rule-based mock logic. No AI model is called, so nothing on this screen is AI output.
        </p>
      )}
    </div>
  );
}

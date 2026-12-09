import { FlaskConical } from "lucide-react";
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

/** Says plainly that agent output is simulated. Keep until real AI is wired in. */
export function DemoNotice({ className }: { className?: string }) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2.5 rounded-xl border border-amber/25 bg-amber/5 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground",
        className,
      )}
    >
      <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-amber" aria-hidden="true" />
      <p>
        <span className="font-medium text-amber">Demonstration mode.</span> The three agents run on
        local rule-based mock logic. No AI model is connected yet, so nothing here is real AI
        output.
      </p>
    </div>
  );
}

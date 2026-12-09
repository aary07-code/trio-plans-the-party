import { AlertTriangle, CheckCircle2, CircleAlert, ShieldCheck, Wrench } from "lucide-react";
import { MAX_CORRECTION_ATTEMPTS } from "@/lib/agents/orchestrator";
import type {
  IssueStatus,
  OrchestrationResult,
  Severity,
  VerificationStatus,
} from "@/lib/agents/types";
import { cn } from "@/lib/utils";

const SEVERITY: Record<Severity, { label: string; className: string; rank: number }> = {
  critical: { label: "Critical", className: "border-destructive/40 bg-destructive/10 text-destructive", rank: 0 },
  high: { label: "High", className: "border-ember/40 bg-ember/10 text-ember", rank: 1 },
  medium: { label: "Medium", className: "border-amber/30 bg-amber/10 text-amber", rank: 2 },
  low: { label: "Low", className: "border-cyan/30 bg-cyan/10 text-cyan", rank: 3 },
};

const STATUS_RANK: Record<IssueStatus, number> = { open: 0, advisory: 1, resolved: 2 };

export const VERIFICATION: Record<
  VerificationStatus,
  { label: string; text: string; className: string; Icon: typeof ShieldCheck }
> = {
  verified: {
    label: "Verified",
    text: "Every check passed. No open issues or risks.",
    className: "border-success/30 bg-success/10 text-success",
    Icon: ShieldCheck,
  },
  verified_with_warnings: {
    label: "Verified with warnings",
    text: "Budget, schedule and checklist pass the audit. The risks below need your decision.",
    className: "border-amber/30 bg-amber/10 text-amber",
    Icon: AlertTriangle,
  },
  needs_attention: {
    label: "Needs attention",
    text: `Some issues were still open after ${MAX_CORRECTION_ATTEMPTS} correction attempts.`,
    className: "border-destructive/40 bg-destructive/10 text-destructive",
    Icon: CircleAlert,
  },
};

/** In AI mode the wording follows the auditor's actual verdict. */
function verdictText(result: OrchestrationResult): string {
  if (result.mode === "demo") return VERIFICATION[result.status].text;
  if (!result.approved) {
    return `The Devil's Advocate did not approve this plan after ${result.correctionAttempts} of ${MAX_CORRECTION_ATTEMPTS} correction attempts.`;
  }
  if (result.status === "needs_attention") {
    return "The Devil's Advocate approved the plan, but an automatic check of the numbers found a problem, listed below.";
  }
  return result.status === "verified"
    ? "The Devil's Advocate approved the plan and raised no open points."
    : "The Devil's Advocate approved the plan and left the points below for you to review.";
}

export function RiskTab({ result }: { result: OrchestrationResult }) {
  const v = VERIFICATION[result.status];
  const issues = [...result.issues].sort(
    (a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || SEVERITY[a.severity].rank - SEVERITY[b.severity].rank,
  );
  const resolved = issues.filter((i) => i.status === "resolved").length;
  const advisory = issues.filter((i) => i.status === "advisory").length;
  const open = issues.filter((i) => i.status === "open").length;

  return (
    <div className="space-y-5">
      <section aria-label="Final verification status" className={cn("rounded-2xl border p-5", v.className)}>
        <div className="flex items-start gap-3.5">
          <v.Icon className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs tracking-widest uppercase opacity-80">Final verification status</p>
            <h3 className="mt-1 text-xl font-semibold">{v.label}</h3>
            <p className="mt-1 text-sm text-foreground/85">{verdictText(result)}</p>
            {result.auditSummary && (
              <blockquote className="mt-3 border-l-2 border-current/40 pl-3 text-sm text-foreground/85">
                <span className="block text-xs text-foreground/60">Devil's Advocate, in its own words</span>
                {result.auditSummary}
              </blockquote>
            )}
            <p className="mt-3 font-mono text-xs text-foreground/70">
              Plan v{result.plan.revision} · {result.audits.length} audit{result.audits.length === 1 ? "" : "s"} ·{" "}
              {result.correctionAttempts} of {MAX_CORRECTION_ATTEMPTS} correction attempts used
            </p>
          </div>
        </div>
      </section>

      <dl className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: "Fixed by Workhorse", value: resolved, className: "text-success" },
          { label: "Risks to review", value: advisory, className: "text-amber" },
          { label: "Still open", value: open, className: open > 0 ? "text-destructive" : "text-foreground" },
        ].map((s) => (
          <div key={s.label} className="glass rounded-xl p-4">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className={cn("mt-1 text-2xl font-semibold tabular-nums", s.className)}>{s.value}</dd>
          </div>
        ))}
      </dl>

      {issues.length === 0 ? (
        <p className="glass rounded-xl p-5 text-sm text-muted-foreground">The audit found nothing to report.</p>
      ) : (
        <ul className="space-y-3">
          {issues.map((issue) => (
            <li key={issue.key} className="glass rounded-xl p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-medium", SEVERITY[issue.severity].className)}>
                  {SEVERITY[issue.severity].label}
                </span>
                <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground capitalize">
                  {issue.area}
                </span>
                {issue.status === "resolved" ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    Corrected in attempt {issue.resolvedInRound}
                  </span>
                ) : issue.status === "advisory" ? (
                  <span className="text-xs font-medium text-amber">Needs your decision</span>
                ) : (
                  <span className="text-xs font-medium text-destructive">Unresolved</span>
                )}
              </div>
              <h3 className={cn("mt-3 font-medium", issue.status === "resolved" && "text-muted-foreground")}>
                {issue.title}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{issue.detail}</p>
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-surface/80 px-3 py-2.5 text-sm">
                <Wrench className="mt-0.5 size-3.5 shrink-0 text-cyan" aria-hidden="true" />
                <span>
                  <span className="font-medium">Recommended correction: </span>
                  {issue.recommendation}
                </span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

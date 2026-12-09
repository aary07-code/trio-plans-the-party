import type { BudgetPlan } from "@/lib/agents/types";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
];
const RESERVE_COLOR = "oklch(1 0 0 / 14%)";
const R = 54;
const C = 2 * Math.PI * R;

interface Slice {
  name: string;
  amount: number;
  color: string;
}

function Donut({ slices, total, allocated }: { slices: Slice[]; total: number; allocated: number }) {
  let offset = 0;
  return (
    <div className="relative mx-auto size-56">
      <svg viewBox="0 0 128 128" className="size-full -rotate-90" role="img" aria-label="Budget split by category">
        <circle cx="64" cy="64" r={R} fill="none" stroke={RESERVE_COLOR} strokeWidth="12" />
        {slices.map((s) => {
          const length = total > 0 ? (s.amount / total) * C : 0;
          const dash = `${Math.max(0, length - 1.5)} ${C}`;
          const el = (
            <circle
              key={s.name}
              cx="64"
              cy="64"
              r={R}
              fill="none"
              stroke={s.color}
              strokeWidth="12"
              strokeDasharray={dash}
              strokeDashoffset={-offset}
            />
          );
          offset += length;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-xs text-muted-foreground">Allocated</p>
          <p className="text-xl font-semibold tabular-nums">{formatINR(allocated)}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {total > 0 ? ((allocated / total) * 100).toFixed(1) : "0"}% of budget
          </p>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, hint, accent }: { label: string; value: string; hint: string; accent?: string }) {
  return (
    <div className="glass rounded-xl p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", accent)}>{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function BudgetTab({ budget }: { budget: BudgetPlan }) {
  const slices: Slice[] = budget.lines.map((l, i) => ({
    name: l.name,
    amount: l.amount,
    color: COLORS[i % COLORS.length] ?? "var(--chart-1)",
  }));
  const remainingPct = budget.total > 0 ? (budget.remaining / budget.total) * 100 : 0;
  const withinBudget = budget.allocated <= budget.total;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total available budget" value={formatINR(budget.total)} hint="As entered in the brief" />
        <Stat
          label="Allocated"
          value={formatINR(budget.allocated)}
          hint={withinBudget ? "Within budget" : "Over budget"}
          {...(withinBudget ? {} : { accent: "text-destructive" })}
        />
        <Stat
          label="Remaining budget"
          value={formatINR(budget.remaining)}
          hint={`${remainingPct.toFixed(1)}% held as contingency reserve`}
          accent="text-success"
        />
      </div>

      <div className="glass grid gap-8 rounded-2xl p-5 sm:p-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-center">
        <Donut slices={slices} total={budget.total} allocated={budget.allocated} />
        <ul className="space-y-4">
          {budget.lines.map((line, i) => (
            <li key={line.name}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: slices[i]?.color }} />
                  <span className="truncate">{line.name}</span>
                </span>
                <span className="tabular-nums">
                  <span className="font-medium">{formatINR(line.amount)}</span>
                  <span className="ml-2 inline-block w-12 text-right text-muted-foreground">{line.percent}%</span>
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, line.percent)}%`, backgroundColor: slices[i]?.color }} />
              </div>
            </li>
          ))}
          <li className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-t border-border pt-4 text-sm">
            <span className="flex items-center gap-2.5 text-muted-foreground">
              <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: RESERVE_COLOR }} />
              Remaining (contingency reserve)
            </span>
            <span className="tabular-nums">
              <span className="font-medium text-success">{formatINR(budget.remaining)}</span>
              <span className="ml-2 inline-block w-12 text-right text-muted-foreground">{remainingPct.toFixed(1)}%</span>
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}

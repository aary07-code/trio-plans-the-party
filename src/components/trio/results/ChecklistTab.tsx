import { Check, ShieldAlert } from "lucide-react";
import type { PlannedTask, Priority, Stage } from "@/lib/agents/types";
import { cn } from "@/lib/utils";

const STAGES: { id: Stage; label: string; when: string }[] = [
  { id: "foundation", label: "Foundation", when: "As early as possible" },
  { id: "logistics", label: "Logistics", when: "2 to 4 weeks before" },
  { id: "final-week", label: "Final week", when: "Last 7 days" },
  { id: "event-day", label: "Event day", when: "On the day" },
];

const PRIORITY: Record<Priority, { label: string; className: string }> = {
  high: { label: "High", className: "border-ember/40 bg-ember/10 text-ember" },
  medium: { label: "Medium", className: "border-amber/30 bg-amber/10 text-amber" },
  low: { label: "Low", className: "border-border bg-muted text-muted-foreground" },
};

interface ChecklistTabProps {
  tasks: PlannedTask[];
  completed: ReadonlySet<string>;
  onToggle: (id: string) => void;
}

export function ChecklistTab({ tasks, completed, onToggle }: ChecklistTabProps) {
  const done = tasks.filter((t) => completed.has(t.id)).length;
  const pct = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="glass rounded-xl p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">
            {done} of {tasks.length} tasks complete
          </span>
          <span className="font-mono text-muted-foreground tabular-nums">{pct}%</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-linear-to-r from-violet to-cyan transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {STAGES.map((stage) => {
        const items = tasks.filter((t) => t.stage === stage.id);
        if (items.length === 0) return null;
        const stageDone = items.filter((t) => completed.has(t.id)).length;
        return (
          <section key={stage.id} aria-label={stage.label} className="glass overflow-hidden rounded-2xl">
            <header className="flex items-baseline justify-between gap-3 border-b border-border px-5 py-3.5">
              <h3 className="font-medium">
                {stage.label}
                <span className="ml-2 text-xs font-normal text-muted-foreground">{stage.when}</span>
              </h3>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {stageDone}/{items.length}
              </span>
            </header>
            <ul className="divide-y divide-border">
              {items.map((task) => {
                const checked = completed.has(task.id);
                return (
                  <li key={task.id}>
                    <label className="flex cursor-pointer items-start gap-3.5 px-5 py-4 transition-colors hover:bg-foreground/[0.03]">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggle(task.id)}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition-all peer-focus-visible:ring-3 peer-focus-visible:ring-violet/40",
                          checked ? "border-violet bg-violet text-primary-foreground" : "border-input bg-surface",
                        )}
                      >
                        {checked && <Check className="size-3.5" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                          <span className={cn("font-medium transition-colors", checked && "text-muted-foreground line-through")}>
                            {task.title}
                          </span>
                          <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", PRIORITY[task.priority].className)}>
                            {PRIORITY[task.priority].label}
                            <span className="sr-only"> priority</span>
                          </span>
                          {task.addedBy === "devil" && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-ember/30 px-2 py-0.5 text-[11px] text-ember">
                              <ShieldAlert className="size-3" aria-hidden="true" />
                              Added after audit
                            </span>
                          )}
                        </span>
                        <span className="mt-1 block text-sm text-muted-foreground">{task.description}</span>
                        <span className="mt-1.5 block text-xs text-muted-foreground/80">Owner: {task.owner}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

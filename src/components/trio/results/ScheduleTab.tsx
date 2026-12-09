import { Users } from "lucide-react";
import type { ScheduleItem } from "@/lib/agents/types";
import { formatTime } from "@/lib/format";

export function ScheduleTab({ schedule }: { schedule: ScheduleItem[] }) {
  return (
    <ol className="relative space-y-3 before:absolute before:top-3 before:bottom-3 before:left-[7px] before:w-px before:bg-border">
      {schedule.map((item, i) => (
        <li key={item.id} className="relative pl-8">
          <span
            className={`absolute top-6 left-0 size-[15px] rounded-full border-2 border-background ${i === 0 ? "bg-muted-foreground" : "bg-cyan"}`}
            aria-hidden="true"
          />
          <article className="glass rounded-xl p-4 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-5 sm:p-5">
            <div>
              <p className="font-mono text-sm font-medium text-cyan tabular-nums">
                {formatTime(item.startMin)}
              </p>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                to {formatTime(item.endMin)} · {item.endMin - item.startMin} min
              </p>
            </div>
            <div className="mt-3 min-w-0 sm:mt-0">
              <h3 className="font-medium">{item.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">
                <Users className="size-3" aria-hidden="true" />
                <span className="sr-only">Responsible:</span>
                {item.owner}
              </p>
            </div>
          </article>
        </li>
      ))}
    </ol>
  );
}

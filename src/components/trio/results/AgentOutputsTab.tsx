import { CheckCircle2, CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { getAgent } from "@/lib/agents/meta";
import type { AgentId, OrchestrationResult } from "@/lib/agents/types";
import { cn } from "@/lib/utils";

function AgentSection({ id, children }: { id: AgentId; children: ReactNode }) {
  const agent = getAgent(id);
  return (
    <section aria-label={`${agent.name} output`} className="glass rounded-2xl p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl border", agent.tint, agent.border)}>
          <agent.Icon className={cn("size-5", agent.text)} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className={cn("text-sm font-semibold tracking-[0.14em] uppercase", agent.text)}>{agent.name}</h3>
          <p className="text-xs text-muted-foreground">{agent.role}</p>
        </div>
      </div>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="text-xs font-medium tracking-widest text-muted-foreground uppercase">{title}</h4>
      <div className="mt-2 text-sm">{children}</div>
    </div>
  );
}

function Bullets({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-muted-foreground/60">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** What each AI agent actually returned, beyond the schedule, budget and checklist tabs. */
export function AgentOutputsTab({ result }: { result: OrchestrationResult }) {
  const { brief, plan, audits } = result;
  return (
    <div className="space-y-5">
      <AgentSection id="mastermind">
        <p className="text-sm text-foreground/90">{brief.summary}</p>
        <Block title="Event objectives">
          <Bullets items={brief.objectives ?? []} empty="None stated." />
        </Block>
        <Block title="Planning assumptions">
          <Bullets items={brief.assumptions ?? []} empty="None stated." />
        </Block>
        <Block title="Assigned responsibilities">
          <dl className="grid gap-3 sm:grid-cols-2">
            {brief.teams.map((team) => (
              <div key={team.name} className="rounded-lg bg-surface/80 px-3 py-2.5">
                <dt className="font-medium">{team.name}</dt>
                <dd className="mt-0.5 text-muted-foreground">{team.responsibility}</dd>
              </div>
            ))}
          </dl>
        </Block>
        <Block title="Task breakdown, priorities and dependencies">
          <ol className="space-y-2.5">
            {brief.tasks.map((task) => (
              <li key={task.id} className="rounded-lg bg-surface/80 px-3 py-2.5">
                <p className="font-medium">
                  {task.title}{" "}
                  <span className="ml-1 text-xs font-normal text-muted-foreground capitalize">
                    {task.priority} priority · {task.owner}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {task.dependsOn ? `Depends on: ${task.dependsOn.join("; ")}` : "No dependencies"}
                </p>
              </li>
            ))}
          </ol>
        </Block>
      </AgentSection>

      <AgentSection id="workhorse">
        <p className="text-sm text-muted-foreground">
          Plan v{plan.revision}. The schedule, budget and checklist are in their own tabs.
        </p>
        <Block title="Resource requirements">
          {plan.resources && plan.resources.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {plan.resources.map((r, i) => (
                <li key={i} className="rounded-lg bg-surface/80 px-3 py-2.5">
                  <p className="font-medium">
                    {r.name} <span className="ml-1 text-xs font-normal text-cyan">{r.quantity}</span>
                  </p>
                  <p className="mt-0.5 text-muted-foreground">{r.purpose}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">None listed.</p>
          )}
        </Block>
        {plan.revision > 1 && (
          <Block title={`Changes made in v${plan.revision}`}>
            <Bullets items={plan.changes ?? []} empty="Workhorse did not list its changes." />
          </Block>
        )}
      </AgentSection>

      <AgentSection id="devil">
        {audits.map((audit) => (
          <Block
            key={audit.round}
            title={audit.round === 0 ? `First audit · plan v${audit.revision}` : `Re-audit ${audit.round} · plan v${audit.revision}`}
          >
            <p
              className={cn(
                "inline-flex items-center gap-1.5 font-medium",
                audit.approved ? "text-success" : "text-ember",
              )}
            >
              {audit.approved ? (
                <CheckCircle2 className="size-4" aria-hidden="true" />
              ) : (
                <CircleAlert className="size-4" aria-hidden="true" />
              )}
              {audit.approved ? "Approved" : "Rejected"} · {audit.issues.length} issue
              {audit.issues.length === 1 ? "" : "s"}
            </p>
            {audit.summary && <p className="mt-2 text-foreground/90">{audit.summary}</p>}
            {audit.instructions && audit.instructions.length > 0 && (
              <div className="mt-3">
                <p className="mb-1.5 text-xs text-muted-foreground">Corrections required</p>
                <Bullets items={audit.instructions} empty="" />
              </div>
            )}
          </Block>
        ))}
      </AgentSection>
    </div>
  );
}

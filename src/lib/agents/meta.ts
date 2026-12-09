import { BrainCircuit, Cog, ShieldAlert, type LucideIcon } from "lucide-react";
import type { AgentId } from "./types";

export interface AgentMeta {
  id: AgentId;
  name: string;
  role: string;
  /** Status label while the agent is working. */
  activeLabel: string;
  /** Status label while it works on a correction round. */
  correctionLabel: string;
  description: string;
  tasks: string[];
  Icon: LucideIcon;
  text: string;
  dot: string;
  tint: string;
  border: string;
  glow: string;
}

export const AGENTS: AgentMeta[] = [
  {
    id: "mastermind",
    name: "Mastermind",
    role: "Plans and delegates",
    activeLabel: "Planning",
    correctionLabel: "Planning",
    description: "Breaks events into actionable tasks and delegates responsibilities.",
    tasks: [
      "Analyze event requirements",
      "Break event into smaller tasks",
      "Establish priorities",
      "Assign responsibilities",
    ],
    Icon: BrainCircuit,
    text: "text-violet",
    dot: "bg-violet",
    tint: "bg-violet/10",
    border: "border-violet/30",
    glow: "glow-violet",
  },
  {
    id: "workhorse",
    name: "Workhorse",
    role: "Executes the plan",
    activeLabel: "Executing",
    correctionLabel: "Correcting",
    description: "Creates schedules, budget allocations and actionable checklists.",
    tasks: ["Generate event schedule", "Allocate the budget", "Generate preparation checklist"],
    Icon: Cog,
    text: "text-cyan",
    dot: "bg-cyan",
    tint: "bg-cyan/10",
    border: "border-cyan/30",
    glow: "glow-cyan",
  },
  {
    id: "devil",
    name: "Devil's Advocate",
    role: "Audits and challenges",
    activeLabel: "Reviewing",
    correctionLabel: "Re-auditing",
    description: "Audits the plan, identifies conflicts and sends issues back for correction.",
    tasks: [
      "Check budget calculations",
      "Detect schedule conflicts",
      "Identify missing tasks",
      "Identify potential risks",
      "Request corrections when necessary",
    ],
    Icon: ShieldAlert,
    text: "text-ember",
    dot: "bg-ember",
    tint: "bg-ember/10",
    border: "border-ember/30",
    glow: "glow-ember",
  },
];

export function getAgent(id: AgentId): AgentMeta {
  const agent = AGENTS.find((a) => a.id === id);
  if (!agent) throw new Error(`Unknown agent: ${id}`);
  return agent;
}

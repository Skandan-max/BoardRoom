"use client";

import { AgentName, AgentStatus, DebateEntry } from "@/lib/types";
import AgentCard from "./AgentCard";
import DebateLog from "./DebateLog";

const AGENT_NAMES: AgentName[] = ["Strategist", "Auditor", "Quant", "Talent", "Manager"];

const PHASE_LABELS: Record<number, string> = {
  0: "Phase 1 — Strategy Formation",
  1: "Phase 2 — Debate Round 1",
  2: "Phase 3 — Debate Round 2",
  3: "Phase 4 — Talent Architecture",
  4: "Phase 5 — Dossier Compilation",
};

interface Props {
  agentStatuses: Record<AgentName, AgentStatus>;
  debateLog: DebateEntry[];
  currentRound: number;
  startupIdea: string;
  isRunning: boolean;
}

export default function LiveWarRoom({ agentStatuses, debateLog, currentRound, startupIdea, isRunning }: Props) {
  const activeCount = AGENT_NAMES.filter((a) => agentStatuses[a].status === "thinking").length;

  return (
    <div className="space-y-6">
      {/* Phase indicator */}
      <div className="flex items-center gap-4 p-3 bg-card/30 border border-border/40 rounded-xl">
        <div className={`w-3 h-3 rounded-full flex-shrink-0 ${isRunning ? "bg-primary animate-pulse" : "bg-green-500"}`} />
        <div>
          <div className="text-xs font-bold text-foreground">
            {PHASE_LABELS[currentRound] ?? "Processing..."}
          </div>
          <div className="text-[11px] text-muted-foreground truncate max-w-md">
            Analyzing: "{startupIdea}"
          </div>
        </div>
        {isRunning && (
          <div className="ml-auto text-[11px] text-muted-foreground">
            {activeCount > 0 ? `${activeCount} agent${activeCount > 1 ? "s" : ""} working` : "Waiting..."}
          </div>
        )}
      </div>

      {/* Agent cards grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {AGENT_NAMES.map((name) => (
          <AgentCard key={name} name={name} status={agentStatuses[name]} />
        ))}
      </div>

      {/* Debate log */}
      <div className="bg-card/20 border border-border/40 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs font-bold text-foreground uppercase tracking-wider">
            Live Debate Feed
          </span>
          <span className="text-[10px] text-muted-foreground">
            {debateLog.length} events
          </span>
          {isRunning && (
            <span className="ml-auto flex items-center gap-1 text-[10px] text-primary">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              LIVE
            </span>
          )}
        </div>
        <DebateLog entries={debateLog} />
      </div>
    </div>
  );
}
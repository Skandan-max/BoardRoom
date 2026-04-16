"use client";

import { useEffect, useRef } from "react";
import { DebateEntry, AgentName, EventType } from "@/lib/types";

const agentColors: Record<AgentName, string> = {
  Strategist: "text-blue-400",
  Auditor:    "text-red-400",
  Quant:      "text-green-400",
  Talent:     "text-yellow-400",
  Manager:    "text-purple-400",
  System:     "text-gray-400",
};

const eventBadge: Partial<Record<EventType, { label: string; cls: string }>> = {
  fatal_flaw:    { label: "⚠️ FATAL FLAW",  cls: "bg-red-500/20 text-red-400 border-red-500/30" },
  pivot:         { label: "🔄 PIVOT",        cls: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" },
  debate_round:  { label: "🥊 DEBATE",       cls: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  agent_complete:{ label: "✓ COMPLETE",      cls: "bg-green-500/20 text-green-400 border-green-500/30" },
  agent_start:   { label: "⚡ WORKING",       cls: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
};

interface Props {
  entries: DebateEntry[];
}

export default function DebateLog({ entries }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length]);

  if (entries.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
        Waiting for agents to convene...
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
      {entries.map((entry, i) => {
        const badge = eventBadge[entry.type];
        const color = agentColors[entry.agent] ?? "text-gray-400";

        return (
          <div
            key={i}
            className="fade-in p-3 bg-card/40 border border-border/30 rounded-lg"
          >
            {/* Header row */}
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-xs font-bold ${color}`}>{entry.agent}</span>
              {entry.round > 0 && (
                <span className="text-[10px] text-muted-foreground">· Round {entry.round}</span>
              )}
              {badge && (
                <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full border ${badge.cls}`}>
                  {badge.label}
                </span>
              )}
              <span className="text-[10px] text-muted-foreground ml-auto">
                {new Date(entry.timestamp).toLocaleTimeString()}
              </span>
            </div>

            {/* Content */}
            <p className="text-xs text-foreground/80 leading-relaxed whitespace-pre-wrap line-clamp-6">
              {entry.content}
            </p>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
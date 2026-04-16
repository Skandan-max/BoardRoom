"use client";

import { AgentName, AgentStatus } from "@/lib/types";

const AGENT_META: Record<AgentName, { icon: string; color: string; role: string }> = {
  Strategist: { icon: "🧭", color: "blue",   role: "Visionary Strategist" },
  Auditor:    { icon: "🔥", color: "red",    role: "Adversarial Auditor" },
  Quant:      { icon: "📊", color: "green",  role: "Quantitative Economist" },
  Talent:     { icon: "🏗️", color: "yellow", role: "Talent Architect" },
  Manager:    { icon: "⚖️", color: "purple", role: "Executive Manager" },
  System:     { icon: "⚙️", color: "gray",   role: "System" },
};

const colorMap: Record<string, { border: string; bg: string; text: string; ring: string }> = {
  blue:   { border: "border-blue-500/40",   bg: "bg-blue-500/10",   text: "text-blue-400",   ring: "ring-blue-500/50" },
  red:    { border: "border-red-500/40",    bg: "bg-red-500/10",    text: "text-red-400",    ring: "ring-red-500/50" },
  green:  { border: "border-green-500/40",  bg: "bg-green-500/10",  text: "text-green-400",  ring: "ring-green-500/50" },
  yellow: { border: "border-yellow-500/40", bg: "bg-yellow-500/10", text: "text-yellow-400", ring: "ring-yellow-500/50" },
  purple: { border: "border-purple-500/40", bg: "bg-purple-500/10", text: "text-purple-400", ring: "ring-purple-500/50" },
  gray:   { border: "border-gray-500/40",   bg: "bg-gray-500/10",   text: "text-gray-400",   ring: "ring-gray-500/50" },
};

interface Props {
  name: AgentName;
  status: AgentStatus;
}

export default function AgentCard({ name, status }: Props) {
  const meta = AGENT_META[name] ?? AGENT_META.System;
  const c = colorMap[meta.color];
  const isThinking = status.status === "thinking";
  const isComplete = status.status === "complete";

  return (
    <div
      className={`relative p-4 rounded-xl border ${c.border} ${c.bg} transition-all duration-300
        ${isThinking ? `ring-1 ${c.ring} glow-active` : ""}
        ${isComplete ? "opacity-90" : status.status === "idle" ? "opacity-50" : ""}
      `}
    >
      {/* Status dot */}
      <div className="absolute top-3 right-3">
        {isThinking ? (
          <div className={`w-2 h-2 rounded-full bg-current ${c.text} animate-pulse`} />
        ) : isComplete ? (
          <div className="w-2 h-2 rounded-full bg-green-400" />
        ) : (
          <div className="w-2 h-2 rounded-full bg-muted-foreground/30" />
        )}
      </div>

      <div className="text-2xl mb-2">{meta.icon}</div>
      <div className={`text-xs font-bold uppercase tracking-wider ${c.text}`}>{name}</div>
      <div className="text-[10px] text-muted-foreground mb-3">{meta.role}</div>

      {/* Status message */}
      <div className="text-[11px] text-foreground/70 min-h-[32px]">
        {isThinking ? (
          <span className="cursor">{status.lastMessage.slice(0, 60)}</span>
        ) : isComplete ? (
          <span className="text-green-400/80">✓ Round {status.round} complete</span>
        ) : (
          <span className="text-muted-foreground/50">Standing by...</span>
        )}
      </div>

      {/* Round badge */}
      {status.round > 0 && (
        <div className={`mt-2 inline-block text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full ${c.bg} ${c.text} border ${c.border}`}>
          Round {status.round}
        </div>
      )}
    </div>
  );
}
"use client";

import { InvestabilityScores } from "@/lib/types";
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from "recharts";

const SCORE_META = [
  { key: "market_readiness", label: "Market Readiness",   icon: "🌍", desc: "Market size & timing" },
  { key: "unit_economics",   label: "Unit Economics",     icon: "💰", desc: "LTV/CAC & burn health" },
  { key: "risk_level",       label: "Risk Resilience",    icon: "🛡️", desc: "100 = lowest risk" },
  { key: "overall",          label: "Overall Score",      icon: "⭐", desc: "Board's final rating" },
] as const;

function ScoreMeter({ value, label }: { value: number; label: string }) {
  const color = value >= 70 ? "bg-green-500" : value >= 50 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-bold text-foreground">{value}/100</span>
      </div>
      <div className="h-2 bg-muted/30 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-1000`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export default function ScoreCard({ scores }: { scores: InvestabilityScores }) {
  const radarData = [
    { subject: "Market", A: scores.market_readiness },
    { subject: "Economics", A: scores.unit_economics },
    { subject: "Risk", A: scores.risk_level },
    { subject: "Overall", A: scores.overall },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Radar */}
      <div className="bg-card/30 border border-border/40 rounded-xl p-4">
        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider mb-4">
          📡 Investability Radar
        </h3>
        <ResponsiveContainer width="100%" height={220}>
          <RadarChart data={radarData}>
            <PolarGrid stroke="rgba(255,255,255,0.1)" />
            <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <Radar
              name="Score"
              dataKey="A"
              stroke="rgb(147,51,234)"
              fill="rgb(147,51,234)"
              fillOpacity={0.25}
              strokeWidth={2}
            />
            <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", fontSize: 11 }}
            formatter={(v: any) => [
                `${v}/100`, 
                "Score"
            ] as [React.ReactNode, React.ReactNode]}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Score bars */}
      <div className="bg-card/30 border border-border/40 rounded-xl p-4 space-y-5">
        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
          📊 Score Breakdown
        </h3>
        {SCORE_META.map(({ key, label, icon, desc }) => (
          <div key={key}>
            <div className="flex items-center gap-1.5 mb-1">
              <span>{icon}</span>
              <ScoreMeter value={scores[key]} label={label} />
            </div>
            <p className="text-[10px] text-muted-foreground ml-5">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
"use client";

import { useState } from "react";
import { Dossier as DossierType } from "@/lib/types";
import ScoreCard from "./ScoreCard";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const VERDICT_STYLE: Record<string, { cls: string; emoji: string; label: string }> = {
  INVEST:      { cls: "bg-green-500/20 border-green-500/50 text-green-400", emoji: "✅", label: "Board Recommends Investment" },
  CONDITIONAL: { cls: "bg-yellow-500/20 border-yellow-500/50 text-yellow-400", emoji: "⚠️", label: "Conditional — Address Flaws First" },
  PASS:        { cls: "bg-red-500/20 border-red-500/50 text-red-400", emoji: "❌", label: "Board Passes — Fundamental Issues" },
};

const HEALTH_STYLE: Record<string, string> = {
  STRONG:      "text-green-400",
  ACCEPTABLE:  "text-blue-400",
  CONCERNING:  "text-yellow-400",
  CRITICAL:    "text-red-400",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="bg-card/30 border border-border/40 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
      >
        <span className="text-xs font-bold text-foreground uppercase tracking-wider">{title}</span>
        <span className="text-muted-foreground text-xs">{open ? "▲" : "▼"}</span>
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

export default function Dossier({ dossier, startupIdea }: { dossier: DossierType; startupIdea: string }) {
  const verdict = VERDICT_STYLE[dossier.verdict] ?? VERDICT_STYLE.CONDITIONAL;

  return (
    <div className="space-y-4 fade-in">
      {/* Verdict banner */}
      <div className={`p-5 rounded-xl border ${verdict.cls} text-center`}>
        <div className="text-3xl mb-2">{verdict.emoji}</div>
        <div className="text-sm font-bold mb-1">{verdict.label}</div>
        <div className="text-xs opacity-80 italic">"{dossier.one_line_verdict}"</div>
      </div>

      {/* Header */}
      <div className="flex items-center gap-3 px-1">
        <div>
          <h2 className="text-lg font-bold text-foreground">Investment Dossier</h2>
          <p className="text-xs text-muted-foreground">"{startupIdea}"</p>
        </div>
      </div>

      {/* Investability Scorecard */}
      <ScoreCard scores={dossier.investability_scores} />

      {/* Executive Summary */}
      <Section title="📋 Executive Summary">
        <p className="text-sm text-foreground/80 leading-relaxed">{dossier.executive_summary}</p>
        <div className="mt-3 p-3 bg-primary/10 border border-primary/20 rounded-lg">
          <div className="text-[11px] text-muted-foreground mb-1">Recommended Model</div>
          <p className="text-xs text-foreground leading-relaxed">{dossier.recommended_model}</p>
        </div>
      </Section>

      {/* Risk Analysis */}
      <Section title="⚠️ Risk Analysis">
        {dossier.risk_analysis.fatal_flaws.length > 0 && (
          <div className="mb-4">
            <div className="text-[11px] font-semibold text-red-400 mb-2">Fatal Flaws</div>
            {dossier.risk_analysis.fatal_flaws.map((f, i) => (
              <div key={i} className="flex gap-2 mb-1 text-xs text-red-300/80">
                <span>⚠️</span> {f}
              </div>
            ))}
          </div>
        )}
        <div className="mb-4">
          <div className="text-[11px] font-semibold text-yellow-400 mb-2">Major Risks</div>
          {dossier.risk_analysis.major_risks.map((r, i) => (
            <div key={i} className="flex gap-2 mb-1 text-xs text-foreground/70">
              <span>🔴</span> {r}
            </div>
          ))}
        </div>
        <div>
          <div className="text-[11px] font-semibold text-green-400 mb-2">Mitigations</div>
          {dossier.risk_analysis.mitigations.map((m, i) => (
            <div key={i} className="flex gap-2 mb-1 text-xs text-foreground/70">
              <span>✅</span> {m}
            </div>
          ))}
        </div>
      </Section>

      {/* Financial Simulation */}
      <Section title="💰 Financial Simulation">
        <div className={`text-xs font-bold mb-3 ${HEALTH_STYLE[dossier.financial_health.rating]}`}>
          Financial Health: {dossier.financial_health.rating}
        </div>
        <p className="text-xs text-foreground/70 mb-4 leading-relaxed">
          {dossier.financial_health.key_metrics_summary}
        </p>

        {/* Key metrics grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {[
            { label: "LTV", value: `$${dossier.unit_economics.ltv.toLocaleString()}` },
            { label: "CAC", value: `$${dossier.unit_economics.cac.toLocaleString()}` },
            { label: "LTV/CAC", value: `${dossier.unit_economics.ltv_cac_ratio}x` },
            { label: "Runway", value: `${dossier.unit_economics.runway_months} mo` },
          ].map(({ label, value }) => (
            <div key={label} className="bg-card/50 border border-border/30 rounded-lg p-3 text-center">
              <div className="text-lg font-bold text-primary">{value}</div>
              <div className="text-[10px] text-muted-foreground">{label}</div>
            </div>
          ))}
        </div>

        {/* 12-month MRR chart */}
        {dossier.unit_economics.projections_12mo?.length > 0 && (
          <div>
            <div className="text-[11px] text-muted-foreground mb-2">12-Month MRR Projection</div>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={dossier.unit_economics.projections_12mo}>
                <defs>
                  <linearGradient id="mrrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="rgb(147,51,234)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="rgb(147,51,234)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#64748b" }} tickFormatter={(v) => `M${v}`} />
                <YAxis tick={{ fontSize: 10, fill: "#64748b" }} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                <Tooltip
                contentStyle={{ background: "#0f172a", border: "1px solid #334155", fontSize: 11 }}
                formatter={(value: any) => {
                    const numValue = value ? Number(value) : 0;
                    return [`$${numValue.toLocaleString()}`, "MRR"] as [React.ReactNode, React.ReactNode];
                }}
                />
                <Area type="monotone" dataKey="mrr" stroke="rgb(147,51,234)" fill="url(#mrrGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </Section>

      {/* Talent Roadmap */}
      <Section title="🏗️ 90-Day Talent Roadmap">
        <p className="text-xs text-foreground/80 leading-relaxed whitespace-pre-wrap">
          {dossier.talent_roadmap_summary}
        </p>
      </Section>

      {/* Debate History summary */}
      <Section title="🥊 Full Debate History">
        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {dossier.debate_history?.map((e, i) => (
            <div key={i} className="p-3 bg-card/40 border border-border/20 rounded-lg">
              <div className="text-[11px] font-bold text-primary mb-1">
                {e.agent} · Round {e.round}
              </div>
              <p className="text-[11px] text-foreground/70 leading-relaxed line-clamp-4">
                {e.content}
              </p>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
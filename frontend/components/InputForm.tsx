"use client";

import { useState } from "react";

const EXAMPLES = [
  "An AI-powered meal planning app that learns from your grocery receipts",
  "A B2B SaaS platform that automates compliance audits for fintech startups",
  "A marketplace connecting independent coffee shops with local roasters",
  "A tool that converts Figma designs into production-ready React components",
];

export default function InputForm({ onSubmit }: { onSubmit: (idea: string) => void }) {
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = () => {
    if (!idea.trim()) return;
    setLoading(true);
    onSubmit(idea.trim());
  };

  return (
    <div className="min-h-[calc(100vh-65px)] flex flex-col items-center justify-center px-6 py-12">
      {/* Hero */}
      <div className="text-center mb-12 max-w-2xl">
        <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-full px-4 py-1.5 text-xs text-primary mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          5 AI Board Members · Live Debate · Investment Dossier
        </div>
        <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4 leading-tight">
          Validate Your Startup<br />
          <span className="text-primary">Before You Build</span>
        </h2>
        <p className="text-muted-foreground text-lg">
          Submit any startup idea — even one sentence — and watch 5 specialist AI agents
          debate, challenge, and stress-test it into a full Investment Dossier.
        </p>
      </div>

      {/* Input */}
      <div className="w-full max-w-2xl space-y-4">
        <div className="relative">
          <textarea
            className="w-full min-h-[120px] bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            placeholder="Describe your startup idea... (even one sentence works — the agents will fill in the gaps)"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.metaKey) handleSubmit();
            }}
          />
          <div className="absolute bottom-3 right-3 text-xs text-muted-foreground">
            {idea.length} chars · ⌘↵ to submit
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={!idea.trim() || loading}
          className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {loading ? "Convening the Board..." : "Convene The Boardroom →"}
        </button>

        {/* Examples */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground text-center">Try an example:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => setIdea(ex)}
                className="text-left text-xs p-3 bg-card/50 border border-border/50 rounded-lg hover:border-primary/40 hover:bg-primary/5 transition-all text-muted-foreground hover:text-foreground"
              >
                "{ex}"
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Agent preview */}
      <div className="mt-16 grid grid-cols-2 sm:grid-cols-5 gap-3 w-full max-w-2xl">
        {[
          { name: "Strategist", icon: "🧭", desc: "Builds 3 models" },
          { name: "Auditor", icon: "🔥", desc: "Finds fatal flaws" },
          { name: "Quant", icon: "📊", desc: "Models the math" },
          { name: "Talent", icon: "🏗️", desc: "Plans first hires" },
          { name: "Manager", icon: "⚖️", desc: "Writes dossier" },
        ].map((a) => (
          <div key={a.name} className="text-center p-3 bg-card/30 border border-border/30 rounded-xl">
            <div className="text-2xl mb-1">{a.icon}</div>
            <div className="text-xs font-semibold text-foreground">{a.name}</div>
            <div className="text-[10px] text-muted-foreground">{a.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
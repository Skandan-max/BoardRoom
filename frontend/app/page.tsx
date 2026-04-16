"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import InputForm from "@/components/InputForm";
import LiveWarRoom from "@/components/LiveWarRoom";
import Dossier from "@/components/Dossier";
import { SSEEvent, DebateEntry, AgentStatus, AgentName, Dossier as DossierType } from "@/lib/types";

const AGENTS: AgentName[] = ["Strategist", "Auditor", "Quant", "Talent", "Manager"];

const initialAgentStatuses = (): Record<AgentName, AgentStatus> =>
  Object.fromEntries(
    AGENTS.map((a) => [a, { status: "idle", lastMessage: "", round: 0 }])
  ) as Record<AgentName, AgentStatus>;

export default function HomePage() {
  const [phase, setPhase] = useState<"input" | "running" | "complete">("input");
  const [sessionId, setSessionId] = useState<string>("");
  const [startupIdea, setStartupIdea] = useState<string>("");
  const [agentStatuses, setAgentStatuses] = useState<Record<AgentName, AgentStatus>>(initialAgentStatuses());
  const [debateLog, setDebateLog] = useState<DebateEntry[]>([]);
  const [dossier, setDossier] = useState<DossierType | null>(null);
  const [currentRound, setCurrentRound] = useState(0);
  const [roundLabel, setRoundLabel] = useState("Initializing...");
  const [error, setError] = useState<string>("");
  const eventSourceRef = useRef<EventSource | null>(null);

  const updateAgent = useCallback((agent: AgentName, patch: Partial<AgentStatus>) => {
    setAgentStatuses((prev) => ({
      ...prev,
      [agent]: { ...prev[agent], ...patch },
    }));
  }, []);

  const handleEvent = useCallback((event: SSEEvent) => {
    const { type, agent, message, content, round, dossier: dos } = event;

    switch (type) {
      case "debate_round":
        setCurrentRound(round);
        setRoundLabel(message);
        break;

      case "agent_start":
        updateAgent(agent, { status: "thinking", lastMessage: message, round });
        setDebateLog((prev) => [...prev, { agent, content: message, round, type, timestamp: event.timestamp }]);
        break;

      case "agent_complete":
        updateAgent(agent, { status: "complete", lastMessage: message, round });
        if (content) {
          setDebateLog((prev) => [...prev, { agent, content, round, type, timestamp: event.timestamp }]);
        }
        break;

      case "fatal_flaw":
        updateAgent("Manager", { status: "thinking", lastMessage: message, round });
        setDebateLog((prev) => [...prev, { agent: "Manager", content: message, round, type, timestamp: event.timestamp }]);
        break;

      case "pivot":
        updateAgent("Strategist", { status: "complete", lastMessage: "Pivot complete", round });
        if (content) {
          setDebateLog((prev) => [...prev, { agent: "Strategist", content, round, type, timestamp: event.timestamp }]);
        }
        break;

      case "complete":
        AGENTS.forEach((a) => {
          if (agentStatuses[a].status !== "idle") {
            updateAgent(a, { status: "complete" });
          }
        });
        updateAgent("Manager", { status: "complete", lastMessage: "Dossier compiled." });
        if (dos) {
          setDossier(dos);
          setPhase("complete");
        }
        break;

      case "error":
        setError(message || "An unexpected error occurred.");
        break;
    }
  }, [updateAgent, agentStatuses]);

  const handleSubmit = async (idea: string) => {
    setStartupIdea(idea);
    setPhase("running");
    setDebateLog([]);
    setAgentStatuses(initialAgentStatuses());
    setDossier(null);
    setError("");

    try {
      const res = await fetch("http://localhost:8000/api/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startup_idea: idea }),
      });

      if (!res.ok) throw new Error("Failed to start session");
      const data = await res.json();
      setSessionId(data.session_id);
    } catch (e) {
      setError("Failed to connect to The Boardroom backend. Is it running?");
      setPhase("input");
    }
  };

  // Connect SSE once we have a sessionId
  useEffect(() => {
    if (!sessionId) return;

    const es = new EventSource(`http://localhost:8000/api/stream/${sessionId}`);
    eventSourceRef.current = es;

    es.onmessage = (e) => {
      const event: SSEEvent = JSON.parse(e.data);
      if (event.type === "done") {
        es.close();
        return;
      }
      handleEvent(event);
    };

    es.onerror = () => {
      setError("Connection to The Boardroom lost.");
      es.close();
    };

    return () => es.close();
  }, [sessionId]);

  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 px-6 py-4 flex items-center justify-between sticky top-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center text-sm">
            🏛️
          </div>
          <div>
            <h1 className="text-sm font-bold text-foreground tracking-widest uppercase">
              The Boardroom
            </h1>
            <p className="text-xs text-muted-foreground">Autonomous Startup Validation Engine</p>
          </div>
        </div>
        {phase !== "input" && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className={`w-2 h-2 rounded-full ${phase === "running" ? "bg-primary animate-pulse" : "bg-green-500"}`} />
            {phase === "running" ? roundLabel : "Session Complete"}
          </div>
        )}
        {phase !== "input" && (
          <button
            onClick={() => { setPhase("input"); setSessionId(""); }}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors border border-border/50 rounded px-3 py-1"
          >
            New Session
          </button>
        )}
      </header>

      {/* Error banner */}
      {error && (
        <div className="mx-6 mt-4 p-3 bg-destructive/20 border border-destructive/50 rounded-lg text-sm text-destructive-foreground">
          {error}
        </div>
      )}

      {/* Phases */}
      {phase === "input" && <InputForm onSubmit={handleSubmit} />}

      {(phase === "running" || phase === "complete") && (
        <div className="px-6 py-6 space-y-6">
          <LiveWarRoom
            agentStatuses={agentStatuses}
            debateLog={debateLog}
            currentRound={currentRound}
            startupIdea={startupIdea}
            isRunning={phase === "running"}
          />
          {phase === "complete" && dossier && (
            <Dossier dossier={dossier} startupIdea={startupIdea} />
          )}
        </div>
      )}
    </main>
  );
}
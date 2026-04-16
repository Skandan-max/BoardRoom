export type AgentName = "Strategist" | "Auditor" | "Quant" | "Talent" | "Manager" | "System";

export type EventType =
  | "agent_start"
  | "agent_complete"
  | "debate_round"
  | "fatal_flaw"
  | "pivot"
  | "complete"
  | "error"
  | "done";

export interface SSEEvent {
  type: EventType;
  agent: AgentName;
  message: string;
  content: string;
  round: number;
  timestamp: string;
  dossier?: Dossier;
}

export interface DebateEntry {
  agent: AgentName;
  content: string;
  round: number;
  type: EventType;
  timestamp: string;
}

export interface AgentStatus {
  status: "idle" | "thinking" | "complete" | "error";
  lastMessage: string;
  round: number;
}

export interface InvestabilityScores {
  market_readiness: number;
  unit_economics: number;
  risk_level: number;
  overall: number;
}

export interface Dossier {
  executive_summary: string;
  recommended_model: string;
  risk_analysis: {
    fatal_flaws: string[];
    major_risks: string[];
    mitigations: string[];
  };
  financial_health: {
    rating: "STRONG" | "ACCEPTABLE" | "CONCERNING" | "CRITICAL";
    key_metrics_summary: string;
    assumptions: string[];
  };
  talent_roadmap_summary: string;
  investability_scores: InvestabilityScores;
  verdict: "INVEST" | "CONDITIONAL" | "PASS";
  one_line_verdict: string;
  debate_history: DebateEntry[];
  unit_economics: {
    ltv: number;
    cac: number;
    ltv_cac_ratio: number;
    monthly_burn: number;
    runway_months: number;
    break_even_users: number;
    payback_months: number;
    projections_12mo: { month: number; customers: number; mrr: number }[];
  };
}
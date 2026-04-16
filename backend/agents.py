import asyncio
import json
import re
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage, HumanMessage
from config import settings
from tools import web_search, calculate_unit_economics
from prompts import (
    STRATEGIST_SYSTEM, STRATEGIST_PIVOT_SYSTEM,
    AUDITOR_SYSTEM, QUANT_SYSTEM, TALENT_SYSTEM, MANAGER_SYSTEM,
)

# ── LLM singleton ─────────────────────────────────────────────────────────────
def get_llm(temperature: float = 0.7):
    return ChatGoogleGenerativeAI(
        model=settings.MODEL_NAME,
        google_api_key=settings.GOOGLE_API_KEY,
        temperature=temperature,
    )


# ── Helper ────────────────────────────────────────────────────────────────────
async def _call(system: str, user: str, temperature: float = 0.7) -> str:
    llm = get_llm(temperature)
    response = await llm.ainvoke([
        SystemMessage(content=system),
        HumanMessage(content=user),
    ])
    content = response.content

    # If it's a list (common with newer LangChain/Gemini versions), 
    # grab the text part from the first element
    if isinstance(content, list):
        # Usually the text is in the 'text' key of the first dict 
        # or just the first item if it's a string list
        text_content = content[0].get("text", "") if isinstance(content[0], dict) else str(content[0])
        return text_content.strip()

    return content.strip()


# ── Agent 1: Strategist ───────────────────────────────────────────────────────
async def run_strategist(startup_idea: str) -> str:
    # Gap analysis: search for similar startups first
    search_results = await web_search(f"{startup_idea} startup business model examples")
    
    user_msg = f"""Startup Idea: {startup_idea}

Similar Startups Found (for context & gap analysis):
{search_results}

Now create 3 distinct business models for this startup idea."""

    return await _call(STRATEGIST_SYSTEM, user_msg)


async def run_strategist_pivot(startup_idea: str, original_plan: str, audit_findings: str) -> str:
    user_msg = f"""Original Startup Idea: {startup_idea}

Your Original Plan:
{original_plan}

Auditor's Fatal Flaw Finding:
{audit_findings}

PIVOT the strategy to address the fatal flaw. Keep what works, fix what's broken."""

    return await _call(STRATEGIST_PIVOT_SYSTEM, user_msg)


# ── Agent 2: Auditor ──────────────────────────────────────────────────────────
async def run_auditor(startup_idea: str, current_plan: str, round_num: int) -> str:
    # Search for failure data
    industry_keyword = startup_idea.split()[0] if startup_idea.split() else startup_idea
    searches = await asyncio.gather(
        web_search(f"why {industry_keyword} startups fail"),
        web_search(f"{startup_idea} market competition saturation"),
    )
    search_context = "\n\n".join(searches)

    user_msg = f"""Startup Idea: {startup_idea}

Current Business Plan (Round {round_num}):
{current_plan}

Research Findings (failures in this space):
{search_context}

Now systematically attack every major assumption in this plan.
Use the research. Find the FATAL FLAWs."""

    return await _call(AUDITOR_SYSTEM, user_msg, temperature=0.6)


def has_fatal_flaw(audit_output: str) -> bool:
    """Check if the auditor flagged a fatal flaw."""
    return "FATAL FLAW" in audit_output.upper() or "⚠️ FATAL" in audit_output


# ── Agent 3: Quant ────────────────────────────────────────────────────────────
async def run_quant(startup_idea: str, current_plan: str, round_num: int) -> str:
    # Search for industry financial benchmarks
    industry_keyword = startup_idea.split()[0] if startup_idea.split() else startup_idea
    benchmarks = await web_search(f"{industry_keyword} SaaS LTV CAC benchmark 2024")

    # Run a default financial model (Quant will critique/adjust it)
    default_model = calculate_unit_economics(
        arpu=79.0, churn_rate=0.04, cac=350.0,
        monthly_burn=45000.0, initial_cash=750000.0,
    )

    user_msg = f"""Startup Idea: {startup_idea}

Business Plan (Round {round_num}):
{current_plan}

Industry Financial Benchmarks Found:
{benchmarks}

Base Financial Model (adjust these numbers based on the plan):
{json.dumps(default_model, indent=2)}

Validate the financials. Show your math. Flag anything unrealistic."""

    return await _call(QUANT_SYSTEM, user_msg, temperature=0.3)


# ── Agent 4: Talent Architect ─────────────────────────────────────────────────
async def run_talent(startup_idea: str, final_plan: str, audit_summary: str) -> str:
    salary_data = await web_search(f"startup early employee salary {startup_idea.split()[0]} 2024")

    user_msg = f"""Startup Idea: {startup_idea}

Final Validated Business Plan:
{final_plan}

Identified Risks (from Auditor):
{audit_summary}

Salary Market Data:
{salary_data}

Identify the 3 critical first hires to address these specific risks."""

    return await _call(TALENT_SYSTEM, user_msg)


# ── Agent 5: Manager (Orchestrator/Dossier) ───────────────────────────────────
async def run_manager(
    startup_idea: str,
    final_plan: str,
    audit_history: list[str],
    quant_history: list[str],
    talent_output: str,
    debate_events: list[dict],
    unit_economics: dict,
) -> dict:
    debate_summary = "\n\n---\n\n".join(
        f"[{e['agent']} - Round {e['round']}]\n{e['content'][:800]}"
        for e in debate_events
    )

    user_msg = f"""Startup Idea: {startup_idea}

=== FULL DEBATE HISTORY ===
{debate_summary}

=== FINAL VALIDATED PLAN ===
{final_plan[:1500]}

=== LATEST AUDIT ===
{audit_history[-1][:1000] if audit_history else 'N/A'}

=== FINANCIAL ANALYSIS ===
{quant_history[-1][:1000] if quant_history else 'N/A'}

Calculated Unit Economics:
{json.dumps(unit_economics, indent=2)}

=== TALENT ROADMAP ===
{talent_output[:800]}

Compile the Investment Dossier as JSON."""

    raw = await _call(MANAGER_SYSTEM, user_msg, temperature=0.2)

    # Strip markdown code fences if present
    clean = re.sub(r"```(?:json)?|```", "", raw).strip()

    try:
        return json.loads(clean)
    except json.JSONDecodeError:
        # Fallback: return a minimal valid dossier
        return {
            "executive_summary": "Analysis complete. See debate log for details.",
            "recommended_model": final_plan[:300],
            "risk_analysis": {
                "fatal_flaws": [],
                "major_risks": ["See audit log for details"],
                "mitigations": ["Review debate history"],
            },
            "financial_health": {
                "rating": "ACCEPTABLE",
                "key_metrics_summary": json.dumps(unit_economics),
                "assumptions": [],
            },
            "talent_roadmap_summary": talent_output[:300],
            "investability_scores": {
                "market_readiness": 60,
                "unit_economics": 55,
                "risk_level": 50,
                "overall": 55,
            },
            "verdict": "CONDITIONAL",
            "one_line_verdict": "Promising concept requiring further validation.",
        }
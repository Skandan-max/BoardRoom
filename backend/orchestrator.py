import asyncio
import json
from datetime import datetime
from typing import Callable, Awaitable

from agents import (
    run_strategist, run_strategist_pivot, run_auditor, has_fatal_flaw,
    run_quant, run_talent, run_manager,
)
from tools import calculate_unit_economics
from database import save_event, save_dossier


Emitter = Callable[[dict], Awaitable[None]]


async def run_boardroom(session_id: str, startup_idea: str, emit: Emitter):
    """
    Full 5-agent debate loop. Calls `emit` with each SSE event dict.
    """
    debate_events: list[dict] = []
    audit_history: list[str] = []
    quant_history: list[str] = []
    current_plan: str = ""

    def now():
        return datetime.utcnow().isoformat()

    async def push(type_: str, agent: str, message: str = "",
                   content: str = "", round_: int = 0, **kwargs):
        event = {
            "type": type_,
            "agent": agent,
            "message": message,
            "content": content,
            "round": round_,
            "timestamp": now(),
            **kwargs,
        }
        await emit(event)
        if content:
            debate_events.append({
                "agent": agent, "content": content,
                "round": round_, "type": type_,
            })
            await save_event(session_id, round_, agent, type_, content)

    try:
        # ── PHASE 1: Initial Strategy ─────────────────────────────────────────
        await push("debate_round", "Manager",
                   "📋 The Boardroom is now in session. Phase 1: Strategy.",
                   round_=0)

        await push("agent_start", "Strategist",
                   f"Analyzing '{startup_idea}' and researching the market...",
                   round_=0)

        current_plan = await run_strategist(startup_idea)

        await push("agent_complete", "Strategist",
                   "Strategy draft complete.",
                   content=current_plan, round_=0)

        # Small delay to avoid rate limits
        await asyncio.sleep(2)

        # ── PHASE 2: Debate Loop (2 rounds) ───────────────────────────────────
        for round_num in range(1, 3):
            await push("debate_round", "Manager",
                       f"🥊 Starting Debate Round {round_num} of 2",
                       round_=round_num)

            # --- Auditor ---
            await push("agent_start", "Auditor",
                       f"Researching failure modes for this market (Round {round_num})...",
                       round_=round_num)

            audit_result = await run_auditor(startup_idea, current_plan, round_num)
            audit_history.append(audit_result)

            await push("agent_complete", "Auditor",
                       "Audit complete.",
                       content=audit_result, round_=round_num)

            await asyncio.sleep(2)

            # --- Fatal flaw check + pivot ---
            if has_fatal_flaw(audit_result):
                await push("fatal_flaw", "Manager",
                           f"⚠️ FATAL FLAW detected in Round {round_num}! Forcing Strategist to pivot.",
                           round_=round_num)

                await push("agent_start", "Strategist",
                           "Pivoting strategy to address the fatal flaw...",
                           round_=round_num)

                current_plan = await run_strategist_pivot(
                    startup_idea, current_plan, audit_result
                )

                await push("pivot", "Strategist",
                           "Pivot complete. New strategy submitted.",
                           content=current_plan, round_=round_num)

                await asyncio.sleep(2)

            # --- Quant ---
            await push("agent_start", "Quant",
                       f"Running financial simulations (Round {round_num})...",
                       round_=round_num)

            quant_result = await run_quant(startup_idea, current_plan, round_num)
            quant_history.append(quant_result)

            await push("agent_complete", "Quant",
                       "Financial model complete.",
                       content=quant_result, round_=round_num)

            await asyncio.sleep(2)

        # ── PHASE 3: Talent Architect ─────────────────────────────────────────
        await push("agent_start", "Talent",
                   "Identifying the 3 critical first hires based on risk profile...",
                   round_=3)

        talent_result = await run_talent(
            startup_idea, current_plan, audit_history[-1]
        )

        await push("agent_complete", "Talent",
                   "Talent roadmap complete.",
                   content=talent_result, round_=3)

        await asyncio.sleep(2)

        # ── PHASE 4: Final Dossier ────────────────────────────────────────────
        await push("agent_start", "Manager",
                   "📊 Compiling the Investment Dossier...",
                   round_=4)

        unit_econ = calculate_unit_economics()  # Manager will refine in text

        dossier = await run_manager(
            startup_idea=startup_idea,
            final_plan=current_plan,
            audit_history=audit_history,
            quant_history=quant_history,
            talent_output=talent_result,
            debate_events=debate_events,
            unit_economics=unit_econ,
        )

        # Attach the full debate log to the dossier
        dossier["debate_history"] = debate_events
        dossier["unit_economics"] = unit_econ

        await save_dossier(session_id, dossier)

        await push("complete", "Manager",
                   "✅ Investment Dossier ready.",
                   content="Boardroom session complete.",
                   round_=4,
                   dossier=dossier)

    except Exception as exc:
        await push("error", "System",
                   f"❌ Error: {str(exc)}",
                   round_=0)
        raise
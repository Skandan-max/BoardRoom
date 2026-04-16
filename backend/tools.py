import asyncio
from functools import partial
from duckduckgo_search import DDGS


# ── Web Search ────────────────────────────────────────────────────────────────

def _sync_search(query: str, max_results: int = 5) -> list[dict]:
    try:
        with DDGS() as ddgs:
            return list(ddgs.text(query, max_results=max_results))
    except Exception:
        return []


async def web_search(query: str, max_results: int = 5) -> str:
    loop = asyncio.get_event_loop()
    results = await loop.run_in_executor(None, partial(_sync_search, query, max_results))

    if not results:
        return f"No web results found for: {query}"

    lines = []
    for r in results:
        title = r.get("title", "No title")
        body  = r.get("body", "")[:300]
        href  = r.get("href", "")
        lines.append(f"• **{title}**\n  {body}\n  Source: {href}")

    return "\n\n".join(lines)


# ── Financial Calculator ──────────────────────────────────────────────────────

def calculate_unit_economics(
    arpu: float = 50.0,           # avg monthly revenue per user ($)
    churn_rate: float = 0.05,     # monthly churn (5%)
    cac: float = 200.0,           # customer acquisition cost ($)
    monthly_burn: float = 30000.0,# monthly burn rate ($)
    initial_cash: float = 500000.0,# starting capital ($)
    monthly_growth_rate: float = 0.15,  # 15% MoM growth
) -> dict:
    ltv              = arpu / churn_rate if churn_rate > 0 else arpu * 36
    ltv_cac_ratio    = ltv / cac if cac > 0 else 0
    runway_months    = initial_cash / monthly_burn if monthly_burn > 0 else 999
    break_even_users = monthly_burn / arpu if arpu > 0 else 0
    payback_months   = cac / arpu if arpu > 0 else 999

    # 12-month MRR projection
    customers = 100
    projections = []
    for month in range(1, 13):
        customers = customers * (1 + monthly_growth_rate) * (1 - churn_rate)
        mrr = round(customers * arpu, 2)
        projections.append({"month": month, "customers": round(customers), "mrr": mrr})

    return {
        "ltv":               round(ltv, 2),
        "cac":               round(cac, 2),
        "ltv_cac_ratio":     round(ltv_cac_ratio, 2),
        "monthly_burn":      round(monthly_burn, 2),
        "runway_months":     round(runway_months, 1),
        "break_even_users":  round(break_even_users),
        "payback_months":    round(payback_months, 1),
        "projections_12mo":  projections,
    }
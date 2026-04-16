from pydantic import BaseModel
from typing import Any


class ValidateRequest(BaseModel):
    startup_idea: str


class SessionResponse(BaseModel):
    session_id: str
    message: str


class SSEEvent(BaseModel):
    type: str          # agent_start | agent_complete | debate_round | fatal_flaw | pivot | complete | error
    agent: str = ""
    message: str = ""
    content: str = ""
    round: int = 0
    timestamp: str = ""
    dossier: dict[str, Any] | None = None
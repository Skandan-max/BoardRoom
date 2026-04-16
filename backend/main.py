import asyncio
import json
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sse_starlette.sse import EventSourceResponse

from config import settings
from database import init_db, create_session, get_session, list_sessions
from schemas import ValidateRequest, SessionResponse
from orchestrator import run_boardroom


# ── Session state ─────────────────────────────────────────────────────────────
# Maps session_id → asyncio.Queue of SSE event dicts
active_sessions: dict[str, asyncio.Queue] = {}


# ── App lifespan ──────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    print(f"✅ Boardroom ready — model: {settings.MODEL_NAME}")
    yield


app = FastAPI(title="The Boardroom API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Routes ────────────────────────────────────────────────────────────────────

@app.post("/api/validate", response_model=SessionResponse)
async def validate_startup(req: ValidateRequest):
    if not req.startup_idea.strip():
        raise HTTPException(status_code=400, detail="startup_idea cannot be empty")

    session_id = str(uuid.uuid4())
    queue: asyncio.Queue = asyncio.Queue()
    active_sessions[session_id] = queue

    await create_session(session_id, req.startup_idea)

    # Run boardroom in background
    async def emitter(event: dict):
        await queue.put(event)

    async def background():
        try:
            await run_boardroom(session_id, req.startup_idea, emitter)
        finally:
            # Signal the SSE stream to close
            await queue.put({"type": "__done__"})

    asyncio.create_task(background())

    return SessionResponse(session_id=session_id, message="Boardroom session started")


@app.get("/api/stream/{session_id}")
async def stream_session(session_id: str):
    queue = active_sessions.get(session_id)
    if queue is None:
        raise HTTPException(status_code=404, detail="Session not found")

    async def event_generator():
        try:
            while True:
                event = await asyncio.wait_for(queue.get(), timeout=300.0)
                if event.get("type") == "__done__":
                    yield {"data": json.dumps({"type": "done"})}
                    break
                yield {"data": json.dumps(event)}
        except asyncio.TimeoutError:
            yield {"data": json.dumps({"type": "error", "message": "Session timed out"})}
        finally:
            active_sessions.pop(session_id, None)

    return EventSourceResponse(event_generator())


@app.get("/api/session/{session_id}")
async def get_session_data(session_id: str):
    session = await get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.get("dossier"):
        session["dossier"] = json.loads(session["dossier"])
    return session


@app.get("/api/sessions")
async def get_all_sessions():
    return await list_sessions()


@app.get("/health")
async def health():
    return {"status": "ok", "model": settings.MODEL_NAME}
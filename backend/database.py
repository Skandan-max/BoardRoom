import aiosqlite
import json
from datetime import datetime
from config import settings

DB = settings.DATABASE_PATH


async def init_db():
    async with aiosqlite.connect(DB) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                id          TEXT PRIMARY KEY,
                startup_idea TEXT NOT NULL,
                status      TEXT DEFAULT 'running',
                created_at  TEXT,
                dossier     TEXT
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS debate_events (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id  TEXT,
                round_num   INTEGER,
                agent       TEXT,
                event_type  TEXT,
                content     TEXT,
                timestamp   TEXT,
                FOREIGN KEY (session_id) REFERENCES sessions(id)
            )
        """)
        await db.commit()


async def create_session(session_id: str, startup_idea: str):
    async with aiosqlite.connect(DB) as db:
        await db.execute(
            "INSERT INTO sessions (id, startup_idea, status, created_at) VALUES (?, ?, ?, ?)",
            (session_id, startup_idea, "running", datetime.utcnow().isoformat()),
        )
        await db.commit()


async def save_dossier(session_id: str, dossier: dict):
    async with aiosqlite.connect(DB) as db:
        await db.execute(
            "UPDATE sessions SET status=?, dossier=? WHERE id=?",
            ("complete", json.dumps(dossier), session_id),
        )
        await db.commit()


async def save_event(session_id: str, round_num: int, agent: str,
                     event_type: str, content: str):
    async with aiosqlite.connect(DB) as db:
        await db.execute(
            """INSERT INTO debate_events
               (session_id, round_num, agent, event_type, content, timestamp)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (session_id, round_num, agent, event_type,
             content, datetime.utcnow().isoformat()),
        )
        await db.commit()


async def get_session(session_id: str) -> dict | None:
    async with aiosqlite.connect(DB) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute("SELECT * FROM sessions WHERE id=?", (session_id,))
        row = await cur.fetchone()
        if row:
            return dict(row)
    return None


async def list_sessions() -> list[dict]:
    async with aiosqlite.connect(DB) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            "SELECT id, startup_idea, status, created_at FROM sessions ORDER BY created_at DESC LIMIT 20"
        )
        rows = await cur.fetchall()
        return [dict(r) for r in rows]
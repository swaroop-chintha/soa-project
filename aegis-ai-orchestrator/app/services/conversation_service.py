import os
import json
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from app.config import settings

class ConversationService:
    def __init__(self):
        # We use a lightweight SQLite store for conversations in ./data
        self.db_path = "./data/aegis_conversations.db"
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self._init_db()

    def _get_connection(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self):
        with self._get_connection() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS conversations (
                    id TEXT PRIMARY KEY,
                    username TEXT NOT NULL,
                    role TEXT NOT NULL,
                    title TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            conn.execute("""
                CREATE TABLE IF NOT EXISTS messages (
                    id TEXT PRIMARY KEY,
                    conversation_id TEXT NOT NULL,
                    sender TEXT NOT NULL,
                    content TEXT NOT NULL,
                    sources TEXT,
                    chart TEXT,
                    tool_calls TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE
                )
            """)
            conn.execute("CREATE INDEX IF NOT EXISTS idx_conv_user ON conversations (username)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_msg_conv ON messages (conversation_id)")
            conn.commit()

    def get_or_create_conversation(self, conversation_id: Optional[str], username: str, role: str, title: str = "New Consultation") -> str:
        if conversation_id:
            with self._get_connection() as conn:
                row = conn.execute("SELECT id FROM conversations WHERE id = ? AND username = ?", (conversation_id, username)).fetchone()
                if row:
                    return str(row["id"])

        new_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        with self._get_connection() as conn:
            conn.execute(
                "INSERT INTO conversations (id, username, role, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                (new_id, username, role, title, now, now)
            )
            conn.commit()
        return new_id

    def add_message(
        self,
        conversation_id: str,
        sender: str,
        content: str,
        sources: Optional[List[Dict[str, Any]]] = None,
        chart: Optional[Dict[str, Any]] = None,
        tool_calls: Optional[List[Dict[str, Any]]] = None
    ) -> str:
        msg_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        with self._get_connection() as conn:
            conn.execute(
                "INSERT INTO messages (id, conversation_id, sender, content, sources, chart, tool_calls, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    msg_id,
                    conversation_id,
                    sender,
                    content,
                    json.dumps(sources) if sources else None,
                    json.dumps(chart) if chart else None,
                    json.dumps(tool_calls) if tool_calls else None,
                    now
                )
            )
            conn.execute("UPDATE conversations SET updated_at = ? WHERE id = ?", (now, conversation_id))
            conn.commit()
        return msg_id

    def list_user_conversations(self, username: str) -> List[Dict[str, Any]]:
        with self._get_connection() as conn:
            rows = conn.execute("""
                SELECT c.id, c.title, c.role, c.created_at, c.updated_at, COUNT(m.id) as message_count
                FROM conversations c
                LEFT JOIN messages m ON c.id = m.conversation_id
                WHERE c.username = ?
                GROUP BY c.id
                ORDER BY c.updated_at DESC
            """, (username,)).fetchall()
            return [dict(r) for r in rows]

    def get_conversation_history(self, conversation_id: str, username: str) -> Optional[Dict[str, Any]]:
        with self._get_connection() as conn:
            conv = conn.execute("SELECT * FROM conversations WHERE id = ? AND username = ?", (conversation_id, username)).fetchone()
            if not conv:
                return None

            messages = conn.execute("""
                SELECT id, sender, content, sources, chart, tool_calls, created_at
                FROM messages
                WHERE conversation_id = ?
                ORDER BY created_at ASC
            """, (conversation_id,)).fetchall()

            parsed_messages = []
            for m in messages:
                item = dict(m)
                item["sources"] = json.loads(item["sources"]) if item["sources"] else []
                item["chart"] = json.loads(item["chart"]) if item["chart"] else None
                item["tool_calls"] = json.loads(item["tool_calls"]) if item["tool_calls"] else []
                parsed_messages.append(item)

            result = dict(conv)
            result["messages"] = parsed_messages
            return result

    def delete_conversation(self, conversation_id: str, username: str) -> bool:
        with self._get_connection() as conn:
            cur = conn.execute("DELETE FROM conversations WHERE id = ? AND username = ?", (conversation_id, username))
            conn.commit()
            return cur.rowcount > 0

conversation_service = ConversationService()

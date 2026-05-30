"""
FaithGuide AI - Conversation Memory Service

SQLite-backed conversation memory manager. Stores user denomination,
message history, and conversation summaries for context continuity.
"""

import os
import json
import sqlite3
import uuid
from datetime import datetime
from typing import Optional
from dataclasses import dataclass


DB_PATH = os.path.join(os.path.dirname(__file__), "..", "db", "faithguide.db")


@dataclass
class Conversation:
    """Represents a conversation session."""
    id: str
    denomination: str
    created_at: str
    updated_at: str
    summary: Optional[str] = None
    title: Optional[str] = None


@dataclass
class Message:
    """Represents a single message in a conversation."""
    id: str
    conversation_id: str
    role: str  # "user" or "assistant"
    content: str
    timestamp: str
    metadata: Optional[dict] = None  # citations, denomination context, etc.


class MemoryManager:
    """
    Manages conversation persistence and retrieval using SQLite.
    
    Stores conversation metadata, message history, and summaries
    to maintain context across sessions.
    """

    def __init__(self, db_path: str = None):
        self.db_path = db_path or DB_PATH
        self._ensure_db_dir()
        self._init_db()

    def _ensure_db_dir(self):
        """Ensure the database directory exists."""
        db_dir = os.path.dirname(self.db_path)
        os.makedirs(db_dir, exist_ok=True)

    def _init_db(self):
        """Initialize database tables if they don't exist."""
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS conversations (
                    id TEXT PRIMARY KEY,
                    denomination TEXT NOT NULL DEFAULT 'non-denominational',
                    title TEXT,
                    summary TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
            """)
            conn.execute("""
                CREATE TABLE IF NOT EXISTS messages (
                    id TEXT PRIMARY KEY,
                    conversation_id TEXT NOT NULL,
                    role TEXT NOT NULL,
                    content TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    metadata TEXT,
                    FOREIGN KEY (conversation_id) REFERENCES conversations(id)
                )
            """)
            conn.execute("""
                CREATE INDEX IF NOT EXISTS idx_messages_conversation 
                ON messages(conversation_id, timestamp)
            """)
            conn.commit()

    def create_conversation(self, denomination: str = "non-denominational") -> Conversation:
        """
        Create a new conversation session.
        
        Args:
            denomination: Selected denomination for this conversation
        
        Returns:
            New Conversation object
        """
        now = datetime.utcnow().isoformat()
        conv = Conversation(
            id=str(uuid.uuid4()),
            denomination=denomination,
            created_at=now,
            updated_at=now,
        )
        
        with sqlite3.connect(self.db_path) as conn:
            conn.execute(
                "INSERT INTO conversations (id, denomination, created_at, updated_at) VALUES (?, ?, ?, ?)",
                (conv.id, conv.denomination, conv.created_at, conv.updated_at),
            )
            conn.commit()
        
        return conv

    def get_conversation(self, conversation_id: str) -> Optional[Conversation]:
        """Retrieve a conversation by ID."""
        with sqlite3.connect(self.db_path) as conn:
            row = conn.execute(
                "SELECT id, denomination, title, summary, created_at, updated_at FROM conversations WHERE id = ?",
                (conversation_id,),
            ).fetchone()
        
        if row is None:
            return None
        
        return Conversation(
            id=row[0],
            denomination=row[1],
            title=row[2],
            summary=row[3],
            created_at=row[4],
            updated_at=row[5],
        )

    def list_conversations(self, limit: int = 50) -> list[Conversation]:
        """List recent conversations, newest first."""
        with sqlite3.connect(self.db_path) as conn:
            rows = conn.execute(
                "SELECT id, denomination, title, summary, created_at, updated_at "
                "FROM conversations ORDER BY updated_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
        
        return [
            Conversation(id=r[0], denomination=r[1], title=r[2], summary=r[3],
                        created_at=r[4], updated_at=r[5])
            for r in rows
        ]

    def add_message(
        self,
        conversation_id: str,
        role: str,
        content: str,
        metadata: Optional[dict] = None,
    ) -> Message:
        """
        Add a message to a conversation.
        
        Args:
            conversation_id: ID of the conversation
            role: "user" or "assistant"
            content: Message text content
            metadata: Optional metadata (citations, etc.)
        
        Returns:
            The created Message object
        """
        now = datetime.utcnow().isoformat()
        msg = Message(
            id=str(uuid.uuid4()),
            conversation_id=conversation_id,
            role=role,
            content=content,
            timestamp=now,
            metadata=metadata,
        )
        
        with sqlite3.connect(self.db_path) as conn:
            conn.execute(
                "INSERT INTO messages (id, conversation_id, role, content, timestamp, metadata) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (msg.id, msg.conversation_id, msg.role, msg.content, msg.timestamp,
                 json.dumps(metadata) if metadata else None),
            )
            # Update conversation timestamp
            conn.execute(
                "UPDATE conversations SET updated_at = ? WHERE id = ?",
                (now, conversation_id),
            )
            conn.commit()
        
        return msg

    def get_history(
        self, conversation_id: str, limit: int = 50
    ) -> list[dict]:
        """
        Get conversation message history formatted for the LLM.
        
        Args:
            conversation_id: ID of the conversation
            limit: Maximum number of messages to return
        
        Returns:
            List of message dicts with 'role' and 'content' keys
        """
        with sqlite3.connect(self.db_path) as conn:
            rows = conn.execute(
                "SELECT role, content FROM messages "
                "WHERE conversation_id = ? ORDER BY timestamp ASC LIMIT ?",
                (conversation_id, limit),
            ).fetchall()
        
        return [{"role": r[0], "content": r[1]} for r in rows]

    def get_messages(self, conversation_id: str) -> list[Message]:
        """Get all messages for a conversation as Message objects."""
        with sqlite3.connect(self.db_path) as conn:
            rows = conn.execute(
                "SELECT id, conversation_id, role, content, timestamp, metadata "
                "FROM messages WHERE conversation_id = ? ORDER BY timestamp ASC",
                (conversation_id,),
            ).fetchall()
        
        return [
            Message(
                id=r[0], conversation_id=r[1], role=r[2], content=r[3],
                timestamp=r[4], metadata=json.loads(r[5]) if r[5] else None,
            )
            for r in rows
        ]

    def update_conversation_summary(self, conversation_id: str, summary: str):
        """Update the summary for a conversation (used for context compression)."""
        with sqlite3.connect(self.db_path) as conn:
            conn.execute(
                "UPDATE conversations SET summary = ? WHERE id = ?",
                (summary, conversation_id),
            )
            conn.commit()

    def update_conversation_title(self, conversation_id: str, title: str):
        """Update the title for a conversation."""
        with sqlite3.connect(self.db_path) as conn:
            conn.execute(
                "UPDATE conversations SET title = ? WHERE id = ?",
                (title, conversation_id),
            )
            conn.commit()

    def update_denomination(self, conversation_id: str, denomination: str):
        """Update the denomination for a conversation."""
        with sqlite3.connect(self.db_path) as conn:
            conn.execute(
                "UPDATE conversations SET denomination = ? WHERE id = ?",
                (denomination, conversation_id),
            )
            conn.commit()

    def delete_conversation(self, conversation_id: str):
        """Delete a conversation and all its messages."""
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("DELETE FROM messages WHERE conversation_id = ?", (conversation_id,))
            conn.execute("DELETE FROM conversations WHERE id = ?", (conversation_id,))
            conn.commit()

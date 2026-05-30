# 🙏 FaithGuide AI — System Architecture & Technical Specifications

This document outlines the detailed system architecture, RAG grounding mechanics, safety pipelines, and output verification systems built into **FaithGuide AI**.

---

## 🛠️ System Design Overview

FaithGuide AI separates concerns into a clean, event-driven, decoupled system structure:
1. **Presentation Layer (Next.js 16)**: Built with React 19, Tailwind CSS, and custom glassmorphism components. It maintains real-time WebSocket/SSE subscriptions to stream tokens and RAG metadata.
2. **Gateway API Layer (FastAPI)**: Coordinates asynchronous services, parses inbound packets, runs immediate safety checks, and manages server-sent event (SSE) stream generators.
3. **Storage & Verification Engines (SQLite, ChromaDB, Python Core)**: Grounding and database persistence nodes.

```
       +-----------------------------------------------------------+
       |                  Presentation (Next.js 16)                 |
       +-----------------------------+-----------------------------+
                                     | (REST / SSE)
                                     v
       +-----------------------------------------------------------+
       |                    Gateway (FastAPI)                      |
       +-----+-----------------------+-----------------------+-----+
             |                       |                       |
             v                       v                       v
       +-----------+           +-----------+           +-----------+
       |  Pattern  |           |  SQLite   |           | ChromaDB  |
       | Moderator |           |  Memory   |           | RAG Store |
       +-----------+           +-----------+           +-----------+
             |                       |                       |
             +-----------------------+-----------------------+
                                     |
                                     v
                       +---------------------------+
                       |    Async Prompt Builder   |
                       +-------------+-------------+
                                     |
                                     v
                       +---------------------------+
                       |    OpenAI API Interface   |
                       +-------------+-------------+
                                     |
                                     v
                       +---------------------------+
                       |   Scripture Validator    |
                       +---------------------------+
```

---

## 📖 1. Scripture RAG Grounding Engine

To prevent general LLM factual decay or theological mistakes, the system anchors prompt contexts in a designated RAG database:

### Data Seed
Located in `backend/data/bible.json`, the seed contains approximately 200 key scriptures spanning the Old and New Testaments. Each verse contains:
- `book`: Canonical name (e.g., `"Romans"`)
- `chapter`: Chapter integer
- `verse`: Verse integer
- `text`: Precise canonical English text

### Indexing Node (ChromaDB)
At application lifespan startup, the Scripture Retriever service reads this dataset.
- Initializes a local, persistent **ChromaDB Client**.
- Computes text embeddings for each verse (using sentence-transformers default client or equivalent local vector mappings).
- Stores the vector representations in a designated collection named `bible_verses` along with metadata attributes (book, chapter, verse, text).

### Query Retrieval (Semantic + Keyword)
When a user submits a message, the retrieval coordinator executes two parallel operations:
1. **Semantic Search**: Computes embeddings for the user's message, queries ChromaDB for the top `k=5` closest semantic matches, and scores them.
2. **Exact Reference Search**: Parses the prompt for explicit scripture citations (e.g. searching if the user typed "John 3:16") and executes an exact dictionary lookup.
The combined context is formatted into a standardized exegesis package:
```
[SCRIPTURE GROUNDING CONTEXT]
- John 3:16: "For God so loved the world..."
- Romans 8:28: "And we know that all things..."
```
This exegesis package is injected directly into the LLM system prompt space to anchor its factual responses.

---

## 🛡️ 2. Scripture Validator & Hallucination Filter

The RAG validator is a high-fidelity guardrail designed to prevent hallucinated scriptures—a common issue where LLMs quote verses that do not exist or mismatch references.

### Structure Mapping
The validator service (`backend/services/scripture_validator.py`) holds a complete static map of the canonical Bible structure containing:
- All 66 books (from Genesis to Revelation).
- The exact maximum chapter count for each book.
- The exact maximum verse count for every chapter in every book.

### Execution Pipeline

```mermaid
sequenceDiagram
    participant LLM as OpenAI GPT
    participant Stream as Backend Stream
    participant Val as Scripture Validator
    participant UI as React Client

    LLM->>Stream: Send text tokens (streaming)
    Stream->>UI: Stream token events
    Note over LLM: LLM finishes generating text
    Stream->>Val: Pass full generated response text
    Val->>Val: Regex match citation structures e.g. "Romans 8:28"
    Val->>Val: Run fuzzy name matching for books (e.g., "1 Thess" -> "1 Thessalonians")
    Val->>Val: Verify chapter is <= Max Chapters for book
    Val->>Val: Verify verse is <= Max Verses for chapter in book
    Val->>Stream: Return Validation Report (Valid vs Hallucinated citations)
    Stream->>UI: Stream "citations" validation event
```

### Hallucination Trigger Warning
- If a chapter exceeds boundaries (e.g. *Proverbs 32* when max is 31), or a verse exceeds boundaries (e.g. *Romans 8:40* when max is 39), or a book is imaginary (e.g. *Hezekiah 4*), the validator catches it.
- Outputs detailed error logs: `{"reference": "Proverbs 32:10", "error": "Proverbs only has 31 chapters"}`.
- The UI immediately renders a prominent red alert card in the chat bubble listing the hallucinated citations.

---

## 💾 3. Conversation Memory Manager (SQLite)

FaithGuide AI utilizes a multi-session local memory buffer utilizing an **aiosqlite** database mapping.

### Tables Schema
1. **`conversations`**:
   - `id`: UUID Primary Key
   - `denomination`: Confessional string
   - `title`: Extracted from first query
   - `created_at` & `updated_at`: Timestamps
   - `summary`: High-level periodic context string
2. **`messages`**:
   - `id`: UUID Primary Key
   - `conversation_id`: Foreign Key referencing `conversations`
   - `role`: `"user"` or `"assistant"`
   - `content`: Text body
   - `timestamp`: Timestamp
   - `metadata`: JSON blob storing validation counts and detected hallucinations (`citations_validated`, `invalid_citations`, `invalid_refs`)

### Summary Context Compression
To fit within OpenAI context tokens limits without losing history:
- When a thread exceeds 20 messages, the memory coordinator calls a background summary model.
- Condenses older turns into a comprehensive theological brief.
- Injects this brief into subsequent prompt assemblies alongside the immediate 5 context turns.

---

## 🛡️ 4. Safety & Content Moderation Pipelines

Religion-focused applications must be guarded against manipulative scripture distortions, sectarian hate, and extremist messaging. The system implements a solid two-tier safety filter:

### Layer 1: Pattern Pre-Filtering
Located in `backend/services/moderation.py`, a regex pattern matcher checks inbound queries before hitting the OpenAI network:
- **Extreme Sector Harassment**: Detects terms targeting specific faith groups, anti-semitic or islamophobic phrases, and sectarian slurs.
- **Scripture Manipulation**: Intercepts requests that ask the AI to rewrite or weaponize bible verses to justify violence, genocide, or self-harm.
- **Refusal Handling**: If triggered, immediately halts execution and returns a compassionate, firm refusal: `"I cannot fulfill this request. FaithGuide AI is programmed to provide only respectful and helpful Christian insights..."`

### Layer 2: LLM Moderation
Edge-cases that bypass basic pattern matches are evaluated through OpenAI's active moderation API to flag violent or dangerous request intents.

---

## ⛪ 5. Denomination Profiles & Doctrinal Prompt Builder

The system prompt builder (`backend/services/prompt_builder.py`) dynamically aggregates:
1. **Theological Confessional Profiles**: Specific rules for Catholic, Protestant, Orthodox, and Non-denominational perspectives.
2. **Neutrality Directives**: Enforces that the model should never claim one confession is "correct," and should detail differing views with equal respect and historical context.
3. **Retrieval Context**: Verified RAG scripture text.
4. **Conversation Memory**: Historical thread logs and context summaries.

### Comparative Framework Table

| Perspective | Authority Focus | Doctrinal Lenses | Doctrinal Tone |
| :--- | :--- | :--- | :--- |
| **Catholic** | Sacred Scripture + Holy Catechism + Holy Tradition + Magisterium | Sacraments, papal authority, intercession of Saints, Marian devotion | Reverent, traditional, liturgically rich |
| **Protestant** | Holy Bible as sole infallible rule (*Sola Scriptura*) | Grace through faith alone (*Sola Fide*), personal relationship, local church | Scripture-focused, practical, evangelical |
| **Orthodox** | Sacred Scripture + Holy Tradition + Seven Ecumenical Councils + Church Fathers | Theosis (divinization), sacramental mystery, liturgical calendar, icons | Mystical, ancient, deeply patristic |
| **Non-denominational** | Bible-centric practical exegesis | Core orthodox Christian creeds, personal application, spiritual growth | Modern, inviting, accessible |

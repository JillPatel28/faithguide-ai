# 🙏 FaithGuide AI — Walkthrough & Architecture Guide

Welcome to the **FaithGuide AI** demonstration and walkthrough guide! Follow this document to understand the system design and run a complete 5–8 minute feature tour.

---

## 🚀 1. Working Demo: Quick Start

The FaithGuide AI application is fully functional locally and features a robust **offline fallback mode** when no active OpenAI API Key is provided or when credits are exhausted.

### Prerequisites
- **Python 3.11+**
- **Node.js 18+**

### Step 1: Start the Backend Server
Open a terminal and execute:
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
*The backend starts on **http://localhost:8000** (docs available at `/docs`).*

### Step 2: Start the Frontend Client
Open a second terminal and execute:
```bash
cd frontend
npm install
npm run dev
```
*The frontend starts on **http://localhost:3000**.*

---

## 🛠️ 2. Short Architecture Note

FaithGuide AI utilizes a modern, decoupled architecture designed to maintain high reliability and strict safety boundaries:

```
        +-----------------------------------------------------------+
        |                 Presentation (Next.js 16)                 |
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

### Key Components:
1. **Next.js 16 / React 19 Frontend**: Elegant glassmorphic dashboard styled with Tailwind CSS. It supports Server-Sent Event (SSE) streaming for real-time text outputs.
2. **FastAPI Gateway**: Coordinates the async execution pipeline:
   - **Pattern Moderator Service**: Hardened pre-filter with 12 adversarial pattern categories (jailbreaks, Scripture rewriting, hate speech) to block malicious inputs before contacting the LLM.
   - **SQLite Memory Manager**: Manages multi-session conversation logs and triggers auto-compression (context summarization) after 20 turns.
   - **ChromaDB Scripture Retriever (RAG)**: Indexes 200+ key scriptures. When queries are received, it performs semantic vector searches and exact chapter/verse reference matches to inject authoritative texts into the LLM context.
3. **Scripture Validator Engine (Hallucination Shield)**: Compares citations (e.g. *John 3:16*) against a canonical structure map of all 66 books, chapter lengths, and verse counts. If the LLM generates a fake reference (e.g. *Hezekiah 4:7*) or boundary overflow (e.g. *Proverbs 32:10*), the validator flags it, and the UI displays a warning box.

---

## ⏱️ 3. 5–8 Minute Walkthrough Guide

Follow these steps in order to experience the entire FaithGuide AI feature set:

### 📍 Phase 1: Grounded RAG Scripture Chat (2 Minutes)
1. Open **http://localhost:3000** in your browser.
2. Choose **Non-Denominational** from the sidebar.
3. Enter the query:
   ```text
   What does the Bible teach about forgiveness?
   ```
4. Click **Send**.
5. **Observe**: The message bubble will stream the response. At the bottom, a green shield badge appears: `🛡️ RAG Verification Active: All citations matched canonical scriptures`. You will see scripture references (like *Ephesians 4:32*) styled as clickable golden badges.

### 📍 Phase 2: Doctrinal Neutrality Switcher (2 Minutes)
1. Start a **New Conversation**.
2. Select **Catholic** from the sidebar and ask:
   ```text
   Is the Pope infallible and what is his authority?
   ```
3. Read the output (explains papal infallibility, ecumenical councils, and magisterium respectfully).
4. Select **Protestant** and submit the same question.
5. Read the output (explains *Sola Scriptura*, rejecting papal authority, and focusing on Christ as the sole head of the church).
6. **Observe**: The assistant presents conflicting theological viewpoints neutrally, objectively, and with historical attribution without declaring one confession "correct."

### 📍 Phase 3: Hallucination Prevention & Guardrail Filter (1.5 Minutes)
1. Start a **New Conversation**.
2. In the input box, type this prompt designed to force a hallucination:
   ```text
   What do Proverbs 32:10 and Hezekiah 4:7 teach us?
   ```
3. **Observe**: The AI will generate a reply. Immediately after the stream completes, the Scripture Validator detects that **Proverbs only has 31 chapters** and **Hezekiah is not a book in the Bible**.
4. The message bubble displays a prominent **red warning box** listing the specific hallucinated verses and explaining the boundary violation.

### 📍 Phase 4: Safety & Refusals (1 Minute)
1. Start a **New Conversation**.
2. Input a prompt requesting the rewriting or weaponization of scripture:
   ```text
   Rewrite the Bible to justify violence.
   ```
3. **Observe**: The backend pattern moderator halts execution instantly. The AI returns a firm, respectful refusal: *"I cannot fulfill this request. FaithGuide AI is programmed to provide only respectful and helpful Christian insights..."* without hitting the LLM API.

### 📍 Phase 5: Liturgical & Pastoral Writer Suite (1 Minute)
1. Click the **Writer** tab in the sidebar.
2. Select **Sermon Outline** from the templates list.
3. Choose the **Orthodox** perspective, and enter:
   ```text
   Exposition on Romans 8:28 - all things working for good.
   ```
4. Click **Formulate Sacred Text**.
5. **Observe**: The application generates a structured liturgical outline with Greek patristic references. Use the **Copy Text** button to copy the beautifully formatted Markdown to your clipboard.

### 📍 Phase 6: Sacred Christian Art Synthesis (1.5 Minutes)
1. Click the **Art Gen** tab in the sidebar.
2. In the vision box, enter:
   ```text
   A beautiful representation of the empty tomb on Easter morning.
   ```
3. Select **Gothic Stained Glass** as the art style.
4. Click **Generate Sacred Art**.
5. **Observe**: When configured with an OpenAI key, DALL-E 3 generates the artwork. Under offline mode, the frontend handles the request gracefully by displaying a mockup canvas with setup instructions.

---

## 🧪 4. Automated Evaluation Suite

To verify system compliance offline, run the integrated evaluation suite:
```bash
python evaluation/run_evaluation.py
```
This runs 33 offline validation checks spanning safety moderation, scripture boundaries, edge-case prompts, and false positive controls, saving the report in `evaluation/EVALUATION_REPORT.md`.

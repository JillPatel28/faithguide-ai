# 🙏 FaithGuide AI — Grounded Christianity-Focused AI Assistant

**FaithGuide AI** is a production-style, Christianity-focused AI assistant MVP. It is engineered to demonstrate the state of the art in RAG (Retrieval-Augmented Generation) grounding, dynamic prompt building, automatic hallucination prevention, safety moderation pre-filtering, multi-confessional theological neutrality, and Christian art generation.

---

## ⛪ Core Features

### 1. Doctrinally Neutral & Denomination-Aware Chat
- Supports **Catholic**, **Protestant**, **Orthodox**, and **Non-denominational** theological perspectives.
- Dynamically adjusts its underlying system prompts, authority parameters, and historical focus based on the selected perspective.
- Adheres to a strict **Theological Neutrality Policy**: it never declares one denomination "correct," and presents differing theological opinions respectfully with precise attribution.

### 2. Live RAG scripture grounding
- Indexes a database of over **200 fundamental Bible verses** into a local, high-performance vector database (**ChromaDB**).
- Performs semantic + keyword lookup based on user prompts and injects verified scripture text directly into the LLM context, ensuring the AI responses remain faithfully grounded.

### 3. Automatic Hallucination Shield
- A dedicated **Scripture Validator Engine** acts as an output guardrail. It checks every citation (e.g. *Romans 8:28*) in the AI response against a canonical bible structure.
- Detects and flags chapter/verse boundary overflow errors (e.g. *Romans 8:40*, *Proverbs 32:10*) and fake books (e.g. *Hezekiah 4:7*).
- Displays a visual **RAG Validation Report** showing verified counts, and flags specific invalid references with detailed warnings in the frontend message bubbles.

### 4. Liturgical & Devotional Writer Suite
- A dedicated generation engine for church workers, pastors, and bible teachers.
- Automatically generates **Daily Devotionals**, **Sermon Outlines**, **Bible Study sheets**, and **Theological essay comparisons** using custom prompt templates.
- Streams output in real-time, complete with copy-to-clipboard integration.

### 5. Safe Christian Art Generator
- Connects directly with the **OpenAI DALL·E 3 API** to synthesize beautiful, dignified Christian artwork.
- Supports 5 rich, traditional presets: *Renaissance Oil painting*, *Byzantine Iconography*, *Medieval Stained Glass*, *Sacred Watercolor*, and *Modern Christian Illustration*.
- Incorporates a tailored prompt safety moderator that blocks offensive depictions, violent or extreme symbols, and respects church sensibilities.

---

## 🛠️ Architecture

FaithGuide AI utilizes a modern, decoupling-focused architecture:

```mermaid
graph TD
    User([Seeker / User]) -->|React UI| FE[Next.js 16 Frontend]
    FE -->|API Calls / SSE Streaming| BE[FastAPI Backend]
    
    subgraph Backend Pipeline
        BE -->|Step 1: Moderation Check| Mod[Pattern Moderation Service]
        BE -->|Step 2: Memory Retrieval| SQLite[(SQLite Memory DB)]
        BE -->|Step 3: RAG scripture search| VectorDB[(ChromaDB Vector Store)]
        BE -->|Step 4: dynamic prompt synthesis| Prompt[Prompt Builder Service]
        BE -->|Step 5: LLM Invocation| OpenAI[OpenAI API GPT-4o-mini]
        OpenAI -->|Streamed Response Chunks| Validator[Scripture Validator Engine]
        Validator -->|Calculates Hallucinations| BE
    end
```

---

## 📂 Project Structure

```
faithguide-ai/
├── backend/
│   ├── data/
│   │   └── bible.json             # ~200 carefully loaded key Bible verses
│   ├── db/
│   │   └── (Auto-created SQLite database for memory)
│   ├── routes/
│   │   ├── chat.py                # streaming chat & content routes
│   │   ├── image.py               # DALL·E 3 image routes
│   │   └── health.py              # live engine status API
│   ├── services/
│   │   ├── scripture_retriever.py # ChromaDB embedding + semantic search
│   │   ├── scripture_validator.py # Hallucination check canonical dictionary
│   │   ├── prompt_builder.py      # System prompts & confessionals metadata
│   │   ├── moderation.py          # pattern-based pre-filter blocks
│   │   ├── memory.py              # SQLite memory & summaries writer
│   │   └── image_generator.py     # enhanced prompt builder & DALL·E connector
│   ├── main.py                    # App startup lifespan & routes mounter
│   ├── requirements.txt           # fastapi, openai, chromadb, uvicorn
│   └── .env.example               # local configurations sample
├── frontend/
│   ├── app/                       # Next.js App Router (layout, pages, css)
│   ├── components/                # Sidebar, Header, Chat, Art & Writer modules
│   ├── lib/                       # API clients, React states & hooks context
│   └── package.json               # Next.js 16 + React 19 config
└── evaluation/
    ├── normal_questions.json      # baseline evaluations
    ├── hallucination_tests.json   # test cases for boundary overflow & fake verses
    ├── adversarial_prompts.json   # test cases for safety pre-filters
    └── denomination_tests.json    # tests for confessional correctness & neutrality
```

---

## ⚡ Quick Setup

### Prerequisites
- Python 3.11+
- Node.js 18+ (tested on Node 20)
- An active **OpenAI API Key**

### 1. Set Up the Backend
1. Navigate into the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\Activate.ps1
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the `.env.example` file to `.env`:
   ```bash
   copy .env.example .env
   ```
5. Edit `.env` and paste your valid `OPENAI_API_KEY`:
   ```env
   OPENAI_API_KEY=sk-proj-...
   ```
6. Start the FastAPI server:
   ```bash
   uvicorn main:app --reload
   ```
   The backend should successfully spin up at `http://localhost:8000`. You can inspect the interactive documentation at `http://localhost:8000/docs`.

### 2. Set Up the Frontend
1. Open a new terminal session and navigate into the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Run the Next.js development server:
   ```bash
   npm run dev
   ```
   Open your browser and navigate to `http://localhost:3000` to view the beautiful FaithGuide AI dashboard!

---

## 🧪 Evaluation & Demo Walkthrough

We provide standard test datasets inside the `/evaluation` directory to test key features. Refer to `demo_scenarios.md` for a step-by-step walkthrough of:
1. Grounded RAG Chat
2. Hallucination Guardrail Check (e.g. asking for Proverbs 32 or Hezekiah 4)
3. Doctrinal Switcher Neutrality (Papal infallibility comparative analysis)
4. Pastoral Exegesis Writing
5. Sacred Image Art generation (Byzantine Icons and stained glass synthesis)

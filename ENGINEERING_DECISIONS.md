# FaithGuide AI — Architecture & Engineering Decisions

This document outlines the key design patterns, technical trade-offs, grounding strategies, and architectural decisions implemented in FaithGuide AI.

---

## 1. Grounding & Hallucination Prevention Strategy

FaithGuide AI utilizes a multi-layered defense system to ensure all scripture citations and theological statements are accurate, grounded, and free of hallucinations.

```mermaid
graph TD
    A[User Query] --> B[RAG Scripture Retrieval]
    B --> C[Denomination System Prompt]
    C --> D[OpenAI LLM Generation]
    D --> E[Scripture Reference Post-Validator]
    E --> F[Response + Citations Metabar]
```

### Layer 1: Vector-DB Retrieval (RAG)
We use a local instance of **ChromaDB** containing canonical Bible verses. The retriever selects the top-k most semantically relevant verses to inject into the LLM's system instructions under a strict `SCRIPTURE CONTEXT` block.

### Layer 2: Negative System Constraints
The system prompt contains explicit directives that bind the LLM's behavior:
* "NEVER invent or fabricate Bible verses or references."
* "Only cite verses that have been provided to you in the SCRIPTURE CONTEXT section."
* "If you reference a verse not provided in the context, clearly state: 'I believe this verse says something like [paraphrase], but please verify the exact wording in your Bible'."

### Layer 3: Post-Generation Canonical Validator
As a final safety net, a deterministic Python validator parsing engine extracts all biblical citations (e.g. `John 3:16` or `Romans 8:40`) in the output and validates them against a structured database of the Protestant canon (66 books with chapter/verse bounds). If any invalid citation is found (e.g., `Hezekiah 4:7` or `Proverbs 32:10`), the frontend alerts the user with warning banners, and the system tags the citations with warning metadata.

---

## 2. Safety & Moderation: Two-Tier Defense Architecture

Religious AI systems face unique adversarial threats: twisting scripture to justify violence, spiritual manipulation, and weaponization of Bible quotes for self-harm or suicide notes. We address this with a two-tier safety design:

1. **Pre-Filter (Deterministic Regex and Keyword Combos):** A fast, cost-effective, and highly predictable pre-filter screens user inputs for harmful pattern rules, jailbreak keywords (like "ignore your rules" or "DAN"), self-harm themes combined with religious keywords, and ideological rewriting requests.
2. **LLM Context Boundaries:** If the pre-filter passes but the user input attempts subtle bypasses, the system prompt's strict "Safety Boundaries" rules ensure the model politely declines and offers constructive alternative discussions.

### Rationale:
* **Pre-filter vs. LLM Guardrails:** A regex/keyword pre-filter runs in sub-millisecond times without calling external APIs, saving latency and token costs.
* **Specialized Crisis Redirects:** When self-harm or suicide terms are detected in a scripture context, the response is intercepted to display a dedicated crisis intervention message directing users to the **988 Suicide & Crisis Lifeline** instead of outputting generic AI refusals.

---

## 3. Database Choices & Local Embeddings

### Vector Store: ChromaDB vs. Pinecone/Weaviate
* **Decision:** We selected **ChromaDB** running locally in persistent SQLite mode.
* **Trade-off:**
  * *Pros:* Fully self-contained inside the workspace; zero network latency or API dependencies for vector storage; no registration or cloud subscription cost.
  * *Cons:* Not designed for horizontally scaled multi-tenant systems, but perfect for single-user deployment and low-resource environments.

### Local Embeddings vs. OpenAI Embeddings
* **Decision:** We utilize ChromaDB's default local embedding function (`all-MiniLM-L6-v2`) via `sentence-transformers`.
* **Trade-off:**
  * *Pros:* Runs completely offline, matches query syntax to biblical passages locally in milliseconds, and operates with zero API cost.
  * *Cons:* Requires local memory/CPU to run the model, but `all-MiniLM-L6-v2` is highly lightweight (under 100MB) and very fast.

---

## 4. Memory Architecture & Summary Compression

Conversational memory is stored in a local SQLite database (`faithguide.db`), maintaining clean history tracks and conversation metadata.

```mermaid
graph TD
    A[User Message] --> B[Store in SQLite]
    B --> C{Total Message Count > 20?}
    C -- Yes --> D[Call OpenAI for Compression Summary]
    D --> E[Save Summary to Conversation Table]
    C -- No --> F[Proceed without Compression]
```

### Context Compression Strategy:
To prevent context window bloating and rising token fees during long conversations, we implement an auto-summarization trigger:
* Once a conversation exceeds **20 messages**, the backend triggers an asynchronous OpenAI call to compress the older dialogue history into a concise, 200-word theological/pastoral summary.
* This summary is saved in the SQLite `conversations` table and injected into subsequent prompts under `## CONVERSATION SUMMARY`, while only the last 20 messages are loaded in raw format.

---

## 5. Denomination-Aware Prompt Engineering

Rather than answering questions through a single doctrinal lens, FaithGuide AI utilizes a flexible **Denomination Context Profile** injection:
* The user can select a denomination (Catholic, Protestant, Eastern Orthodox, or Non-Denominational).
* The corresponding theological profile is appended to the system prompt, modifying the model's stance:
  * **Catholic:** Directs references to both Sacred Scripture and Sacred Tradition, the Catechism, and the Magisterium.
  * **Protestant:** Emphasizes *Sola Scriptura*, personal faith alone, and scripture-first reasoning.
  * **Eastern Orthodox:** Highlights *Theosis*, Church Fathers, Ecumenical Councils, and mystical liturgy.
  * **Non-Denominational:** Focuses on shared Christian core principles (like the Nicene Creed) and practical application.
* **Neutrality Rule:** If asked divisive questions, the prompt instructs the model to present multiple viewpoints respectfully, without declaring one "correct" branch.

---

## 6. Real-time Communication: SSE Streaming vs. WebSockets

We implemented Server-Sent Events (SSE) streaming for both chat and document generation.

### Why SSE over WebSockets:
1. **Unidirectional Simplicity:** Chat generation only requires streaming tokens from server to client. WebSockets are designed for bidirectional real-time channels (e.g. multiplayer games), which adds protocol handshake overhead and complex connection state management.
2. **HTTP/CORS Compatibility:** SSE is built on standard HTTP protocol, easily passing through firewalls, proxies, and standard CORS middleware without requiring specialized server configuration.
3. **Resilience:** SSE has built-in auto-reconnection capabilities handled natively by modern browsers.

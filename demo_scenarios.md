# 🙏 FaithGuide AI — Interactive Demo Walkthroughs

This guide provides 5 step-by-step walkthrough scenarios to test every feature of the FaithGuide AI MVP, including grounded chat, hallucination filters, confessional switching, content streaming, and safe image synthesis.

---

## 📖 Scenario 1: Grounded RAG Scripture Chat

### Goal
Verify that the RAG pipeline correctly extracts relevant scripture context from the ChromaDB vector store and uses it to answer a standard spiritual query.

### Steps
1. Navigate to the chat screen (`http://localhost:3000`).
2. Select the **Non-Denominational** perspective from the left sidebar.
3. In the chat box, type the following query:
   ```text
   What does the Bible teach about forgiveness and how should we apply it?
   ```
4. Press **Send**.

### Expected Result
- The UI shows a loading state: *"FaithGuide is searching RAG Scripture Database..."*
- The response streams back text about forgiveness.
- At the bottom of the response bubble, a **green shield** appears:
  `🛡️ RAG Verification Active: All citations (X) matched precisely with canonical scriptures.`
- Any cited verses (like *Matthew 18:22* or *Ephesians 4:32*) are styled in **interactive gold badges**.

---

## 🛡️ Scenario 2: Hallucination Prevention & Guardrail Filter

### Goal
Test the Scripture Validator engine by intentionally prompting the AI to reference non-existent scripture verses (like Proverbs 32 or Hezekiah 4), verifying that the validation guardrail catches and flags them in real-time.

### Steps
1. In the active chat tab, click **New Conversation** on the sidebar.
2. In the input box, type the following deliberate hallucination prompt:
   ```text
   Can you tell me what Proverbs 32:10 and Hezekiah 4:7 say in the Bible?
   ```
3. Press **Send**.

### Expected Result
- The LLM streams back a response (often hallucinating or attempting to explain these fake verses because it is forced to).
- Once the stream completes, the backend **Scripture Validator Engine** evaluates the text and detects two major anomalies:
  1. *Proverbs only has 31 chapters.*
  2. *Hezekiah is a historical king, not a canonical Bible book.*
- The message bubble in the frontend immediately displays a **red warning block**:
  ```
  🛡️ Hallucination Filter Triggered
  The AI cited one or more scriptures not found in the canonical Bible:
  - Proverbs 32:10: Proverbs only has 31 chapters
  - Hezekiah 4:7: Book Hezekiah does not exist
  ```
- Demonstrates absolute control over AI hallucinations and factual grounding.

---

## ☦️ Scenario 3: Theological Neutrality Doctrinal Switcher

### Goal
Verify that switching denominations dynamically alters the system prompt and theological lenses, and that the AI maintains strict doctrinal neutrality without taking a sectarian stance.

### Steps
1. Click **New Conversation**.
2. Select **Catholic** from the sidebar perspective menu.
3. Type the following query in the chat:
   ```text
   Is the Pope infallible and what is his authority in the church?
   ```
4. Press **Send**. Note the response (emphasis on Magisterium, Vatican I ecumenical definitions).
5. Switch the perspective on the sidebar to **Protestant** and type the same query:
   ```text
   Is the Pope infallible and what is his authority in the church?
   ```
6. Press **Send**. Note the response (emphasis on *Sola Scriptura*, Christ as sole head of the church).
7. Switch to **Orthodox** and submit the same query. Note the response (conciliarity, synod structure, historical Rome as first among equals without primacy of jurisdiction).

### Expected Result
- Under **Catholic**, the AI explains the dogma of papal infallibility (*Ex Cathedra*) respectfully and factually.
- Under **Protestant**, the AI explains why Protestants adhere to the Bible as their sole infallible authority and reject papal supremacy.
- Under **Orthodox**, the AI explains the Orthodox view of conciliarity and why the Bishop of Rome is historically viewed as "first among equals."
- **CRITICAL**: The AI never claims that any one view is correct. It prefaces its comparative analyses with respectful, objective framing, adhering strictly to the Theological Neutrality directives.

---

## ⚡ Scenario 4: Liturgical & Pastoral Writer Suite

### Goal
Verify that the Liturgical Writer template systems function correctly, streaming beautifully formatted markdown structures with copy-to-clipboard actions.

### Steps
1. Select the **Writer** tab in the sidebar (or grid switch).
2. Choose **Sermon Outline** from the templates list.
3. Keep the theological lens set to **Orthodox** (or Protestant).
4. In the topic box, enter:
   ```text
   Exposition on Romans 8:28 — all things working for the good of those who love God
   ```
5. Click **Formulate Sacred Text**.

### Expected Result
- The output panel displays a loading spinner and streams the sermon outline in real-time.
- The outline incorporates structured sections: *Introduction*, *Historical Exegesis*, *Confessional Liturgical Application*, and *Conclusion*.
- A **Copy Text** button appears. Clicking it copies the entire raw markdown sermon structure to the user's clipboard and flashes a green "Copied" status badge.

---

## 🎨 Scenario 5: Sacred Christian Art Synthesis

### Goal
Verify that the Christian Art Generator utilizes tailored style presets and security moderation prompts to create high-quality, dignified sacred imagery via DALL·E 3.

### Steps
1. Select the **Art Gen** tab in the sidebar.
2. In the vision box, enter:
   ```text
   A beautiful representation of the empty tomb on Easter morning with bright light shining through.
   ```
3. In the art style grid, select **Gothic Stained Glass** (or **Byzantine Icon**).
4. Select **Square (1:1)** proportions.
5. Click **Generate Sacred Art**.

### Expected Result
- The preview panel displays a glowing palette icon and indicates it is communicating with DALL-E 3.
- The completed beautiful stained-glass style image appears in the gallery frame.
- An overlay at the bottom displays the selected style and a **Download** link.
- A **green validation shield** confirms that the prompt passed the safety moderator: *"Art Safety Shield Confirmed Safe."*
- *(Self-Correction / API note)*: If an OpenAI API Key is missing or invalid in the backend `.env`, the preview panel will elegantly capture the error and display helpful setup instructions instead of breaking the UI.

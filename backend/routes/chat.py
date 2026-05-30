"""
FaithGuide AI - Chat Routes

Handles chat interactions including:
- Streaming chat responses with RAG-grounded scripture
- Content generation (sermons, devotionals, etc.)
- Conversation management
"""

import os
import json
import asyncio
from typing import Optional

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from openai import AsyncOpenAI

from services.moderation import moderate_input, get_refusal_response
from services.scripture_retriever import ScriptureRetriever
from services.scripture_validator import validate_references_in_text
from services.prompt_builder import build_chat_messages, CONTENT_TEMPLATES
from services.memory import MemoryManager

router = APIRouter(prefix="/api/chat", tags=["chat"])

# These will be initialized by the app lifespan
scripture_retriever: Optional[ScriptureRetriever] = None
memory_manager: Optional[MemoryManager] = None


# ============================================================
# Request/Response Models
# ============================================================

class ChatRequest(BaseModel):
    """Chat message request from the frontend."""
    message: str
    conversation_id: Optional[str] = None
    denomination: str = "non-denominational"


class ContentRequest(BaseModel):
    """Structured content generation request."""
    topic: str
    content_type: str  # sermon, devotional, bible_study, prayer, social_media, church_announcement
    denomination: str = "non-denominational"
    conversation_id: Optional[str] = None


class ConversationResponse(BaseModel):
    """Response with conversation metadata."""
    id: str
    denomination: str
    title: Optional[str] = None
    created_at: str
    updated_at: str


class MessageResponse(BaseModel):
    """Response for a single message."""
    id: str
    role: str
    content: str
    timestamp: str
    metadata: Optional[dict] = None


# ============================================================
# Chat Endpoints
# ============================================================

@router.post("/stream")
async def chat_stream(request: ChatRequest):
    """
    Stream a chat response with RAG-grounded scripture context.
    
    Flow:
    1. Moderation check on user input
    2. Retrieve relevant scripture via RAG
    3. Build denomination-aware prompt
    4. Stream OpenAI response via SSE
    5. Store messages in memory
    6. Validate any scripture references in response
    """
    # Step 1: Moderation check
    mod_result = moderate_input(request.message)
    if not mod_result.is_safe:
        refusal = get_refusal_response(mod_result)
        # Return refusal as a stream for consistent frontend handling
        async def refusal_stream():
            data = json.dumps({
                "type": "moderation_block",
                "content": refusal,
                "category": mod_result.category,
            })
            yield f"data: {data}\n\n"
            yield "data: [DONE]\n\n"
        return StreamingResponse(refusal_stream(), media_type="text/event-stream")

    # Step 2: Get or create conversation
    if request.conversation_id and memory_manager:
        conv = memory_manager.get_conversation(request.conversation_id)
        if conv is None:
            conv = memory_manager.create_conversation(request.denomination)
    elif memory_manager:
        conv = memory_manager.create_conversation(request.denomination)
    else:
        conv = None

    conversation_id = conv.id if conv else None

    # Step 3: Retrieve scripture context via RAG
    scripture_context = ""
    if scripture_retriever:
        scripture_context = scripture_retriever.get_context_for_prompt(
            request.message, top_k=5
        )

    # Step 4: Get conversation history
    history = []
    summary = ""
    if conversation_id and memory_manager:
        history = memory_manager.get_history(conversation_id, limit=20)
        if conv and conv.summary:
            summary = conv.summary

    # Step 5: Build messages for OpenAI
    messages = build_chat_messages(
        user_message=request.message,
        denomination=request.denomination,
        scripture_context=scripture_context,
        conversation_history=history,
        conversation_summary=summary,
    )

    # Step 6: Store user message
    if conversation_id and memory_manager:
        memory_manager.add_message(conversation_id, "user", request.message)

    # Step 7: Stream response from OpenAI
    async def generate():
        full_response = ""
        try:
            client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
            
            # Send conversation_id in first chunk
            meta = json.dumps({
                "type": "meta",
                "conversation_id": conversation_id,
                "denomination": request.denomination,
            })
            yield f"data: {meta}\n\n"

            stream = await client.chat.completions.create(
                model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                messages=messages,
                stream=True,
                temperature=0.7,
                max_tokens=2000,
            )

            async for chunk in stream:
                if chunk.choices[0].delta.content:
                    token = chunk.choices[0].delta.content
                    full_response += token
                    data = json.dumps({"type": "token", "content": token})
                    yield f"data: {data}\n\n"

            # Post-processing: validate any scripture references in the response
            validations = validate_references_in_text(full_response)
            invalid_refs = [v for v in validations if not v.is_valid]
            
            citations_data = {
                "type": "citations",
                "valid_count": len(validations) - len(invalid_refs),
                "invalid_refs": [
                    {"reference": f"{v.book} {v.chapter}:{v.verse}" if v.book else "unknown",
                     "error": v.error_message}
                    for v in invalid_refs
                ],
            }
            yield f"data: {json.dumps(citations_data)}\n\n"

            # Store assistant response in memory
            if conversation_id and memory_manager:
                memory_manager.add_message(
                    conversation_id, "assistant", full_response,
                    metadata={"citations_validated": len(validations),
                              "invalid_citations": len(invalid_refs)}
                )
                
                # Update conversation title from first message
                if conv and not conv.title and len(history) == 0:
                    # Use first ~50 chars of user message as title
                    title = request.message[:50] + ("..." if len(request.message) > 50 else "")
                    memory_manager.update_conversation_title(conversation_id, title)

                # Workstream 3: Conversation Summary Auto-Compression
                all_msgs = memory_manager.get_messages(conversation_id)
                if len(all_msgs) > 20:
                    try:
                        latest_conv = memory_manager.get_conversation(conversation_id)
                        current_summary = latest_conv.summary if latest_conv else None
                        
                        summary_messages = [
                            {"role": "system", "content": "You are a Christian AI assistant's memory system. Summarize the following theological/pastoral conversation history concisely, retaining key theological points, scriptures discussed, and user concerns. Keep it under 200 words."},
                        ]
                        if current_summary:
                            summary_messages.append({"role": "system", "content": f"Previous summary of older conversation context: {current_summary}"})
                        
                        formatted_history = "\n".join([f"{m.role.upper()}: {m.content}" for m in all_msgs])
                        summary_messages.append({"role": "user", "content": f"Dialogue history to compress:\n\n{formatted_history}"})
                        
                        summary_response = await client.chat.completions.create(
                            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                            messages=summary_messages,
                            temperature=0.5,
                            max_tokens=300,
                        )
                        new_summary = summary_response.choices[0].message.content.strip()
                        memory_manager.update_conversation_summary(conversation_id, new_summary)
                    except Exception as sum_err:
                        # Print warning but don't crash the main response stream
                        print(f"Warning: Auto-summarization failed: {sum_err}")

        except Exception as e:
            is_quota_or_key_error = "quota" in str(e).lower() or "api_key" in str(e).lower() or "apikey" in str(e).lower() or "incorrect api key" in str(e).lower() or "unauthorized" in str(e).lower() or "401" in str(e).lower() or "429" in str(e).lower()
            
            if is_quota_or_key_error:
                # Meta packet
                meta = json.dumps({
                    "type": "meta",
                    "conversation_id": conversation_id,
                    "denomination": request.denomination,
                })
                yield f"data: {meta}\n\n"
                
                # Semantic retrieval
                retrieved_verses = []
                if scripture_retriever:
                    retrieved_verses = scripture_retriever.semantic_search(request.message, top_k=5)
                
                # Stream local synthesis tokens
                local_tokens = []
                local_tokens.append("🔄 **[Local Offline Mode]** *An active OpenAI connection is not available (Quota Exceeded or Invalid API Key). Generating local response using offline vector database.*\n\n")
                
                denom_name = request.denomination.replace("-", " ").title()
                local_tokens.append(f"Regarding your question, here is a grounded reflection from a **{denom_name}** perspective:\n\n")
                
                if retrieved_verses:
                    local_tokens.append("### Grounded Scripture (Local Vector Database)\n")
                    for v in retrieved_verses:
                        local_tokens.append(f"* **{v.reference}**: \"{v.text}\"\n")
                    local_tokens.append("\n")
                
                local_tokens.append("### Doctrinal Reflection\n")
                msg_lower = request.message.lower()
                if "forgive" in msg_lower:
                    local_tokens.append("Forgiveness is central to Christian theology. Eastern Orthodoxy emphasizes healing and relationship recovery (theosis), Catholicism stresses sacramental confession and penance, and Protestantism highlights that forgiveness was purchased completely on the cross by Christ, received through faith alone.\n")
                elif "sacrament" in msg_lower or "communion" in msg_lower or "eucharist" in msg_lower:
                    local_tokens.append("Communion views differ: Catholics believe in Transubstantiation (elements become the true body and blood of Christ), Orthodox emphasize a mystical presence without systemization, and Protestants view it as consubstantiation, spiritual presence, or symbolic memorial depending on the specific denomination.\n")
                elif "icon" in msg_lower:
                    local_tokens.append("Eastern Orthodox theology teaches that icons are windows to the divine and are to be venerated (honored), not worshipped. Protestant theology generally restricts images to prevent idolatry, relying instead on Sola Scriptura.\n")
                else:
                    local_tokens.append("All major Christian traditions agree on the central tenets of the Nicene Creed: the Trinity, the divinity of Christ, and his resurrection. Scripture provides active guidance for walking in love, mercy, and truth.\n")
                
                for token in local_tokens:
                    data = json.dumps({"type": "token", "content": token})
                    yield f"data: {data}\n\n"
                    await asyncio.sleep(0.01)
                
                # Citations
                citations_data = {
                    "type": "citations",
                    "valid_count": len(retrieved_verses),
                    "invalid_refs": [],
                }
                yield f"data: {json.dumps(citations_data)}\n\n"
                
                # Save to database
                full_local_response = "".join(local_tokens)
                if conversation_id and memory_manager:
                    memory_manager.add_message(
                        conversation_id, "assistant", full_local_response,
                        metadata={"citations_validated": len(retrieved_verses), "invalid_citations": 0, "offline_fallback": True}
                    )
            else:
                error_data = json.dumps({"type": "error", "content": str(e)})
                yield f"data: {error_data}\n\n"

        yield "data: [DONE]\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


@router.post("/content")
async def generate_content(request: ContentRequest):
    """
    Generate structured Christian content (sermons, devotionals, etc.).
    
    Similar to chat but uses content-specific prompt templates.
    """
    # Validate content type
    if request.content_type not in CONTENT_TEMPLATES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid content type. Must be one of: {list(CONTENT_TEMPLATES.keys())}"
        )

    # Moderation check
    mod_result = moderate_input(request.topic)
    if not mod_result.is_safe:
        raise HTTPException(status_code=400, detail=get_refusal_response(mod_result))

    # Retrieve scripture context
    scripture_context = ""
    if scripture_retriever:
        scripture_context = scripture_retriever.get_context_for_prompt(request.topic, top_k=7)

    # Build messages with content template
    messages = build_chat_messages(
        user_message=request.topic,
        denomination=request.denomination,
        scripture_context=scripture_context,
        content_type=request.content_type,
    )

    # Stream response
    async def generate():
        try:
            client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
            
            stream = await client.chat.completions.create(
                model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                messages=messages,
                stream=True,
                temperature=0.7,
                max_tokens=3000,
            )

            async for chunk in stream:
                if chunk.choices[0].delta.content:
                    token = chunk.choices[0].delta.content
                    data = json.dumps({"type": "token", "content": token})
                    yield f"data: {data}\n\n"

        except Exception as e:
            is_quota_or_key_error = "quota" in str(e).lower() or "api_key" in str(e).lower() or "apikey" in str(e).lower() or "incorrect api key" in str(e).lower() or "unauthorized" in str(e).lower() or "401" in str(e).lower() or "429" in str(e).lower()
            
            if is_quota_or_key_error:
                retrieved_verses = []
                if scripture_retriever:
                    retrieved_verses = scripture_retriever.semantic_search(request.topic, top_k=5)
                
                local_tokens = []
                local_tokens.append(f"🔄 **[Local Offline Mode]** *Falling back to local template rendering.*\n\n")
                local_tokens.append(f"# {request.content_type.replace('_', ' ').title()}: {request.topic}\n\n")
                
                if retrieved_verses:
                    local_tokens.append("## Canonical Scripture Context\n")
                    for v in retrieved_verses:
                        local_tokens.append(f"* **{v.reference}**: \"{v.text}\"\n")
                    local_tokens.append("\n")
                
                local_tokens.append("## Devotional Outline\n")
                local_tokens.append("1. **Opening Introduction**: Establish the historical context of the topic.\n")
                local_tokens.append("2. **Scriptural Exposition**: Connect the RAG-grounded scripture references above directly to Christian life.\n")
                local_tokens.append("3. **Denominational Outlook**: Frame according to standard confession lines.\n")
                local_tokens.append("4. **Closing Petition**: A short prayer summarizing the spiritual takeaway.\n\n")
                local_tokens.append("*(Note: To stream full detailed generated texts, please configure a valid OpenAI API key with positive balance in backend/.env)*")
                
                for token in local_tokens:
                    data = json.dumps({"type": "token", "content": token})
                    yield f"data: {data}\n\n"
                    await asyncio.sleep(0.01)
            else:
                error_data = json.dumps({"type": "error", "content": str(e)})
                yield f"data: {error_data}\n\n"

        yield "data: [DONE]\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


# ============================================================
# Conversation Management Endpoints
# ============================================================

@router.get("/conversations")
async def list_conversations():
    """List all conversations, newest first."""
    if not memory_manager:
        return []
    convs = memory_manager.list_conversations()
    return [
        ConversationResponse(
            id=c.id, denomination=c.denomination, title=c.title,
            created_at=c.created_at, updated_at=c.updated_at,
        )
        for c in convs
    ]


@router.get("/conversations/{conversation_id}")
async def get_conversation(conversation_id: str):
    """Get a specific conversation with its messages."""
    if not memory_manager:
        raise HTTPException(status_code=500, detail="Memory manager not initialized")
    
    conv = memory_manager.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    messages = memory_manager.get_messages(conversation_id)
    return {
        "conversation": ConversationResponse(
            id=conv.id, denomination=conv.denomination, title=conv.title,
            created_at=conv.created_at, updated_at=conv.updated_at,
        ),
        "messages": [
            MessageResponse(
                id=m.id, role=m.role, content=m.content,
                timestamp=m.timestamp, metadata=m.metadata,
            )
            for m in messages
        ],
    }


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str):
    """Delete a conversation and all its messages."""
    if not memory_manager:
        raise HTTPException(status_code=500, detail="Memory manager not initialized")
    memory_manager.delete_conversation(conversation_id)
    return {"status": "deleted"}


@router.put("/conversations/{conversation_id}/denomination")
async def update_denomination(conversation_id: str, denomination: str):
    """Update the denomination for a conversation."""
    if not memory_manager:
        raise HTTPException(status_code=500, detail="Memory manager not initialized")
    memory_manager.update_denomination(conversation_id, denomination)
    return {"status": "updated"}

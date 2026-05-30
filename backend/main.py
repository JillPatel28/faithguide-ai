"""
FaithGuide AI - FastAPI Application Entry Point

Initializes all services (ChromaDB, SQLite, Scripture Retriever)
and mounts route modules. Uses a lifespan context manager for
clean startup/shutdown.
"""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from services.scripture_retriever import ScriptureRetriever
from services.memory import MemoryManager
from routes import chat, image, health


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.
    
    Startup:
    - Initialize Scripture Retriever (loads Bible data, indexes in ChromaDB)
    - Initialize Memory Manager (creates SQLite tables)
    
    Shutdown:
    - Clean up resources
    """
    print("[+] FaithGuide AI starting up...")
    
    # Check for OpenAI API Key
    openai_key = os.getenv("OPENAI_API_KEY")
    if not openai_key or "your-" in openai_key.lower() or "your_" in openai_key.lower() or len(openai_key.strip()) < 10:
        print("=" * 80)
        print("[WARNING] OPENAI_API_KEY is not set or appears to be a placeholder.")
        print("   The application will start, but requests calling OpenAI (chat, content, images)")
        print("   will fail. Offline capabilities (moderation, RAG retrieval) will still work.")
        print("=" * 80)
    else:
        print("  [OK] OpenAI API Key detected.")
        
    # Initialize Scripture Retriever with RAG
    retriever = ScriptureRetriever()
    print("  [*] Loading Bible data and indexing in ChromaDB...")
    retriever.initialize()
    print(f"  [OK] Scripture Retriever ready ({len(retriever.verses)} verses indexed)")
    
    # Initialize Memory Manager
    memory = MemoryManager()
    print("  [OK] Memory Manager initialized (SQLite)")
    
    # Inject services into route modules
    chat.scripture_retriever = retriever
    chat.memory_manager = memory
    
    print("[OK] FaithGuide AI is ready to serve!")
    print(f"  [*] API docs: http://localhost:8000/docs")
    
    yield  # Application runs here
    
    # Shutdown
    print("[+] FaithGuide AI shutting down...")


# ============================================================
# Create FastAPI Application
# ============================================================

app = FastAPI(
    title="FaithGuide AI",
    description=(
        "A Christianity-focused AI assistant with scripture-grounded responses, "
        "denomination-aware theology, hallucination prevention, and content safety."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# ============================================================
# CORS Middleware — allow frontend to connect
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",    # Next.js dev server
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# Mount Route Modules
# ============================================================

app.include_router(chat.router)
app.include_router(image.router)
app.include_router(health.router)


# ============================================================
# Root endpoint
# ============================================================

@app.get("/")
async def root():
    return {
        "name": "FaithGuide AI",
        "version": "1.0.0",
        "description": "Christianity-focused AI assistant",
        "docs": "/docs",
    }

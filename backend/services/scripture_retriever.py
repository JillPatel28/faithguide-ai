"""
FaithGuide AI - Scripture Retriever Service (RAG)

Implements retrieval-augmented generation for Bible verses using ChromaDB
as a vector store. Provides three retrieval strategies:
1. Exact reference lookup
2. Semantic similarity search  
3. Keyword-based search
"""

import json
import os
from typing import Optional
from dataclasses import dataclass, field

import chromadb
from chromadb.utils import embedding_functions


@dataclass
class ScriptureResult:
    """A single scripture search result."""
    book: str
    chapter: int
    verse: int
    text: str
    reference: str = ""
    relevance_score: float = 0.0

    def __post_init__(self):
        if not self.reference:
            self.reference = f"{self.book} {self.chapter}:{self.verse}"


class ScriptureRetriever:
    """
    Scripture retrieval service using ChromaDB for vector storage.
    
    Loads Bible verses from a JSON file and indexes them in ChromaDB
    for semantic and keyword-based search. Also supports exact reference
    lookup for direct citation retrieval.
    """

    def __init__(self, data_path: str = None, persist_dir: str = None):
        """
        Initialize the scripture retriever.
        
        Args:
            data_path: Path to bible.json data file
            persist_dir: Directory for ChromaDB persistence
        """
        if data_path is None:
            data_path = os.path.join(os.path.dirname(__file__), "..", "data", "bible.json")
        if persist_dir is None:
            persist_dir = os.path.join(os.path.dirname(__file__), "..", "db", "chroma")

        self.data_path = data_path
        self.persist_dir = persist_dir
        self.verses: list[dict] = []
        self._collection = None
        self._client = None

    def initialize(self):
        """
        Load Bible data and initialize ChromaDB collection.
        Called during application startup.
        """
        # Load verse data
        with open(self.data_path, "r", encoding="utf-8") as f:
            self.verses = json.load(f)

        # Initialize ChromaDB with persistent storage
        self._client = chromadb.Client(chromadb.Settings(
            persist_directory=self.persist_dir,
            anonymized_telemetry=False,
        ))

        # Use default embedding function (all-MiniLM-L6-v2)
        # This avoids needing OpenAI API calls for embeddings
        ef = embedding_functions.DefaultEmbeddingFunction()

        # Get or create the collection
        self._collection = self._client.get_or_create_collection(
            name="bible_verses",
            embedding_function=ef,
            metadata={"hnsw:space": "cosine"}
        )

        # Re-index if the database count does not match the bible.json verse count
        if self._collection.count() != len(self.verses):
            print(f"  [WARNING] Vector database sync mismatch (Collection count: {self._collection.count()}, Bible JSON count: {len(self.verses)}). Re-indexing...")
            try:
                self._client.delete_collection("bible_verses")
            except Exception:
                pass
            self._collection = self._client.get_or_create_collection(
                name="bible_verses",
                embedding_function=ef,
                metadata={"hnsw:space": "cosine"}
            )
            self._index_verses()

    def _index_verses(self):
        """Index all verses into ChromaDB."""
        documents = []
        metadatas = []
        ids = []

        for i, verse in enumerate(self.verses):
            ref = f"{verse['book']} {verse['chapter']}:{verse['verse']}"
            # Document text includes reference for better retrieval context
            doc_text = f"{ref} - {verse['text']}"
            documents.append(doc_text)
            metadatas.append({
                "book": verse["book"],
                "chapter": verse["chapter"],
                "verse": verse["verse"],
                "reference": ref,
            })
            ids.append(f"verse_{i}")

        # Add in batches to avoid memory issues with large datasets
        batch_size = 100
        for start in range(0, len(documents), batch_size):
            end = min(start + batch_size, len(documents))
            self._collection.add(
                documents=documents[start:end],
                metadatas=metadatas[start:end],
                ids=ids[start:end],
            )

    def search_by_reference(
        self, book: str, chapter: int, verse: Optional[int] = None
    ) -> list[ScriptureResult]:
        """
        Look up verses by exact book/chapter/verse reference.
        
        Args:
            book: Book name (e.g., "John")
            chapter: Chapter number
            verse: Verse number (optional - returns all chapter verses if omitted)
        
        Returns:
            List of matching ScriptureResult objects
        """
        results = []
        for v in self.verses:
            book_match = v["book"].lower() == book.lower()
            chapter_match = v["chapter"] == chapter
            verse_match = verse is None or v["verse"] == verse

            if book_match and chapter_match and verse_match:
                results.append(ScriptureResult(
                    book=v["book"],
                    chapter=v["chapter"],
                    verse=v["verse"],
                    text=v["text"],
                    relevance_score=1.0,
                ))

        return results

    def semantic_search(self, query: str, top_k: int = 5) -> list[ScriptureResult]:
        """
        Find verses semantically similar to a natural language query.
        Uses ChromaDB's embedding-based similarity search.
        
        Args:
            query: Natural language question or topic
            top_k: Maximum number of results to return
        
        Returns:
            List of ScriptureResult objects ranked by relevance
        """
        if self._collection is None:
            return []

        results = self._collection.query(
            query_texts=[query],
            n_results=min(top_k, self._collection.count()),
        )

        scripture_results = []
        if results and results["metadatas"] and results["metadatas"][0]:
            for i, metadata in enumerate(results["metadatas"][0]):
                # ChromaDB returns distances; convert to similarity score
                distance = results["distances"][0][i] if results["distances"] else 0
                similarity = max(0, 1 - distance)  # cosine distance to similarity

                scripture_results.append(ScriptureResult(
                    book=metadata["book"],
                    chapter=metadata["chapter"],
                    verse=metadata["verse"],
                    text=results["documents"][0][i].split(" - ", 1)[-1] if results["documents"] else "",
                    reference=metadata["reference"],
                    relevance_score=round(similarity, 4),
                ))

        return scripture_results

    def keyword_search(self, keywords: list[str], top_k: int = 5) -> list[ScriptureResult]:
        """
        Search verses by keyword matching in verse text.
        Simple but effective for finding specific terms.
        
        Args:
            keywords: List of keywords to search for
            top_k: Maximum number of results to return
        
        Returns:
            List of ScriptureResult objects with keyword match scores
        """
        scored_results = []
        
        for v in self.verses:
            text_lower = v["text"].lower()
            # Score = number of keywords found in verse text
            matches = sum(1 for kw in keywords if kw.lower() in text_lower)
            
            if matches > 0:
                scored_results.append((matches / len(keywords), v))

        # Sort by score descending
        scored_results.sort(key=lambda x: x[0], reverse=True)

        return [
            ScriptureResult(
                book=v["book"],
                chapter=v["chapter"],
                verse=v["verse"],
                text=v["text"],
                relevance_score=round(score, 4),
            )
            for score, v in scored_results[:top_k]
        ]

    def get_context_for_prompt(self, query: str, top_k: int = 5) -> str:
        """
        Retrieve relevant verses and format them for injection into the LLM prompt.
        This is the main entry point for the RAG pipeline.
        
        Args:
            query: User's question or topic
            top_k: Number of verses to retrieve
        
        Returns:
            Formatted string of relevant scripture citations for prompt injection
        """
        results = self.semantic_search(query, top_k=top_k)
        
        if not results:
            return "No relevant scripture passages found in the database."

        context_parts = ["RELEVANT SCRIPTURE PASSAGES (retrieved from database):"]
        for r in results:
            context_parts.append(f"- {r.reference}: \"{r.text}\"")
        
        context_parts.append(
            "\nIMPORTANT: Only cite the verses listed above. "
            "Do NOT invent or fabricate any Bible references. "
            "If you need to reference a verse not listed above, "
            "clearly state that you are paraphrasing from memory and it should be verified."
        )

        return "\n".join(context_parts)

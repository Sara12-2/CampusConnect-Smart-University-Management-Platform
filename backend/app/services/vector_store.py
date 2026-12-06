"""CampusConnect Vector Store Service.

Manages persistent ChromaDB vector storage for university knowledge documents,
FAQs, guides, notices, and policies.
"""

import os
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional

from app.config import settings

logger = logging.getLogger(__name__)

COLLECTION_NAME = "campusconnect_knowledge"

# Try to import chromadb
try:
    import chromadb
    from chromadb.config import Settings as ChromaSettings
    _CHROMA_AVAILABLE = True
except ImportError:
    _CHROMA_AVAILABLE = False
    logger.warning("chromadb not installed — vector store will be disabled")

_client = None
_collection = None


def _get_client():
    """Lazy-initialize ChromaDB persistent client."""
    global _client
    if _client is not None:
        return _client
    if not _CHROMA_AVAILABLE:
        return None
    try:
        chroma_dir = getattr(settings, "chroma_dir", "vector_store")
        Path(chroma_dir).mkdir(parents=True, exist_ok=True)
        _client = chromadb.PersistentClient(path=chroma_dir)
        return _client
    except Exception as exc:
        logger.error(f"Failed to initialize ChromaDB: {exc}")
        return None


def _get_collection():
    """Lazy-initialize or create collection."""
    global _collection
    if _collection is not None:
        return _collection
    client = _get_client()
    if client is None:
        return None
    try:
        _collection = client.get_or_create_collection(
            name=COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"},
        )
        return _collection
    except Exception as exc:
        logger.error(f"Failed to get/create collection: {exc}")
        return None


def add_documents(
    documents: List[str],
    metadatas: List[Dict[str, Any]],
    ids: List[str],
    embeddings: Optional[List[List[float]]] = None,
) -> bool:
    """Add documents to ChromaDB collection."""
    collection = _get_collection()
    if collection is None:
        logger.warning("ChromaDB unavailable — documents not stored")
        return False
    try:
        collection.add(
            documents=documents,
            metadatas=metadatas,
            ids=ids,
            embeddings=embeddings,
        )
        return True
    except Exception as exc:
        logger.error(f"Failed to add documents: {exc}")
        return False


def query_similar(
    query_embedding: Optional[List[float]] = None,
    query_text: Optional[str] = None,
    n_results: int = 3,
) -> List[Dict[str, Any]]:
    """Query similar documents by embedding or text."""
    collection = _get_collection()
    if collection is None:
        return []
    try:
        kwargs: Dict[str, Any] = {"n_results": n_results}
        if query_embedding is not None:
            kwargs["query_embeddings"] = [query_embedding]
        elif query_text is not None:
            kwargs["query_texts"] = [query_text]
        else:
            return []

        results = collection.query(**kwargs)
        out: List[Dict[str, Any]] = []
        if results and results.get("ids") and results["ids"][0]:
            for i, doc_id in enumerate(results["ids"][0]):
                out.append({
                    "id": doc_id,
                    "document": results["documents"][0][i] if results.get("documents") else "",
                    "metadata": results["metadatas"][0][i] if results.get("metadatas") else {},
                    "distance": results["distances"][0][i] if results.get("distances") else 1.0,
                })
        return out
    except Exception as exc:
        logger.error(f"Query failed: {exc}")
        return []


def get_document_count() -> int:
    """Get total document count in collection."""
    collection = _get_collection()
    if collection is None:
        return 0
    try:
        return collection.count()
    except Exception as exc:
        logger.error(f"Count failed: {exc}")
        return 0


def clear_collection() -> bool:
    """Delete all documents from collection."""
    global _collection
    client = _get_client()
    if client is None:
        return False
    try:
        client.delete_collection(name=COLLECTION_NAME)
        _collection = None  # Reset lazy cache
        return True
    except Exception as exc:
        logger.error(f"Clear failed: {exc}")
        return False


def get_vector_store_path() -> Path:
    """Get the vector store directory path."""
    chroma_dir = getattr(settings, "chroma_dir", "vector_store")
    return Path(chroma_dir).resolve()
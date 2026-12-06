"""CampusConnect Local Embedding Service.

Converts university documents, policies, guides, and user queries into
normalized 768-dimensional numerical vectors using deterministic local
feature-hashing (unigrams + bigrams with L2 normalization).

Zero external embedding API dependencies; pairs directly with ChromaDB
cosine similarity search and Groq LLM.
"""

import re
import math
import hashlib
from typing import List

DEFAULT_EMBEDDING_DIM = 768

_STOP_WORDS = {
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
    "in", "on", "at", "to", "for", "of", "with", "by", "from", "as",
    "and", "or", "but", "if", "this", "that", "these", "those", "it",
    "its", "do", "does", "did", "can", "could", "will", "would", "should",
    "i", "me", "my", "we", "our", "you", "your", "he", "she", "they",
}


def _tokenize(text: str) -> List[str]:
    """Extract normalized unigrams and bigrams for semantic overlap."""
    words = [
        w for w in re.findall(r"[a-z0-9]+", (text or "").lower())
        if len(w) > 1 and w not in _STOP_WORDS
    ]
    if not words:
        words = re.findall(r"[a-z0-9]+", (text or "").lower())

    tokens = list(words)
    for i in range(len(words) - 1):
        tokens.append(f"{words[i]}_{words[i + 1]}")
    return tokens


def _local_vector_embedding(text: str, dim: int = DEFAULT_EMBEDDING_DIM) -> List[float]:
    """Generate an L2-normalized feature-hashed TF vector for cosine similarity."""
    clean_text = (text or "").strip()
    if not clean_text:
        return [0.0] * dim

    tokens = _tokenize(clean_text)
    if not tokens:
        return [0.0] * dim

    vec = [0.0] * dim
    for tok in tokens:
        digest = hashlib.blake2b(tok.encode("utf-8"), digest_size=8).digest()
        idx = int.from_bytes(digest[:4], "little") % dim
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        # Give bigrams slightly higher weight for phrase matching
        weight = 1.35 if "_" in tok else 1.0
        vec[idx] += sign * weight

    norm = math.sqrt(sum(v * v for v in vec))
    if norm > 0.0:
        vec = [round(v / norm, 6) for v in vec]
    return vec


def get_embedding(text: str) -> List[float]:
    """Generate a 768-dim local embedding vector for a single text string."""
    return _local_vector_embedding(text)


def get_embeddings(texts: List[str]) -> List[List[float]]:
    """Generate 768-dim local embedding vectors for a batch of text strings."""
    if not texts:
        return []
    return [_local_vector_embedding(t) for t in texts]

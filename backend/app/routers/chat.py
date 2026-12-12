"""CampusConnect Chat Router.

Provides API endpoints for interacting with the CampusConnect AI Chatbot,
supporting both simple Groq dialogue and full RAG retrieval, protected by a
lightweight per-IP sliding-window rate limiter.
"""

import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import APIRouter, HTTPException, Request, status

from app.schemas.chat import ChatRequest, ChatResponse
from app.services.rag_service import process_chat, ensure_vector_store_populated
from app.services.vector_store import get_document_count
from app.services.ai_service import test_groq_connection
from app.config import settings


router = APIRouter(
    prefix="/api/chat",
    tags=["Chatbot"],
)

# Sliding-window per-IP rate limiter (60 requests / 60 seconds, zero external dependencies)
RATE_LIMIT_MAX_REQUESTS = 60
RATE_LIMIT_WINDOW_SECONDS = 60
_ip_request_log: Dict[str, Deque[float]] = defaultdict(deque)


def _enforce_rate_limit(http_request: Request) -> None:
    """Enforce a per-IP sliding-window rate limit to protect Groq API quota."""
    forwarded = http_request.headers.get("x-forwarded-for", "")
    client_ip = (
        forwarded.split(",")[0].strip()
        if forwarded
        else (http_request.client.host if http_request.client else "unknown")
    )
    now = time.monotonic()
    window = _ip_request_log[client_ip]
    cutoff = now - RATE_LIMIT_WINDOW_SECONDS
    while window and window[0] < cutoff:
        window.popleft()

    if len(window) >= RATE_LIMIT_MAX_REQUESTS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                f"Rate limit exceeded ({RATE_LIMIT_MAX_REQUESTS} requests per "
                f"{RATE_LIMIT_WINDOW_SECONDS} seconds). Please wait briefly and try again."
            ),
            headers={"Retry-After": str(RATE_LIMIT_WINDOW_SECONDS)},
        )
    window.append(now)


@router.post(
    "",
    response_model=ChatResponse,
    status_code=status.HTTP_200_OK,
    summary="Chat with CampusConnect Assistant",
    description="Processes user messages using RAG (with ChromaDB) or direct Groq AI.",
)
@router.post(
    "/",
    response_model=ChatResponse,
    status_code=status.HTTP_200_OK,
    include_in_schema=False,
)
def chat_endpoint(request: ChatRequest, http_request: Request) -> ChatResponse:
    """Handles chat request and returns reply with source citations."""
    _enforce_rate_limit(http_request)

    history_dicts = None
    if request.history:
        history_dicts = [h.model_dump() for h in request.history]

    result = process_chat(
        message=request.message,
        use_rag=request.use_rag,
        history=history_dicts,
        language=request.language,
    )

    return ChatResponse(
        reply=result.get("reply", ""),
        sources=result.get("sources", []),
        mode=result.get("mode", "rag" if request.use_rag else "simple"),
        language=result.get("language", "en"),
        follow_ups=result.get("follow_ups", []),
        action_topic=result.get("action_topic"),
    )


@router.api_route(
    "/status",
    methods=["GET", "HEAD"],
    summary="Get Chatbot & Vector Store status",
)
def chat_status():
    """Returns vector store document count and AI configuration status."""
    ensure_vector_store_populated()
    doc_count = get_document_count()
    has_groq_key = bool(getattr(settings, "groq_api_key", ""))
    connectivity = test_groq_connection()

    return {
        "status": "online",
        "groq_configured": has_groq_key,
        "groq_connected": connectivity.get("connected", False),
        "groq_details": connectivity,
        "model": getattr(settings, "groq_model", "openai/gpt-oss-20b"),
        "vector_store_documents": doc_count,
        "rag_ready": doc_count > 0,
        "rate_limit": f"{RATE_LIMIT_MAX_REQUESTS} requests/{RATE_LIMIT_WINDOW_SECONDS}s per IP",
    }


@router.get(
    "/test-connection",
    summary="Test Groq API connectivity",
)
def test_connection_endpoint():
    """Live verification of the Groq API key and model connectivity."""
    return test_groq_connection()
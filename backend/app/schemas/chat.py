from typing import List, Optional
from pydantic import BaseModel, Field


class ChatHistoryItem(BaseModel):
    role: str = Field(..., max_length=20, description="Role of the sender: 'user' or 'assistant'/'bot'")
    content: str = Field(..., max_length=2000, description="Message text")


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000, description="User's query or message (1-1000 characters)")
    use_rag: bool = Field(default=True, description="Enable Retrieval-Augmented Generation")
    language: str = Field(
        default="auto",
        description="Preferred response language: 'en' (strictly English enforced)",
    )
    history: Optional[List[ChatHistoryItem]] = Field(
        default=None,
        max_length=20,
        description="Optional prior conversation turns (up to 20 items) for multi-turn dialogue context",
    )


class ChatResponse(BaseModel):
    reply: str = Field(..., description="AI generated reply")
    sources: List[str] = Field(
        default_factory=list,
        description="List of document titles, FAQ questions, or sources retrieved via RAG",
    )
    mode: str = Field(
        default="rag",
        description="Execution mode: 'rag' or 'simple'",
    )
    language: str = Field(
        default="en",
        description="Language of the generated reply: 'en' or 'roman_urdu'",
    )
    follow_ups: List[str] = Field(
        default_factory=list,
        description="Contextual follow-up prompts derived from the matched university topic",
    )
    action_topic: Optional[str] = Field(
        default=None,
        description="Actionable portal topic for quick navigation (e.g. 'complaints', 'notices', 'lost_found', 'claims', 'profile')",
    )

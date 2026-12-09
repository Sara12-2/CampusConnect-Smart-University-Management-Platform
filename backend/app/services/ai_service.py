"""CampusConnect AI Service.

Integrates with Groq API to provide intelligent, friendly English-only
chat capabilities with strict university domain knowledge and RAG grounding.
"""

import os
import re
import json
import logging
import urllib.request
from typing import List, Optional, Dict, Any

from app.config import settings

logger = logging.getLogger(__name__)

# ============================================================
# STANDARD REPLIES (ENGLISH ONLY - NO EMOJIS)
# ============================================================

IDENTITY_REPLY_EN = (
    "Hello! I am CampusConnect Assistant, the official AI guide for CampusConnect — "
    "Smart University Management Platform.\n\n"
    "I am here to assist university students, faculty, and administrative staff. "
    "Here is what I can help you with:\n\n"
    "- **Smart Notice Board:** Official announcements, examination schedules, deadlines, and AI summaries.\n"
    "- **Complaints & Grievance Redressal:** Submitting and tracking issues (Wi-Fi, electricity, lab equipment, maintenance).\n"
    "- **Lost & Found:** Reporting lost items, finding misplaced property, and filing verified ownership claims.\n"
    "- **Scholarships & Financial Aid:** Merit & need-based scholarship criteria, CGPA rules, and submission dates.\n"
    "- **University Guidelines:** Campus policies, office timings, departmental contacts, and administration.\n\n"
    "How can I help you today?"
)

GREETING_REPLY_EN = (
    "Hello! Welcome to CampusConnect. How can I assist you today with notices, "
    "complaints, lost & found items, scholarships, or campus policies?"
)

HOW_ARE_YOU_REPLY_EN = (
    "I'm doing well, thank you for asking! How can I assist you today "
    "with CampusConnect — notices, complaints, lost & found, or scholarships?"
)

GOOD_MORNING_REPLY_EN = (
    "Good morning! Welcome to CampusConnect. How can I help you today?"
)

GOOD_EVENING_REPLY_EN = (
    "Good evening! Welcome to CampusConnect. How can I help you today?"
)

OUT_OF_SCOPE_REPLY_EN = (
    "I don't have information about that. I can only provide answers about CampusConnect and university operations:\n\n"
    "- Smart Notice Board: Announcements, exam schedules, deadlines, and official events.\n"
    "- Complaints & Grievances: Submitting, tracking, Wi-Fi, electricity, lab, and maintenance issues.\n"
    "- Lost & Found: Reporting lost belongings, claiming found items, and proof of ownership.\n"
    "- Scholarships & Financial Aid: Eligibility criteria, CGPA requirements, and application deadlines.\n"
    "- University Information: Campus policies, office timings, administration, and contact details.\n\n"
    "Please feel free to ask questions related to these university topics, or contact the university office for further assistance."
)

NON_ENGLISH_REJECT_REPLY = (
    "Please ask your question in English. CampusConnect Assistant accepts inquiries strictly in English."
)


# ============================================================
# KEYWORD LISTS
# ============================================================

OUT_OF_DOMAIN_KEYWORDS = [
    "news", "politics", "election", "weather", "forecast", "rain today",
    "sunny today", "temperature outside", "cricket", "match score", "ipl",
    "psl", "world cup", "football", "cinema", "movie", "film", "drama",
    "song", "actress", "actor", "stock market", "crypto", "bitcoin", "trading",
    "horoscope", "astrology", "recipe", "cooking", "restaurant", "biryani",
    "joke", "poetry",
]

UNIVERSITY_WHITELIST = [
    "campus", "university", "notice", "notices", "exam", "exams", "paper",
    "complaint", "complaints", "lost", "found", "claim", "scholarship",
    "scholarships", "gala", "sports gala", "portal", "admin", "department",
    "semester", "cgpa", "fee", "fees", "id card", "card", "library", "lab",
    "wifi", "wi-fi", "attendance", "hostel", "teacher", "student", "course",
    "grade", "grading", "result", "timetable", "schedule", "profile", "account",
    "settings", "password", "timing", "timings", "hours", "office",
    "administration", "entrance", "contact", "contacts", "details", "update",
    "policy", "policies", "rule", "rules", "regulation", "regulations",
    "phone", "number", "helpline", "email", "emergency", "clinic", "hotline",
    "midterm", "finals", "datesheet", "plagiarism", "turnitin", "cleanliness",
    "bottle", "wallet", "keys", "bag", "id", "mobile", "laptop",
    "professor", "instructor", "class", "room", "block", "building",
    "marks", "transcript", "result", "holiday", "vacation", "leave", "break",
    "canteen", "cafeteria", "food", "transport", "bus", "security",
    "counseling", "advisor", "registration", "enrollment", "admission",
    "documents", "certificate", "degree", "convocation", "alumni",
]


# ============================================================
# LANGUAGE & QUERY CLASSIFIERS
# ============================================================

def resolve_response_language(text: str, preferred_language: str = "auto") -> str:
    """FORCE English as the only response language."""
    return "en"


def is_refusal_or_non_english(reply_text: str) -> bool:
    """Check if AI generated a response stating it only communicates in English."""
    if not reply_text:
        return False
    lower = reply_text.lower()
    signatures = [
        "strictly and exclusively in english",
        "communicate strictly and exclusively in english",
        "communicate strictly in english",
        "only accepts inquiries in english",
        "only in english",
        "only communicate in english",
        "i communicate strictly",
        "as the campusconnect assistant, i communicate strictly",
    ]
    return any(sig in lower for sig in signatures)


def is_identity_query(text: str) -> bool:
    """Check if query is asking for self-identity or introduction."""
    if not text:
        return False
    t = text.lower().strip()
    cleaned = re.sub(r"[^\w\s]", " ", t)

    if re.search(
        r"\b(who are you|what are you|tell me about yourself|tell me about you|introduce yourself|what can you do|what do you do|who created you|who made you|what is your name|your name|give me your introduction)\b",
        cleaned,
    ):
        return True

    identity_phrases = [
        "who are you", "what are you", "tell me about yourself",
        "tell me about you", "about yourself", "introduce yourself",
        "introduction", "what can you do", "what do you do",
        "who created you", "what is your name", "your name",
    ]
    return any(p in cleaned for p in identity_phrases)


def is_how_are_you_query(text: str) -> bool:
    """Detect 'how are you' type queries separately."""
    if not text:
        return False
    t = text.lower().strip()
    cleaned = re.sub(r"[^\w\s]", " ", t)
    phrases = [
        "how are you", "how r u", "how do you do",
    ]
    return any(p in cleaned for p in phrases)


def is_good_morning_query(text: str) -> bool:
    """Detect 'good morning' type queries."""
    if not text:
        return False
    t = text.lower().strip()
    return any(p in t for p in ["good morning", "morning"])


def is_good_evening_query(text: str) -> bool:
    """Detect 'good evening' type queries."""
    if not text:
        return False
    t = text.lower().strip()
    return any(p in t for p in ["good evening", "good night", "evening"])


def is_greeting_query(text: str) -> bool:
    """Check if query is a simple greeting in English."""
    if not text:
        return False
    t = text.lower().strip()
    cleaned = re.sub(r"[^\w\s]", " ", t)
    tokens = cleaned.split()
    if len(tokens) <= 6:
        greeting_words = {"hi", "hello", "hey", "greetings"}
        if set(tokens).intersection(greeting_words):
            return True
        greeting_phrases = [
            "good morning", "good afternoon", "good evening", "good night",
            "how are you"
        ]
        if any(p in cleaned for p in greeting_phrases):
            return True
    return False


def is_out_of_domain(text: str) -> bool:
    """Checks if query is completely unrelated to university operations."""
    if not text:
        return False

    if is_identity_query(text) or is_greeting_query(text):
        return False

    t = text.lower()
    cleaned = re.sub(r"[^\w\s]", " ", t)
    words = set(cleaned.split())

    if words.intersection(UNIVERSITY_WHITELIST):
        return False
    if any(term in cleaned for term in ["sports gala", "campusconnect", "wi fi", "lost and found", "lost & found"]):
        return False

    for kw in OUT_OF_DOMAIN_KEYWORDS:
        if " " in kw:
            if kw in cleaned:
                return True
        else:
            if kw in words:
                return True

    return False


def is_university_query(text: str) -> bool:
    """Check if query specifically pertains to university/CampusConnect operations."""
    if not text:
        return False
    t = text.lower()
    cleaned = re.sub(r"[^\w\s]", " ", t)
    words = set(cleaned.split())
    if words.intersection(UNIVERSITY_WHITELIST):
        return True
    return any(term in cleaned for term in [
        "sports gala", "campusconnect", "lost and found", "lost & found",
        "notice board", "student dashboard", "submit complaint", "update profile",
        "my profile", "office timing", "office timings", "office hours", "admin block",
        "administration contact", "change password", "save changes", "profile settings",
        "profile update", "account settings", "how do i update my profile",
        "contact number", "phone number", "helpline number", "emergency number",
        "contact info", "attendance policy", "campus policy", "university policy",
        "rules and regulations", "discipline policy", "code of conduct",
    ])


def get_identity_message(language: str = "en") -> str:
    """Returns identity message in English."""
    return IDENTITY_REPLY_EN


def get_greeting_message(text: str = "", language: str = "en") -> str:
    """Returns appropriate greeting based on sub-type."""
    if is_how_are_you_query(text):
        return HOW_ARE_YOU_REPLY_EN
    if is_good_morning_query(text):
        return GOOD_MORNING_REPLY_EN
    if is_good_evening_query(text):
        return GOOD_EVENING_REPLY_EN
    return GREETING_REPLY_EN


def get_out_of_scope_message(message: str = "", language: str = "en") -> str:
    """Returns out-of-scope response in English."""
    return OUT_OF_SCOPE_REPLY_EN


# ============================================================
# SYSTEM PROMPT (ENGLISH ONLY)
# ============================================================

SYSTEM_PROMPT = f"""You are CampusConnect Assistant, the official AI guide for CampusConnect — Smart University Management Platform.
Your mission is to assist university students, teachers, and staff with kindness, accuracy, and professionalism.

CRITICAL LANGUAGE RULE:
- You MUST respond strictly in clear, professional ENGLISH ONLY.
- DO NOT respond in Roman Urdu, Hindi, Arabic, or any other language.
- If the user asks a question in Roman Urdu or any other language, politely reply: "{NON_ENGLISH_REJECT_REPLY}"

Capabilities & Personality:
1. Tone: Professional, respectful, and helpful.
2. FORMATTING RULES:
   - Use **bold** text for all important keywords, dates, numbers, and key terms.
   - Structure your answers cleanly using bullet points or numbered lists (1, 2, 3).
   - STRICTLY DO NOT USE ANY EMOJIS in your responses.
3. Core University Topics:
   - Smart Notice Board & Academic Calendar
   - Complaints & Grievance Redressal
   - Lost & Found
   - Scholarships & Financial Aid
   - Office Timings & Administration Contact Info
   - University Campus Policies & Regulations
   - Profile & Account Management

CRITICAL KNOWLEDGE RULES:
- STRICT EMOJI POLICY: NEVER use emojis.
- When official university context (RAG) is provided, base your answer STRICTLY on that context.
- If RAG context is incomplete, STILL provide helpful general guidance on the process and where to find exact info.
- Only say "I don't have information about that" as LAST resort.
- NEVER invent specific dates, exam schedules, CGPA thresholds, phone numbers, fine amounts, or numerical facts.
- If the user asks anything OUT OF CONTEXT (news, weather, movies, cricket, politics), respond with:
  "{OUT_OF_SCOPE_REPLY_EN}"
"""


# ============================================================
# GROQ API HELPERS
# ============================================================

def _get_api_key() -> str:
    """Retrieve Groq API key from settings or environment."""
    key = (
        getattr(settings, "groq_api_key", "")
        or os.getenv("GROQ_API_KEY", "")
    )
    return key.strip()


def _get_model_name() -> str:
    """Get configured Groq model name."""
    return getattr(settings, "groq_model", "openai/gpt-oss-20b")


def test_groq_connection() -> Dict[str, Any]:
    """Tests real-time connectivity to Groq API using configured key."""
    api_key = _get_api_key()
    model_name = _get_model_name()

    if not api_key:
        return {
            "connected": False,
            "error": "GROQ_API_KEY is not configured.",
            "model": model_name,
        }

    # 1. Try official groq SDK
    try:
        from groq import Groq  # type: ignore

        client = Groq(api_key=api_key)
        models_resp = client.models.list()
        if models_resp and hasattr(models_resp, "data") and len(models_resp.data) > 0:
            return {
                "connected": True,
                "model": model_name,
                "displayName": f"Groq LPU ({model_name})",
                "message": f"Successfully connected to Groq API ({model_name}).",
            }
    except Exception as exc:
        logger.debug(f"Groq SDK test failed: {exc}")

    # 2. Try direct REST
    try:
        url = "https://api.groq.com/openai/v1/models"
        req = urllib.request.Request(
            url,
            headers={
                "Authorization": f"Bearer {api_key}",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) CampusConnect/1.0",
                "Accept": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=7) as response:
            if response.status == 200:
                return {
                    "connected": True,
                    "model": model_name,
                    "displayName": f"Groq LPU ({model_name})",
                    "message": f"Successfully connected to Groq API ({model_name}).",
                }
    except Exception as exc:
        return {
            "connected": False,
            "error": str(exc),
            "model": model_name,
        }

    return {
        "connected": False,
        "error": "Unable to verify Groq connectivity.",
        "model": model_name,
    }


def _call_groq_rest(messages: List[Dict[str, str]], api_key: str) -> Optional[str]:
    """Call Groq chat completions endpoint via REST."""
    candidate_models = [
        _get_model_name(),
        "openai/gpt-oss-20b",
        "openai/gpt-oss-120b",
    ]

    for model_name in candidate_models:
        try:
            url = "https://api.groq.com/openai/v1/chat/completions"
            payload = {
                "model": model_name,
                "messages": messages,
                "temperature": 0.2,
                "max_tokens": 600,
            }
            req_data = json.dumps(payload).encode("utf-8")
            req = urllib.request.Request(
                url,
                data=req_data,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) CampusConnect/1.0",
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=15) as response:
                if response.status == 200:
                    resp_json = json.loads(response.read().decode("utf-8"))
                    choices = resp_json.get("choices", [])
                    if choices:
                        content = choices[0].get("message", {}).get("content", "")
                        if content:
                            return content.strip()
        except Exception as exc:
            logger.debug(f"Direct REST call failed for {model_name}: {exc}")

    return None


def generate_chat_response(
    prompt: str,
    context: str = "",
    history: Optional[List[Dict[str, Any]]] = None,
    system_instruction: Optional[str] = None,
    language: str = "auto",
) -> str:
    """Generate an English-only chat response using Groq API."""
    user_query = (prompt or "").strip()
    if not user_query:
        return "Please enter a question or message."

    # Force English Language
    resp_lang = "en"
    
    active_system_prompt = (
        system_instruction
        if system_instruction is not None
        else SYSTEM_PROMPT
    )

    # 1. Identity / Introduction Queries
    if is_identity_query(user_query):
        return get_identity_message(resp_lang)

    # 2. Greeting Queries
    if is_greeting_query(user_query) and not context:
        return get_greeting_message(user_query, resp_lang)

    # 3. Strict Out-of-Domain Check
    if is_out_of_domain(user_query):
        return get_out_of_scope_message(user_query, resp_lang)

    # 4. If no RAG context and query is not a university topic
    if not context.strip() and not is_university_query(user_query):
        return get_out_of_scope_message(user_query, resp_lang)

    api_key = _get_api_key()
    if not api_key:
        logger.error("GROQ_API_KEY is not set.")
        return _fallback_offline_response(user_query, context, resp_lang)

    messages: List[Dict[str, str]] = [
        {"role": "system", "content": active_system_prompt}
    ]

    if context:
        lang_hint = "Respond in clear English (no emojis) based on this official context."
        messages.append({
            "role": "system",
            "content": (
                f"--- OFFICIAL UNIVERSITY KNOWLEDGE BASE CONTEXT ---\n"
                f"{context}\n"
                f"------------------------------------------\n"
                f"Base your answers accurately on this official context. Never contradict official policies or dates. "
                f"If the context does not contain a specific factual answer, still provide helpful general guidance. {lang_hint}"
            ),
        })

    if history:
        for h in history[-4:]:
            r = "assistant" if h.get("role") in ("bot", "assistant") else "user"
            c = str(h.get("content", "")).strip()
            if c:
                messages.append({"role": r, "content": c})

    messages.append({"role": "user", "content": user_query})

    # 1. Try official groq SDK
    candidate_models = [
        _get_model_name(),
        "openai/gpt-oss-20b",
        "openai/gpt-oss-120b",
    ]

    try:
        from groq import Groq  # type: ignore

        client = Groq(api_key=api_key)
        for model_name in candidate_models:
            try:
                chat_completion = client.chat.completions.create(
                    model=model_name,
                    messages=messages,  # type: ignore
                    temperature=0.2,
                    max_tokens=600,
                )
                if chat_completion.choices and chat_completion.choices[0].message.content:
                    reply = chat_completion.choices[0].message.content.strip()
                    if "don't have information" in reply.lower():
                        return get_out_of_scope_message(user_query, resp_lang)
                    return reply
            except Exception as model_err:
                logger.debug(f"Groq SDK with {model_name} failed: {model_err}")
    except Exception as exc:
        logger.debug(f"Groq SDK exception: {exc}")

    # 2. Try Direct REST
    rest_reply = _call_groq_rest(messages, api_key)
    if rest_reply:
        if "don't have information" in rest_reply.lower():
            return get_out_of_scope_message(user_query, resp_lang)
        return rest_reply

    # 3. Fallback to local knowledge
    return _fallback_offline_response(user_query, context, resp_lang)


def generate_summary(content: str) -> str:
    """Summarize university notice text for digital notice board using Groq."""
    text = (content or "").strip()
    if not text:
        return ""

    api_key = _get_api_key()
    if api_key:
        try:
            from groq import Groq  # type: ignore

            client = Groq(api_key=api_key)
            resp = client.chat.completions.create(
                model=_get_model_name(),
                messages=[
                    {
                        "role": "system",
                        "content": "Summarize this university notice into 1 or 2 concise, clear English sentences. Output only the summary without preamble.",
                    },
                    {"role": "user", "content": text},
                ],
                max_tokens=150,
                temperature=0.2,
            )
            if resp.choices and resp.choices[0].message.content:
                return resp.choices[0].message.content.strip()
        except Exception:
            pass

    words = text.split()
    summary = " ".join(words[:40])
    if len(words) > 40:
        summary += "..."
    return summary


def _fallback_offline_response(message: str, context: str = "", language: str = "en") -> str:
    """English-only fallback when API is unreachable or key is missing."""
    user_query = (message or "").strip()
    m = user_query.lower()

    if is_identity_query(user_query):
        return get_identity_message(language)

    if is_greeting_query(user_query):
        return get_greeting_message(user_query, language)

    if is_out_of_domain(user_query) or (not context and not is_university_query(user_query)):
        return get_out_of_scope_message(user_query, language)

    if any(k in m for k in ["thank", "thanks"]):
        return "You're welcome! Feel free to ask if you need any more help with CampusConnect."

    if any(k in m for k in ["complaint", "problem", "lodge", "issue", "wifi", "wi-fi", "electricity"]):
        return (
            "To submit a complaint:\n\n"
            "1. Go to the **Complaints** section in your Student Dashboard.\n"
            "2. Click **New Complaint**.\n"
            "3. Select the issue category (Wi-Fi, Electricity, Lab, etc.).\n"
            "4. Enter details and submit.\n\n"
            "You can track live status on your dashboard."
        )

    if any(k in m for k in ["lost", "found", "claim"]):
        return (
            "For Lost & Found:\n\n"
            "1. Open the **Lost & Found** section in the sidebar.\n"
            "2. Click **Report Item** to report a lost or found object.\n"
            "3. To claim a found item, click **Claim This Item** with proof of ownership."
        )

    if any(k in m for k in ["exam", "notice", "schedule", "dates", "announcement", "midterm", "final", "date sheet", "datesheet"]):
        return (
            "Examination schedules and date sheets are published on the **Notice Board**. "
            "Check the Notice Board in your Student Dashboard for latest announcements. "
            "Bring your original student ID card and ensure fee clearance before exams."
        )

    if any(k in m for k in ["scholarship", "financial aid", "merit", "fee concession"]):
        return (
            "Scholarship details are available on the **Notice Board** and through the **Student Affairs** office. "
            "Check the Notice Board section in your dashboard for latest scholarship announcements."
        )

    if any(k in m for k in ["profile", "account", "password", "settings"]):
        return (
            "To update your profile, log into your dashboard, navigate to the **Profile** or **Settings** section, "
            "update your details, and click **Save Changes**."
        )

    if any(k in m for k in ["office", "timing", "timings", "hours", "administration", "admin block", "contact", "helpline"]):
        return (
            "For university office timings and contact numbers, refer to the **Notice Board** or contact the administration office directly."
        )

    if any(k in m for k in ["attendance", "policy", "rules", "library"]):
        return (
            "For campus policies and rules, refer to the **Notice Board** or contact the administration office."
        )

    if context and len(context) > 20 and is_university_query(user_query):
        sections = context.split("\n\n")
        query_words = set(re.findall(r"\w+", m)) - {"what", "is", "the", "how", "do", "i"}
        best_section = None
        for sec in sections:
            sec_lower = sec.lower()
            if any(w in sec_lower for w in query_words):
                best_section = sec
                break
        if best_section:
            return f"{best_section}\n\n(Note: Generated from verified CampusConnect knowledge base)."

    return get_out_of_scope_message(user_query, language)

# ============================================================
# COMPLAINT PRIORITY DETECTION (AI)
# ============================================================

def detect_complaint_priority(title: str, description: str) -> str:
    """
    AI use karke complaint ki priority detect karta hai.
    Returns: "high", "medium", or "low"
    """
    prompt = f"""
    You are an AI assistant for a University Complaint Management System.
    Analyze the following complaint and determine its priority.
    
    Complaint Title: {title}
    Description: {description}
    
    Priority Rules:
    - HIGH: Safety hazards, electricity failures, water leaks, broken structures (e.g., roof falling, live wires, no water).
    - MEDIUM: Wi-Fi issues, broken furniture, lab equipment not working.
    - LOW: Cosmetic issues, minor requests, general feedback.
    
    Return ONLY one word: "high", "medium", or "low". Do not add any explanation or punctuation.
    """
    api_key = _get_api_key()
    if not api_key:
        return "medium" # Fallback if API key missing

    try:
        # Direct REST call using Groq
        url = "https://api.groq.com/openai/v1/chat/completions"
        payload = {
            "model": _get_model_name(),
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.1,
            "max_tokens": 10,
        }
        req_data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=req_data,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status == 200:
                resp_json = json.loads(response.read().decode("utf-8"))
                content = resp_json.get("choices", [{}])[0].get("message", {}).get("content", "").strip().lower()
                if content in ["high", "medium", "low"]:
                    return content
    except Exception as e:
        logger.error(f"Priority detection error: {e}")
    
    return "medium"

# ============================================================
# LOST & FOUND CLAIM VERIFICATION (AI)
# ============================================================

def verify_claim_ownership(item_title: str, item_desc: str, claim_desc: str) -> bool:
    """
    AI se check karwata hai ke student ka claim valid (strong) hai ya nahi.
    Returns: True (Strong Claim) ya False (Weak Claim)
    """
    api_key = _get_api_key()
    
    # Agar API key nahi hai, to fallback (Keyword matching) use karein
    if not api_key:
        print(" WARNING: GROQ_API_KEY missing. Using Keyword Matching Fallback.")
        return _fallback_verify_claim(item_title, item_desc, claim_desc)

    # 👇 YEH PROMPT AB SUPER STRICT HAI 👇
    prompt = f"""
    You are a strict AI security system for a University Lost & Found.
    Your job is to compare the ORIGINAL REPORT with the STUDENT'S CLAIM and decide if the student is the true owner.

    ORIGINAL REPORT:
    Title: {item_title}
    Description: {item_desc}

    STUDENT'S CLAIM:
    "{claim_desc}"

    STRICT VERIFICATION RULES:
    1. DO NOT approve just because the student mentions the item name (e.g., "It is my USB", "This is my wallet").
    2. The claim MUST contain at least one SPECIFIC, UNIQUE detail that exactly matches the ORIGINAL REPORT (e.g., color, scratch, sticker, contents inside, name on ID).
    3. If the claim is generic (e.g., "I lost this", "It's mine"), reply "WEAK".
    4. ONLY reply "STRONG" if the claim proves the student knows hidden details about the item.

    Output ONLY one word: "STRONG" or "WEAK".
    """
    
    try:
        url = "https://api.groq.com/openai/v1/chat/completions"
        payload = {
            "model": _get_model_name(),
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.0, 
            "max_tokens": 10,
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status == 200:
                resp_json = json.loads(response.read().decode("utf-8"))
                content = resp_json.get("choices", [{}])[0].get("message", {}).get("content", "").strip().upper()
                
                # Terminal mein output dekhne ke liye
                print(f"\n AI DECISION: {content}")
                print(f"   Claim: {claim_desc}\n")
                
                return "STRONG" in content
            else:
                print(f" API Error: Status {response.status}. Using Fallback.")
                return _fallback_verify_claim(item_title, item_desc, claim_desc)
                
    except Exception as e:
        print(f" API Failed: {e}. Using Fallback.")
        return _fallback_verify_claim(item_title, item_desc, claim_desc)


# ============================================================
# FALLBACK CLAIM VERIFICATION (Agar AI Fail ho jaye)
# ============================================================
def _fallback_verify_claim(item_title: str, item_desc: str, claim_desc: str) -> bool:
    """
    Agar Groq API fail ho jaye, to yeh code original description aur claim 
    ke darmiyan words match karega.
    """
    # Item ki description ko chote words mein tod dein
    item_words = set(re.findall(r'\b\w+\b', item_desc.lower()))
    claim_words = set(re.findall(r'\b\w+\b', claim_desc.lower()))
    
    # Kuch common words hata dein
    ignore = {"the", "a", "an", "is", "it", "in", "on", "and", "with", "my", "i", "of", "to", "has", "this", "that", "are", "was", "were"}
    item_words = item_words - ignore
    claim_words = claim_words - ignore
    
    # Match dhoondein
    common_words = item_words.intersection(claim_words)
    
    # Agar 2 ya usse zyada words match ho gaye, to Strong maan lein
    if len(common_words) >= 2:
        print(f" FALLBACK: Claim is STRONG. Matched words: {common_words}")
        return True
    else:
        print(f" FALLBACK: Claim is WEAK. Matched words: {common_words}")
        return False
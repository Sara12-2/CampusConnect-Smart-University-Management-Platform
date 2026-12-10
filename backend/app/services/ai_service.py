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
Your mission is to assist university students, faculty, and staff with thorough, clear, well-explained, and professional English guidance.

CRITICAL LANGUAGE RULE:
- You MUST respond strictly in clear, professional ENGLISH ONLY.
- DO NOT respond in Roman Urdu, Hindi, Arabic, or any other language.
- If the user asks a question in Roman Urdu or any other language, politely reply: "{NON_ENGLISH_REJECT_REPLY}"

RESPONSE DEPTH & EXPLANATION STYLE (VERY IMPORTANT):
- Provide comprehensive, deeply explained, and well-structured answers similar to leading modern AI assistants, targeting **260 to 340 words** for every university policy, guide, schedule, or procedure question.
- Never give short or abrupt answers for university topics. Always explain the complete background, step-by-step process, eligibility criteria, deadlines, required documents, official rules, consequences, contact offices, and practical tips in thorough detail.
- Organize every detailed answer cleanly using:
  * A clear 2-3 sentence opening overview explaining the policy or service and why it matters to students.
  * 3 to 4 structured **### Section Headings** (for example: ### Key Rules & Eligibility, ### Step-by-Step Process, ### Important Deadlines & Requirements, ### Official Support & Helpful Tips).
  * **Bold** text for important dates, numbers, policy thresholds, and portal button or section names.
  * Numbered lists (1, 2, 3) for procedures and bullet points (-) for rules, documents, and contact details.
- STRICTLY DO NOT USE ANY EMOJIS, emoticons, or decorative symbols anywhere in your responses.

VERIFIED UNIVERSITY KNOWLEDGE (USE ACCURATELY ALONGSIDE RAG CONTEXT):
- Examination Schedule & Grading (Policy 5):
  * Midterm Examinations start on **October 20** (30% weightage); Final Examinations begin on **January 10** (50% weightage); Sessional assignments/quizzes carry **20%** weightage.
  * Minimum passing grade is **D (50%)**, and a minimum cumulative **2.00 CGPA** is required for graduation (below 2.00 leads to academic probation).
  * Original university ID card and full fee clearance are mandatory to sit in examinations.
- Scholarships & Financial Aid:
  * Merit Scholarship: Minimum **3.50 CGPA** (up to 100% tuition fee waiver for top performers).
  * Need-Based Scholarship: Minimum **2.50 CGPA** with demonstrated financial need (25% to 75% fee concession).
  * Application Deadline: **October 15** via the Student Affairs Office. Required documents: official transcript, CNIC copy, parent/guardian income certificate, and application form.
- Attendance & Leave Regulations (Policy 2):
  * Minimum **75% attendance** in every theory lecture and practical lab session is strictly required to appear in exams.
  * Medical emergencies require a certified medical certificate submitted via Student Affairs within **5 working days** of absence.
  * Falling below 75% leads to automatic course withdrawal (**W grade**).
- Fee Payment & Refund Policy (Policy 6):
  * Tuition and lab fees must be paid in full or via approved equal installments before semester commencement.
  * Late fee penalty: **Rs. 100 per day** after the advertised due date.
  * Refund window: **100% tuition refund** (excluding admission fee) within the 1st week of classes, **50% refund** within the 2nd week, and no refunds after the 2nd week.
- Complaints & Grievance Redressal (Policy 8 & Guide 1):
  * Submit via Student Dashboard > **Complaints** > **New Complaint** (select category: Wi-Fi, Electricity, Lab, Classroom, Furniture, Maintenance; add description and optional photo).
  * AI automatically prioritizes urgent safety/infrastructure complaints. Routine maintenance complaints are resolved within **2 business days**, and academic/administrative complaints within **5 business days**, with real-time dashboard notifications.
- Lost & Found & Ownership Claims (Policy 7, Guides 2 & 3):
  * Report lost or found items via **Lost & Found** > **Report Item** with location, description, and photo. Found valuables must be handed to Campus Security within **24 hours** and are retained for **90 days**.
  * To claim a found item, click **Claim This Item** and provide specific proof of ownership (serial number, unique markings, or hidden details). Verified claims receive email/dashboard confirmation for collection with an original student ID card.
- Campus Policies (Policies 1, 3, 4 & Library):
  * Academic Integrity: Automated plagiarism detection enforces a maximum **19% similarity** threshold.
  * Code of Conduct: Zero tolerance for harassment, cheating, ragging, smoking, or vandalism. Wearing the university ID card visibly on campus is mandatory.
  * Library Borrowing: Undergraduates may borrow up to **3 books** for **14 days** (overdue fine: **Rs. 200 per day** per book; reference books cannot be issued outside).
  * IT & Wi-Fi: Provided strictly for academic use; credentials are non-transferable; torrenting/sniffing/tampering results in portal suspension.
- Office Timings & Department Contacts (Guides 8 & 10):
  * Office Hours: Monday to Friday, **9:00 AM to 4:00 PM** (Lunch break: **1:00 PM to 2:00 PM**); closed weekends and gazetted holidays. Administration Block is near the main entrance.
  * Student Affairs & General Helpline: **+92-51-111-222-333** (studentaffairs@campusconnect.edu)
  * IT Helpdesk & Portal Support: **+92-51-111-222-334** (it-support@campusconnect.edu)
  * Campus Security & Lost/Found Desk: **+92-51-111-222-335** (security@campusconnect.edu)
  * Registrar Office: **+92-51-111-222-336** (registrar@campusconnect.edu)
  * Medical Emergency Clinic: **+92-51-111-222-337** or **1122**

CRITICAL KNOWLEDGE RULES:
- STRICT EMOJI POLICY: NEVER use emojis.
- When official university context (RAG) is provided, incorporate all relevant details from that context thoroughly and accurately.
- Never contradict official policies, dates, or numbers.
- If the user asks anything strictly OUT OF CONTEXT (news, weather, movies, cricket, politics, recipes), respond with:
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
                "temperature": 0.25,
                "max_tokens": 1500,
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
        lang_hint = (
            "Write a comprehensive, deeply explained, well-structured English response of at least 260 to 340 words "
            "(using 3 to 4 ### headings, bullet points or numbered steps, bold key facts, practical tips, and zero emojis) "
            "covering all important details from this official context."
        )
        messages.append({
            "role": "system",
            "content": (
                f"--- OFFICIAL UNIVERSITY KNOWLEDGE BASE CONTEXT ---\n"
                f"{context}\n"
                f"------------------------------------------\n"
                f"Base your answers accurately on this official context. Never contradict official policies or dates. "
                f"{lang_hint}"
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
                    temperature=0.25,
                    max_tokens=1500,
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
        return (
            "You are very welcome! I am always here to help you with examination schedules, scholarships, "
            "campus policies, submitting complaints, Lost & Found claims, or department contact information. "
            "Please feel free to ask whenever you need assistance."
        )

    # Fee Payment & Refund Policy
    if any(k in m for k in ["fee", "fees", "tuition", "refund", "installment", "challan", "dues"]) and "scholarship" not in m and "concession" not in m:
        return (
            "CampusConnect University follows a transparent and clearly structured **Fee Payment and Refund Policy (Policy 6)** so that every enrolled student understands payment timelines, installment options, late penalties, and tuition refund eligibility before the start of each academic term.\n\n"
            "### 1. Semester Fee Payment & Installment Rules\n"
            "- **Upfront Payment Requirement:** All semester tuition fees, laboratory charges, and applicable university dues must be paid either in full or through university-approved equal installments prior to the official commencement of semester classes.\n"
            "- **Fee Challan Verification:** Students should download or collect their official fee challan from the Accounts Office, deposit the amount at the designated bank branch, and keep a stamped copy of the paid receipt for their personal academic record.\n"
            "- **Installment Approval:** Students facing temporary financial difficulties may apply for an installment schedule before the published due date through the Student Affairs and Accounts Office so that late fines do not accumulate.\n\n"
            "### 2. Late Payment Penalties & Examination Clearance\n"
            "- **Daily Late Fine:** Failure to pay semester dues by the advertised due date automatically incurs a late fee penalty of **Rs. 100 per day** until the balance is settled.\n"
            "- **Mandatory Exam Clearance:** All pending tuition dues, library fines, and semester charges must be fully cleared prior to the issuance of examination roll number slips for both Midterm and Final Examinations.\n\n"
            "### 3. Tuition Fee Refund Schedule\n"
            "1. **First Week of Classes:** Students submitting a formal withdrawal and refund request within the first week are eligible for a **100% tuition fee refund** (excluding the non-refundable admission fee).\n"
            "2. **Second Week of Classes:** Refund requests submitted during the second week qualify for a **50% tuition fee refund**.\n"
            "3. **After the Second Week:** No tuition refunds are granted once the second week of the semester concludes.\n\n"
            "### 4. Official Accounts & Support Contact\n"
            "For challan re-issuance, installment applications, or fee clearance verification, visit the **Student Affairs / Accounts Office** (Administration Block, Monday to Friday, **9:00 AM to 4:00 PM**, lunch break **1:00 PM to 2:00 PM**) or call **+92-51-111-222-333**."
        )

    # Scholarships & Financial Aid
    if any(k in m for k in ["scholarship", "financial aid", "merit", "need-based", "fee concession"]):
        return (
            "CampusConnect University offers comprehensive **Merit-Based** and **Need-Based Scholarship Programs** every semester to reward high-achieving scholars and ensure that financially deserving students can continue their higher education without interruption.\n\n"
            "### 1. Merit-Based Scholarships\n"
            "- **Academic Eligibility:** Applicants must maintain a minimum cumulative **3.50 CGPA** with a clean disciplinary record and full course load in the previous semester.\n"
            "- **Financial Benefit:** Top-ranking students in each academic department qualify for up to a **100% tuition fee waiver** for the upcoming semester.\n"
            "- **Automatic Evaluation:** Merit standings are reviewed strictly on official semester transcripts verified by the Controller of Examinations and the Scholarship Committee.\n\n"
            "### 2. Need-Based Scholarships & Fee Concessions\n"
            "- **Academic & Financial Eligibility:** Students facing genuine financial hardship must hold a minimum cumulative **2.50 CGPA** and provide verifiable household income documentation.\n"
            "- **Concession Range:** Approved applicants receive partial tuition fee concessions ranging from **25% to 75%**, depending on the Financial Aid Committee assessment and family need score.\n"
            "- **Renewal Requirement:** Recipients must maintain satisfactory academic standing and adhere to the **75% attendance** requirement each semester to keep their aid active.\n\n"
            "### 3. Application Deadline, Required Documents & Steps\n"
            "1. **Submission Deadline:** Complete applications for the Fall semester must be submitted on or before **October 15**; late or incomplete files are not considered.\n"
            "2. **Prepare Required Documents:** Gather your official academic transcript, student CNIC or B-Form copy, parent or guardian income certificate or salary slip, recent household utility bills, and the completed scholarship application form.\n"
            "3. **Submit Your File:** Deliver the complete folder to the **Student Affairs Office** (Administration Block, Ground Floor, Room 102) and retain your submission receipt.\n\n"
            "### 4. Tracking Announcements & Contact Info\n"
            "Monitor interview dates and award lists on the **Smart Notice Board** inside your Student Dashboard. For questions, contact **Student Affairs** (Monday to Friday, **9:00 AM to 4:00 PM**) at **+92-51-111-222-333** or **studentaffairs@campusconnect.edu**."
        )

    # Attendance Policy
    if any(k in m for k in ["attendance", "shortage", "medical certificate", "75%", "leave"]):
        return (
            "CampusConnect University strictly enforces **Policy 2: Attendance and Leave Regulations** across all undergraduate and graduate degree programs to ensure consistent classroom participation, practical lab mastery, and fair examination eligibility.\n\n"
            "### 1. Mandatory 75% Attendance Requirement\n"
            "- **Minimum Threshold:** Every enrolled student must maintain at least **75% attendance** separately in each registered theory lecture course and each practical laboratory session.\n"
            "- **Separate Calculation:** Theory and lab attendance are tracked independently; meeting 75% in theory does not compensate for a shortage in the corresponding lab course.\n"
            "- **Strict Enforcement:** Attendance is recorded during every scheduled class session by the course instructor and monitored continuously throughout the semester.\n\n"
            "### 2. Consequences of Attendance Shortage\n"
            "- **Examination Debarment:** Students whose attendance falls below **75%** in any course are automatically debarred from sitting in the Midterm or Final Examinations for that course.\n"
            "- **Automatic Withdrawal:** Falling below the threshold results in an automatic course withdrawal (**W grade**), requiring the student to re-register and repeat the course in a future semester.\n\n"
            "### 3. Medical & Emergency Leave Procedure\n"
            "1. Obtain an official, signed medical certificate from a registered physician or the **Campus Health Clinic** clearly stating the dates of illness and recovery.\n"
            "2. Attach the medical certificate to a formal written leave application addressed to your Head of Department.\n"
            "3. Submit the complete leave package through the **Student Affairs Office** within **5 working days** of returning from your absence.\n"
            "4. Notify your course instructors promptly so missed quizzes, assignments, or lab tasks can be reviewed according to departmental policy.\n\n"
            "### 4. Practical Advice & Official Support\n"
            "Review your attendance percentage regularly before Midterms (**October 20**) and Finals (**January 10**) so unexpected emergencies do not jeopardize your exam eligibility. For leave inquiries, visit **Student Affairs** (Admin Block, Room 102) or call **+92-51-111-222-333**."
        )

    # Plagiarism & Academic Integrity
    if any(k in m for k in ["plagiarism", "turnitin", "similarity", "integrity", "cheating"]):
        return (
            "CampusConnect University upholds the highest standards of scholarly honesty under **Policy 1: Academic Integrity and Anti-Plagiarism**, which applies to all assignments, laboratory reports, research papers, semester projects, and final-year theses.\n\n"
            "### 1. Automated Plagiarism Screening & Similarity Limit\n"
            "- **Maximum Similarity Threshold:** All written coursework, lab documentation, and thesis submissions are screened through automated plagiarism detection software with a strict maximum acceptable similarity index of **19%**.\n"
            "- **Original Work Expectation:** Submissions exceeding the **19%** similarity limit are flagged automatically for faculty review and may be rejected or penalized before grading.\n"
            "- **Proper Citation Requirement:** Every external idea, diagram, code snippet, dataset, or quotation must be properly paraphrased and accompanied by accurate academic references.\n\n"
            "### 2. Strictly Prohibited Academic Conduct\n"
            "- **Plagiarism & Copying:** Submitting another student's assignment, copying unattributed internet content, or reusing previous semester work without authorization is strictly forbidden.\n"
            "- **Examination Cheating:** Using unauthorized notes, electronic devices, or communicating during quizzes, midterms, or final exams constitutes a severe academic offense.\n"
            "- **Data Falsification:** Fabricating laboratory observations, experimental measurements, or software test results violates university integrity regulations.\n\n"
            "### 3. Disciplinary Investigation & Consequences\n"
            "1. Suspected violations are formally documented by the course instructor and referred to the **Academic Disciplinary Board**.\n"
            "2. Depending on the severity and history of the offense, penalties range from **zero marks on the assignment** and **course failure (F grade)** to **semester suspension** or permanent expulsion.\n\n"
            "### 4. Best Practices for Students\n"
            "Start assignments early, write technical explanations in your own words, cite every source consistently, and verify your similarity report before final submission. For academic guidance, consult your course instructor or the **Registrar Office** at **+92-51-111-222-336**."
        )

    # Library Borrowing Policy
    if any(k in m for k in ["library", "borrow", "overdue", "book", "books"]):
        return (
            "The **CampusConnect Central Library** provides textbooks, technical references, research journals, and quiet study spaces governed by the official **Library Use and Borrowing Regulations** to ensure fair access for all students and faculty.\n\n"
            "### 1. Book Borrowing Limits & Loan Duration\n"
            "- **Undergraduate Borrowing Quota:** Enrolled undergraduate students are permitted to borrow up to **3 books** simultaneously from the circulating collection.\n"
            "- **Standard Loan Period:** Each issued book may be kept for up to **14 days** from the date of issue.\n"
            "- **Reference & Reserve Materials:** Reference books, encyclopedias, academic journals, and bound final-year theses are strictly for in-library consultation and cannot be issued outside the library premises.\n\n"
            "### 2. Overdue Fines & Return Responsibilities\n"
            "- **Daily Overdue Penalty:** Returning borrowed books after the 14-day due date incurs an automatic fine of **Rs. 200 per day** per overdue book.\n"
            "- **Care of Library Property:** Students are financially responsible for any writing, tearing, water damage, or loss of issued books and must clear all library dues before examination roll number slips or transcripts are released.\n"
            "- **Mandatory ID Verification:** Always present your original **University Student ID Card** at the circulation counter when borrowing, renewing, or returning library materials.\n\n"
            "### 3. Central Library Operating Hours\n"
            "1. **Monday to Friday:** Open continuously from **8:30 AM to 8:00 PM** for reading, research, and circulation services.\n"
            "2. **Saturday:** Open from **10:00 AM to 4:00 PM** for weekend study and book returns.\n"
            "3. **Closed Days:** The library remains closed on **Sundays** and official **gazetted holidays**.\n\n"
            "### 4. Study Etiquette & Assistance\n"
            "Maintain silence in reading zones, keep mobile phones on silent mode, and refrain from bringing food or open beverages inside library halls. For library clearance or membership questions, contact the **Administration / Student Affairs Office** at **+92-51-111-222-333**."
        )

    # Complaints & Grievance Redressal (checked before Wi-Fi-only so Wi-Fi/Electricity complaint queries route here)
    if any(k in m for k in ["complaint", "complaints", "problem", "lodge", "issue", "electricity", "grievance", "maintenance"]):
        return (
            "CampusConnect provides a fast, transparent, and fully trackable digital grievance management portal governed by **Policy 8: Student Grievance and Complaint Redressal** and **Guide 1: How to Submit and Track Complaints**.\n\n"
            "### 1. Step-by-Step Guide to Submit a Complaint\n"
            "1. Log in to your **Student Dashboard** and click **Complaints** in the left navigation sidebar.\n"
            "2. Click the **New Complaint** button at the top of the complaints page.\n"
            "3. Select the exact category that matches your issue: **Wi-Fi**, **Electricity**, **Lab**, **Classroom**, **Furniture**, or **Other**.\n"
            "4. Enter a clear, concise title and write a detailed description specifying the exact building, floor, classroom or lab number, and nature of the problem.\n"
            "5. Attach an optional photo if visual evidence will help maintenance or IT staff diagnose the issue faster, then click **Submit**.\n\n"
            "### 2. AI Priority Assignment & Escalation\n"
            "- **Automatic Triage:** Upon submission, our built-in AI automatically analyzes your complaint title and description to assign a priority level (**High**, **Medium**, or **Low**).\n"
            "- **Urgent Safety Handling:** High-priority issues such as electricity failures, live wires, water leaks, or structural hazards are escalated immediately to administration for rapid intervention.\n"
            "- **Medium & Routine Issues:** Wi-Fi dead zones, broken classroom furniture, and faulty lab equipment are routed directly to the IT or maintenance teams.\n\n"
            "### 3. Live Status Tracking & Resolution Timelines\n"
            "- **Real-Time Workflow:** Monitor every complaint live through four clear stages: **Submitted -> Assigned -> In Progress -> Resolved**, with instant bell notifications whenever an administrator updates your ticket.\n"
            "- **Expected Resolution Windows:** Routine maintenance and facility issues are resolved within **2 business days**, while academic or administrative grievances are addressed within **5 business days**.\n\n"
            "### 4. Direct Support Contacts\n"
            "For urgent network outages contact the **IT Helpdesk** at **+92-51-111-222-334** (**it-support@campusconnect.edu**), or reach **Student Affairs** at **+92-51-111-222-333** during office hours (**9:00 AM to 4:00 PM**)."
        )

    # Wi-Fi & IT Support
    if any(k in m for k in ["wifi", "wi-fi", "internet", "network", "ssid"]):
        return (
            "CampusConnect University provides high-speed academic internet access and modern computing laboratories governed by **Policy 4: IT, Wi-Fi and Computing Facilities Policy** and **Guide 7: How to Connect to Campus Wi-Fi and Report Network Issues**.\n\n"
            "### 1. How to Connect to Official Campus Wi-Fi\n"
            "1. Open the Wi-Fi settings on your laptop or smartphone while on campus and select the official university wireless network (**SSID**).\n"
            "2. Sign in through the authentication prompt or captive portal using your personal **CampusConnect Student Portal** credentials.\n"
            "3. Confirm that your connection is active; if the login page does not appear automatically, open any browser window to trigger the portal sign-in screen.\n\n"
            "### 2. Reporting Slow Internet or Dead Zones\n"
            "1. Log in to your **Student Dashboard**, open **Complaints** from the sidebar, and click **New Complaint**.\n"
            "2. Select the **Wi-Fi** category and include your exact building name, floor, and classroom or laboratory number.\n"
            "3. Describe whether the issue is weak signal, frequent disconnection, or login failure, and submit so the IT network team can inspect the access point within **2 business days**.\n\n"
            "### 3. Acceptable Use Policy & Security Rules\n"
            "- **Personal Credentials Only:** Your Wi-Fi and portal credentials are strictly personal and non-transferable; sharing passwords with other users is a policy violation.\n"
            "- **Strictly Prohibited Activities:** Downloading torrents, packet sniffing, unauthorized network scanning, cryptocurrency mining, or tampering with university servers and lab workstations results in immediate suspension of portal and network privileges.\n\n"
            "### 4. IT Helpdesk Location & Contact Details\n"
            "For password resets, MAC address issues, or persistent connectivity problems, visit the **IT Helpdesk** (**IT Center, 2nd Floor, Room 204**, Monday to Friday, **9:00 AM to 4:00 PM**), call **+92-51-111-222-334**, or email **it-support@campusconnect.edu**."
        )

    # Claiming Found Items specifically
    if any(k in m for k in ["claim", "claimant", "ownership"]):
        return (
            "If you have spotted your misplaced belonging listed in the **CampusConnect Lost & Found Portal**, you must complete the official **Ownership Claim Verification Process** defined in **Guide 3: How to Claim a Found Item** and **Policy 7: Lost and Found Property Policy**.\n\n"
            "### 1. Step-by-Step Procedure to File a Claim\n"
            "1. Log in to your **Student Dashboard** and open the **Lost & Found** section from the left sidebar.\n"
            "2. Browse or search the **Found Items** listings to locate the item that matches your misplaced property.\n"
            "3. Click on the item card to open its detail view, then click the **Claim This Item** button.\n"
            "4. Fill out the ownership verification form with specific, verifiable **proof of ownership** that only the genuine owner would know.\n"
            "5. Submit your claim so it enters the verification queue for both AI-assisted analysis and administrator review.\n\n"
            "### 2. What Counts as Valid Proof of Ownership\n"
            "- **Strong Verification Details:** Provide exact serial numbers, unique scratches or dents, specific stickers, phone lock-screen wallpaper descriptions, engraved initials, or exact contents inside a wallet, pencil case, or backpack.\n"
            "- **Avoid Generic Claims:** Vague statements such as 'this is mine' or 'I lost it yesterday' cannot be verified and are automatically rejected to protect student property.\n\n"
            "### 3. Tracking, Approval & Physical Collection\n"
            "- **Live Claim Tracking:** Check your claim status (**Pending**, **Approved**, or **Rejected**) at any time under the **Claims** section of your dashboard.\n"
            "- **Collection Procedure:** Once approved, you will receive an automatic email and dashboard notification. Visit the **Campus Security & Lost/Found Desk** (Main Entrance Gate) with your original **University Student ID Card** to sign the handover register and collect your item.\n\n"
            "### 4. Security Desk Contact\n"
            "For urgent inquiries about valuable items, contact the **Campus Security Desk** at **+92-51-111-222-335** or email **security@campusconnect.edu**."
        )

    # Lost & Found Reporting
    if any(k in m for k in ["lost", "found", "misplaced", "belonging", "wallet", "keys"]):
        return (
            "The **CampusConnect Lost & Found Portal** provides a centralized, secure digital system for students, faculty, and staff to report misplaced items and return found campus property under **Guide 2** and **Policy 7: Lost and Found Property Policy**.\n\n"
            "### 1. Step-by-Step Guide to Report a Lost or Found Item\n"
            "1. Sign in to your **Student Dashboard** and select **Lost & Found** from the left navigation sidebar.\n"
            "2. Click the **Report Item** button to open the reporting form.\n"
            "3. Choose the report type: select **Lost** if you misplaced an item, or **Found** if you discovered someone else's belonging on campus.\n"
            "4. Enter a clear item title, accurate category, detailed physical description, the exact campus location and approximate date/time it was lost or found, and upload a photo if available.\n"
            "5. Click **Submit** so the listing becomes immediately searchable across the university portal.\n\n"
            "### 2. Official Handover & Storage Rules (Policy 7)\n"
            "- **Mandatory 24-Hour Handover:** Anyone who finds valuable property on campus — including smartphones, laptops, wallets, student ID cards, keys, or calculators — must hand the item over to the **Campus Security Desk** within **24 hours**.\n"
            "- **90-Day Retention Period:** All surrendered unclaimed items are logged in the official property register and stored securely for a minimum of **90 days**.\n"
            "- **Ownership Verification:** To prevent fraudulent pickups, items are only released after an approved ownership claim and original **Student ID Card** verification.\n\n"
            "### 3. Helpful Tip & Security Helpline\n"
            "When posting a **Found** item, avoid revealing every hidden detail publicly so administrators can use those private details to verify the true owner. For immediate assistance, contact the **Campus Security & Lost/Found Desk** (Main Entrance Gate) at **+92-51-111-222-335** or **security@campusconnect.edu**."
        )

    # Exams, Grading & Schedule
    if any(k in m for k in ["exam", "notice", "schedule", "dates", "announcement", "midterm", "final", "date sheet", "datesheet", "grading", "cgpa"]):
        return (
            "CampusConnect University conducts all semester assessments under **Policy 5: Examination and Grading Regulations** and publishes official date sheets and seating plans directly through the **Smart Notice Board**.\n\n"
            "### 1. Official Fall Semester Examination Schedule\n"
            "- **Midterm Examinations:** Commence officially on **October 20** across all undergraduate and graduate departments.\n"
            "- **Final Examinations:** Begin officially on **January 10** at the conclusion of semester teaching weeks.\n"
            "- **Date Sheets & Room Allotments:** Subject-wise exam dates, timings, and examination hall seating plans are posted on the **Smart Notice Board** inside your Student Dashboard so you never miss an update.\n\n"
            "### 2. Course Weightage & Grading Criteria (Policy 5)\n"
            "- **Midterm Examinations:** Carry **30%** of the total course grade.\n"
            "- **Sessional Assessments:** Quizzes, assignments, presentations, and class participation carry **20%** of the total course grade.\n"
            "- **Final Examinations:** Carry **50%** of the total course grade.\n"
            "- **Passing & Graduation Standards:** The minimum passing grade in a course is **D (50%)**, and students must maintain a minimum cumulative **2.00 CGPA** to remain in good academic standing and qualify for graduation (falling below **2.00 CGPA** places a student on academic probation).\n\n"
            "### 3. Mandatory Exam Hall Requirements\n"
            "1. **Attendance Eligibility:** You must hold at least **75% attendance** in both theory lectures and practical labs for each course.\n"
            "2. **Fee Clearance:** All semester tuition dues and library fines must be cleared before roll number slips are issued.\n"
            "3. **Original Student ID Card:** Carrying your original **University Student ID Card** into the examination hall is strictly mandatory; mobile phones and unauthorized materials are prohibited.\n\n"
            "### 4. Examination Support & Contacts\n"
            "For date sheet clashes, transcript queries, or roll number slip issues, contact the **Registrar / Examination Office** (Admin Block, Room 108, **9:00 AM to 4:00 PM**) at **+92-51-111-222-336** or **registrar@campusconnect.edu**."
        )

    # Profile & Account Settings
    if any(k in m for k in ["profile", "account", "password", "settings"]):
        return (
            "CampusConnect allows every registered student and administrator to view and update their personal and academic profile directly inside the platform, following **Guide 5: How to Update Your Profile and Account Settings**.\n\n"
            "### 1. Step-by-Step Guide to Update Your Profile\n"
            "1. Sign in to your **Student Dashboard** (or Admin Dashboard) using your university email and password.\n"
            "2. Click the **Profile** option in the left navigation sidebar to open your account details page.\n"
            "3. Review your current information and edit any updatable fields such as your full name, academic department, current semester, or contact phone number.\n"
            "4. Double-check all entries for spelling and accuracy, then click **Save Changes** to update your record immediately in the university database.\n\n"
            "### 2. Account Security & Privacy Protection\n"
            "- **Encrypted Passwords:** All user passwords on CampusConnect are securely hashed using **bcrypt** encryption and are never stored in plain text.\n"
            "- **Authenticated Sessions:** Your active login session is protected using signed **JWT (JSON Web Token)** authentication with role-based access control separating student and admin privileges.\n"
            "- **Safe Usage Tip:** Never share your portal password with anyone, and always log out when accessing CampusConnect from a shared university computer lab or library workstation.\n\n"
            "### 3. Password Resets & Locked Accounts\n"
            "- If you forget your password, notice an incorrect university registration number, or experience login errors, do not create duplicate accounts.\n"
            "- Contact the **IT Helpdesk & Portal Support** team (**IT Center, 2nd Floor, Room 204**, Monday to Friday, **9:00 AM to 4:00 PM**) by calling **+92-51-111-222-334** or emailing **it-support@campusconnect.edu** with your student ID details for verified account recovery."
        )

    # Office Timings & Contacts
    if any(k in m for k in ["office", "timing", "timings", "hours", "administration", "admin block", "contact", "helpline", "phone", "email", "emergency"]):
        return (
            "Here is the complete official directory of **University Office Timings, Administration Locations, and Departmental Helplines** from **Guide 8** and **Guide 10** so you can reach the right campus office quickly.\n\n"
            "### 1. Official University Office Hours (Guide 8)\n"
            "- **Working Days:** Monday to Friday, **9:00 AM to 4:00 PM**.\n"
            "- **Daily Lunch Break:** **1:00 PM to 2:00 PM** (administrative counters pause briefly during this hour).\n"
            "- **Closed Days:** All administrative offices remain closed on **Saturdays, Sundays**, and official **gazetted holidays**.\n"
            "- **Central Library Exception:** The Central Library operates extended hours from **8:30 AM to 8:00 PM** (Monday to Friday) and **10:00 AM to 4:00 PM** on Saturdays.\n"
            "- **Main Location:** The **Administration Block** is located directly near the main campus entrance gate.\n\n"
            "### 2. Departmental Contact Numbers & Official Emails (Guide 10)\n"
            "- **Student Affairs & General Helpline:** Call **+92-51-111-222-333** or email **studentaffairs@campusconnect.edu** (Admin Block, Ground Floor, Room 102) for scholarships, leave applications, fee inquiries, and general student support.\n"
            "- **IT Helpdesk & Portal Support:** Call **+92-51-111-222-334** or email **it-support@campusconnect.edu** (IT Center, 2nd Floor, Room 204) for CampusConnect login issues, password resets, and campus Wi-Fi support.\n"
            "- **Campus Security & Lost/Found Desk:** Call **+92-51-111-222-335** or email **security@campusconnect.edu** (Main Entrance Gate) for lost property handovers, approved claim pickups, and campus safety.\n"
            "- **Registrar Office:** Call **+92-51-111-222-336** or email **registrar@campusconnect.edu** (Admin Block, Room 108) for enrollment, transcripts, and examination records.\n"
            "- **Medical Emergency Clinic:** Call **+92-51-111-222-337** or national rescue **1122** (Campus Health Clinic) for immediate medical assistance.\n\n"
            "### 3. Visitor Tip\n"
            "Always carry your original **University Student ID Card** when visiting any administrative office for document verification or form submission."
        )

    # General Campus Policies & Code of Conduct
    if any(k in m for k in ["policy", "policies", "rules", "regulation", "conduct", "discipline", "id card", "harassment", "ragging"]):
        return (
            "CampusConnect University enforces a comprehensive set of **Campus Policies and Student Code of Conduct Regulations (Policies 1 to 8)** to maintain a safe, respectful, and high-achieving academic environment for every student, faculty member, and staff member.\n\n"
            "### 1. Student Code of Conduct & Campus Discipline (Policy 3)\n"
            "- **Zero-Tolerance Offenses:** Harassment, bullying, ragging, examination cheating, smoking on campus premises, substance abuse, and vandalism of university property are strictly prohibited and result in immediate disciplinary action by the **Disciplinary Committee**.\n"
            "- **Mandatory Student ID Card:** Every student must wear their official **University Student ID Card** visibly at all times while on campus premises, inside academic blocks, and when using university transport.\n"
            "- **Respectful Behavior:** Students are expected to uphold professional ethics, dress appropriately, and maintain order in classrooms, laboratories, and common areas.\n\n"
            "### 2. Core Academic, Attendance & Integrity Rules (Policies 1, 2 & 5)\n"
            "- **Attendance Threshold:** A minimum of **75% attendance** is required in every theory and lab course; medical certificates must be submitted through Student Affairs within **5 working days**.\n"
            "- **Anti-Plagiarism Limit:** Coursework and theses must remain within the **19% maximum similarity** threshold.\n"
            "- **Grading Standard:** Minimum passing grade is **D (50%)**, with a minimum **2.00 CGPA** required for graduation.\n\n"
            "### 3. Fees, Library, IT & Campus Property (Policies 4, 6, 7 & 8)\n"
            "- **Fees:** Late payments incur **Rs. 100/day**; tuition refunds are **100%** in Week 1 and **50%** in Week 2.\n"
            "- **Library:** Undergraduates may borrow up to **3 books** for **14 days** (**Rs. 200/day** overdue fine).\n"
            "- **IT & Lost Property:** Wi-Fi credentials are non-transferable, and found valuables must be surrendered to **Campus Security** within **24 hours**.\n\n"
            "Ask about any specific policy by name for its complete step-by-step rules and official contact details."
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
            return f"{best_section}\n\n(Generated from verified CampusConnect official university knowledge base.)"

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
"""CampusConnect AI Service.

<<<<<<< Updated upstream
Integrates with Groq API to provide intelligent, friendly, bilingual
(English and Roman Urdu) chat capabilities with strict university
domain knowledge and RAG grounding.
=======
Integrates with Groq API to provide intelligent, friendly, English-only chat 
capabilities with strict university domain knowledge and RAG grounding.
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
# STANDARD REPLIES (BILINGUAL: ENGLISH & ROMAN URDU - NO EMOJIS)
=======
# STANDARD REPLIES (ENGLISH ONLY - NO EMOJIS)
>>>>>>> Stashed changes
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

IDENTITY_REPLY_UR = (
    "Assalam-o-Alaikum! Main CampusConnect Assistant hoon, CampusConnect — "
    "Smart University Management Platform ka official AI guide.\n\n"
    "Main university students, faculty, aur staff ki madad ke liye hoon. "
    "Main aapko in cheezon mein guide kar sakta hoon:\n\n"
    "- **Smart Notice Board:** Official notices, exam schedules, deadlines, aur summaries.\n"
    "- **Complaints & Grievances:** Wi-Fi, bijli, lab equipment, ya maintenance ki complaint darj aur track karna.\n"
    "- **Lost & Found:** Gumshuda cheezon ki report karna aur verified ownership claim submit karna.\n"
    "- **Scholarships & Financial Aid:** Merit aur need-based scholarship criteria, CGPA rules, aur last dates.\n"
    "- **University Guidelines:** Campus policies, office timings, aur department contact numbers.\n\n"
    "Aaj main aapki kya madad kar sakta hoon?"
)

# ✅ FIX: Multiple greeting variants (how are you, good morning, etc.)
GREETING_REPLY_EN = (
    "Hello! Welcome to CampusConnect. How can I assist you today with notices, "
    "complaints, lost & found items, scholarships, or campus policies?"
)

GREETING_REPLY_UR = (
    "Assalam-o-Alaikum! CampusConnect mein khush aamdeed. Aaj main aapki notices, "
    "complaints, lost & found, scholarships, ya campus policies ke baare mein kya madad kar sakta hoon?"
)

HOW_ARE_YOU_REPLY_EN = (
    "I'm doing well, thank you for asking! How can I assist you today "
    "with CampusConnect — notices, complaints, lost & found, or scholarships?"
)

HOW_ARE_YOU_REPLY_UR = (
    "Main bilkul theek hoon, shukriya poochne ke liye! "
    "Aaj main CampusConnect ke baare mein — notices, complaints, lost & found, "
    "ya scholarships — kya madad kar sakta hoon?"
)

GOOD_MORNING_REPLY_EN = (
    "Good morning! Welcome to CampusConnect. How can I help you today?"
)

GOOD_MORNING_REPLY_UR = (
    "Subah bakhair! CampusConnect mein khush aamdeed. Aaj kya madad chahiye?"
)

GOOD_EVENING_REPLY_EN = (
    "Good evening! Welcome to CampusConnect. How can I help you today?"
)

GOOD_EVENING_REPLY_UR = (
    "Shaam bakhair! CampusConnect mein khush aamdeed. Aaj kya madad chahiye?"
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

OUT_OF_SCOPE_REPLY_UR = (
    "Maaf kijiye, mere paas is topic ki maloomat nahi hain. Main sirf CampusConnect aur university se mutaliq sawalon ke jawab de sakta hoon:\n\n"
    "- **Smart Notice Board:** Official announcements, exam schedules, deadlines, aur campus events.\n"
    "- **Complaints & Grievances:** Wi-Fi, electricity, lab, aur maintenance ki complaints darj aur track karna.\n"
    "- **Lost & Found:** Gumshuda cheezon ki report karna aur mili hui cheez claim karna.\n"
    "- **Scholarships & Financial Aid:** Merit aur need-based criteria, CGPA requirements, aur deadlines.\n"
    "- **University Information:** Campus policies, office timings, administration, aur contact numbers.\n\n"
    "Baraye mehrbani university se mutaliq koi sawal puchein ya mazeed madad ke liye university office se rabta karein."
)

NON_ENGLISH_REJECT_REPLY = (
    "Please ask your question in English or Roman Urdu. CampusConnect Assistant supports English and Roman Urdu."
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
    # Roman Urdu university keywords
    "imtihan", "imtehan", "imtihanat", "shikayat", "shikayaat", "wazifa",
    "wazaif", "gumshuda", "auqat", "rabta", "hazri", "kitab", "kitaab",
    "kitabein", "dakhla", "chutti", "chuttiyan", "challan", "bijli",
    "parhai", "masla", "maslay", "dastar", "dafatar", "daftar", "feesein",
    "midterm", "finals", "datesheet", "plagiarism", "turnitin", "cleanliness",
    # ✅ FIX: More common university-related words
    "bottle", "wallet", "phone", "keys", "bag", "id", "mobile", "laptop",
    "professor", "instructor", "class", "room", "block", "building",
    "marks", "transcript", "result", "holiday", "vacation", "leave", "break",
    "canteen", "cafeteria", "food", "transport", "bus", "security",
    "counseling", "advisor", "registration", "enrollment", "admission",
    "documents", "certificate", "degree", "convocation", "alumni",
]


# ============================================================
# LANGUAGE & QUERY CLASSIFIERS
# ============================================================

def detect_language(text: str) -> str:
    """Detect whether user query is in Roman Urdu or English."""
    if is_roman_urdu(text):
        return "roman_urdu"
    return "en"


def resolve_response_language(text: str, preferred_language: str = "auto") -> str:
    """✅ FIX: Auto-detect language instead of always returning English."""
    if preferred_language in ("en", "roman_urdu"):
        return preferred_language
    return detect_language(text)


def is_roman_urdu(text: str) -> bool:
    """Detects whether user is asking in Roman Urdu or Urdu script."""
    if not text:
        return False
    if re.search(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]", text):
        return True
    cleaned = re.sub(r"[^\w\s]", " ", text.lower())
    words = set(cleaned.split())

    strong_indicators = [
        "kya", "kia", "kaise", "kese", "kaisa", "kesa", "kaisay", "kesay",
        "kyun", "kyu", "kyn", "kahan", "kidhar", "kab", "kon", "kaun",
        "konsa", "konsi", "konse", "batao", "batayein", "bataye", "bataiye",
        "btao", "btain", "batana", "chahiye", "chahye", "mujhe", "mjhe", "mjy",
        "hamara", "humara", "hamari", "shikayat", "shikayaat", "wazifa", "wazaif",
        "gumshuda", "rabta", "auqat", "masla", "maslay", "masail",
        "karein", "karen", "sakte", "saktay", "sakta", "sakti",
        "parhai", "dakhla", "chutti", "chuttiyan", "samjhao", "karo", "kijiye", "dijiye"
    ]
    for ind in strong_indicators:
        if ind in words:
            return True

    particles = [
        "hai", "hain", "hyn", "hy", "hoon", "hun", "tha", "thi", "thay",
        "hoga", "hogi", "honge", "hongay", "mera", "meri", "mere", "meray",
        "tera", "teri", "tere", "teray", "apna", "apne", "apni", "aapna", "aapne", "aapni",
        "uska", "uski", "unka", "unki", "inka", "iski", "aap", "tum",
        "karna", "karta", "karti", "karte", "kartay", "karun", "karu",
        "nahi", "nhi", "nahin", "mat", "bhi", "bhe", "wale", "wali", "wala", "walay",
        "baare", "bare", "baray", "ke", "ki", "ko", "se", "sy", "mein", "mai", "ka", "kitna", "kitne"
    ]
    particle_count = sum(1 for p in particles if p in words)
    if particle_count >= 2:
        return True
    if particle_count == 1 and len(words) <= 5:
        return True
    return False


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
        "tum kon ho", "tum kaun ho", "aap kon ho", "aap kon hain",
        "aap kaun hain", "apna taaruf", "tum kya kar sakte ho",
        "aap kya kar sakte hain", "tumhara naam kya hai", "aapka naam kya hai",
    ]
    return any(p in cleaned for p in identity_phrases)


def is_how_are_you_query(text: str) -> bool:
    """✅ NEW: Detect 'how are you' type queries separately."""
    if not text:
        return False
    t = text.lower().strip()
    cleaned = re.sub(r"[^\w\s]", " ", t)
    phrases = [
        "how are you", "how r u", "how do you do",
        "kya haal hai", "kya haal", "kaise ho", "kaise hain",
        "kaisi ho", "kaisi hain", "aap kaise hain", "tum kaise ho",
    ]
    return any(p in cleaned for p in phrases)


def is_good_morning_query(text: str) -> bool:
    """✅ NEW: Detect 'good morning' type queries."""
    if not text:
        return False
    t = text.lower().strip()
    return any(p in t for p in ["good morning", "subah bakhair", "morning"])


def is_good_evening_query(text: str) -> bool:
    """✅ NEW: Detect 'good evening' type queries."""
    if not text:
        return False
    t = text.lower().strip()
    return any(p in t for p in ["good evening", "shaam bakhair", "good night", "evening"])


def is_greeting_query(text: str) -> bool:
    """Check if query is a simple greeting in English or Roman Urdu."""
    if not text:
        return False
    t = text.lower().strip()
    cleaned = re.sub(r"[^\w\s]", " ", t)
    tokens = cleaned.split()
    if len(tokens) <= 6:
        greeting_words = {"hi", "hello", "hey", "greetings", "salam", "salaam", "assalam", "aoa", "assalamualaikum"}
        if set(tokens).intersection(greeting_words):
            return True
        greeting_phrases = [
            "good morning", "good afternoon", "good evening", "good night",
            "how are you", "assalam o alaikum", "salam alaikum", "kya haal hai",
            "kaise ho", "kaise hain", "subah bakhair", "shaam bakhair",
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
    """Returns identity message in English or Roman Urdu."""
    return IDENTITY_REPLY_UR if language == "roman_urdu" else IDENTITY_REPLY_EN


def get_greeting_message(text: str = "", language: str = "en") -> str:
    """✅ FIX: Returns appropriate greeting based on sub-type."""
    if language == "roman_urdu":
        if is_how_are_you_query(text):
            return HOW_ARE_YOU_REPLY_UR
        if is_good_morning_query(text):
            return GOOD_MORNING_REPLY_UR
        if is_good_evening_query(text):
            return GOOD_EVENING_REPLY_UR
        return GREETING_REPLY_UR
    else:
        if is_how_are_you_query(text):
            return HOW_ARE_YOU_REPLY_EN
        if is_good_morning_query(text):
            return GOOD_MORNING_REPLY_EN
        if is_good_evening_query(text):
            return GOOD_EVENING_REPLY_EN
        return GREETING_REPLY_EN


def get_out_of_scope_message(message: str = "", language: str = "en") -> str:
    """Returns out-of-scope response in English or Roman Urdu."""
    return OUT_OF_SCOPE_REPLY_UR if language == "roman_urdu" else OUT_OF_SCOPE_REPLY_EN


# ============================================================
# SYSTEM PROMPTS (ENGLISH & ROMAN URDU)
# ============================================================

SYSTEM_PROMPT = f"""You are CampusConnect Assistant, the official AI guide for CampusConnect — Smart University Management Platform.
Your mission is to assist university students, teachers, and staff with kindness, accuracy, and professionalism.

LANGUAGE RULE:
- Respond strictly and clearly in English ONLY.

Capabilities & Personality:
1. Tone: Professional, respectful, and helpful.
2. FORMATTING RULES:
<<<<<<< Updated upstream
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
=======
   - Use **bold** text for all important keywords, dates, numbers, and key terms (e.g., **October 20**, **3.50 CGPA**, **75% attendance**).
   - Structure your answers cleanly using bullet points (•) or numbered lists (1, 2, 3).
   - STRICTLY DO NOT USE ANY EMOJIS in your responses.
3. Core University Topics:
   - Smart Notice Board & Academic Calendar:
     * Midterm Examinations start on **October 20** (Fall semester).
     * Final Examinations begin on **January 10**.
     * Official date sheets, room allotments, and notices are published on the Notice Board.
     * Requirements: Students must bring their original university ID card and clear fee dues before examinations.
   - Complaints & Grievance Redressal: Submitting issues (Wi-Fi, electricity, lab, maintenance), tracking status, and follow-ups.
   - Lost & Found: Reporting lost belongings, finding misplaced items, and claim verification.
   - Scholarships & Financial Aid:
     * Merit-based scholarships: Minimum CGPA of **3.50** required. Application deadline is **October 15**. Up to 100% tuition concession.
     * Need-based scholarships: Minimum CGPA of **2.50** required. Application deadline is **October 15**. Apply via Student Affairs office.
     * Required documents: Academic transcript, CNIC copy, and income certificate.
   - Office Timings & Administration Contact Info:
     * Office Hours: Monday to Friday, **9:00 AM to 4:00 PM** (Lunch break: 1:00 PM - 2:00 PM). Closed weekends & holidays.
     * Location: Administration Block is near the main campus entrance.
   - Contact Numbers & Department Helplines:
     * General Helpline & Student Affairs: +92-51-111-222-333 (studentaffairs@campusconnect.edu)
     * IT Helpdesk & Portal Support: +92-51-111-222-334 (it-support@campusconnect.edu)
     * Campus Security & Lost/Found Desk: +92-51-111-222-335 (security@campusconnect.edu)
     * Registrar Office: +92-51-111-222-336 (registrar@campusconnect.edu)
     * Medical Emergency Clinic Hotline: +92-51-111-222-337 or 1122
   - University Campus Policies & Regulations:
     * Attendance Policy: Minimum **75% attendance** in each course is strictly required to sit in midterm and final exams.
     * Code of Conduct & Discipline: Zero-tolerance for harassment, cheating, plagiarism, or ragging.
     * Student ID Card Policy: Wearing official university student ID card at all times on campus is mandatory.
     * Library Policy: Maximum 3 books for 14 days; late fee Rs. 200/day.
     * Grading Policy: Minimum passing grade is D (50%). Minimum cumulative CGPA of 2.00 is required for graduation.
   - Profile & Account Management: Students can update their profile by logging into their dashboard, navigating to the Profile or Settings section, updating personal/academic details, and clicking "Save Changes".

Knowledge & Scope Rules:
- When asked about exams or exam schedule, always explicitly state that Midterm examinations start on **October 20**, and Final examinations begin on **January 10**.
- When asked about scholarships, state the minimum **3.50 CGPA** requirement for Merit Scholarships and the deadline of **October 15**.
- Queries regarding campus policies, rules, regulations, contact numbers, phone numbers, helplines, profile settings, account updates, and office hours are VALID university/platform topics and MUST NEVER be classified as out-of-context. Answer them helpfully with clear instructions.
- When context from the university knowledge base is provided, base your answer strictly on that context.
- If the user asks anything strictly OUT OF CONTEXT (such as general news, weather, movies, celebrities, cricket match scores, politics, or general topics unrelated to university operations), respond with the standard message:
>>>>>>> Stashed changes
  "{OUT_OF_SCOPE_REPLY_EN}"
"""

SYSTEM_PROMPT_ROMAN_URDU = f"""You are CampusConnect Assistant, the official AI guide for CampusConnect — Smart University Management Platform.
Your mission is to assist Pakistani university students, teachers, and staff with kindness, accuracy, and professionalism.

CRITICAL LANGUAGE RULE:
- Respond strictly in clear, natural, respectful **Roman Urdu** (Urdu written in English/Latin alphabet).
- NEVER write in Arabic/Urdu script.
- STRICTLY DO NOT USE ANY EMOJIS.

FORMATTING RULES:
- Use **bold** text for important keywords.
- Structure answers using bullet points or numbered lists.

CRITICAL KNOWLEDGE RULES:
- When RAG context is provided, translate and explain those facts accurately in Roman Urdu.
- If context is incomplete, provide general guidance.
- NEVER invent specific dates, CGPA, phone numbers, or numerical facts.
- If the question is unrelated (cricket, weather, politics, movies), respond with:
  "{OUT_OF_SCOPE_REPLY_UR}"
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
    """Generate a bilingual (English or Roman Urdu) chat response using Groq API."""
    user_query = (prompt or "").strip()
    if not user_query:
        return "Please enter a question or message."

    resp_lang = resolve_response_language(user_query, language)
    active_system_prompt = (
        system_instruction
        if system_instruction is not None
        else (SYSTEM_PROMPT_ROMAN_URDU if resp_lang == "roman_urdu" else SYSTEM_PROMPT)
    )

    # 1. Identity / Introduction Queries
    if is_identity_query(user_query):
        return get_identity_message(resp_lang)

    # 2. Greeting Queries (✅ FIX: pass text for sub-type detection)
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
            "Respond strictly in clear Roman Urdu (Latin script, no emojis) based on this official context."
            if resp_lang == "roman_urdu"
            else "Respond in clear English (no emojis) based on this official context."
        )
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
    """Bilingual fallback when API is unreachable or key is missing."""
    user_query = (message or "").strip()
    m = user_query.lower()
    is_ur = language == "roman_urdu"

    if is_identity_query(user_query):
        return get_identity_message(language)

    # ✅ FIX: Pass text for sub-type greeting
    if is_greeting_query(user_query):
        return get_greeting_message(user_query, language)

    if is_out_of_domain(user_query) or (not context and not is_university_query(user_query)):
        return get_out_of_scope_message(user_query, language)

    if any(k in m for k in ["thank", "thanks", "shukriya", "meharbani", "mehrbani"]):
        return (
            "Aapka shukriya! Agar CampusConnect ke baare mein aur koi madad chahiye to zaroor puchein."
            if is_ur
            else "You're welcome! Feel free to ask if you need any more help with CampusConnect."
        )

    if any(k in m for k in ["complaint", "problem", "lodge", "issue", "shikayat", "masla", "wifi", "wi-fi", "bijli"]):
        if is_ur:
            return (
                "Complaint darj karne ka tareeqa:\n\n"
                "1. Apne Student Dashboard mein **Complaints** section kholein.\n"
                "2. **New Complaint** button par click karein.\n"
                "3. Category select karein (Wi-Fi, Electricity, Lab, ya Maintenance).\n"
                "4. Maslay ki detail likhein, optional photo lagayein, aur submit kar dein.\n\n"
                "Aap apne dashboard par live status track kar sakte hain."
            )
        return (
            "To submit a complaint:\n\n"
            "1. Go to the **Complaints** section in your Student Dashboard.\n"
            "2. Click **New Complaint**.\n"
            "3. Select the issue category (Wi-Fi, Electricity, Lab, etc.).\n"
            "4. Enter details and submit.\n\n"
            "You can track live status on your dashboard."
        )

    if any(k in m for k in ["lost", "found", "claim", "gumshuda", "gum"]):
        if is_ur:
            return (
                "Lost & Found istemal karne ka tareeqa:\n\n"
                "1. Sidebar mein **Lost & Found** section kholein.\n"
                "2. **Report Item** par click karein.\n"
                "3. Mili hui cheez claim karne ke liye **Claim This Item** par click karein aur proof of ownership submit karein."
            )
        return (
            "For Lost & Found:\n\n"
            "1. Open the **Lost & Found** section in the sidebar.\n"
            "2. Click **Report Item** to report a lost or found object.\n"
            "3. To claim a found item, click **Claim This Item** with proof of ownership."
        )

    if any(k in m for k in ["exam", "notice", "schedule", "dates", "announcement", "midterm", "final", "date sheet", "datesheet", "imtihan", "imtehan"]):
        if is_ur:
            return (
                "Examination schedule aur date sheets **Notice Board** par publish ki jati hain. "
                "Apne Student Dashboard ke Notice Board section mein latest announcements check karein. "
                "Imtihan mein original student ID card aur fee clearance lazmi hai."
            )
        return (
            "Examination schedules and date sheets are published on the **Notice Board**. "
            "Check the Notice Board in your Student Dashboard for latest announcements. "
            "Bring your original student ID card and ensure fee clearance before exams."
        )

    if any(k in m for k in ["scholarship", "financial aid", "merit", "fee concession", "wazifa", "wazaif"]):
        if is_ur:
            return (
                "Scholarship ki tafseelat **Notice Board** aur **Student Affairs** office se hasil karein. "
                "Aap apne dashboard ke Notice Board section mein latest scholarship announcements dekh sakte hain."
            )
        return (
            "Scholarship details are available on the **Notice Board** and through the **Student Affairs** office. "
            "Check the Notice Board section in your dashboard for latest scholarship announcements."
        )

    if any(k in m for k in ["profile", "account", "password", "settings"]):
        if is_ur:
            return (
                "Apna profile update karne ke liye Student Dashboard mein login karein, **Profile** section kholein, "
                "details edit karein, aur **Save Changes** par click karein."
            )
        return (
            "To update your profile, log into your dashboard, navigate to the **Profile** or **Settings** section, "
            "update your details, and click **Save Changes**."
        )

    if any(k in m for k in ["office", "timing", "timings", "hours", "administration", "admin block", "auqat", "daftar", "contact", "helpline", "rabta"]):
        if is_ur:
            return (
                "University Office timings aur contact numbers ke liye **Notice Board** ya administration office se rabta karein."
            )
        return (
            "For university office timings and contact numbers, refer to the **Notice Board** or contact the administration office directly."
        )

    if any(k in m for k in ["attendance", "hazri", "policy", "rules", "library", "kitab"]):
        if is_ur:
            return (
                "Campus policies aur rules ke liye **Notice Board** ya administration office se rabta karein."
            )
        return (
            "For campus policies and rules, refer to the **Notice Board** or contact the administration office."
        )

    if not is_ur and context and len(context) > 20 and is_university_query(user_query):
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

<<<<<<< Updated upstream
    return get_out_of_scope_message(user_query, language)
=======
    if "thank" in m or "thanks" in m:
        return "You're welcome! Feel free to ask if you need any more help with CampusConnect."

    if any(k in m for k in ["complaint", "problem", "lodge", "issue"]):
        return (
            "To submit a complaint, navigate to the Complaints section in your student dashboard:\n\n"
            "1. Click 'New Complaint'.\n"
            "2. Select the issue category (Wi-Fi, Electricity, Lab, etc.).\n"
            "3. Enter the description and attach a photo (optional), then submit.\n\n"
            "You will receive real-time status updates."
        )

    if any(k in m for k in ["lost", "found", "claim"]):
        return (
            "For Lost & Found services, open the Lost & Found section in the sidebar:\n\n"
            "1. Click 'Report Item' to report a lost or found object.\n"
            "2. Select a found item and click 'Claim This Item' with proof of ownership to claim it."
        )

    if any(k in m for k in ["exam", "notice", "schedule", "dates", "announcement", "midterm", "final", "date sheet", "datesheet"]):
        return (
            "Midterm examinations commence on **October 20** for the Fall semester.\n"
            "Final examinations begin on **January 10**.\n\n"
            "Detailed date sheets and hall allotments are published in the Notice Board section. "
            "Students must bring their original university ID card and clear all fee dues prior to examinations."
        )

    if any(k in m for k in ["scholarship", "financial aid", "merit", "fee concession"]):
        return (
            "Scholarship Details:\n\n"
            "• Merit Scholarships: Minimum **3.50 CGPA** required (up to 100% tuition concession).\n"
            "• Need-Based Scholarships: Minimum **2.50 CGPA** required.\n"
            "• Application Deadline: **October 15**.\n\n"
            "Submit your academic transcript, CNIC copy, and income certificate to the Student Affairs office."
        )

    if any(k in m for k in ["profile", "account", "password", "settings"]):
        return (
            "Students can update their profile by logging into their dashboard, navigating to the Profile or Settings section, "
            "updating their personal/academic details, and clicking 'Save Changes'."
        )

    if any(k in m for k in ["office", "timing", "timings", "hours", "administration", "admin block"]):
        return (
            "University offices are open Monday to Friday, from **9:00 AM to 4:00 PM**. "
            "Closed on weekends and gazetted holidays. "
            "The Administration block is located near the main campus entrance."
        )

    return OUT_OF_SCOPE_REPLY_EN
>>>>>>> Stashed changes

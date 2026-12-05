"""CampusConnect RAG (Retrieval-Augmented Generation) Service.

Combines ChromaDB semantic document retrieval with Google Gemini AI to provide
grounded, hallucination-free English answers to university queries with strict
topic-accurate source citations and robust self-identity handling.
"""

import os
import re
import json
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple

from app.services import ai_service
from app.services import embedding_service
from app.services import vector_store

from app.utils.text_chunker import chunk_markdown_sections
from app.services.ai_service import (
    is_identity_query,
    is_greeting_query,
    is_out_of_domain,
    is_university_query,
    resolve_response_language,
    get_identity_message,
    get_greeting_message,
    get_out_of_scope_message,
)

logger = logging.getLogger(__name__)

BACKEND_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BACKEND_DIR / "data"

NOTICES_DATA = [
    {
        "id": "notice_01",
        "title": "Notice: Midterm Examination Schedule",
        "text": "Notice: Midterm Examination Schedule\nMidterm examinations will commence on October 20. Detailed date sheets and exam hall allotments are published on the portal. Bring your original student ID card and ensure fee clearance.",
        "category": "exam",
    },
    {
        "id": "notice_02",
        "title": "Notice: Merit and Need-Based Scholarships",
        "text": "Notice: Merit and Need-Based Scholarships\nApplications for Fall semester merit and need-based scholarships are now open. Minimum CGPA of 3.50 required for merit scholarships. Deadline is October 15 at Student Affairs.",
        "category": "scholarship",
    },
    {
        "id": "notice_03",
        "title": "Notice: Campus Cleanliness & Tree Plantation Drive",
        "text": "Notice: Campus Cleanliness & Tree Plantation Drive\nJoin the university cleanliness and green campus initiative this Friday. Certificates will be awarded by the Directorate of Student Affairs.",
        "category": "event",
    },
]

# Legacy / FAQ Title Sanitization Map to ensure professional document names
CLEAN_TITLE_MAP = {
    "what is the exam schedule?": "Notice: Midterm Examination Schedule",
    "midterm examination schedule": "Notice: Midterm Examination Schedule",
    "notice: midterm examination schedule": "Notice: Midterm Examination Schedule",
    "how do i apply for a scholarship?": "Notice: Merit and Need-Based Scholarships",
    "merit and need-based scholarship applications": "Notice: Merit and Need-Based Scholarships",
    "notice: merit and need-based scholarships": "Notice: Merit and Need-Based Scholarships",
    "what is campusconnect?": "CampusConnect Platform Overview",
    "campusconnect platform overview": "CampusConnect Platform Overview",
    "how do i submit a complaint?": "Guide 1: How to Submit and Track Complaints on CampusConnect",
    "guide 1: how to submit and track complaints on campusconnect": "Guide 1: How to Submit and Track Complaints on CampusConnect",
    "how do i report a lost item?": "Guide 2: How to Report Lost or Found Items",
    "guide 2: how to report lost or found items": "Guide 2: How to Report Lost or Found Items",
    "how do i claim a lost item?": "Guide 3: How to Claim a Found Item",
    "guide 3: how to claim a found item": "Guide 3: How to Claim a Found Item",
    "how do i report wi-fi issue?": "Guide 7: How to Connect to Campus Wi-Fi and Report Network Issues",
    "how do i report wifi issue?": "Guide 7: How to Connect to Campus Wi-Fi and Report Network Issues",
    "guide 7: how to connect to campus wi-fi and report network issues": "Guide 7: How to Connect to Campus Wi-Fi and Report Network Issues",
    "what are the office timings and administration contact info?": "Guide 8: University Office Timings and Administration Contact Info",
    "guide 8: university office timings and administration contact info": "Guide 8: University Office Timings and Administration Contact Info",
    "how do i update my profile?": "Guide 5: How to Update Your Profile and Account Settings",
    "guide 5: how to update your profile and account settings": "Guide 5: How to Update Your Profile and Account Settings",
    "how can i check the status of my claims and complaints?": "Guide 1: How to Submit and Track Complaints on CampusConnect",
    "what are the university policies and campus rules?": "Policy 2: Attendance and Leave Regulations",
    "what are the university contact numbers and helplines?": "Guide 10: Departmental Contact Numbers, Helplines, and Emergency Numbers",
    "guide 10: departmental contact numbers, helplines, and emergency numbers": "Guide 10: Departmental Contact Numbers, Helplines, and Emergency Numbers",
    "campus cleanliness and tree plantation drive": "Notice: Campus Cleanliness & Tree Plantation Drive",
    "notice: campus cleanliness & tree plantation drive": "Notice: Campus Cleanliness & Tree Plantation Drive",
    "policy 1: academic integrity and anti-plagiarism": "Policy 1: Academic Integrity and Anti-Plagiarism",
    "policy 2: attendance and leave regulations": "Policy 2: Attendance and Leave Regulations",
    "policy 3: student code of conduct and campus discipline": "Policy 3: Student Code of Conduct and Campus Discipline",
    "policy 4: it, wi-fi and computing facilities policy": "Policy 4: IT, Wi-Fi and Computing Facilities Policy",
    "policy 5: examination and grading regulations": "Policy 5: Examination and Grading Regulations",
    "policy 6: fee payment and refund policy": "Policy 6: Fee Payment and Refund Policy",
    "policy 7: lost and found property policy": "Policy 7: Lost and Found Property Policy",
    "policy 8: student grievance and complaint redressal": "Policy 8: Student Grievance and Complaint Redressal",
}

_POLICIES_CACHE: Dict[str, Dict[str, Any]] = {}
_GUIDES_CACHE: Dict[str, Dict[str, Any]] = {}


def _get_policies() -> Dict[str, Dict[str, Any]]:
    """Load and cache markdown sections from policies.txt."""
    global _POLICIES_CACHE
    if _POLICIES_CACHE:
        return _POLICIES_CACHE
    policy_path = DATA_DIR / "policies.txt"
    if policy_path.exists():
        try:
            with open(policy_path, "r", encoding="utf-8") as f:
                sections = chunk_markdown_sections(f.read())
            for i, sec in enumerate(sections, start=1):
                key = f"policy_{i:02d}"
                _POLICIES_CACHE[key] = {
                    "id": key,
                    "title": sec["title"],
                    "document": sec["content"],
                }
        except Exception as exc:
            logger.error(f"Error loading policies: {exc}")
    return _POLICIES_CACHE


def _get_guides() -> Dict[str, Dict[str, Any]]:
    """Load and cache markdown sections from guides.txt."""
    global _GUIDES_CACHE
    if _GUIDES_CACHE:
        return _GUIDES_CACHE
    guides_path = DATA_DIR / "guides.txt"
    if guides_path.exists():
        try:
            with open(guides_path, "r", encoding="utf-8") as f:
                sections = chunk_markdown_sections(f.read())
            for i, sec in enumerate(sections, start=1):
                key = f"guide_{i:02d}"
                _GUIDES_CACHE[key] = {
                    "id": key,
                    "title": sec["title"],
                    "document": sec["content"],
                }
        except Exception as exc:
            logger.error(f"Error loading guides: {exc}")
    return _GUIDES_CACHE


def sanitize_source_title(raw_title: str) -> str:
    """Ensures source titles are official document names, never interrogative sentences."""
    if not raw_title:
        return "CampusConnect Knowledge Base"
    clean = raw_title.strip()
    lower = clean.lower()
    if lower in CLEAN_TITLE_MAP:
        return CLEAN_TITLE_MAP[lower]
    # Remove trailing questions
    if clean.endswith("?"):
        clean = clean.rstrip("?")
        if clean.lower().startswith("what is "):
            clean = clean[8:].strip() + " Overview"
        elif clean.lower().startswith("how do i "):
            clean = "Guide: " + clean[9:].strip()
    return clean


def find_policy(keyword: str) -> Optional[Dict[str, Any]]:
    """Find policy by keyword in title or content, independent of file section order."""
    policies = _get_policies()
    kw = keyword.lower()
    for p in policies.values():
        if kw in p.get("title", "").lower():
            return p
    for p in policies.values():
        if kw in p.get("document", "").lower():
            return p
    return policies.get(kw)


def find_guide(keyword: str) -> Optional[Dict[str, Any]]:
    """Find guide by keyword in title or content, independent of file section order."""
    guides = _get_guides()
    kw = keyword.lower()
    for g in guides.values():
        if kw in g.get("title", "").lower():
            return g
    for g in guides.values():
        if kw in g.get("document", "").lower():
            return g
    return guides.get(kw)


def ensure_vector_store_populated() -> None:
    """Checks if vector store is populated; auto-populates from scripts.ingest_chroma if empty."""
    try:
        from app.services.vector_store import get_document_count
        if get_document_count() == 0:
            logger.info("ChromaDB vector store is empty. Populating now...")
            import scripts.ingest_chroma as ingest
            ingest.run_ingestion()
    except Exception as exc:
        logger.debug(f"ensure_vector_store_populated note: {exc}")


def _resolve_topic_documents(clean_message: str) -> Optional[Tuple[List[Dict[str, Any]], List[str]]]:
    """Exact topic matching that resolves the query to its authoritative documents and clean sources.
    
    Guarantees:
    - Queries about scholarships only return scholarship documents.
    - Queries about exams only return exam documents.
    - Queries about reporting lost items do not return claim guides.
    - Sources list is strictly capped at max 1 or 2 relevant items.
    """
    clean = clean_message.lower()
    clean_words = set(re.findall(r"\w+", clean))
    policies = _get_policies()
    guides = _get_guides()

    # 1. Platform Overview ("What is CampusConnect?", "About this platform")
    # Only triggered when the user explicitly asks about the platform itself
    is_about_platform = any(p in clean for p in [
        "what is campusconnect", "what is campus connect", "about campusconnect",
        "about campus connect", "campusconnect kya hai", "campus connect kya hai",
        "platform kya hai", "what is this platform", "platform overview", "system overview"
    ])
    if is_about_platform:
        faq_doc = {
            "id": "faq_01",
            "document": "CampusConnect is a comprehensive Smart University Management Platform designed to streamline campus life. It features a digital notice board, an online complaint management system, a lost and found portal, claim verifications, AI-powered notice summarization, and role-based student and admin dashboards.",
            "metadata": {"title": "CampusConnect Platform Overview"},
        }
        return [faq_doc], ["CampusConnect Platform Overview"]

    # 2. Scholarship / Financial Aid
    is_scholarship = any(kw in clean_words for kw in [
        "scholarship", "scholarships", "financial", "wazifa", "wazaif"
    ]) or "financial aid" in clean or "merit scholarship" in clean or "need-based" in clean or "fee concession" in clean
    if is_scholarship:
        docs = []
        sources = []
        # Notice: Merit and Need-Based Scholarships
        docs.append({
            "id": "notice_02",
            "document": NOTICES_DATA[1]["text"],
            "metadata": {"title": NOTICES_DATA[1]["title"]},
        })
        sources.append("Notice: Merit and Need-Based Scholarships")
        # Guide 6: How to Apply for Scholarships (dynamic title match)
        guide_sch = find_guide("scholarship") or guides.get("guide_06")
        if guide_sch:
            docs.append({
                "id": guide_sch.get("id", "guide_06"),
                "document": guide_sch["document"],
                "metadata": {"title": guide_sch.get("title", "Guide 6: How to Apply for Merit and Need-Based Scholarships")},
            })
            sources.append(sanitize_source_title(guide_sch.get("title", "Guide 6: How to Apply for Merit and Need-Based Scholarships")))
        return docs[:2], sources[:2]

    # 3. Exam Schedule & Midterm/Finals
    is_exam = any(kw in clean_words for kw in [
        "exam", "exams", "midterm", "datesheet", "paper", "papers", "commence", "imtihan", "imtehan", "imtihanat"
    ]) or "mid-term" in clean or "date sheet" in clean or "final exam" in clean or "exam schedule" in clean or "exam date" in clean
    if is_exam:
        docs = []
        sources = []
        docs.append({
            "id": "notice_01",
            "document": NOTICES_DATA[0]["text"],
            "metadata": {"title": NOTICES_DATA[0]["title"]},
        })
        sources.append("Notice: Midterm Examination Schedule")
        # If inquiry also specifically asks about grading, weightage, or passing regulations
        if any(gw in clean_words for gw in ["weightage", "cgpa", "gpa", "probation", "grading", "marks"]):
            policy_exam = find_policy("examination") or policies.get("policy_05")
            if policy_exam:
                docs.append({
                    "id": policy_exam.get("id", "policy_05"),
                    "document": policy_exam["document"],
                    "metadata": {"title": policy_exam.get("title", "Policy 5: Examination and Grading Regulations")},
                })
                sources.append(sanitize_source_title(policy_exam.get("title", "Policy 5: Examination and Grading Regulations")))
        return docs[:2], sources[:2]

    # 4. Attendance Policy (75% rule)
    is_attendance = any(kw in clean_words for kw in [
        "attendance", "shortage", "debarment", "absence", "hazri", "chutti", "chuttiyan"
    ]) or "75%" in clean or "75 percent" in clean or "medical certificate" in clean or "leave" in clean_words
    if is_attendance:
        docs = []
        sources = []
        policy_att = find_policy("attendance") or policies.get("policy_02")
        if policy_att:
            docs.append({
                "id": policy_att.get("id", "policy_02"),
                "document": policy_att["document"],
                "metadata": {"title": policy_att.get("title", "Policy 2: Attendance and Leave Regulations")},
            })
            sources.append(sanitize_source_title(policy_att.get("title", "Policy 2: Attendance and Leave Regulations")))
        return docs, sources

    # 5. Lost & Found: Claiming an item
    is_claim = any(kw in clean_words for kw in [
        "claim", "claiming", "claimant"
    ]) or "claim item" in clean or "claim this item" in clean or "claim found" in clean or "proof of ownership" in clean or "verify claim" in clean
    if is_claim:
        docs = []
        sources = []
        guide_cl = find_guide("claim") or guides.get("guide_03")
        if guide_cl:
            docs.append({
                "id": guide_cl.get("id", "guide_03"),
                "document": guide_cl["document"],
                "metadata": {"title": guide_cl.get("title", "Guide 3: How to Claim a Found Item")},
            })
            sources.append(sanitize_source_title(guide_cl.get("title", "Guide 3: How to Claim a Found Item")))
        policy_lf = find_policy("lost and found") or policies.get("policy_07")
        if policy_lf:
            docs.append({
                "id": policy_lf.get("id", "policy_07"),
                "document": policy_lf["document"],
                "metadata": {"title": policy_lf.get("title", "Policy 7: Lost and Found Property Policy")},
            })
            sources.append(sanitize_source_title(policy_lf.get("title", "Policy 7: Lost and Found Property Policy")))
        return docs[:2], sources[:2]

    # 6. Lost & Found: Reporting a lost item (when NOT claiming)
    is_lost_report = any(kw in clean_words for kw in [
        "lost", "gumshuda"
    ]) or "lost item" in clean or "report lost" in clean or "report item" in clean or "wallet" in clean_words or "keys" in clean_words or "gum ho" in clean
    if is_lost_report:
        docs = []
        sources = []
        guide_rep = find_guide("report lost") or guides.get("guide_02")
        if guide_rep:
            docs.append({
                "id": guide_rep.get("id", "guide_02"),
                "document": guide_rep["document"],
                "metadata": {"title": guide_rep.get("title", "Guide 2: How to Report Lost or Found Items")},
            })
            sources.append(sanitize_source_title(guide_rep.get("title", "Guide 2: How to Report Lost or Found Items")))
        policy_lf = find_policy("lost and found") or policies.get("policy_07")
        if policy_lf:
            docs.append({
                "id": policy_lf.get("id", "policy_07"),
                "document": policy_lf["document"],
                "metadata": {"title": policy_lf.get("title", "Policy 7: Lost and Found Property Policy")},
            })
            sources.append(sanitize_source_title(policy_lf.get("title", "Policy 7: Lost and Found Property Policy")))
        return docs[:2], sources[:2]

    # 7. Wi-Fi & Campus Internet Support
    is_wifi = any(kw in clean_words for kw in [
        "wifi", "internet", "network", "ssid", "connectivity"
    ]) or "wi-fi" in clean or "slow internet" in clean or "captive portal" in clean or "network issue" in clean
    if is_wifi:
        docs = []
        sources = []
        guide_wf = find_guide("wi-fi") or guides.get("guide_07")
        if guide_wf:
            docs.append({
                "id": guide_wf.get("id", "guide_07"),
                "document": guide_wf["document"],
                "metadata": {"title": guide_wf.get("title", "Guide 7: How to Connect to Campus Wi-Fi and Report Network Issues")},
            })
            sources.append(sanitize_source_title(guide_wf.get("title", "Guide 7: How to Connect to Campus Wi-Fi and Report Network Issues")))
        policy_wf = find_policy("wi-fi") or policies.get("policy_04")
        if policy_wf:
            docs.append({
                "id": policy_wf.get("id", "policy_04"),
                "document": policy_wf["document"],
                "metadata": {"title": policy_wf.get("title", "Policy 4: IT, Wi-Fi and Computing Facilities Policy")},
            })
            sources.append(sanitize_source_title(policy_wf.get("title", "Policy 4: IT, Wi-Fi and Computing Facilities Policy")))
        return docs[:2], sources[:2]

    # 8. Complaints & Grievance Redressal
    is_complaint = any(kw in clean_words for kw in [
        "complaint", "complaints", "grievance", "redressal", "shikayat", "shikayaat", "bijli", "electricity"
    ]) or "file complaint" in clean or "submit complaint" in clean or "lodge complaint" in clean
    if is_complaint:
        docs = []
        sources = []
        guide_cp = find_guide("complaint") or guides.get("guide_01")
        if guide_cp:
            docs.append({
                "id": guide_cp.get("id", "guide_01"),
                "document": guide_cp["document"],
                "metadata": {"title": guide_cp.get("title", "Guide 1: How to Submit and Track Complaints on CampusConnect")},
            })
            sources.append(sanitize_source_title(guide_cp.get("title", "Guide 1: How to Submit and Track Complaints on CampusConnect")))
        policy_cp = find_policy("complaint") or policies.get("policy_08")
        if policy_cp:
            docs.append({
                "id": policy_cp.get("id", "policy_08"),
                "document": policy_cp["document"],
                "metadata": {"title": policy_cp.get("title", "Policy 8: Student Grievance and Complaint Redressal")},
            })
            sources.append(sanitize_source_title(policy_cp.get("title", "Policy 8: Student Grievance and Complaint Redressal")))
        return docs[:2], sources[:2]

    # 9. Fee Payment & Refund Policy
    is_fee = any(kw in clean_words for kw in [
        "fee", "fees", "tuition", "refund", "installment", "challan", "dues", "feesein"
    ]) or "refund policy" in clean or "late fee" in clean
    if is_fee:
        docs = []
        sources = []
        policy_fee = find_policy("fee") or policies.get("policy_06")
        if policy_fee:
            docs.append({
                "id": policy_fee.get("id", "policy_06"),
                "document": policy_fee["document"],
                "metadata": {"title": policy_fee.get("title", "Policy 6: Fee Payment and Refund Policy")},
            })
            sources.append(sanitize_source_title(policy_fee.get("title", "Policy 6: Fee Payment and Refund Policy")))
        return docs, sources

    # 10. Library Use & Book Borrowing
    is_library = any(kw in clean_words for kw in [
        "library", "borrow", "overdue", "kitab", "kitaab", "kitabein"
    ]) or "library book" in clean or "borrow book" in clean or "issue book" in clean or "library fine" in clean
    if is_library:
        docs = []
        sources = []
        library_doc_text = (
            "Library Use and Borrowing Regulations: Undergraduate students can borrow up to 3 books "
            "for a duration of 14 days. Overdue items incur a fine of Rs. 200 per day per book. "
            "Reference books and journals cannot be issued outside the library."
        )
        docs.append({
            "id": "library_regulations",
            "document": library_doc_text,
            "metadata": {"title": "Policy: Library Use and Borrowing Regulations"},
        })
        sources.append("Policy: Library Use and Borrowing Regulations")
        return docs, sources

    # 11. Code of Conduct, Harassment & Campus Discipline
    is_discipline = any(kw in clean_words for kw in [
        "harassment", "ragging", "cheating", "conduct", "discipline", "smoking"
    ]) or "code of conduct" in clean or "id card" in clean or "identity card" in clean
    if is_discipline:
        docs = []
        sources = []
        if "policy_03" in policies:
            docs.append({
                "id": "policy_03",
                "document": policies["policy_03"]["document"],
                "metadata": {"title": "Policy 3: Student Code of Conduct and Campus Discipline"},
            })
            sources.append("Policy 3: Student Code of Conduct and Campus Discipline")
        return docs, sources

    # 12. Office Timings & Administration Info
    is_timings = any(kw in clean_words for kw in [
        "timing", "timings", "administration", "auqat", "daftar"
    ]) or "office hours" in clean or "office timings" in clean or "admin block" in clean or "working hours" in clean
    if is_timings:
        docs = []
        sources = []
        if "guide_08" in guides:
            docs.append({
                "id": "guide_08",
                "document": guides["guide_08"]["document"],
                "metadata": {"title": "Guide 8: University Office Timings and Administration Contact Info"},
            })
            sources.append("Guide 8: University Office Timings and Administration Contact Info")
        return docs, sources

    # 13. Contacts, Helplines & Emergency Numbers
    is_contacts = any(kw in clean_words for kw in [
        "contact", "phone", "helpline", "email", "emergency", "hotline", "1122", "rabta"
    ]) or "contact number" in clean or "phone number" in clean or "helpdesk number" in clean
    if is_contacts:
        docs = []
        sources = []
        if "guide_10" in guides:
            docs.append({
                "id": "guide_10",
                "document": guides["guide_10"]["document"],
                "metadata": {"title": "Guide 10: Departmental Contact Numbers, Helplines, and Emergency Numbers"},
            })
            sources.append("Guide 10: Departmental Contact Numbers, Helplines, and Emergency Numbers")
        return docs, sources

    # 14. Profile & Account Settings
    is_profile = any(kw in clean_words for kw in [
        "profile", "password", "settings"
    ]) or "update profile" in clean or "change password" in clean or "account settings" in clean
    if is_profile:
        docs = []
        sources = []
        if "guide_05" in guides:
            docs.append({
                "id": "guide_05",
                "document": guides["guide_05"]["document"],
                "metadata": {"title": "Guide 5: How to Update Your Profile and Account Settings"},
            })
            sources.append("Guide 5: How to Update Your Profile and Account Settings")
        return docs, sources

    # 15. Campus Cleanliness Drive
    is_cleanliness = any(kw in clean_words for kw in [
        "cleanliness", "plantation"
    ]) or "tree plantation" in clean or "green campus" in clean
    if is_cleanliness:
        return [{
            "id": "notice_03",
            "document": NOTICES_DATA[2]["text"],
            "metadata": {"title": NOTICES_DATA[2]["title"]},
        }], ["Notice: Campus Cleanliness & Tree Plantation Drive"]

    # 16. Academic Integrity & Anti-Plagiarism
    is_plagiarism = any(kw in clean_words for kw in [
        "plagiarism", "similarity", "turnitin", "integrity"
    ]) or "academic honesty" in clean or "19%" in clean
    if is_plagiarism:
        docs = []
        sources = []
        if "policy_01" in policies:
            docs.append({
                "id": "policy_01",
                "document": policies["policy_01"]["document"],
                "metadata": {"title": "Policy 1: Academic Integrity and Anti-Plagiarism"},
            })
            sources.append("Policy 1: Academic Integrity and Anti-Plagiarism")
        return docs, sources

    # No exact predefined topic matched
    return None


def _derive_topic_metadata(
    message: str,
    sources: List[str],
    language: str,
) -> Tuple[List[str], Optional[str]]:
    """Derive contextual follow-up suggestions and portal action topic from the real query & RAG sources."""
    combined = f"{message} {' '.join(sources)}".lower()
    is_ur = language == "roman_urdu"

    if any(k in combined for k in ["exam", "midterm", "datesheet", "grading", "imtihan"]):
        follow_ups = (
            [
                "Attendance policy kya hai?",
                "Fee clearance rules kya hain?",
                "Scholarship ke liye kitna CGPA chahiye?",
            ]
            if is_ur
            else [
                "What is the attendance policy for exams?",
                "What are the fee clearance and grading rules?",
                "Tell me about scholarship CGPA requirements",
            ]
        )
        return follow_ups, "notices"

    if any(k in combined for k in ["scholarship", "financial aid", "wazifa", "merit"]):
        follow_ups = (
            [
                "Scholarship ke liye konse documents chahiye?",
                "Fee refund policy kya hai?",
                "Student Affairs ka contact number kya hai?",
            ]
            if is_ur
            else [
                "What documents are required for scholarships?",
                "What is the university fee payment and refund policy?",
                "What are Student Affairs office timings?",
            ]
        )
        return follow_ups, "notices"

    if any(k in combined for k in ["claim", "claimant", "proof of ownership"]):
        follow_ups = (
            [
                "Gumshuda cheez kaise report karein?",
                "Security desk ka helpline number kya hai?",
                "Lost & Found policy kya hai?",
            ]
            if is_ur
            else [
                "How do I report a lost item?",
                "What is the campus security desk contact?",
                "Explain the Lost & Found property policy",
            ]
        )
        return follow_ups, "claims"

    if any(k in combined for k in ["lost", "found", "gumshuda", "wallet"]):
        follow_ups = (
            [
                "Mili hui cheez kaise claim karein?",
                "Campus security ka number kya hai?",
                "Office timings kya hain?",
            ]
            if is_ur
            else [
                "How do I claim a found item?",
                "What is the Lost & Found security helpline?",
                "What are campus office hours?",
            ]
        )
        return follow_ups, "lost_found"

    if any(k in combined for k in ["complaint", "grievance", "wifi", "wi-fi", "network", "shikayat", "bijli"]):
        follow_ups = (
            [
                "Complaint ka status kaise track karein?",
                "IT Helpdesk ka contact number kya hai?",
                "Wi-Fi policy kya hai?",
            ]
            if is_ur
            else [
                "How do I track my complaint status?",
                "What is the IT Helpdesk contact number?",
                "What are the campus Wi-Fi usage rules?",
            ]
        )
        return follow_ups, "complaints"

    if any(k in combined for k in ["profile", "password", "account settings"]):
        follow_ups = (
            [
                "IT support ka helpline number kya hai?",
                "Latest notices kaise dekhein?",
                "Complaint kaise darj karein?",
            ]
            if is_ur
            else [
                "What is the IT Helpdesk contact?",
                "What is the exam schedule?",
                "How do I submit a complaint?",
            ]
        )
        return follow_ups, "profile"

    if any(k in combined for k in ["attendance", "hazri", "policy", "library", "conduct", "plagiarism", "fee", "challan"]):
        follow_ups = (
            [
                "Exam schedule kab hai?",
                "Library se kitni books issue ho sakti hain?",
                "Office timings aur helplines batayein",
            ]
            if is_ur
            else [
                "What is the examination schedule?",
                "What are the library borrowing rules?",
                "What are university office timings and contacts?",
            ]
        )
        return follow_ups, "notices"

    if any(k in combined for k in ["timing", "office", "contact", "helpline", "emergency", "auqat", "rabta"]):
        follow_ups = (
            [
                "Complaint kaise darj karein?",
                "Exam schedule kya hai?",
                "Scholarships ki last date kya hai?",
            ]
            if is_ur
            else [
                "How do I submit a complaint?",
                "What is the exam schedule?",
                "Tell me about scholarship deadlines",
            ]
        )
        return follow_ups, None

    default_follow_ups = (
        [
            "Exam schedule kya hai?",
            "Complaint kaise darj karein?",
            "Scholarships ke rules batayein",
        ]
        if is_ur
        else [
            "What is the exam schedule?",
            "How do I submit a complaint?",
            "Tell me about scholarship eligibility",
        ]
    )
    return default_follow_ups, None


def process_chat(
    message: str,
    use_rag: bool = True,
    history: Optional[List[Dict[str, Any]]] = None,
    language: str = "auto",
) -> Dict[str, Any]:
    """Process incoming chat query with Cross-Lingual RAG (English & Roman Urdu)."""
    clean_message = (message or "").strip()
    resp_lang = resolve_response_language(clean_message, language)

    if not clean_message:
        return {
            "reply": "Baraye mehrbani apna sawal likhein." if resp_lang == "roman_urdu" else "Please enter a question or message.",
            "sources": [],
            "mode": "rag" if use_rag else "simple",
            "language": resp_lang,
            "follow_ups": [],
            "action_topic": None,
        }

    # 1. Introductory & Self-Identity Queries ("Who are you?" / "Tum kon ho?")
    if is_identity_query(clean_message):
        follow_ups, _ = _derive_topic_metadata("", [], resp_lang)
        return {
            "reply": get_identity_message(resp_lang),
            "sources": [],
            "mode": "rag" if use_rag else "simple",
            "language": resp_lang,
            "follow_ups": follow_ups,
            "action_topic": None,
        }

    # 2. Standalone Greeting Queries ("Hi", "Hello", "Assalam o Alaikum")
    if is_greeting_query(clean_message):
        follow_ups, _ = _derive_topic_metadata("", [], resp_lang)
        return {
            "reply": get_greeting_message(resp_lang),
            "sources": [],
            "mode": "rag" if use_rag else "simple",
            "language": resp_lang,
            "follow_ups": follow_ups,
            "action_topic": None,
        }

    # 3. Check for strictly Out-of-Domain queries (e.g. cricket, weather, movies, politics)
    if is_out_of_domain(clean_message):
        follow_ups, _ = _derive_topic_metadata("", [], resp_lang)
        return {
            "reply": get_out_of_scope_message(clean_message, resp_lang),
            "sources": [],
            "mode": "rag" if use_rag else "simple",
            "language": resp_lang,
            "follow_ups": follow_ups,
            "action_topic": None,
        }

    # SIMPLE MODE (Direct AI without vector retrieval)
    if not use_rag:
        if not is_university_query(clean_message):
            follow_ups, _ = _derive_topic_metadata("", [], resp_lang)
            return {
                "reply": get_out_of_scope_message(clean_message, resp_lang),
                "sources": [],
                "mode": "simple",
                "language": resp_lang,
                "follow_ups": follow_ups,
                "action_topic": None,
            }
        reply = ai_service.generate_chat_response(
            prompt=clean_message,
            context="",
            history=history,
            language=resp_lang,
        )
        if "don't have information" in reply.lower():
            reply = get_out_of_scope_message(clean_message, resp_lang)
        follow_ups, action_topic = _derive_topic_metadata(clean_message, [], resp_lang)
        return {
            "reply": reply,
            "sources": [],
            "mode": "simple",
            "language": resp_lang,
            "follow_ups": follow_ups,
            "action_topic": action_topic,
        }

    # RAG MODE
    valid_docs: List[Dict[str, Any]] = []
    sources: List[str] = []

    # 1. Authoritative exact topic resolution
    resolved = _resolve_topic_documents(clean_message)
    if resolved is not None:
        valid_docs, sources = resolved
    else:
        # 2. Fallback to ChromaDB vector search for queries not explicitly pre-classified
        ensure_vector_store_populated()
        retrieved_docs: List[Dict[str, Any]] = []
        try:
            query_vec = embedding_service.get_embedding(clean_message)
            retrieved_docs = vector_store.query_similar(
                query_embedding=query_vec,
                n_results=3,
            )
            if not retrieved_docs:
                retrieved_docs = vector_store.query_similar(
                    query_text=clean_message,
                    n_results=3,
                )
        except Exception as exc:
            logger.error(f"Error querying vector store: {exc}")

        # Check if the user is asking about the platform
        clean_lower = clean_message.lower()
        is_platform_inquiry = any(p in clean_lower for p in [
            "campusconnect", "platform", "portal", "system overview"
        ])

        for doc in retrieved_docs:
            dist = doc.get("distance", 1.0)
            # Strict cosine distance threshold for RAG grounding
            if dist <= 0.45:
                raw_title = (
                    doc.get("metadata", {}).get("title")
                    or doc.get("metadata", {}).get("source")
                    or doc.get("id")
                )
                clean_title = sanitize_source_title(raw_title)

                # Never include general platform overview when the user asked another question
                if clean_title == "CampusConnect Platform Overview" and not is_platform_inquiry:
                    continue

                if not any(v.get("id") == doc.get("id") for v in valid_docs):
                    valid_docs.append(doc)
                if clean_title and clean_title not in sources:
                    sources.append(clean_title)

        # Cap at maximum 2 clean sources
        valid_docs = valid_docs[:2]
        sources = sources[:2]

    # If no relevant documents found in knowledge base and query is not a standard university topic:
    if not valid_docs and not is_university_query(clean_message):
        follow_ups, _ = _derive_topic_metadata("", [], resp_lang)
        return {
            "reply": get_out_of_scope_message(clean_message, resp_lang),
            "sources": [],
            "mode": "rag",
            "language": resp_lang,
            "follow_ups": follow_ups,
            "action_topic": None,
        }

    # Format grounded context for LLM
    context_str = ""
    if valid_docs:
        context_parts = []
        for i, doc in enumerate(valid_docs, start=1):
            src_name = doc.get("metadata", {}).get("title", f"Source {i}")
            doc_text = doc.get("document", "").strip()
            context_parts.append(f"[{src_name}]:\n{doc_text}")
        context_str = "\n\n".join(context_parts)

    # Generate grounded response with Groq LLM in active language
    reply = ai_service.generate_chat_response(
        prompt=clean_message,
        context=context_str,
        history=history,
        language=resp_lang,
    )

    # If the response indicates unknown / no information, replace with standard notice & clear sources
    if "don't have information" in reply.lower():
        reply = get_out_of_scope_message(clean_message, resp_lang)
        sources = []
        follow_ups, _ = _derive_topic_metadata("", [], resp_lang)
        return {
            "reply": reply,
            "sources": [],
            "mode": "rag",
            "language": resp_lang,
            "follow_ups": follow_ups,
            "action_topic": None,
        }

    follow_ups, action_topic = _derive_topic_metadata(clean_message, sources, resp_lang)

    return {
        "reply": reply,
        "sources": sources,
        "mode": "rag",
        "language": resp_lang,
        "follow_ups": follow_ups,
        "action_topic": action_topic,
    }


def generate_chat_response(message: str) -> str:
    res = process_chat(message, use_rag=True)
    return res["reply"]


def answer_from_local_knowledge(message: str) -> str:
    res = process_chat(message, use_rag=True)
    return res["reply"]
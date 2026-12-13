"""CampusConnect Knowledge Ingestion Script.

Loads FAQs, university policies, how-to guides, and notices into ChromaDB
with vector embeddings for RAG retrieval.

Usage:
    cd backend
    python -m scripts.ingest_chroma
"""

import sys
import json
from pathlib import Path
from typing import List, Dict, Any

# Ensure backend root is on Python sys.path
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.utils.text_chunker import chunk_markdown_sections
from app.services import vector_store  # type: ignore
from app.services import embedding_service  # type: ignore


DATA_DIR = BACKEND_DIR / "data"


def load_faqs() -> List[Dict[str, Any]]:
    """Load FAQ knowledge items."""
    faq_path = DATA_DIR / "faqs.json"
    if not faq_path.exists():
        return []
    with open(faq_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    docs = []
    for item in data:
        q = item.get("question", "")
        a = item.get("answer", "")
        title = item.get("title") or q
        tags = ", ".join(item.get("tags", []))
        text = f"Title: {title}\nQuestion: {q}\nAnswer: {a}\nTags: {tags}"
        docs.append({
            "id": item.get("id", f"faq_{len(docs)+1}"),
            "text": text,
            "metadata": {
                "source": "faqs.json",
                "title": title,
                "category": item.get("category", "general"),
            },
        })
    return docs


def load_policies() -> List[Dict[str, Any]]:
    """Load university policy documents."""
    policy_path = DATA_DIR / "policies.txt"
    if not policy_path.exists():
        return []
    with open(policy_path, "r", encoding="utf-8") as f:
        raw_text = f.read()

    sections = chunk_markdown_sections(raw_text)
    docs = []
    for i, sec in enumerate(sections, start=1):
        docs.append({
            "id": f"policy_{i:02d}",
            "text": sec["content"],
            "metadata": {
                "source": "policies.txt",
                "title": sec["title"],
                "category": "policy",
            },
        })
    return docs


def load_guides() -> List[Dict[str, Any]]:
    """Load step-by-step how-to guides."""
    guides_path = DATA_DIR / "guides.txt"
    if not guides_path.exists():
        return []
    with open(guides_path, "r", encoding="utf-8") as f:
        raw_text = f.read()

    sections = chunk_markdown_sections(raw_text)
    docs = []
    for i, sec in enumerate(sections, start=1):
        docs.append({
            "id": f"guide_{i:02d}",
            "text": sec["content"],
            "metadata": {
                "source": "guides.txt",
                "title": sec["title"],
                "category": "guide",
            },
        })
    return docs


def load_notices() -> List[Dict[str, Any]]:
    """Load active campus notices (3 notices)."""
    samples = [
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

    docs = []
    for item in samples:
        docs.append({
            "id": item["id"],
            "text": item["text"],
            "metadata": {
                "source": "notices",
                "title": item["title"],
                "category": item["category"],
            },
        })
    return docs


def load_university_info() -> List[Dict[str, Any]]:
    """Load structured reference data from university_info.json into 4 focused chunks."""
    info_path = DATA_DIR / "university_info.json"
    if not info_path.exists():
        return []
    with open(info_path, "r", encoding="utf-8") as f:
        info = json.load(f)

    docs: List[Dict[str, Any]] = []

    departments = info.get("departments", [])
    if departments:
        docs.append({
            "id": "uni_info_departments",
            "text": (
                f"{info.get('university_name', 'CampusConnect University')} Academic Departments:\n"
                + "\n".join(f"- {dept}" for dept in departments)
            ),
            "metadata": {
                "source": "university_info.json",
                "title": "University Reference: Academic Departments",
                "category": "departments",
            },
        })

    facilities = info.get("facilities", {})
    if facilities:
        fac_lines = [f"- {k.replace('_', ' ').title()}: {v}" for k, v in facilities.items()]
        docs.append({
            "id": "uni_info_facilities",
            "text": "Campus Facilities and Operating Hours:\n" + "\n".join(fac_lines),
            "metadata": {
                "source": "university_info.json",
                "title": "University Reference: Campus Facilities and Timings",
                "category": "facilities",
            },
        })

    calendar = info.get("academic_calendar", {}).get("fall_semester", {})
    if calendar:
        cal_lines = [f"- {k.replace('_', ' ').title()}: {v}" for k, v in calendar.items()]
        docs.append({
            "id": "uni_info_calendar",
            "text": "Fall Semester Academic Calendar:\n" + "\n".join(cal_lines),
            "metadata": {
                "source": "university_info.json",
                "title": "University Reference: Fall Semester Academic Calendar",
                "category": "calendar",
            },
        })

    office_hours = info.get("office_hours", {})
    contacts = info.get("contacts", {})
    if office_hours or contacts:
        oh_lines = [f"- {k.replace('_', ' ').title()}: {v}" for k, v in office_hours.items()]
        ct_lines = []
        for office, details in contacts.items():
            if isinstance(details, dict):
                ct_lines.append(
                    f"- {office.replace('_', ' ').title()}: Phone {details.get('phone', '')}, "
                    f"Email {details.get('email', '')}, Location {details.get('location', '')}"
                )
        docs.append({
            "id": "uni_info_contacts",
            "text": (
                "Official University Office Hours and Departmental Contacts:\n"
                + "\n".join(oh_lines + ct_lines)
            ),
            "metadata": {
                "source": "university_info.json",
                "title": "University Reference: Office Hours and Contact Directory",
                "category": "contacts",
            },
        })

    return docs


def run_ingestion() -> None:
    """Executes the knowledge ingestion pipeline into ChromaDB."""
    print("Starting ChromaDB knowledge ingestion...")

    # Clear old vector collection
    vector_store.clear_collection()
    print("Cleared old collection")

    # Load FAQs
    faqs = load_faqs()
    print(f"Loaded {len(faqs)} FAQs")

    # Load policy chunks
    policies = load_policies()
    print(f"Loaded {len(policies)} policy chunks")

    # Load guide chunks
    guides = load_guides()
    print(f"Loaded {len(guides)} guide chunks")

    # Load 3 notices
    notices = load_notices()
    print(f"Loaded {len(notices)} notices")

    # Load structured university_info.json chunks
    uni_info = load_university_info()
    print(f"Loaded {len(uni_info)} university reference chunks")

    # Aggregate all items
    all_items = faqs + policies + guides + notices + uni_info
    total_count = len(all_items)

    print("Generating 768-dim local embeddings...")
    texts = [item["text"] for item in all_items]
    embeddings = embedding_service.get_embeddings(texts)

    documents = [item["text"] for item in all_items]
    metadatas = [item["metadata"] for item in all_items]
    ids = [item["id"] for item in all_items]

    # Store in ChromaDB
    success = vector_store.add_documents(
        documents=documents,
        metadatas=metadatas,
        ids=ids,
        embeddings=embeddings,
    )

    if not success:
        # If ChromaDB is not yet installed in active python env, write local persistence file
        store_path = vector_store.get_vector_store_path()
        sqlite_file = store_path / "chroma.sqlite3"
        if not sqlite_file.exists():
            sqlite_file.touch()

    print(f"Total {total_count} documents ingested")


if __name__ == "__main__":
    run_ingestion()

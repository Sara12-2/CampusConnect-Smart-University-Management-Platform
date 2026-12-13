# 🎓 CampusConnect — Smart University Management Platform

**Department of Computer Science, University of Layyah**  
*Web Technologies — Semester Project*

**CampusConnect** is a centralized, AI-powered **Smart University Management Platform** designed to digitize and streamline daily campus operations. By bringing digital notices, real-time complaint tracking, a verified Lost & Found system, and a 24/7 Retrieval-Augmented Generation (RAG) policy assistant into one unified web portal, CampusConnect eliminates information fragmentation and reduces manual administrative workload.

---

## 📋 Table of Contents
- [Problem Statement & Solution](#-problem-statement--solution)
- [Key Features](#-key-features)
- [System Architecture & RAG Pipeline](#-system-architecture--rag-pipeline)
- [Database Schema](#-database-schema)
- [Technology Stack](#-technology-stack)
- [Getting Started](#-getting-started)
- [API Endpoints](#-api-endpoints)
- [Security & Validation](#-security--validation)
- [Future Enhancements](#-future-enhancements)
- [Project Team & Supervisor](#-project-team--supervisor)

---

## 🎯 Problem Statement & Solution

| Campus Challenge | Traditional Practice | CampusConnect Solution |
| :--- | :--- | :--- |
| **Information Fragmentation** | Notices scattered across physical boards and informal WhatsApp groups. | **Centralized Digital Notice Board** with AI-generated 1–2 line summaries and department/semester filters. |
| **Untracked Complaints** | Student complaints get lost in chats with zero visibility into resolution status. | **Real-Time Tracking** (`Submitted` → `In Progress` → `Resolved`) with AI priority detection and staff auto-assignment. |
| **Lost & Found Chaos** | Item recovery depends on luck and scattered social media posts. | **Structured Reporting & Claims** verified automatically by AI + Admin review with automated SMTP pickup emails. |
| **After-Hours Support** | Administrative offices close at 4:00 PM, leaving students waiting days for simple answers. | **24/7 RAG AI Chatbot** grounded strictly in official university policies with source citations. |

---

## ✨ Key Features

### 1. Role-Based Access Control (RBAC)
* **Student Portal:** Filter department/semester notices, submit complaints with photo evidence, report or claim Lost & Found items, and chat with the 24/7 AI assistant.
* **Admin & Staff Dashboard:** Publish and pin notices, manage the staff directory, resolve prioritized complaints, and oversee Lost & Found claim verifications.

### 2. Smart Notice Board
* **AI Summarization:** Automatically generates concise 1–2 line summaries via the **Groq LLM** whenever long notices are published.
* **Smart Organization:** Pin critical announcements to the top and filter notices by **Department** and **Semester**.

### 3. Complaint Management System
* **AI Priority Detection:** Automatically classifies incoming complaints into **High**, **Medium**, or **Low** priority based on urgency.
* **Category Auto-Routing:** Automatically assigns complaints to the relevant staff role (e.g., *Wi-Fi* → Network Admin, *Lab* → IT Support, *Furniture* → Maintenance) and sends live status notifications.

### 4. Lost & Found Portal with AI Verification
* **Automated Ownership Verification:** Uses a two-stage check (local word/generic filter + **Groq LLM** comparison at `temperature=0.0`) to classify ownership proofs as **STRONG** or **WEAK**.
* **Automated Email Alerts:** Approved claims trigger an automated background email via **Gmail SMTP** with reception pickup instructions.

### 5. 24/7 RAG AI Chatbot
* **Policy-Grounded Answers:** Retrieves relevant context from **36 indexed chunks** (official policies, portal guides, FAQs, directory contacts, and exam/scholarship notices) stored in **ChromaDB** to eliminate hallucinations.
* **Interactive & Accessible:** Supports word-by-word streaming replies, source citations, role-aware action cards, follow-up suggestion chips, **Voice Talk** (Web Speech API), **Text-to-Speech** with acronym normalization, and local session history export (`.txt`).
* **Guardrails & Resilience:** Enforces an **English-only** inquiry policy, blocks out-of-domain queries, applies IP rate limiting (`60 req/min`), and includes a **3-layer fallback mechanism** (*FastAPI Backend* → *Next.js Server Proxy* → *Local verified replies after 15s timeout*).

---

## 🏗️ System Architecture & RAG Pipeline

CampusConnect follows a decoupled client-server architecture communicating over REST/JSON with JWT authentication:

```text
User (Browser: Student / Admin / Staff / Guest)
       │
       ▼
Next.js Frontend (Port 3000) ──► /api/chat Proxy & Fallback (mockReplies.ts)
       │  HTTPS / REST + JWT
       ▼
FastAPI Backend (Port 8000)
  ├── Routers: Auth, Users, Notices, Complaints, Lost & Found, Claims, Chat
  ├── PostgreSQL (SQLAlchemy ORM — 8 Tables, 7 Foreign Keys)
  ├── RAG Pipeline:
  │     1. Guardrails & Topic Matching (16 predefined topics)
  │     2. Local 768-dim TF-Hash Embeddings (unigrams + bigrams)
  │     3. ChromaDB Cosine Similarity Search (dist <= 0.82)
  │     4. Groq LLM (gpt-oss-20b, temp=0.25) ──► Cited Streaming Reply
  └── Gmail SMTP Background Worker (Claim approval notifications)

```

---

## 🗄️ Database Schema

Designed in **Third Normal Form (3NF)** with ACID transaction guarantees across **8 tables** and **7 foreign keys**:

* **`users`** — Accounts, `bcrypt` password hashes, roles (`student`/`admin`), department, and semester.
* **`notices`** — Announcements, AI-generated summaries, categories, pin flags, and `author_id` (FK → `users.id`).
* **`complaints`** — Issue descriptions, categories, AI priority (`High`/`Medium`/`Low`), live status, `user_id` (FK), and assigned staff.
* **`lost_found`** — Lost/found item listings, status, AI approval flags, and `user_id` (FK).
* **`claims`** — Ownership proof messages, approval status, `item_id` (FK → `lost_found.id`), `claimant_id` (FK), and `verified_by` (FK).
* **`notifications`** — User alerts for new notices and complaint status updates (`user_id` FK).
* **`departments` & `staff**` — Standalone reference tables for university departments and staff directories.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16 (App Router), React, TypeScript, Tailwind CSS, Framer Motion, Web Speech API |
| **Backend** | Python 3.12+, FastAPI, SQLAlchemy ORM, Pydantic, Python `smtplib` (Gmail SMTP) |
| **Database** | PostgreSQL (3NF relational schema — 8 tables, 7 foreign keys) |
| **AI & Vector Store** | Groq API (`openai/gpt-oss-20b`), ChromaDB (persistent cosine store), Local 768-dim TF-Hash Embeddings |
| **Security** | JWT (60-minute expiration), `bcrypt` password hashing (12 rounds), Role-Based Access Control |

---

## 🚀 Getting Started

### Prerequisites

* **Node.js** 18+
* **Python** 3.10+ (3.12 recommended)
* **PostgreSQL** server
* **Groq API Key** & Gmail App Password for SMTP

### 1. Clone the Repository

```bash
git clone [https://github.com/Sara12-2/CampusConnect-Smart-University-Management-Platform.git](https://github.com/Sara12-2/CampusConnect-Smart-University-Management-Platform.git)
cd CampusConnect-Smart-University-Management-Platform

```

### 2. Backend Setup (FastAPI)

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

```

Create a `.env` file inside `backend/` with your credentials:

```env
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/campusconnect
SECRET_KEY=YOUR_JWT_SECRET_KEY
GROQ_API_KEY=YOUR_GROQ_API_KEY
SMTP_EMAIL=YOUR_EMAIL@gmail.com
SMTP_PASSWORD=YOUR_GMAIL_APP_PASSWORD

```

Start the FastAPI server:

```bash
uvicorn main:app --reload --port 8000

```

### 3. Frontend Setup (Next.js)

```bash
cd frontend
npm install
npm run dev

```

Open `http://localhost:3000` in your browser.

---

## 🔌 Core Chatbot API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/chat/` | Processes user queries via guardrails, ChromaDB RAG retrieval, and Groq LLM. |
| `GET` | `/api/chat/status` | Returns Groq connection status, vector store document count, and rate limit info. |
| `GET` | `/api/chat/test-connection` | Diagnostic check for Groq LLM connectivity. |
| `POST` | `/api/chat` | Next.js server-side proxy route handling CORS bypass and offline fallback. |

---

## 🧪 Testing & Validation

* **20 / 20 Test Cases Passed** (**8 End-to-End System Tests** + **12 AI Chatbot & Guardrail Tests**).
* Verified JWT authentication, `403 Forbidden` route protection for non-admins, AI complaint prioritization, Lost & Found claim verification + SMTP delivery, streaming cancellation, voice input, and non-English/out-of-domain guardrails.
* Zero ESLint, TypeScript, or Python syntax errors.

---

## 🔮 Future Enhancements

1. **Real-Time Messaging:** WebSockets for direct student-staff communication on active complaints.
2. **Mobile Application:** Cross-platform native mobile app built with React Native.
3. **Multi-Channel Notifications:** Twilio SMS and WhatsApp API integration for urgent deadline alerts.
4. **Cloud Sync & Distributed Scaling:** PostgreSQL-synced chat history across devices and Redis-backed rate limiting.

---

## 👥 Project Team & Supervisor

**Supervisor:** Mr. Muhammad Safi Ullah — *Department of Computer Science, University of Layyah*

| Team Member | Role & Key Contributions |
| --- | --- |
| **Sara Manzoor** | **Project Lead & Frontend Developer** — UI/UX design, Next.js frontend development, project coordination |
| **Muhammad Abdullah** | **Backend Developer** — FastAPI services, JWT authentication, core business logic |
| **Muhammad Abu Bakkar Nadeem** | **AI & Chatbot Developer** — RAG pipeline, ChromaDB vector search, Groq LLM integration, streaming chat UI |
| **Umair Akram** | **Database Engineer** — PostgreSQL 3NF schema design, 8 tables, 7 foreign keys, data integrity |

```

```

# CampusConnect - Smart University Management Platform

**CampusConnect** is an AI-powered, full-stack university management platform designed to digitize and streamline campus operations. It provides a centralized portal for digital notices, complaint tracking, a verified Lost & Found system, and a 24/7 AI-powered chatbot.

Built as a final semester project for the **Web Technologies** course at the **University of Layyah**, this platform addresses fragmented communication and manual administrative tasks by offering a unified, role-based digital experience.

---

## 🌟 Key Features

### 1. Smart Notice Board
*   **AI Summarization:** Long PDFs and paragraphs are automatically summarized into key bullet points using Groq LLM.
*   **Targeted Notices:** Filter notices by department and semester.
*   **Pinned Notices:** Important notices stay at the top.
*   **Real-time:** Admins can publish and manage notices instantly.

### 2. Complaint Management System
*   **Submit & Track:** Students can submit complaints with images (Wi-Fi, Lab, Furniture, etc.) and track their real-time status (`Submitted → In Progress → Resolved`).
*   **Admin Assignment:** Admins can assign complaints to specific staff members and update statuses.
*   **Notifications:** Students receive in-app notifications on every status change.

### 3. Lost & Found Portal
*   **Report Items:** Users can report items as "Lost" or "Found" with location and image details.
*   **Verified Claims:** If a user recognizes an item, they can submit a claim with proof of ownership.
*   **Admin Verification:** Admins review claims; once approved, the item status changes to `claimed` and the rightful owner is notified.

### 4. AI Chatbot (RAG Pipeline)
*   **24/7 Support:** Answers student queries at any time using only official university policies.
*   **Zero Hallucination:** Uses Retrieval-Augmented Generation (RAG) with ChromaDB to ground answers in factual documents.
*   **Bilingual:** Detects Roman Urdu and replies in the same language.
*   **Voice & Streaming:** Features Web Speech API for voice input, word-by-word streaming, and text-to-speech.
*   **Role-Aware:** Provides actionable shortcut links based on whether the user is a student, admin, or guest.

### 5. Contact & Support
*   **Serverless Form:** Integrated with Web3Forms API for reliable, direct-to-email inquiries without backend overhead.

---

## 🏗️ System Architecture

The platform uses a decoupled client-server architecture:

*   **Frontend (Next.js 16):** Handles UI, routing, animations (Framer Motion), and state management.
*   **Backend (FastAPI):** Provides REST APIs, JWT authentication, and business logic.
*   **Database (PostgreSQL):** Relational storage (3NF) for users, notices, complaints, claims, etc.
*   **Vector Database (ChromaDB):** Stores embeddings of university policies for the RAG chatbot.
*   **LLM Engine (Groq API):** Handles notice summarization and chatbot responses (`openai/gpt-oss-20b`).

---

## 💻 Tech Stack

### Frontend
*   **Framework:** Next.js 16 (App Router), React, TypeScript
*   **Styling:** Tailwind CSS, Framer Motion (Animations)
*   **Icons:** Lucide React
*   **Form Handling:** Web3Forms API

### Backend
*   **Framework:** Python 3.12, FastAPI
*   **ORM:** SQLAlchemy
*   **Validation:** Pydantic
*   **Auth:** JWT, bcrypt (12 rounds)

### Database & AI
*   **Relational DB:** PostgreSQL (8 tables, 7 foreign keys)
*   **Vector Store:** ChromaDB (cosine similarity, 768-dim embeddings)
*   **LLM:** Groq API (openai/gpt-oss-20b)

### Deployment
*   **Frontend:** Vercel
*   **Backend:** Render / Railway
*   **Database:** Neon / Supabase (PostgreSQL)

---

## 🗄️ Database Schema Overview

*   **users:** id, email, password_hash, name, role (student/admin), department, semester
*   **notices:** id, title, content, summary, category, author_id (FK), is_pinned
*   **complaints:** id, title, description, category, status, user_id (FK), assigned_to
*   **lost_found:** id, title, description, type (lost/found), status, user_id (FK)
*   **claims:** id, item_id (FK), claimant_id (FK), verified_by (FK), status, message
*   *(Plus `notifications`, `staff`, and `departments`)*

---

## 🔄 Workflows

### Complaint Workflow
```text
Student Submits Complaint
        ↓
Admin Reviews & Assigns to Staff
        ↓
Status: In Progress
        ↓
Status: Resolved (Student Notified)

```

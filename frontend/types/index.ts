// types/index.ts

/* ============================================================
   USER
   ============================================================ */
export interface User {
  id: number;
  name: string;
  email: string;
  role: "student" | "admin";
  department?: string;
  semester?: number;
  avatar?: string;
}

/* ============================================================
   NOTICE
   ============================================================ */
export interface Notice {
  id: number;
  title: string;
  content: string;
  summary?: string;
  department: string;
  semester?: number | null;
  pinned: boolean;
  deadline?: string | null;
  createdAt: string;
  author: string;
  category: string;
  priority?: string;
}

/* ============================================================
   NOTIFICATION
   ============================================================ */
export interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  isRead?: boolean;
  createdAt: string;
}

/* ============================================================
   COMPLAINT
   ============================================================ */
// ✅ "rejected" add kar diya hai taake status comparison error khatam ho
export type ComplaintStatus = "submitted" | "assigned" | "in-progress" | "resolved" | "rejected";

export interface Complaint {
  id: number;
  title: string;
  description: string;
  category: string;
  status: ComplaintStatus;
  priority?: string; // ✅ Priority add ki hai taake error na aaye
  images: string[];
  studentId: number;
  studentName: string;
  assignedTo?: string | null;
  createdAt: string;
  updatedAt: string;
  location?: string;
}

/* ============================================================
   LOST & FOUND
   ============================================================ */
export type ItemType = "lost" | "found";
export type ItemStatus = "open" | "claimed" | "returned";

export interface LostFoundItem {
  id: number;
  type: ItemType;
  title: string;
  description: string;
  location: string;
  date: string;
  images: string[];
  image_url?: string | null;
  reportedBy: number;
  reporterId?: number;
  reporterName: string;
  status: ItemStatus;
  createdAt: string;
  category?: string; // ✅ Yeh category add ki hai taake Lost & Found page par error na aaye
}

/* ============================================================
   CLAIM
   ============================================================ */
export type ClaimStatus = "pending" | "approved" | "rejected";

export interface Claim {
  id: number;
  itemId: number;
  claimantId: number;
  claimantName?: string;
  message?: string;
  proof?: string;
  status: ClaimStatus;
  createdAt: string;
}

/* ============================================================
   STAFF
   ============================================================ */
export interface Staff {
  id: number;
  name: string;
  email: string;
  role: string;
  department?: string;
  phone?: string;
  status?: "active" | "inactive";
  createdAt?: string;
}
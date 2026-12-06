// types/index.ts

/* ============================================================
   USER
   ============================================================ */
export interface User {
  id: number;
  name: string;
  email: string;
  role: "student" | "staff" | "admin"; // ✅ staff added (backend has it)
  department?: string;
  semester?: number;
  avatar?: string;
  isActive?: boolean;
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
  type?: string;
  read?: boolean;
  isRead?: boolean;        // ✅ backend returns `isRead` (camelCase)
  link?: string | null;
  createdAt: string;
}

/* ============================================================
   COMPLAINT
   ============================================================ */
export type ComplaintStatus =
  | "submitted"
  | "assigned"
  | "in-progress"
  | "resolved"
  | "rejected";

export interface Complaint {
  id: number;
  title: string;
  description: string;
  category: string;
  status: ComplaintStatus;
  priority?: string;
  images: string[];
  studentId: number;
  studentName: string;
  assignedTo?: string | null;
  createdAt: string;
  updatedAt: string;
  location?: string;       // frontend form uses it; backend doesn't store yet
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
  location: string | null;
  imageUrl?: string | null;   // ✅ camelCase — matches backend `imageUrl`
  reporterId: number;         // ✅ backend returns `reporterId`
  reporterName?: string | null; // optional (backend may not include yet)
  status: ItemStatus;
  createdAt: string;          // ✅ backend returns `createdAt`
  category?: string;          // optional — frontend UI hint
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
  is_active?: boolean;
  createdAt?: string;
}
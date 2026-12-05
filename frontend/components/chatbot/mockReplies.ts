// CampusConnect - English Offline Fallback & Topic Metadata (Emoji-Free)
// Used when the FastAPI RAG backend is unreachable and for contextual follow-up chips.

export type ActionTopic =
  | "complaints"
  | "lost_found"
  | "claims"
  | "notices"
  | "profile"
  | null;

export type TopicKey =
  | "exams"
  | "scholarships"
  | "complaints"
  | "claims"
  | "lost_found"
  | "profile"
  | "fees"
  | "attendance"
  | "library"
  | "contacts"
  | "policies"
  | "general";

export interface FallbackResult {
  reply: string;
  sources: string[];
  followUps: string[];
  actionTopic: ActionTopic;
  topicKey: TopicKey;
}

export function getContextualFollowUps(topic: TopicKey): string[] {
  switch (topic) {
    case "exams":
      return [
        "What is the attendance policy for exams?",
        "What are the fee payment and refund rules?",
        "Tell me about scholarship CGPA criteria",
      ];
    case "scholarships":
      return [
        "What is the fee payment and refund policy?",
        "What is the Student Affairs helpline?",
        "When do midterm exams start?",
      ];
    case "complaints":
      return [
        "What is the IT Helpdesk contact number?",
        "What are the campus Wi-Fi rules?",
        "What are university office hours?",
      ];
    case "claims":
      return [
        "How do I report a lost item?",
        "What is the security desk contact number?",
        "What are campus office timings?",
      ];
    case "lost_found":
      return [
        "How do I claim a found item?",
        "What is the campus security helpline?",
        "How do I submit a complaint?",
      ];
    case "profile":
      return [
        "What is the IT Helpdesk contact?",
        "What is the exam schedule?",
        "How do I submit a complaint?",
      ];
    case "fees":
      return [
        "Tell me about scholarship eligibility",
        "When do midterm exams start?",
        "What are university office timings?",
      ];
    case "attendance":
      return [
        "What is the examination schedule?",
        "What are the fee payment and refund rules?",
        "What are the library borrowing rules?",
      ];
    case "library":
      return [
        "What is the attendance policy?",
        "What are university office timings?",
        "What is the examination schedule?",
      ];
    case "contacts":
      return [
        "How do I submit a complaint?",
        "When do exams start?",
        "What is the scholarship deadline?",
      ];
    case "policies":
      return [
        "What is the fee payment and refund policy?",
        "What is the examination schedule?",
        "What are university office hours?",
      ];
    default:
      return [
        "What is the exam schedule?",
        "How do I submit a complaint?",
        "Tell me about scholarship criteria",
      ];
  }
}

export function inferTopicFromText(
  text: string,
  sources: string[] = []
): TopicKey {
  const combined = `${text} ${sources.join(" ")}`.toLowerCase();
  if (combined.match(/fee|refund|tuition|challan|installment|dues/)) return "fees";
  if (combined.match(/scholarship|financial aid|merit|need-based/)) return "scholarships";
  if (combined.match(/exam|mid.?term|final|datesheet|date sheet/)) return "exams";
  if (combined.match(/attendance|shortage|medical certificate|75%/)) return "attendance";
  if (combined.match(/library|borrow|overdue/)) return "library";
  if (combined.match(/claim|claimant|ownership/)) return "claims";
  if (combined.match(/lost|found|misplaced/)) return "lost_found";
  if (combined.match(/complaint|grievance|wifi|wi-fi|electricity/)) return "complaints";
  if (combined.match(/profile|account|password|settings/)) return "profile";
  if (combined.match(/timing|hours|office|contact|helpline|phone|emergency/)) return "contacts";
  if (combined.match(/policy|policies|rules|discipline|id card|plagiarism/)) return "policies";
  return "general";
}

export const OUT_OF_SCOPE_REPLY_EN = `I don't have information about that. I can only provide answers about CampusConnect and university operations:

- Smart Notice Board: Announcements, exam schedules, dates, and official events.
- Complaints & Grievances: Submitting, tracking, Wi-Fi, electricity, lab, and maintenance issues.
- Lost & Found: Reporting lost belongings, claiming found items, and proof of ownership.
- Scholarships & Financial Aid: Eligibility criteria, CGPA requirements, and application deadlines.
- University Information: Campus policies, office timings, administration, and contact details.

Please feel free to ask questions related to these university topics, or contact the university office for further assistance.`;

export function getFallbackResponse(message: string): FallbackResult {
  const m = (message || "").toLowerCase().trim();

  if (!m) {
    return {
      reply: "Please enter a question or message.",
      sources: [],
      followUps: getContextualFollowUps("general"),
      actionTopic: null,
      topicKey: "general",
    };
  }

  // Identity & Introduction
  if (
    m.includes("who are you") ||
    m.includes("what are you") ||
    m.includes("about yourself") ||
    m.includes("introduce yourself") ||
    m.includes("what can you do") ||
    m.includes("your name")
  ) {
    return {
      reply: `Hello! I am CampusConnect Assistant, the official AI guide for CampusConnect - Smart University Management Platform.

I can assist you with:
- **Smart Notice Board:** Official announcements & examination schedules
- **Complaints & Grievances:** Submitting & tracking facility issues
- **Lost & Found:** Reporting misplaced items & verifying ownership claims
- **Scholarships & Aid:** Merit & need-based scholarship criteria & deadlines
- **Campus Policies:** Office hours, **75% attendance** rules, fee policies, & contact directories

How can I help you today?`,
      sources: ["CampusConnect Platform Overview"],
      followUps: getContextualFollowUps("general"),
      actionTopic: null,
      topicKey: "general",
    };
  }

  // Greetings
  if (
    m === "hi" ||
    m === "hello" ||
    m === "hey" ||
    m.startsWith("good morning") ||
    m.startsWith("good afternoon") ||
    m.startsWith("good evening")
  ) {
    return {
      reply: "Hello! Welcome to CampusConnect. How can I assist you today with notices, exam dates, complaints, scholarships, or university policies?",
      sources: [],
      followUps: getContextualFollowUps("general"),
      actionTopic: null,
      topicKey: "general",
    };
  }

  // Fee Payment & Refund Policy (Policy 6)
  if (m.match(/fee|fees|tuition|refund|installment|challan|dues/) && !m.includes("concession") && !m.includes("scholarship")) {
    return {
      reply: `Fee Payment & Refund Policy:

- **Payment Schedule:** Tuition and lab fees must be paid in full or via approved equal installments before the start of each semester.
- **Late Fee Penalty:** A late fee of **Rs. 100 per day** applies after the advertised due date.
- **First Week Refund:** Requests submitted within the first week of classes are eligible for a **100% tuition refund** (excluding admission fee).
- **Second Week Refund:** Requests within the second week qualify for a **50% refund**. No refunds are granted after the second week.`,
      sources: ["Policy 6: Fee Payment and Refund Policy"],
      followUps: getContextualFollowUps("fees"),
      actionTopic: "notices",
      topicKey: "fees",
    };
  }

  // Scholarships
  if (m.match(/scholarship|financial aid|merit|need-based|fee concession/)) {
    return {
      reply: `University Scholarships & Financial Aid:

- **Merit Scholarship:** Minimum **3.50 CGPA** required (up to 100% tuition fee waiver).
- **Need-Based Scholarship:** Minimum **2.50 CGPA** required.
- **Application Deadline:** **October 15**.
- **Required Documents:** Official transcript, CNIC copy, and guardian income certificate submitted at the Student Affairs Office.`,
      sources: ["Notice: Merit and Need-Based Scholarships"],
      followUps: getContextualFollowUps("scholarships"),
      actionTopic: "notices",
      topicKey: "scholarships",
    };
  }

  // Attendance Policy (Policy 2)
  if (m.match(/attendance|shortage|medical certificate|75%/)) {
    return {
      reply: `Attendance & Leave Regulations:

- **Minimum Requirement:** Students must maintain at least **75% attendance** in every theory lecture and lab session to sit in midterm and final exams.
- **Medical Leave:** Submit a certified medical certificate via the Student Affairs portal within **5 working days** of absence.
- **Attendance Shortage:** Falling below 75% results in automatic withdrawal (**W grade**) from the course.`,
      sources: ["Policy 2: Attendance and Leave Regulations"],
      followUps: getContextualFollowUps("attendance"),
      actionTopic: "notices",
      topicKey: "attendance",
    };
  }

  // Library Policy
  if (m.match(/library|borrow|overdue/)) {
    return {
      reply: `Library Borrowing Regulations:

- **Borrowing Limit:** Undergraduate students can borrow up to **3 books** at a time.
- **Loan Duration:** Books are issued for **14 days**.
- **Overdue Fine:** Late returns incur a fine of **Rs. 200 per day** per book.
- **Reference Material:** Reference books and journals cannot be issued outside the library.`,
      sources: ["Policy: Library Use and Borrowing Regulations"],
      followUps: getContextualFollowUps("library"),
      actionTopic: null,
      topicKey: "library",
    };
  }

  // Exams & Schedule
  if (m.match(/exam|mid.?term|final|paper|schedule|datesheet|date sheet/)) {
    return {
      reply: `Examination Schedule:

- **Midterm Examinations:** Commence on **October 20** for the Fall semester (30% weightage).
- **Final Examinations:** Begin on **January 10** (50% weightage; sessionals carry 20%).
- **Notice Board:** Detailed date sheets and hall allotments are published on the **Notice Board**.
- **Requirement:** Students must bring their original university ID card and clear fee dues before exams.`,
      sources: ["Notice: Midterm Examination Schedule"],
      followUps: getContextualFollowUps("exams"),
      actionTopic: "notices",
      topicKey: "exams",
    };
  }

  // Complaints & Wi-Fi
  if (m.match(/complaint|lodge|report issue|wifi|wi-fi|internet|electricity|grievance/)) {
    return {
      reply: `How to Submit a Complaint:

1. Open your Student Dashboard and click on **Complaints** in the sidebar.
2. Click **New Complaint**.
3. Select category (**Wi-Fi**, **Electricity**, **Lab equipment**, **Maintenance**).
4. Enter issue details, attach optional photos, and click Submit.
5. Routine maintenance issues are addressed within **2 business days** and academic/admin complaints within **5 business days**.`,
      sources: ["Guide 1: How to Submit and Track Complaints on CampusConnect"],
      followUps: getContextualFollowUps("complaints"),
      actionTopic: "complaints",
      topicKey: "complaints",
    };
  }

  // Claims specifically
  if (m.match(/claim|claimant|ownership/)) {
    return {
      reply: `How to Claim a Found Item:

1. Open **Lost & Found** from the sidebar and locate the found item.
2. Click **Claim This Item** and provide clear proof of ownership (unique markings, serial number, or receipt).
3. Track administrator verification and approval status on the **My Claims** page.`,
      sources: ["Guide 3: How to Claim a Found Item"],
      followUps: getContextualFollowUps("claims"),
      actionTopic: "claims",
      topicKey: "claims",
    };
  }

  // Lost & Found
  if (m.match(/lost|found|misplaced|belonging/)) {
    return {
      reply: `Lost & Found System:

- **Report Misplaced Item:** Open **Lost & Found** from the sidebar and click **Report Item** with photos and location details.
- **Claim Found Item:** Browse verified found items, click **Claim This Item**, and provide proof of ownership for administrator verification.
- **Retention Policy:** Unclaimed items are safely retained for **90 days**.`,
      sources: ["Guide 2: How to Report Lost or Found Items"],
      followUps: getContextualFollowUps("lost_found"),
      actionTopic: "lost_found",
      topicKey: "lost_found",
    };
  }

  // Profile & Account Settings
  if (m.match(/profile|account|password|settings/)) {
    return {
      reply: `How to Update Your Profile:

1. Log in to your dashboard and open **Profile** from the navigation sidebar.
2. Update your personal or academic details (name, department, semester).
3. Click **Save Changes** to apply your updates.`,
      sources: ["Guide 5: How to Update Your Profile and Account Settings"],
      followUps: getContextualFollowUps("profile"),
      actionTopic: "profile",
      topicKey: "profile",
    };
  }

  // Office Timings & Contacts
  if (m.match(/timing|hours|office|admin block|contact|helpline|phone|email|emergency/)) {
    return {
      reply: `University Office Hours & Contacts:

- **Hours:** Monday to Friday, **9:00 AM - 4:00 PM** (Lunch break: 1:00 PM - 2:00 PM). Closed on weekends and holidays.
- **Administration Block:** Located near the main campus entrance.
- **Student Affairs Helpline:** +92-51-111-222-333 (studentaffairs@campusconnect.edu)
- **IT & Wi-Fi Helpdesk:** +92-51-111-222-334 (it-support@campusconnect.edu)
- **Security & Emergency Clinic:** +92-51-111-222-337 or 1122`,
      sources: ["Guide 8: University Office Timings and Administration Contact Info"],
      followUps: getContextualFollowUps("contacts"),
      actionTopic: null,
      topicKey: "contacts",
    };
  }

  // General Campus Policies & Rules
  if (m.match(/policy|policies|rules|regulation|discipline|id card|plagiarism|conduct/)) {
    return {
      reply: `Key Campus Policies:

- **Attendance:** Minimum **75% attendance** in each course is strictly required for midterm and final examinations.
- **ID Card:** Wearing your official university student ID card visibly on campus is mandatory.
- **Academic Integrity:** Maximum acceptable plagiarism similarity index is **19%**.
- **Conduct:** Zero tolerance for harassment, cheating, or ragging.`,
      sources: ["Policy 3: Student Code of Conduct and Campus Discipline"],
      followUps: getContextualFollowUps("policies"),
      actionTopic: "notices",
      topicKey: "policies",
    };
  }

  // Gratitude / Thank you
  if (m.match(/thank|thanks/)) {
    return {
      reply: "You're welcome! Feel free to ask if you need anything else.",
      sources: [],
      followUps: getContextualFollowUps("general"),
      actionTopic: null,
      topicKey: "general",
    };
  }

  return {
    reply: OUT_OF_SCOPE_REPLY_EN,
    sources: [],
    followUps: getContextualFollowUps("general"),
    actionTopic: null,
    topicKey: "general",
  };
}

export function getFallbackReply(message: string): string {
  return getFallbackResponse(message).reply;
}

// Backwards compatibility alias
export const getMockReply = getFallbackReply;

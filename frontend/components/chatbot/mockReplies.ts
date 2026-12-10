// CampusConnect - Detailed English Fallback & Topic Metadata (Emoji-Free)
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
  if (combined.match(/exam|mid.?term|final|datesheet|date sheet|grading|cgpa/)) return "exams";
  if (combined.match(/attendance|shortage|medical certificate|75%/)) return "attendance";
  if (combined.match(/library|borrow|overdue|book/)) return "library";
  if (combined.match(/claim|claimant|ownership/)) return "claims";
  if (combined.match(/lost|found|misplaced/)) return "lost_found";
  if (combined.match(/complaint|grievance|wifi|wi-fi|electricity|maintenance/)) return "complaints";
  if (combined.match(/profile|account|password|settings/)) return "profile";
  if (combined.match(/timing|hours|office|contact|helpline|phone|emergency/)) return "contacts";
  if (combined.match(/policy|policies|rules|discipline|id card|plagiarism|conduct/)) return "policies";
  return "general";
}

export const OUT_OF_SCOPE_REPLY_EN = `I don't have information about that. I can only provide verified answers about CampusConnect and official university operations:

- **Smart Notice Board:** Announcements, examination schedules, grading rules, and official campus events.
- **Complaints & Grievances:** Submitting and tracking Wi-Fi, electricity, lab, classroom, and maintenance issues.
- **Lost & Found:** Reporting lost or found belongings and filing verified ownership claims.
- **Scholarships & Financial Aid:** Merit and need-based eligibility criteria, CGPA thresholds, required documents, and deadlines.
- **University Policies & Contacts:** Attendance rules, fee refund windows, library borrowing, office timings, and department helplines.

Please feel free to ask any question related to these university topics, or contact the Administration Office for further assistance.`;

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
      reply: `Hello! I am **CampusConnect Assistant**, the official AI guide for **CampusConnect — Smart University Management Platform**. I am designed to give students, faculty, and administrative staff clear, policy-grounded answers 24/7.

### What I Can Help You With
- **Smart Notice Board & Exams:** Official examination dates, grading weightage, date sheets, and campus announcements.
- **Complaints & Grievance Redressal:** Step-by-step guidance on reporting Wi-Fi, electricity, lab, or classroom issues and tracking resolution progress.
- **Lost & Found Portal:** How to report misplaced belongings, hand over found items, and submit verified ownership claims.
- **Scholarships & Financial Aid:** Detailed Merit and Need-Based scholarship eligibility, CGPA rules, required documents, and deadlines.
- **University Policies & Directory:** Attendance regulations (75% rule), fee refund schedules, library borrowing rules, office timings, and emergency helplines.

How can I assist you today?`,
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
      reply: `Hello! Welcome to **CampusConnect Assistant**. I can provide detailed, policy-backed guidance on examination schedules, scholarships, fee refunds, attendance rules, submitting complaints, Lost & Found claims, and campus office contacts.

What university topic would you like help with today?`,
      sources: [],
      followUps: getContextualFollowUps("general"),
      actionTopic: null,
      topicKey: "general",
    };
  }

  // Fee Payment & Refund Policy (Policy 6)
  if (m.match(/fee|fees|tuition|refund|installment|challan|dues/) && !m.includes("concession") && !m.includes("scholarship")) {
    return {
      reply: `CampusConnect University follows a transparent and clearly structured **Fee Payment and Refund Policy (Policy 6)** so that every enrolled student understands payment timelines, installment options, late penalties, and tuition refund eligibility before the start of each academic term.

### 1. Semester Fee Payment & Installment Rules
- **Upfront Payment Requirement:** All semester tuition fees, laboratory charges, and applicable university dues must be paid either in full or through university-approved equal installments prior to the official commencement of semester classes.
- **Fee Challan Verification:** Students should download or collect their official fee challan from the Accounts Office, deposit the amount at the designated bank branch, and keep a stamped copy of the paid receipt for their personal academic record.
- **Installment Approval:** Students facing temporary financial difficulties may apply for an installment schedule before the published due date through the Student Affairs and Accounts Office so that late fines do not accumulate.

### 2. Late Payment Penalties & Examination Clearance
- **Daily Late Fine:** Failure to pay semester dues by the advertised due date automatically incurs a late fee penalty of **Rs. 100 per day** until the balance is settled.
- **Mandatory Exam Clearance:** All pending tuition dues, library fines, and semester charges must be fully cleared prior to the issuance of examination roll number slips for both Midterm and Final Examinations.

### 3. Tuition Fee Refund Schedule
1. **First Week of Classes:** Students submitting a formal withdrawal and refund request within the first week are eligible for a **100% tuition fee refund** (excluding the non-refundable admission fee).
2. **Second Week of Classes:** Refund requests submitted during the second week qualify for a **50% tuition fee refund**.
3. **After the Second Week:** No tuition refunds are granted once the second week of the semester concludes.

### 4. Official Accounts & Support Contact
For challan re-issuance, installment applications, or fee clearance verification, visit the **Student Affairs / Accounts Office** (Administration Block, Monday to Friday, **9:00 AM to 4:00 PM**, lunch break **1:00 PM to 2:00 PM**) or call **+92-51-111-222-333**.`,
      sources: ["Policy 6: Fee Payment and Refund Policy"],
      followUps: getContextualFollowUps("fees"),
      actionTopic: "notices",
      topicKey: "fees",
    };
  }

  // Scholarships
  if (m.match(/scholarship|financial aid|merit|need-based|fee concession/)) {
    return {
      reply: `CampusConnect University offers comprehensive **Merit-Based** and **Need-Based Scholarship Programs** every semester to reward high-achieving scholars and ensure that financially deserving students can continue their higher education without interruption.

### 1. Merit-Based Scholarships
- **Academic Eligibility:** Applicants must maintain a minimum cumulative **3.50 CGPA** with a clean disciplinary record and full course load in the previous semester.
- **Financial Benefit:** Top-ranking students in each academic department qualify for up to a **100% tuition fee waiver** for the upcoming semester.
- **Automatic Evaluation:** Merit standings are reviewed strictly on official semester transcripts verified by the Controller of Examinations and the Scholarship Committee.

### 2. Need-Based Scholarships & Fee Concessions
- **Academic & Financial Eligibility:** Students facing genuine financial hardship must hold a minimum cumulative **2.50 CGPA** and provide verifiable household income documentation.
- **Concession Range:** Approved applicants receive partial tuition fee concessions ranging from **25% to 75%**, depending on the Financial Aid Committee assessment and family need score.
- **Renewal Requirement:** Recipients must maintain satisfactory academic standing and adhere to the **75% attendance** requirement each semester to keep their aid active.

### 3. Application Deadline, Required Documents & Steps
1. **Submission Deadline:** Complete applications for the Fall semester must be submitted on or before **October 15**; late or incomplete files are not considered.
2. **Prepare Required Documents:** Gather your official academic transcript, student CNIC or B-Form copy, parent or guardian income certificate or salary slip, recent household utility bills, and the completed scholarship application form.
3. **Submit Your File:** Deliver the complete folder to the **Student Affairs Office** (Administration Block, Ground Floor, Room 102) and retain your submission receipt.

### 4. Tracking Announcements & Contact Info
Monitor interview dates and award lists on the **Smart Notice Board** inside your Student Dashboard. For questions, contact **Student Affairs** (Monday to Friday, **9:00 AM to 4:00 PM**) at **+92-51-111-222-333** or **studentaffairs@campusconnect.edu**.`,
      sources: ["Notice: Merit and Need-Based Scholarships"],
      followUps: getContextualFollowUps("scholarships"),
      actionTopic: "notices",
      topicKey: "scholarships",
    };
  }

  // Attendance Policy (Policy 2)
  if (m.match(/attendance|shortage|medical certificate|75%|leave/)) {
    return {
      reply: `CampusConnect University strictly enforces **Policy 2: Attendance and Leave Regulations** across all undergraduate and graduate degree programs to ensure consistent classroom participation, practical lab mastery, and fair examination eligibility.

### 1. Mandatory 75% Attendance Requirement
- **Minimum Threshold:** Every enrolled student must maintain at least **75% attendance** separately in each registered theory lecture course and each practical laboratory session.
- **Separate Calculation:** Theory and lab attendance are tracked independently; meeting 75% in theory does not compensate for a shortage in the corresponding lab course.
- **Strict Enforcement:** Attendance is recorded during every scheduled class session by the course instructor and monitored continuously throughout the semester.

### 2. Consequences of Attendance Shortage
- **Examination Debarment:** Students whose attendance falls below **75%** in any course are automatically debarred from sitting in the Midterm or Final Examinations for that course.
- **Automatic Withdrawal:** Falling below the threshold results in an automatic course withdrawal (**W grade**), requiring the student to re-register and repeat the course in a future semester.

### 3. Medical & Emergency Leave Procedure
1. Obtain an official, signed medical certificate from a registered physician or the **Campus Health Clinic** clearly stating the dates of illness and recovery.
2. Attach the medical certificate to a formal written leave application addressed to your Head of Department.
3. Submit the complete leave package through the **Student Affairs Office** within **5 working days** of returning from your absence.
4. Notify your course instructors promptly so missed quizzes, assignments, or lab tasks can be reviewed according to departmental policy.

### 4. Practical Advice & Official Support
Review your attendance percentage regularly before Midterms (**October 20**) and Finals (**January 10**) so unexpected emergencies do not jeopardize your exam eligibility. For leave inquiries, visit **Student Affairs** (Admin Block, Room 102) or call **+92-51-111-222-333**.`,
      sources: ["Policy 2: Attendance and Leave Regulations"],
      followUps: getContextualFollowUps("attendance"),
      actionTopic: "notices",
      topicKey: "attendance",
    };
  }

  // Plagiarism & Academic Integrity (Policy 1)
  if (m.match(/plagiarism|turnitin|similarity|integrity|cheating/)) {
    return {
      reply: `CampusConnect University upholds the highest standards of scholarly honesty under **Policy 1: Academic Integrity and Anti-Plagiarism**, which applies to all assignments, laboratory reports, research papers, semester projects, and final-year theses.

### 1. Automated Plagiarism Screening & Similarity Limit
- **Maximum Similarity Threshold:** All written coursework, lab documentation, and thesis submissions are screened through automated plagiarism detection software with a strict maximum acceptable similarity index of **19%**.
- **Original Work Expectation:** Submissions exceeding the **19%** similarity limit are flagged automatically for faculty review and may be rejected or penalized before grading.
- **Proper Citation Requirement:** Every external idea, diagram, code snippet, dataset, or quotation must be properly paraphrased and accompanied by accurate academic references.

### 2. Strictly Prohibited Academic Conduct
- **Plagiarism & Copying:** Submitting another student's assignment, copying unattributed internet content, or reusing previous semester work without authorization is strictly forbidden.
- **Examination Cheating:** Using unauthorized notes, electronic devices, or communicating during quizzes, midterms, or final exams constitutes a severe academic offense.
- **Data Falsification:** Fabricating laboratory observations, experimental measurements, or software test results violates university integrity regulations.

### 3. Disciplinary Investigation & Consequences
1. Suspected violations are formally documented by the course instructor and referred to the **Academic Disciplinary Board**.
2. Depending on the severity and history of the offense, penalties range from **zero marks on the assignment** and **course failure (F grade)** to **semester suspension** or permanent expulsion.

### 4. Best Practices for Students
Start assignments early, write technical explanations in your own words, cite every source consistently, and verify your similarity report before final submission. For academic guidance, consult your course instructor or the **Registrar Office** at **+92-51-111-222-336**.`,
      sources: ["Policy 1: Academic Integrity and Anti-Plagiarism"],
      followUps: getContextualFollowUps("policies"),
      actionTopic: "notices",
      topicKey: "policies",
    };
  }

  // Library Policy
  if (m.match(/library|borrow|overdue|book/)) {
    return {
      reply: `The **CampusConnect Central Library** provides textbooks, technical references, research journals, and quiet study spaces governed by the official **Library Use and Borrowing Regulations** to ensure fair access for all students and faculty.

### 1. Book Borrowing Limits & Loan Duration
- **Undergraduate Borrowing Quota:** Enrolled undergraduate students are permitted to borrow up to **3 books** simultaneously from the circulating collection.
- **Standard Loan Period:** Each issued book may be kept for up to **14 days** from the date of issue.
- **Reference & Reserve Materials:** Reference books, encyclopedias, academic journals, and bound final-year theses are strictly for in-library consultation and cannot be issued outside the library premises.

### 2. Overdue Fines & Return Responsibilities
- **Daily Overdue Penalty:** Returning borrowed books after the 14-day due date incurs an automatic fine of **Rs. 200 per day** per overdue book.
- **Care of Library Property:** Students are financially responsible for any writing, tearing, water damage, or loss of issued books and must clear all library dues before examination roll number slips or transcripts are released.
- **Mandatory ID Verification:** Always present your original **University Student ID Card** at the circulation counter when borrowing, renewing, or returning library materials.

### 3. Central Library Operating Hours
1. **Monday to Friday:** Open continuously from **8:30 AM to 8:00 PM** for reading, research, and circulation services.
2. **Saturday:** Open from **10:00 AM to 4:00 PM** for weekend study and book returns.
3. **Closed Days:** The library remains closed on **Sundays** and official **gazetted holidays**.

### 4. Study Etiquette & Assistance
Maintain silence in reading zones, keep mobile phones on silent mode, and refrain from bringing food or open beverages inside library halls. For library clearance or membership questions, contact the **Administration / Student Affairs Office** at **+92-51-111-222-333**.`,
      sources: ["Policy: Library Use and Borrowing Regulations"],
      followUps: getContextualFollowUps("library"),
      actionTopic: null,
      topicKey: "library",
    };
  }

  // Exams, Grading & Schedule (Policy 5)
  if (m.match(/exam|mid.?term|final|paper|schedule|datesheet|date sheet|grading|cgpa/)) {
    return {
      reply: `CampusConnect University conducts all semester assessments under **Policy 5: Examination and Grading Regulations** and publishes official date sheets and seating plans directly through the **Smart Notice Board**.

### 1. Official Fall Semester Examination Schedule
- **Midterm Examinations:** Commence officially on **October 20** across all undergraduate and graduate departments.
- **Final Examinations:** Begin officially on **January 10** at the conclusion of semester teaching weeks.
- **Date Sheets & Room Allotments:** Subject-wise exam dates, timings, and examination hall seating plans are posted on the **Smart Notice Board** inside your Student Dashboard so you never miss an update.

### 2. Course Weightage & Grading Criteria (Policy 5)
- **Midterm Examinations:** Carry **30%** of the total course grade.
- **Sessional Assessments:** Quizzes, assignments, presentations, and class participation carry **20%** of the total course grade.
- **Final Examinations:** Carry **50%** of the total course grade.
- **Passing & Graduation Standards:** The minimum passing grade in a course is **D (50%)**, and students must maintain a minimum cumulative **2.00 CGPA** to remain in good academic standing and qualify for graduation (falling below **2.00 CGPA** places a student on academic probation).

### 3. Mandatory Exam Hall Requirements
1. **Attendance Eligibility:** You must hold at least **75% attendance** in both theory lectures and practical labs for each course.
2. **Fee Clearance:** All semester tuition dues and library fines must be cleared before roll number slips are issued.
3. **Original Student ID Card:** Carrying your original **University Student ID Card** into the examination hall is strictly mandatory; mobile phones and unauthorized materials are prohibited.

### 4. Examination Support & Contacts
For date sheet clashes, transcript queries, or roll number slip issues, contact the **Registrar / Examination Office** (Admin Block, Room 108, **9:00 AM to 4:00 PM**) at **+92-51-111-222-336** or **registrar@campusconnect.edu**.`,
      sources: ["Notice: Midterm Examination Schedule", "Policy 5: Examination and Grading Regulations"],
      followUps: getContextualFollowUps("exams"),
      actionTopic: "notices",
      topicKey: "exams",
    };
  }

  // Complaints & Grievance Redressal (Policy 8 & Guide 1) - checked before Wi-Fi-only
  if (m.match(/complaint|complaints|lodge|report issue|electricity|grievance|maintenance/)) {
    return {
      reply: `CampusConnect provides a fast, transparent, and fully trackable digital grievance management portal governed by **Policy 8: Student Grievance and Complaint Redressal** and **Guide 1: How to Submit and Track Complaints**.

### 1. Step-by-Step Guide to Submit a Complaint
1. Log in to your **Student Dashboard** and click **Complaints** in the left navigation sidebar.
2. Click the **New Complaint** button at the top of the complaints page.
3. Select the exact category that matches your issue: **Wi-Fi**, **Electricity**, **Lab**, **Classroom**, **Furniture**, or **Other**.
4. Enter a clear, concise title and write a detailed description specifying the exact building, floor, classroom or lab number, and nature of the problem.
5. Attach an optional photo if visual evidence will help maintenance or IT staff diagnose the issue faster, then click **Submit**.

### 2. AI Priority Assignment & Escalation
- **Automatic Triage:** Upon submission, our built-in AI automatically analyzes your complaint title and description to assign a priority level (**High**, **Medium**, or **Low**).
- **Urgent Safety Handling:** High-priority issues such as electricity failures, live wires, water leaks, or structural hazards are escalated immediately to administration for rapid intervention.
- **Medium & Routine Issues:** Wi-Fi dead zones, broken classroom furniture, and faulty lab equipment are routed directly to the IT or maintenance teams.

### 3. Live Status Tracking & Resolution Timelines
- **Real-Time Workflow:** Monitor every complaint live through four clear stages: **Submitted -> Assigned -> In Progress -> Resolved**, with instant bell notifications whenever an administrator updates your ticket.
- **Expected Resolution Windows:** Routine maintenance and facility issues are resolved within **2 business days**, while academic or administrative grievances are addressed within **5 business days**.

### 4. Direct Support Contacts
For urgent network outages contact the **IT Helpdesk** at **+92-51-111-222-334** (**it-support@campusconnect.edu**), or reach **Student Affairs** at **+92-51-111-222-333** during office hours (**9:00 AM to 4:00 PM**).`,
      sources: ["Guide 1: How to Submit and Track Complaints on CampusConnect", "Policy 8: Student Grievance and Complaint Redressal"],
      followUps: getContextualFollowUps("complaints"),
      actionTopic: "complaints",
      topicKey: "complaints",
    };
  }

  // Wi-Fi & IT Policy (Policy 4 & Guide 7)
  if (m.match(/wifi|wi-fi|internet|network|ssid/)) {
    return {
      reply: `CampusConnect University provides high-speed academic internet access and modern computing laboratories governed by **Policy 4: IT, Wi-Fi and Computing Facilities Policy** and **Guide 7: How to Connect to Campus Wi-Fi and Report Network Issues**.

### 1. How to Connect to Official Campus Wi-Fi
1. Open the Wi-Fi settings on your laptop or smartphone while on campus and select the official university wireless network (**SSID**).
2. Sign in through the authentication prompt or captive portal using your personal **CampusConnect Student Portal** credentials.
3. Confirm that your connection is active; if the login page does not appear automatically, open any browser window to trigger the portal sign-in screen.

### 2. Reporting Slow Internet or Dead Zones
1. Log in to your **Student Dashboard**, open **Complaints** from the sidebar, and click **New Complaint**.
2. Select the **Wi-Fi** category and include your exact building name, floor, and classroom or laboratory number.
3. Describe whether the issue is weak signal, frequent disconnection, or login failure, and submit so the IT network team can inspect the access point within **2 business days**.

### 3. Acceptable Use Policy & Security Rules
- **Personal Credentials Only:** Your Wi-Fi and portal credentials are strictly personal and non-transferable; sharing passwords with other users is a policy violation.
- **Strictly Prohibited Activities:** Downloading torrents, packet sniffing, unauthorized network scanning, cryptocurrency mining, or tampering with university servers and lab workstations results in immediate suspension of portal and network privileges.

### 4. IT Helpdesk Location & Contact Details
For password resets, MAC address issues, or persistent connectivity problems, visit the **IT Helpdesk** (**IT Center, 2nd Floor, Room 204**, Monday to Friday, **9:00 AM to 4:00 PM**), call **+92-51-111-222-334**, or email **it-support@campusconnect.edu**.`,
      sources: ["Guide 7: How to Connect to Campus Wi-Fi and Report Network Issues", "Policy 4: IT, Wi-Fi and Computing Facilities Policy"],
      followUps: getContextualFollowUps("complaints"),
      actionTopic: "complaints",
      topicKey: "complaints",
    };
  }

  // Claims specifically (Guide 3 & Policy 7)
  if (m.match(/claim|claimant|ownership/)) {
    return {
      reply: `If you have spotted your misplaced belonging listed in the **CampusConnect Lost & Found Portal**, you must complete the official **Ownership Claim Verification Process** defined in **Guide 3: How to Claim a Found Item** and **Policy 7: Lost and Found Property Policy**.

### 1. Step-by-Step Procedure to File a Claim
1. Log in to your **Student Dashboard** and open the **Lost & Found** section from the left sidebar.
2. Browse or search the **Found Items** listings to locate the item that matches your misplaced property.
3. Click on the item card to open its detail view, then click the **Claim This Item** button.
4. Fill out the ownership verification form with specific, verifiable **proof of ownership** that only the genuine owner would know.
5. Submit your claim so it enters the verification queue for both AI-assisted analysis and administrator review.

### 2. What Counts as Valid Proof of Ownership
- **Strong Verification Details:** Provide exact serial numbers, unique scratches or dents, specific stickers, phone lock-screen wallpaper descriptions, engraved initials, or exact contents inside a wallet, pencil case, or backpack.
- **Avoid Generic Claims:** Vague statements such as "this is mine" or "I lost it yesterday" cannot be verified and are automatically rejected to protect student property.

### 3. Tracking, Approval & Physical Collection
- **Live Claim Tracking:** Check your claim status (**Pending**, **Approved**, or **Rejected**) at any time under the **Claims** section of your dashboard.
- **Collection Procedure:** Once approved, you will receive an automatic email and dashboard notification. Visit the **Campus Security & Lost/Found Desk** (Main Entrance Gate) with your original **University Student ID Card** to sign the handover register and collect your item.

### 4. Security Desk Contact
For urgent inquiries about valuable items, contact the **Campus Security Desk** at **+92-51-111-222-335** or email **security@campusconnect.edu**.`,
      sources: ["Guide 3: How to Claim a Found Item", "Policy 7: Lost and Found Property Policy"],
      followUps: getContextualFollowUps("claims"),
      actionTopic: "claims",
      topicKey: "claims",
    };
  }

  // Lost & Found Reporting (Guide 2 & Policy 7)
  if (m.match(/lost|found|misplaced|belonging|wallet|keys/)) {
    return {
      reply: `The **CampusConnect Lost & Found Portal** provides a centralized, secure digital system for students, faculty, and staff to report misplaced items and return found campus property under **Guide 2** and **Policy 7: Lost and Found Property Policy**.

### 1. Step-by-Step Guide to Report a Lost or Found Item
1. Sign in to your **Student Dashboard** and select **Lost & Found** from the left navigation sidebar.
2. Click the **Report Item** button to open the reporting form.
3. Choose the report type: select **Lost** if you misplaced an item, or **Found** if you discovered someone else's belonging on campus.
4. Enter a clear item title, accurate category, detailed physical description, the exact campus location and approximate date/time it was lost or found, and upload a photo if available.
5. Click **Submit** so the listing becomes immediately searchable across the university portal.

### 2. Official Handover & Storage Rules (Policy 7)
- **Mandatory 24-Hour Handover:** Anyone who finds valuable property on campus — including smartphones, laptops, wallets, student ID cards, keys, or calculators — must hand the item over to the **Campus Security Desk** within **24 hours**.
- **90-Day Retention Period:** All surrendered unclaimed items are logged in the official property register and stored securely for a minimum of **90 days**.
- **Ownership Verification:** To prevent fraudulent pickups, items are only released after an approved ownership claim and original **Student ID Card** verification.

### 3. Helpful Tip & Security Helpline
When posting a **Found** item, avoid revealing every hidden detail publicly so administrators can use those private details to verify the true owner. For immediate assistance, contact the **Campus Security & Lost/Found Desk** (Main Entrance Gate) at **+92-51-111-222-335** or **security@campusconnect.edu**.`,
      sources: ["Guide 2: How to Report Lost or Found Items", "Policy 7: Lost and Found Property Policy"],
      followUps: getContextualFollowUps("lost_found"),
      actionTopic: "lost_found",
      topicKey: "lost_found",
    };
  }

  // Profile & Account Settings (Guide 5)
  if (m.match(/profile|account|password|settings/)) {
    return {
      reply: `CampusConnect allows every registered student and administrator to view and update their personal and academic profile directly inside the platform, following **Guide 5: How to Update Your Profile and Account Settings**.

### 1. Step-by-Step Guide to Update Your Profile
1. Sign in to your **Student Dashboard** (or Admin Dashboard) using your university email and password.
2. Click the **Profile** option in the left navigation sidebar to open your account details page.
3. Review your current information and edit any updatable fields such as your full name, academic department, current semester, or contact phone number.
4. Double-check all entries for spelling and accuracy, then click **Save Changes** to update your record immediately in the university database.

### 2. Account Security & Privacy Protection
- **Encrypted Passwords:** All user passwords on CampusConnect are securely hashed using **bcrypt** encryption and are never stored in plain text.
- **Authenticated Sessions:** Your active login session is protected using signed **JWT (JSON Web Token)** authentication with role-based access control separating student and admin privileges.
- **Safe Usage Tip:** Never share your portal password with anyone, and always log out when accessing CampusConnect from a shared university computer lab or library workstation.

### 3. Password Resets & Locked Accounts
- If you forget your password, notice an incorrect university registration number, or experience login errors, do not create duplicate accounts.
- Contact the **IT Helpdesk & Portal Support** team (**IT Center, 2nd Floor, Room 204**, Monday to Friday, **9:00 AM to 4:00 PM**) by calling **+92-51-111-222-334** or emailing **it-support@campusconnect.edu** with your student ID details for verified account recovery.`,
      sources: ["Guide 5: How to Update Your Profile and Account Settings"],
      followUps: getContextualFollowUps("profile"),
      actionTopic: "profile",
      topicKey: "profile",
    };
  }

  // Office Timings & Contacts (Guides 8 & 10)
  if (m.match(/timing|hours|office|admin block|contact|helpline|phone|email|emergency/)) {
    return {
      reply: `Here is the complete official directory of **University Office Timings, Administration Locations, and Departmental Helplines** from **Guide 8** and **Guide 10** so you can reach the right campus office quickly.

### 1. Official University Office Hours (Guide 8)
- **Working Days:** Monday to Friday, **9:00 AM to 4:00 PM**.
- **Daily Lunch Break:** **1:00 PM to 2:00 PM** (administrative counters pause briefly during this hour).
- **Closed Days:** All administrative offices remain closed on **Saturdays, Sundays**, and official **gazetted holidays**.
- **Central Library Exception:** The Central Library operates extended hours from **8:30 AM to 8:00 PM** (Monday to Friday) and **10:00 AM to 4:00 PM** on Saturdays.
- **Main Location:** The **Administration Block** is located directly near the main campus entrance gate.

### 2. Departmental Contact Numbers & Official Emails (Guide 10)
- **Student Affairs & General Helpline:** Call **+92-51-111-222-333** or email **studentaffairs@campusconnect.edu** (Admin Block, Ground Floor, Room 102) for scholarships, leave applications, fee inquiries, and general student support.
- **IT Helpdesk & Portal Support:** Call **+92-51-111-222-334** or email **it-support@campusconnect.edu** (IT Center, 2nd Floor, Room 204) for CampusConnect login issues, password resets, and campus Wi-Fi support.
- **Campus Security & Lost/Found Desk:** Call **+92-51-111-222-335** or email **security@campusconnect.edu** (Main Entrance Gate) for lost property handovers, approved claim pickups, and campus safety.
- **Registrar Office:** Call **+92-51-111-222-336** or email **registrar@campusconnect.edu** (Admin Block, Room 108) for enrollment, transcripts, and examination records.
- **Medical Emergency Clinic:** Call **+92-51-111-222-337** or national rescue **1122** (Campus Health Clinic) for immediate medical assistance.

### 3. Visitor Tip
Always carry your original **University Student ID Card** when visiting any administrative office for document verification or form submission.`,
      sources: ["Guide 8: University Office Timings and Administration Contact Info", "Guide 10: Departmental Contact Numbers, Helplines, and Emergency Numbers"],
      followUps: getContextualFollowUps("contacts"),
      actionTopic: null,
      topicKey: "contacts",
    };
  }

  // General Campus Policies & Rules (Policy 3)
  if (m.match(/policy|policies|rules|regulation|discipline|id card|conduct|harassment|ragging/)) {
    return {
      reply: `CampusConnect University enforces a comprehensive set of **Campus Policies and Student Code of Conduct Regulations (Policies 1 to 8)** to maintain a safe, respectful, and high-achieving academic environment for every student, faculty member, and staff member.

### 1. Student Code of Conduct & Campus Discipline (Policy 3)
- **Zero-Tolerance Offenses:** Harassment, bullying, ragging, examination cheating, smoking on campus premises, substance abuse, and vandalism of university property are strictly prohibited and result in immediate disciplinary action by the **Disciplinary Committee**.
- **Mandatory Student ID Card:** Every student must wear their official **University Student ID Card** visibly at all times while on campus premises, inside academic blocks, and when using university transport.
- **Respectful Behavior:** Students are expected to uphold professional ethics, dress appropriately, and maintain order in classrooms, laboratories, and common areas.

### 2. Core Academic, Attendance & Integrity Rules (Policies 1, 2 & 5)
- **Attendance Threshold:** A minimum of **75% attendance** is required in every theory and lab course; medical certificates must be submitted through Student Affairs within **5 working days**.
- **Anti-Plagiarism Limit:** Coursework and theses must remain within the **19% maximum similarity** threshold.
- **Grading Standard:** Minimum passing grade is **D (50%)**, with a minimum **2.00 CGPA** required for graduation.

### 3. Fees, Library, IT & Campus Property (Policies 4, 6, 7 & 8)
- **Fees:** Late payments incur **Rs. 100/day**; tuition refunds are **100%** in Week 1 and **50%** in Week 2.
- **Library:** Undergraduates may borrow up to **3 books** for **14 days** (**Rs. 200/day** overdue fine).
- **IT & Lost Property:** Wi-Fi credentials are non-transferable, and found valuables must be surrendered to **Campus Security** within **24 hours**.

Ask about any specific policy by name for its complete step-by-step rules and official contact details.`,
      sources: ["Policy 3: Student Code of Conduct and Campus Discipline"],
      followUps: getContextualFollowUps("policies"),
      actionTopic: "notices",
      topicKey: "policies",
    };
  }

  // Gratitude / Thank you
  if (m.match(/thank|thanks/)) {
    return {
      reply:
        "You are very welcome! I am always here to assist you with examination schedules, scholarships, campus policies, complaints, Lost & Found claims, or department contacts. Feel free to ask anytime.",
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

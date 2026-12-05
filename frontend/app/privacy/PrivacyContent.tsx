// app/privacy/PrivacyContent.tsx
"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { 
  Shield, Lock, Eye, Database, UserCheck, Cookie, 
  Baby, RefreshCw, Mail, ArrowLeft, Printer, CheckCircle2
} from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";

const sections = [
  { id: "info-collect", title: "Information We Collect", icon: Database },
  { id: "how-use", title: "How We Use Your Information", icon: Eye },
  { id: "data-share", title: "Data Sharing & Disclosure", icon: Shield },
  { id: "data-security", title: "Data Security", icon: Lock },
  { id: "your-rights", title: "Your Rights", icon: UserCheck },
  { id: "cookies", title: "Cookies & Tracking", icon: Cookie },
  { id: "children", title: "Children's Privacy", icon: Baby },
  { id: "changes", title: "Changes to Policy", icon: RefreshCw },
  { id: "contact", title: "Contact Us", icon: Mail },
];

export default function PrivacyContent() {
  const [lastUpdated, setLastUpdated] = useState("");
  const [activeSection, setActiveSection] = useState("info-collect");

  useEffect(() => {
    setLastUpdated(new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }));
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#f8faf9] pt-28 pb-20">
        <div className="max-w-6xl mx-auto px-6">
          
          {/* Header */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-[#5a6e63] hover:text-[#227736] mb-4 transition-colors">
              <ArrowLeft size={14} /> Back to Home
            </Link>
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#eaf6ee] border border-[#c8e6d1] text-[#227736] text-[10px] font-bold tracking-widest uppercase mb-4">
              <Shield size={12} /> Legal
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#0f1d17] tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-sm text-[#5a6e63] mt-3">
              Last updated: {lastUpdated}
            </p>
          </motion.div>

          {/* Layout: Sidebar + Content */}
          <div className="grid lg:grid-cols-[250px_1fr] gap-8">
            
            {/* Sidebar - Table of Contents */}
            <motion.aside initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="hidden lg:block">
              <div className="sticky top-28 bg-white rounded-2xl border border-[#e2ebe6] p-5">
                <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <CheckCircle2 size={12} className="text-[#227736]" /> Contents
                </p>
                <nav className="space-y-1">
                  {sections.map((s) => {
                    const Icon = s.icon;
                    const isActive = activeSection === s.id;
                    return (
                      <a
                        key={s.id}
                        href={`#${s.id}`}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                          isActive
                            ? "bg-[#eaf6ee] text-[#227736]"
                            : "text-[#5a6e63] hover:bg-[#f8faf9] hover:text-[#0f1d17]"
                        }`}
                      >
                        <Icon size={12} />
                        {s.title}
                      </a>
                    );
                  })}
                </nav>
                <button
                  onClick={() => window.print()}
                  className="mt-5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#f8faf9] border border-[#e2ebe6] text-xs font-bold text-[#5a6e63] hover:bg-[#eaf6ee] hover:text-[#227736] hover:border-[#227736]/30 transition-all"
                >
                  <Printer size={12} /> Print / Save PDF
                </button>
              </div>
            </motion.aside>

            {/* Main Content */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-[#e2ebe6] p-6 md:p-10">
              <Section id="info-collect" title="1. Information We Collect" icon={Database}>
                <p>When you register for a CampusConnect account, we collect the following information:</p>
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  <li>Full name and email address</li>
                  <li>Department and current semester</li>
                  <li>Password (stored securely using bcrypt hashing)</li>
                  <li>Any complaints, claims, or notices you submit</li>
                </ul>
              </Section>

              <Section id="how-use" title="2. How We Use Your Information" icon={Eye}>
                <p>Your data is used strictly to:</p>
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  <li>Verify your identity and university affiliation</li>
                  <li>Allow you to submit and track complaints or notices</li>
                  <li>Process lost & found claims</li>
                  <li>Send important updates about your account</li>
                  <li>Maintain platform security and prevent abuse</li>
                </ul>
              </Section>

              <Section id="data-share" title="3. Data Sharing & Disclosure" icon={Shield}>
                <p>
                  We do <strong>not</strong> sell your personal data. Information is shared only with university administrators for the purpose of resolving complaints, verifying claims, or managing notices. We may disclose data if required by law.
                </p>
              </Section>

              <Section id="data-security" title="4. Data Security" icon={Lock}>
                <p>
                  All passwords are hashed using bcrypt before storage. We use HTTPS encryption for all data transmissions. Access to user data is strictly role-based (students can only view their own submissions).
                </p>
              </Section>

              <Section id="your-rights" title="5. Your Rights" icon={UserCheck}>
                <p>You have the right to:</p>
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  <li>Access the personal data we hold about you</li>
                  <li>Request correction of inaccurate information</li>
                  <li>Request deletion of your account (subject to university policy)</li>
                  <li>Withdraw consent at any time by contacting support</li>
                </ul>
              </Section>

              <Section id="cookies" title="6. Cookies & Tracking" icon={Cookie}>
                <p>
                  CampusConnect uses browser local storage (not tracking cookies) to keep you logged in. We do not use third-party analytics or advertising trackers.
                </p>
              </Section>

              <Section id="children" title="7. Children's Privacy" icon={Baby}>
                <p>
                  CampusConnect is intended for university students and staff aged 18 and above. We do not knowingly collect data from anyone under 18.
                </p>
              </Section>

              <Section id="changes" title="8. Changes to This Policy" icon={RefreshCw}>
                <p>
                  We may update this Privacy Policy from time to time. Significant changes will be announced on the platform. Continued use of the platform constitutes acceptance of the updated policy.
                </p>
              </Section>

              <Section id="contact" title="9. Contact Us" icon={Mail}>
                <p>
                  For any privacy-related questions, contact us at{" "}
                  <a href="mailto:privacy@campusconnect.edu.pk" className="text-[#227736] font-semibold hover:underline">
                    privacy@campusconnect.edu.pk
                  </a>
                  .
                </p>
              </Section>
            </motion.div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

function Section({ id, title, icon: Icon, children }: { id: string; title: string; icon: any; children: React.ReactNode }) {
  return (
    <div id={id} className="scroll-mt-28 mb-8 last:mb-0">
      <h2 className="text-xl font-bold text-[#0f1d17] mb-3 flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-[#eaf6ee] text-[#227736] flex items-center justify-center shrink-0">
          <Icon size={16} />
        </div>
        {title}
      </h2>
      <div className="text-sm text-[#5a6e63] leading-relaxed space-y-2 pl-10">
        {children}
      </div>
    </div>
  );
}
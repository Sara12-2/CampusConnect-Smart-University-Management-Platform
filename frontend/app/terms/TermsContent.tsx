// app/terms/TermsContent.tsx
"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { 
  FileText, CheckCircle2, Shield, User, Award, AlertTriangle, 
  Clock, Ban, AlertOctagon, Scale, RefreshCw, Mail, 
  ArrowLeft, Printer
} from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";

const sections = [
  { id: "acceptance", title: "Acceptance of Terms", icon: CheckCircle2 },
  { id: "eligibility", title: "Eligibility", icon: User },
  { id: "acceptable-use", title: "Acceptable Use", icon: Shield },
  { id: "user-content", title: "User Content", icon: FileText },
  { id: "lost-found", title: "Lost & Found Claims", icon: Award },
  { id: "complaints", title: "Complaints System", icon: AlertTriangle },
  { id: "suspension", title: "Account Suspension", icon: Ban },
  { id: "availability", title: "Service Availability", icon: Clock },
  { id: "warranties", title: "Disclaimer of Warranties", icon: AlertOctagon },
  { id: "liability", title: "Limitation of Liability", icon: Scale },
  { id: "changes", title: "Changes to Terms", icon: RefreshCw },
  { id: "contact", title: "Contact", icon: Mail },
];

export default function TermsContent() {
  const [lastUpdated, setLastUpdated] = useState("");
  const [activeSection, setActiveSection] = useState("acceptance");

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
              <FileText size={12} /> Legal
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#0f1d17] tracking-tight">
              Terms of Service
            </h1>
            <p className="text-sm text-[#5a6e63] mt-3">
              Last updated: {lastUpdated}
            </p>
          </motion.div>

          {/* Layout: Sidebar + Content */}
          <div className="grid lg:grid-cols-[250px_1fr] gap-8">
            
            {/* Sidebar */}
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
              <Section id="acceptance" title="1. Acceptance of Terms" icon={CheckCircle2}>
                <p>By accessing or using CampusConnect, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the platform.</p>
              </Section>

              <Section id="eligibility" title="2. Eligibility" icon={User}>
                <p>CampusConnect is available only to currently enrolled students and authorized staff of participating universities. You must provide accurate registration information and maintain the security of your account credentials.</p>
              </Section>

              <Section id="acceptable-use" title="3. Acceptable Use" icon={Shield}>
                <p>You agree NOT to:</p>
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  <li>Submit false, misleading, or fraudulent complaints</li>
                  <li>Claim ownership of lost items you do not own</li>
                  <li>Harass, threaten, or abuse other users</li>
                  <li>Attempt to gain unauthorized access to any part of the platform</li>
                  <li>Upload malicious software or content</li>
                  <li>Use the platform for any illegal purpose</li>
                </ul>
              </Section>

              <Section id="user-content" title="4. User Content" icon={FileText}>
                <p>You retain ownership of content you post (complaints, notices, item reports). By posting content, you grant CampusConnect a non-exclusive license to use, display, and process that content for the purpose of providing our services. You are solely responsible for the accuracy of your submissions.</p>
              </Section>

              <Section id="lost-found" title="5. Lost & Found Claims" icon={Award}>
                <p>Filing a claim for a lost or found item does not guarantee ownership. All claims are subject to administrator verification. False claims may result in account suspension. Found items must be reported honestly and promptly.</p>
              </Section>

              <Section id="complaints" title="6. Complaints System" icon={AlertTriangle}>
                <p>The complaint system is for legitimate campus issues only. Complaints are reviewed by university administrators and may require additional information. Filing complaints that are frivolous or abusive may result in restrictions.</p>
              </Section>

              <Section id="suspension" title="7. Account Suspension" icon={Ban}>
                <p>We reserve the right to suspend or terminate accounts that violate these terms, engage in abusive behavior, or misuse the platform. Decisions regarding suspension are at the sole discretion of the university administration.</p>
              </Section>

              <Section id="availability" title="8. Service Availability" icon={Clock}>
                <p>We strive to keep CampusConnect available 24/7, but we do not guarantee uninterrupted service. Maintenance, updates, or technical issues may cause temporary downtime. We are not liable for any inconvenience this causes.</p>
              </Section>

              <Section id="warranties" title="9. Disclaimer of Warranties" icon={AlertOctagon}>
                <p>CampusConnect is provided &quot;as is&quot; without warranties of any kind. We do not guarantee that all information on the platform is accurate, complete, or up-to-date. Users should verify critical information with the university administration.</p>
              </Section>

              <Section id="liability" title="10. Limitation of Liability" icon={Scale}>
                <p>To the maximum extent permitted by law, CampusConnect and its developers are not liable for any direct, indirect, incidental, or consequential damages arising from your use of the platform.</p>
              </Section>

              <Section id="changes" title="11. Changes to Terms" icon={RefreshCw}>
                <p>We may update these Terms from time to time. Continued use of the platform after changes constitutes acceptance of the updated terms. We will notify users of significant changes.</p>
              </Section>

              <Section id="contact" title="12. Contact" icon={Mail}>
                <p>For questions about these Terms of Service, contact us at{" "}
                  <a href="mailto:legal@campusconnect.edu.pk" className="text-[#227736] font-semibold hover:underline">
                    legal@campusconnect.edu.pk
                  </a>.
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
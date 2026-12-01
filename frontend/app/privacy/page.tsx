// app/privacy/page.tsx
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export const metadata = {
  title: "Privacy Policy — CampusConnect",
  description:
    "Learn how CampusConnect collects, uses, and protects your data.",
};

export default function PrivacyPage() {
  const lastUpdated = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#f8faf9] pt-28 pb-20">
        <div className="max-w-3xl mx-auto px-6">
          <div className="mb-10">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#eaf6ee] border border-[#c8e6d1] text-[#227736] text-[10px] font-bold tracking-widest uppercase mb-4">
              Legal
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#0f1d17] tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-sm text-[#5a6e63] mt-3">
              Last updated: {lastUpdated}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#e2ebe6] p-6 md:p-10 space-y-8">
            <Section title="1. Information We Collect">
              <p>
                CampusConnect collects information you provide directly when
                you register, including your name, email address, department,
                and semester. We also collect data about your use of the
                platform, such as notices viewed, complaints submitted, and
                items reported in the Lost &amp; Found system.
              </p>
            </Section>

            <Section title="2. How We Use Your Information">
              <p>We use the information we collect to:</p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Provide, maintain, and improve our services</li>
                <li>Process complaints and resolve campus issues</li>
                <li>Verify claims for lost and found items</li>
                <li>Send you important notices from your university</li>
                <li>Respond to your inquiries and support requests</li>
              </ul>
            </Section>

            <Section title="3. Information Sharing">
              <p>
                We do not sell your personal information. Your data may be
                shared with authorized university administrators to process
                complaints, verify claims, and manage campus operations. We may
                also disclose information when required by law.
              </p>
            </Section>

            <Section title="4. Data Security">
              <p>
                We implement industry-standard security measures, including
                encrypted connections (HTTPS), secure authentication tokens,
                and regular security audits. However, no method of transmission
                over the Internet is 100% secure, and we cannot guarantee
                absolute security.
              </p>
            </Section>

            <Section title="5. Data Retention">
              <p>
                Your account data is retained as long as your account is active
                or as needed to provide you with services. You may request
                deletion of your account and personal data by contacting the
                university administration.
              </p>
            </Section>

            <Section title="6. Your Rights">
              <p>You have the right to:</p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Access and update your personal information</li>
                <li>Request deletion of your account</li>
                <li>Opt out of non-essential communications</li>
                <li>Report privacy concerns to the university</li>
              </ul>
            </Section>

            <Section title="7. Cookies">
              <p>
                We use cookies and similar tracking technologies to maintain
                your session and remember your preferences. You can control
                cookie settings through your browser.
              </p>
            </Section>

            <Section title="8. Changes to This Policy">
              <p>
                We may update this Privacy Policy from time to time. We will
                notify you of any significant changes by posting the new policy
                on this page and updating the last updated date.
              </p>
            </Section>

            <Section title="9. Contact Us">
              <p>
                If you have questions about this Privacy Policy, please contact
                us at{" "}
                <a
                  href="mailto:privacy@campusconnect.edu"
                  className="text-[#227736] font-semibold hover:underline"
                >
                  privacy@campusconnect.edu
                </a>
                .
              </p>
            </Section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h2 className="text-xl font-bold text-[#0f1d17] mb-3">{title}</h2>
      <div className="text-sm text-[#5a6e63] leading-relaxed space-y-2">
        {children}
      </div>
    </div>
  );
}
// app/terms/page.tsx
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export const metadata = {
  title: "Terms of Service — CampusConnect",
  description: "Terms and conditions for using the CampusConnect platform.",
};

export default function TermsPage() {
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
              Terms of Service
            </h1>
            <p className="text-sm text-[#5a6e63] mt-3">
              Last updated: {lastUpdated}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#e2ebe6] p-6 md:p-10 space-y-8">
            <Section title="1. Acceptance of Terms">
              <p>
                By accessing or using CampusConnect, you agree to be bound by
                these Terms of Service. If you do not agree to these terms,
                please do not use the platform.
              </p>
            </Section>

            <Section title="2. Eligibility">
              <p>
                CampusConnect is available only to currently enrolled students
                and authorized staff of participating universities. You must
                provide accurate registration information and maintain the
                security of your account credentials.
              </p>
            </Section>

            <Section title="3. Acceptable Use">
              <p>You agree NOT to:</p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Submit false, misleading, or fraudulent complaints</li>
                <li>Claim ownership of lost items you do not own</li>
                <li>Harass, threaten, or abuse other users</li>
                <li>
                  Attempt to gain unauthorized access to any part of the
                  platform
                </li>
                <li>Upload malicious software or content</li>
                <li>Use the platform for any illegal purpose</li>
              </ul>
            </Section>

            <Section title="4. User Content">
              <p>
                You retain ownership of content you post (complaints, notices,
                item reports). By posting content, you grant CampusConnect a
                non-exclusive license to use, display, and process that content
                for the purpose of providing our services. You are solely
                responsible for the accuracy of your submissions.
              </p>
            </Section>

            <Section title="5. Lost & Found Claims">
              <p>
                Filing a claim for a lost or found item does not guarantee
                ownership. All claims are subject to administrator
                verification. False claims may result in account suspension.
                Found items must be reported honestly and promptly.
              </p>
            </Section>

            <Section title="6. Complaints System">
              <p>
                The complaint system is for legitimate campus issues only.
                Complaints are reviewed by university administrators and may
                require additional information. Filing complaints that are
                frivolous or abusive may result in restrictions.
              </p>
            </Section>

            <Section title="7. Account Suspension">
              <p>
                We reserve the right to suspend or terminate accounts that
                violate these terms, engage in abusive behavior, or misuse the
                platform. Decisions regarding suspension are at the sole
                discretion of the university administration.
              </p>
            </Section>

            <Section title="8. Service Availability">
              <p>
                We strive to keep CampusConnect available 24/7, but we do not
                guarantee uninterrupted service. Maintenance, updates, or
                technical issues may cause temporary downtime. We are not
                liable for any inconvenience this causes.
              </p>
            </Section>

            <Section title="9. Disclaimer of Warranties">
              <p>
                CampusConnect is provided &quot;as is&quot; without warranties
                of any kind. We do not guarantee that all information on the
                platform is accurate, complete, or up-to-date. Users should
                verify critical information with the university administration.
              </p>
            </Section>

            <Section title="10. Limitation of Liability">
              <p>
                To the maximum extent permitted by law, CampusConnect and its
                developers are not liable for any direct, indirect, incidental,
                or consequential damages arising from your use of the platform.
              </p>
            </Section>

            <Section title="11. Changes to Terms">
              <p>
                We may update these Terms from time to time. Continued use of
                the platform after changes constitutes acceptance of the
                updated terms. We will notify users of significant changes.
              </p>
            </Section>

            <Section title="12. Contact">
              <p>
                For questions about these Terms of Service, contact us at{" "}
                <a
                  href="mailto:legal@campusconnect.edu"
                  className="text-[#227736] font-semibold hover:underline"
                >
                  legal@campusconnect.edu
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
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

const sections = [
  { title: "1. Information we collect", body: "When you create an account we collect your full name, email address, phone number and password (stored only as a salted hash). When you request a pickup we also store your pickup address, service area and the waste details you submit. Operators record collection weights and recycling information against your request." },
  { title: "2. How we use your information", body: "Your data is used to operate the platform: matching requests with operators, calculating fees from actual weights, processing payments, sending in-app notifications and producing your recycling summaries. Aggregated, anonymised statistics may be used to improve pricing and service areas." },
  { title: "3. Payments", body: "Payment transactions are processed through our payment gateway integration. We never store full card numbers on our servers. Transaction records (transaction ID, amount, method and status) are kept to prevent duplicate payments and to give you a payment history." },
  { title: "4. Who can see your data", body: "You can see your own requests, payments and profile. The operator assigned to your request sees the details needed to collect it. Administrators can see platform-wide data for support and operations. We do not sell personal data." },
  { title: "5. Data retention", body: "Collection and payment records are retained while your account is active and afterwards where required for financial records. Deactivated accounts keep their historical collection records so recycling reports stay accurate." },
  { title: "6. Your rights", body: "You can view and update your profile information from your dashboard at any time. For deletion or other requests, contact us using the details below." },
  { title: "7. Contact", body: "Questions about privacy? Email hello@ecocollect.com or call +880 1700 000001." },
];

export default function PrivacyPage() {
  return (
    <div className="container-x max-w-3xl py-16 lg:py-20">
      <span className="eyebrow">Legal</span>
      <h1 className="mt-4 font-display text-4xl font-bold text-ink">Privacy Policy</h1>
      <p className="mt-3 text-sm text-muted">Last updated: December 2026. This policy explains what we collect and how it is used.</p>
      <div className="mt-10 space-y-8">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="font-display text-xl font-bold text-ink">{s.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

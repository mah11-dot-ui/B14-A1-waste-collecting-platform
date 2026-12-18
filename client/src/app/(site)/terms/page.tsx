import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms & Conditions" };

const sections = [
  { title: "1. Using EcoCollect", body: "EcoCollect connects customers with waste collection operators and recycling partners. By creating an account you agree to provide accurate information and to use the platform lawfully. Public registration creates customer accounts only; operator and administrator accounts are managed by EcoCollect administrators." },
  { title: "2. Pickup requests", body: "A request is an invitation for collection, not a guaranteed pickup. Requests are reviewed and may be approved with an assigned operator, or rejected with a reason (for example, if the address is outside an active service area). Estimated fees are shown before submission and are based on the weights you enter." },
  { title: "3. Weights and final fees", body: "The operator records the actual collected weight. The final fee is calculated by the system using those actual weights and the unit price saved when you submitted the request. Unit prices cannot be changed by operators, and the final amount cannot be entered manually." },
  { title: "4. Payments", body: "Payments are verified server-side before a request is marked paid. A failed or cancelled payment does not mark your request as paid and you may retry. A request can only have one successful payment. Confirmed payments are non-refundable once collection and processing have begun." },
  { title: "5. Cancellations", body: "You may cancel your own request while it is Requested, Approved or Scheduled. After collection begins, cancellation is handled by the administrator. Rejected or cancelled requests do not incur a collection fee." },
  { title: "6. Accepted waste", body: "Only categories listed as active on the platform at the time of your request are accepted. Hazardous materials not listed (medical waste, explosives, radioactive material) must not be submitted. Contaminated or misdeclared items may be rejected on site." },
  { title: "7. Account responsibilities", body: "You are responsible for keeping your password secure. Accounts that violate these terms may be deactivated. Administrators and operators must only access data they need for their role." },
  { title: "8. Changes", body: "We may update these terms as the platform evolves. Continued use after changes means you accept the updated terms. Questions: hello@ecocollect.com." },
];

export default function TermsPage() {
  return (
    <div className="container-x max-w-3xl py-16 lg:py-20">
      <span className="eyebrow">Legal</span>
      <h1 className="mt-4 font-display text-4xl font-bold text-ink">Terms &amp; Conditions</h1>
      <p className="mt-3 text-sm text-muted">Last updated: December 2026. Please read these terms before requesting a pickup.</p>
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

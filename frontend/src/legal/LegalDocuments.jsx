
import { X, ShieldCheck, FileText } from "lucide-react";

export const TERMS_VERSION = "1.1";
export const PRIVACY_NOTICE_VERSION = "1.0";
export const AFFILIATION_CONSENT_VERSION = "1.0";

const CONTACT_EMAIL = "colila@adnu.edu.ph";
const EFFECTIVE_DATE = "December 2, 2026";

const PROJECT_MEMBERS =
  "Shann Faith Guañizo, Curt Aldre Olila, and Andrei Umlas";

const DOCUMENTS = {
  terms: {
    title: "Terms of Service",
    version: TERMS_VERSION,
    introduction:
      "Please read these Terms carefully before creating an AdNU Trade account. By checking the agreement box and submitting your registration, you agree to these Terms.",
    sections: [
      {
        heading: "1. About AdNU Trade",
        paragraphs: [
          `AdNU Trade is independently developed and operated by ${PROJECT_MEMBERS}, who together form the AdNU Trade Project Team (the Project Team). The Platform is an online marketplace intended for members of the Ateneo de Naga University community. The Project Team operates AdNU Trade as an informal student project and is not a registered corporation or business.`,
          "AdNU Trade is not owned, operated, administered, sponsored, endorsed, or affiliated with Ateneo de Naga University (AdNU). The University's name is used only to describe the intended community and eligibility requirements. The University is not responsible for the Platform or transactions between its users.",
        ],
      },
      {
        heading: "2. Eligibility and accounts",
        paragraphs: [
          "Registration is limited to eligible students, teachers, and staff who can use an official @adnu.edu.ph email address. Users must select an accurate account category and provide truthful registration information.",
          "Email verification confirms control of the email address. It does not mean AdNU Trade independently verifies a user's enrollment or employment with the University.",
          "Administrator accounts require approval by an existing administrator. Users are responsible for protecting their login credentials and activity under their accounts.",
        ],
      },
      {
        heading: "3. AdNU Trade's role",
        paragraphs: [
          "AdNU Trade provides tools for listing items, browsing listings, communicating with other users, submitting purchase requests, and coordinating transactions.",
          "Unless expressly stated otherwise, AdNU Trade is not the seller, buyer, manufacturer, agent, broker, or guarantor of items listed by users. A sale is an arrangement directly between the buyer and seller.",
          "Listing review and moderation do not constitute a physical inspection, authentication, title verification, warranty, or guarantee of an item's safety, quality, condition, or legality.",
        ],
      },
      {
        heading: "4. Buyer responsibilities and inspection",
        paragraphs: [
          "Before agreeing to purchase or accepting an item, buyers should personally inspect and, where reasonably possible, test it. Buyers should check its condition, functionality, authenticity, specifications, compatibility, included accessories, ownership or right to sell, and consistency with the listing.",
          "Buyers should ask questions, request relevant information, and clarify the total price and meetup arrangements before completing a transaction. Do not rely solely on photographs or descriptions when an in-person inspection is reasonably available.",
          "A buyer who chooses to proceed without a reasonable inspection assumes the risk of defects or discrepancies that such an inspection could reasonably have revealed. This does not waive remedies for fraud, intentional concealment, or rights that cannot lawfully be waived.",
          "Meet in a safe and agreed location. Do not mark a transaction completed or confirm receipt until the item has actually been received and checked.",
        ],
      },
      {
        heading: "5. Seller responsibilities",
        paragraphs: [
          "Sellers must provide accurate descriptions, genuine photographs, correct prices, and honest information about an item's condition, defects, functionality, authenticity, and included accessories.",
          "Sellers must own the item or have lawful authority to sell it. They must disclose known defects and must not use misleading photographs, false claims, or deceptive descriptions.",
          "Sellers are responsible for communicating with buyers, honoring agreed arrangements, and handing over the item as described.",
        ],
      },
      {
        heading: "6. Transactions, payments, and listing fees",
        paragraphs: [
          "Buyers and sellers are responsible for agreeing on the item price, payment method, meetup arrangements, and other transaction details.",
          "AdNU Trade does not act as an escrow service or guarantee that a buyer or seller will complete a transaction or recover money or property from another user.",
          "AdNU Trade assigns a fixed listing fee automatically after an administrator approves a product, based on the seller's submitted selling price: ₱3 for ₱1–₱49, ₱5 for ₱50–₱199, ₱8 for ₱200–₱999, and ₱15 for ₱1,000 or more. The assigned amount is shown to the seller after approval and must be paid before the listing becomes public. The approved selling price and assigned fee cannot be changed by the seller. The fee may be waived when the Platform's fee-free setting is enabled, but administrator approval is still required.",
          "Users must follow the Platform's official listing-fee payment instructions. Never provide passwords, OTPs, PINs, or full payment-account credentials as payment proof.",
        ],
      },
      {
        heading: "7. Prohibited conduct and items",
        paragraphs: [
          "Users must not list stolen, counterfeit, illegal, dangerous, or otherwise prohibited items. Users must not engage in fraud, impersonation, harassment, threats, deceptive transactions, unauthorized access, spam, or misuse of another person's information.",
          "Users must not submit false payment proofs, manipulate transactions, evade legitimate listing fees, or use the Platform for unlawful purposes.",
        ],
      },
      {
        heading: "8. User content and moderation",
        paragraphs: [
          "Users retain their rights to content they submit. They grant the Platform permission to host, store, display, and process that content as reasonably necessary to operate, secure, and moderate AdNU Trade.",
          "AdNU Trade may remove listings, restrict access, or suspend accounts when reasonably necessary to enforce these Terms, protect users, investigate reported abuse, or comply with law.",
        ],
      },
      {
        heading: "9. Disputes between users",
        paragraphs: [
          "Users should first communicate respectfully and attempt to resolve transaction issues directly. Users may report suspected fraud, unsafe listings, harassment, or violations to the Platform operator.",
          "AdNU Trade may review reports and take action within its available capabilities but does not guarantee a refund, replacement, recovery of property, or resolution of every dispute.",
          "Nothing in these Terms removes any legal rights or remedies available to a user under applicable Philippine law.",
        ],
      },
      {
        heading: "10. Disclaimers and limitation of liability",
        paragraphs: [
          "To the extent permitted by applicable law, AdNU Trade does not guarantee the accuracy of user listings, the identity or conduct of users, the quality or safety of items, uninterrupted availability of the Platform, or successful completion of user-to-user transactions.",
          "AdNU Trade is not responsible for losses arising solely from a user's failure to reasonably inspect or verify an item, or from another user's independent conduct, except to the extent the loss is attributable to the Platform operator's own acts or omissions for which it is legally responsible.",
          "Nothing in these Terms excludes or limits liability for fraud, willful misconduct, or any liability or consumer protection right that cannot lawfully be excluded or waived under Philippine law.",
        ],
      },
      {
        heading: "11. Privacy",
        paragraphs: [
          "The handling of personal information is described in the separate AdNU Trade Privacy Notice. By registering, you acknowledge that you have read that Notice and provide the separate, specific consent requested for processing your declared AdNU affiliation and selected account category.",
        ],
      },
      {
        heading: "12. Changes and contact",
        paragraphs: [
          "The Project Team may revise these Terms when reasonably necessary. Material changes will be communicated through the Platform or another appropriate channel. Where required, users will be asked to accept the updated Terms before continuing to use affected services.",
          `Questions about these Terms may be sent to: ${CONTACT_EMAIL}.`,
        ],
      },
    ],
  },

  privacy: {
    title: "Privacy Notice",
    version: PRIVACY_NOTICE_VERSION,
    introduction:
      "This Notice explains what personal information AdNU Trade collects, why it is used, who may receive it, how long it may be retained, and how you may exercise your privacy rights.",
    sections: [
      {
        heading: "1. Responsible persons and contact",
        paragraphs: [
          `AdNU Trade is independently operated by ${PROJECT_MEMBERS}, who jointly determine the purposes and means of processing personal information for the Platform. They operate as an informal student project team, not as a registered corporation or business.`,
          `Privacy contact: ${CONTACT_EMAIL}.`,
          "AdNU Trade is not owned, operated, administered, sponsored, endorsed, or affiliated with Ateneo de Naga University. The University is not the operator of this Platform.",
        ],
      },
      {
        heading: "2. Information we collect",
        paragraphs: [
          "Registration and account information: full name, official AdNU email address, selected account category, password hash, account status, email verification codes, and account security information.",
          "Listings and communications: item titles, descriptions, prices, categories, condition, photographs, messages exchanged through the Platform, and notification records.",
          "Transaction information: transaction identifiers, buyer and seller account references, transaction status, payment status, selected payment method, meetup location, date and time, and cancellation details.",
          "Listing-fee payment information: payment amount, wallet provider, sender name when supplied, payment reference number, payment-proof image, and administrative review details.",
          "Consent records: accepted Terms version, Privacy Notice version, affiliation-consent version, and the corresponding server-recorded timestamps.",
          "Do not upload passwords, OTPs, e-wallet PINs, government identification documents, or unrelated sensitive information into listings, messages, or payment proofs.",
        ],
      },
      {
        heading: "3. Why we use your information",
        paragraphs: [
          "We use account information to create and manage accounts, verify control of official email addresses, apply account permissions, and protect account security.",
          "We use listing, message, and transaction information to operate the marketplace, display listings, enable buyer-seller communication, coordinate purchases and meetups, and maintain transaction history.",
          "We use payment-proof information to review listing-fee payments, resolve fee-related issues, and maintain appropriate administrative records.",
          "We use consent records to document acceptance of the applicable legal documents and specific data-processing consent.",
          "We may process relevant information to investigate suspected fraud or abuse, enforce Platform rules, resolve complaints, and comply with lawful requests or legal obligations.",
        ],
      },
      {
        heading: "4. AdNU affiliation and account category",
        paragraphs: [
          "We collect your selected account category (student, teacher, staff, or administrator) and official AdNU email address to determine eligibility for Platform access and apply appropriate account permissions.",
          "Your declared affiliation or account category may reveal education- or employment-related information. We request separate, specific consent for processing this information for eligibility checks and account administration.",
          "Email verification confirms control of the email address. AdNU Trade does not independently obtain or verify University enrollment or employment records through AdNU.",
          "This specific consent is limited to the purposes described above. It is not blanket consent for unrelated processing or disclosure.",
        ],
      },
      {
        heading: "5. Legal bases for processing",
        paragraphs: [
          "Depending on the information and purpose, processing may be based on steps requested before entering into a service relationship, performance of the Platform service, your consent, legitimate interests such as account security and fraud prevention, or compliance with legal obligations.",
          "Where specific consent is required for sensitive personal information, we request that consent separately before processing for the stated purpose.",
          "You may withdraw consent where consent is the applicable legal basis. Withdrawal does not invalidate processing already lawfully performed and may affect features that require the information.",
        ],
      },
      {
        heading: "6. Who may receive information",
        paragraphs: [
          "Other Platform users may see information you choose to publish in a listing or share in messages and transaction coordination. Do not include information in public listings that you do not want other users to see.",
          "Authorized administrators may access information reasonably needed to moderate listings, review reported conduct, administer accounts, and verify listing-fee payments.",
          "We use service providers for hosting, database operations, email delivery, and cloud storage of listing images and payment-proof images. These providers process information as needed to provide their services and subject to appropriate safeguards.",
          "Information may also be disclosed where required by law, valid legal process, or necessary to establish, exercise, or defend legal claims.",
        ],
      },
      {
        heading: "7. Storage and possible international processing",
        paragraphs: [
          "AdNU Trade uses third-party infrastructure and storage services. Depending on the provider's systems and locations, personal information may be stored or processed outside the Philippines.",
          "The Project Team will take reasonable steps to use appropriate contractual, organizational, and technical safeguards with service providers and to limit provider access to what is needed for the service.",
        ],
      },
      {
        heading: "8. Retention and deletion",
        paragraphs: [
          "We retain personal information only for as long as necessary for the purposes described in this Notice, to operate and secure the Platform, to address transactions and complaints, to establish or defend legal claims, or to comply with applicable law. We do not retain identifiable personal information indefinitely merely in anticipation of an unspecified future use.",
          "Account and profile information is retained while an account remains active. Following a verified account-closure or deletion request, information that is no longer needed will be deleted or anonymized from active Platform systems within 30 calendar days.",
          "Active listings and their associated images will be removed from public display when an account is closed or a deletion request is approved. They will be deleted from active Platform systems within 30 calendar days, unless they are reasonably needed for an outstanding transaction, investigation, or dispute.",
          "Transaction records, listing-fee payment records and proofs, and messages reasonably needed to document transactions or resolve disputes may be retained for up to two years after the relevant transaction is completed or the related dispute is finally resolved, whichever is later. Information needed for an ongoing legal claim or required by law may be retained for the period necessary for that purpose.",
          "Temporary verification and password-reset codes are intended for short-term security use and are cleared or replaced as part of the applicable verification process.",
          "When personal information is no longer necessary for an applicable purpose or retention period, it will be securely deleted, anonymized, or otherwise disposed of. Copies in routine service-provider backups may remain until overwritten through the provider's normal backup cycle and will not be used for ordinary Platform operations.",
        ],
      },
      {
        heading: "9. Security",
        paragraphs: [
          "The Project Team uses reasonable organizational, technical, and access-control measures intended to protect personal information against unauthorized access, loss, alteration, or disclosure.",
          "No internet service or storage method can be guaranteed completely secure. Users should protect their passwords and devices and promptly report suspected account compromise.",
          "Personal data breaches will be assessed and notified to affected individuals and/or the National Privacy Commission when notification is required by law.",
        ],
      },
      {
        heading: "10. Your privacy rights and account deletion",
        paragraphs: [
          "Subject to applicable law and its conditions, you may request to be informed about processing, access your personal information, correct inaccurate information, object to certain processing, withdraw consent where consent is the legal basis, and request blocking, erasure, or destruction where legally available.",
          "You may also exercise applicable rights to data portability and indemnity, and lodge a complaint with the National Privacy Commission.",
          `To request account closure, deletion of personal information, or exercise another privacy right, email ${CONTACT_EMAIL}, preferably using the email address associated with your account. Identify your account and describe your request. We may take reasonable steps to verify your identity and will request only information reasonably necessary for verification.`,
          "The Project Team will review the request under applicable privacy laws and aims to complete requests for deletion of information that is eligible for deletion within 30 calendar days after verification. Account closure does not automatically require the immediate deletion of every record. Information may be retained when necessary for an outstanding transaction, a valid legal obligation, an ongoing investigation, or the establishment, exercise, or defense of legal claims, subject to the retention periods described in this Notice.",
        ],
      },
      {
        heading: "11. External services",
        paragraphs: [
          "Payment services, email services, and other external websites or applications may have their own privacy policies and terms. AdNU Trade does not control the independent processing carried out by those services.",
          "When you follow an external link or arrange payment outside the Platform, review the applicable provider's privacy and security information.",
        ],
      },
      {
        heading: "12. Updates and complaints",
        paragraphs: [
          "We may update this Privacy Notice when our data practices or legal obligations change. The current version and effective date should be displayed on the Platform. Material changes will be communicated through the Platform or another appropriate channel.",
          `For privacy inquiries or complaints, contact the AdNU Trade Project Team at ${CONTACT_EMAIL}. You may also contact the National Privacy Commission through its official channels at https://privacy.gov.ph/.`,
        ],
      },
    ],
  },
};

export default function LegalDocumentModal({ type, onClose }) {
  if (!type || !DOCUMENTS[type]) return null;

  const document = DOCUMENTS[type];
  const Icon = type === "terms" ? FileText : ShieldCheck;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-document-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="rounded-xl bg-blue-50 p-2 text-blue-900">
              <Icon size={21} />
            </span>
            <div>
              <h2 id="legal-document-title" className="font-bold text-slate-900">
                {document.title}
              </h2>
              <p className="text-xs text-slate-500">
                Version {document.version} · Effective date: {EFFECTIVE_DATE}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </header>

        <div className="overflow-y-auto px-5 py-5 sm:px-8">
          <p className="mb-6 text-sm leading-7 text-slate-600">
            {document.introduction}
          </p>

          <div className="space-y-6">
            {document.sections.map((section) => (
              <section key={section.heading}>
                <h3 className="mb-2 text-sm font-bold text-slate-900">
                  {section.heading}
                </h3>
                <div className="space-y-3">
                  {section.paragraphs.map((paragraph, index) => (
                    <p
                      key={index}
                      className="text-sm leading-7 text-slate-600"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        <footer className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Close
          </button>
        </footer>
      </section>
    </div>
  );
}

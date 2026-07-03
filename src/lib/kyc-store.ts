// KYC / verification store — localStorage backed mock that mirrors real KYC aggregator flows
// (Signzy / Cashfree / Sandbox / Karza / Digitap style). Documents that have a government
// verification API are auto-verified; anything ambiguous drops into `compliance_reviews`.

export type KycDocType = "pan" | "aadhaar" | "gst" | "dl" | "cin" | "iec" | "passport";
export type KycStatus = "pending" | "verifying" | "verified" | "failed" | "review";

export type KycDocument = {
  id: string;
  applicantId: string;
  type: KycDocType;
  number: string;
  holderName: string;
  status: KycStatus;
  provider: "signzy" | "cashfree" | "sandbox" | "karza" | "digitap" | "manual";
  providerRef?: string;
  verifiedName?: string;
  message?: string;
  createdAt: string;
  verifiedAt?: string;
};

export type KycApplicant = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  entity: "individual" | "agency" | "corporate";
  role: "agent" | "b2b" | "b2c";
  status: "draft" | "submitted" | "auto_approved" | "review" | "rejected" | "approved";
  reviewer?: string;
  createdAt: string;
  decidedAt?: string;
};

export type ComplianceReview = {
  id: string;
  applicantId: string;
  reason: string;
  severity: "low" | "medium" | "high";
  status: "open" | "approved" | "rejected";
  createdAt: string;
  decidedAt?: string;
  note?: string;
};

const K = { apps: "wwtg:kyc:apps", docs: "wwtg:kyc:docs", rev: "wwtg:kyc:reviews" };

function r<T>(k: string, fb: T): T {
  if (typeof window === "undefined") return fb;
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fb; } catch { return fb; }
}
function w(k: string, v: unknown) { if (typeof window !== "undefined") localStorage.setItem(k, JSON.stringify(v)); }
const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;
const now = () => new Date().toISOString();

// Format validators — first line of defence before hitting the provider API.
const RX: Record<KycDocType, RegExp> = {
  pan:      /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  aadhaar:  /^[2-9]{1}[0-9]{11}$/,
  gst:      /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[0-9A-Z]{1}Z[0-9A-Z]$/,
  dl:       /^[A-Z]{2}[0-9]{2}[- ]?[0-9]{4}[0-9A-Z]{7,10}$/,
  cin:      /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/,
  iec:      /^[0-9A-Z]{10}$/,
  passport: /^[A-Z][0-9]{7}$/,
};

export const KYC_DOCS: { type: KycDocType; label: string; note: string; auto: boolean }[] = [
  { type: "pan",      label: "PAN Card",              note: "NSDL / Income-Tax verification API — instant name match.",       auto: true  },
  { type: "aadhaar",  label: "Aadhaar (OTP eKYC)",    note: "UIDAI-authorised eKYC via aggregator — OTP to linked mobile.",   auto: true  },
  { type: "gst",      label: "GSTIN",                 note: "GSTIN lookup returns legal name, status and registered address.", auto: true  },
  { type: "dl",       label: "Driving Licence",       note: "Parivahan / Sarathi DL verification API.",                       auto: true  },
  { type: "cin",      label: "Company Registration (CIN)", note: "MCA21 lookup — legal entity + directors.",                  auto: true  },
  { type: "iec",      label: "Import-Export Code (IEC)",  note: "DGFT IEC verification API.",                                 auto: true  },
  { type: "passport", label: "Passport",              note: "Passport MRZ parse + manual reviewer sign-off.",                 auto: false },
];

function fakeVerify(doc: KycDocument): { ok: boolean; name?: string; msg?: string } {
  if (!RX[doc.type].test(doc.number.replace(/\s+/g, "").toUpperCase())) {
    return { ok: false, msg: `Invalid ${doc.type.toUpperCase()} format.` };
  }
  // Deterministic mock — treat entries ending in "0" as name-mismatch review cases.
  if (doc.number.trim().endsWith("0")) return { ok: false, msg: "Name on record does not match applicant." };
  return { ok: true, name: doc.holderName.toUpperCase() };
}

export const kyc = {
  applicants: () => r<KycApplicant[]>(K.apps, []),
  documents:  () => r<KycDocument[]>(K.docs, []),
  reviews:    () => r<ComplianceReview[]>(K.rev, []),

  createApplicant(input: Omit<KycApplicant, "id" | "createdAt" | "status"> & { status?: KycApplicant["status"] }) {
    const n: KycApplicant = { ...input, id: uid("kyc"), createdAt: now(), status: input.status ?? "draft" };
    w(K.apps, [n, ...kyc.applicants()]);
    return n;
  },
  updateApplicant(id: string, patch: Partial<KycApplicant>) {
    w(K.apps, kyc.applicants().map((a) => a.id === id ? { ...a, ...patch } : a));
  },

  submitDoc(applicantId: string, type: KycDocType, number: string, holderName: string) {
    const spec = KYC_DOCS.find((d) => d.type === type)!;
    const base: KycDocument = {
      id: uid("doc"), applicantId, type, number: number.trim(), holderName: holderName.trim(),
      status: "verifying", provider: spec.auto ? "signzy" : "manual",
      providerRef: `ref_${Math.random().toString(36).slice(2, 10)}`,
      createdAt: now(),
    };
    const list = [base, ...kyc.documents()];
    w(K.docs, list);

    if (!spec.auto) {
      const patched: KycDocument = { ...base, status: "review", message: "Queued for compliance review." };
      w(K.docs, list.map((d) => d.id === base.id ? patched : d));
      kyc.openReview(applicantId, `${spec.label} requires manual review`, "medium");
      return patched;
    }

    const res = fakeVerify(base);
    const patched: KycDocument = res.ok
      ? { ...base, status: "verified", verifiedName: res.name, verifiedAt: now(), message: "Verified with issuer." }
      : { ...base, status: "failed", message: res.msg };
    w(K.docs, kyc.documents().map((d) => d.id === base.id ? patched : d));
    if (!res.ok) kyc.openReview(applicantId, `${spec.label} verification failed: ${res.msg}`, "high");
    return patched;
  },

  openReview(applicantId: string, reason: string, severity: ComplianceReview["severity"]) {
    const n: ComplianceReview = { id: uid("rev"), applicantId, reason, severity, status: "open", createdAt: now() };
    w(K.rev, [n, ...kyc.reviews()]);
    kyc.updateApplicant(applicantId, { status: "review" });
    return n;
  },
  decideReview(id: string, decision: "approved" | "rejected", note?: string) {
    const list = kyc.reviews();
    const target = list.find((x) => x.id === id);
    w(K.rev, list.map((x) => x.id === id ? { ...x, status: decision, decidedAt: now(), note } : x));
    if (target) kyc.updateApplicant(target.applicantId, {
      status: decision === "approved" ? "approved" : "rejected",
      decidedAt: now(),
    });
  },

  submitApplication(applicantId: string) {
    const docs = kyc.documents().filter((d) => d.applicantId === applicantId);
    if (!docs.length) return { status: "review" as const, message: "No documents attached." };
    const anyFailed = docs.some((d) => d.status === "failed" || d.status === "review");
    const allVerified = docs.every((d) => d.status === "verified");
    if (allVerified) {
      kyc.updateApplicant(applicantId, { status: "auto_approved", decidedAt: now() });
      return { status: "auto_approved" as const, message: "All documents verified. Role auto-provisioned." };
    }
    if (anyFailed) {
      kyc.updateApplicant(applicantId, { status: "review" });
      return { status: "review" as const, message: "One or more documents need admin review." };
    }
    kyc.updateApplicant(applicantId, { status: "submitted" });
    return { status: "submitted" as const, message: "Application submitted." };
  },

  docsFor(applicantId: string) { return kyc.documents().filter((d) => d.applicantId === applicantId); },
  reviewsFor(applicantId: string) { return kyc.reviews().filter((r) => r.applicantId === applicantId); },
};
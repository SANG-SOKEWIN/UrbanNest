/** Shared by the browser (inline errors) and the server (authoritative). Pure functions only. */

export const KINDS = ["property", "consultation", "viewing"] as const;
export type EnquiryKind = (typeof KINDS)[number];

export const KIND_LABEL: Record<EnquiryKind, string> = {
  property: "Property enquiry",
  consultation: "Consultation request",
  viewing: "Viewing request",
};

export const TOPICS: Record<"property" | "consultation", string[]> = {
  property: ["General question", "Price and terms", "Availability"],
  consultation: ["Buying", "Renting", "Selling", "Something else"],
};

export const CONTACT_METHODS = [
  { value: "phone", label: "Phone call" },
  { value: "telegram", label: "Telegram" },
  { value: "email", label: "Email" },
] as const;

/** Half-hour viewing slots, 09:00 to 17:00 Cambodia time. */
export const TIME_SLOTS = Array.from({ length: 17 }, (_, i) => {
  const minutes = 9 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${minutes % 60 === 0 ? "00" : "30"}`;
});

export const MAX_DAYS_AHEAD = 180;
export const LIMITS = { name: 120, email: 254, phone: 30, message: 2000 };

export interface Enquiry {
  submissionKey: string;
  kind: EnquiryKind;
  fullName: string;
  /** E.164, for example +85512345678. */
  phone: string;
  email: string | null;
  preferredContact: (typeof CONTACT_METHODS)[number]["value"];
  topic: string | null;
  message: string | null;
  propertyId: string | null;
  date: string | null;
  time: string | null;
}

export type FieldErrors = Partial<Record<"fullName" | "phone" | "email" | "preferredContact" | "topic" | "message" | "date" | "time" | "consent" | "accessCode", string>>;

/** The current date and time in Cambodia, as "YYYY-MM-DD" and "HH:MM". */
export function nowInPhnomPenh(now = new Date()) {
  const text = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Phnom_Penh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).format(now);
  const [date, time] = text.split(" ");
  return { date, time };
}

export function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

/**
 * Accepts Cambodian local numbers (012 345 678) and international numbers starting with +.
 * Checks the format only; it cannot tell whether a number is in service.
 */
export function normalizePhone(input: string): string | null {
  if (!/^\+?[\d\s().-]+$/.test(input)) return null;
  let digits = input.replace(/[\s().-]/g, "");
  if (digits.startsWith("0")) digits = `+855${digits.slice(1)}`;
  if (digits.startsWith("+855")) return /^\+855[1-9]\d{7,8}$/.test(digits) ? digits : null;
  return /^\+[1-9]\d{6,14}$/.test(digits) ? digits : null;
}

const text = (value: unknown) =>
  // Control characters are removed; line breaks and tabs are kept for messages.
  typeof value === "string" ? value.replace(/[^\P{Cc}\n\t]/gu, "").trim() : "";

export function validateEnquiry(raw: unknown, now = new Date()): { ok: true; value: Enquiry } | { ok: false; errors: FieldErrors } {
  const input = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const errors: FieldErrors = {};

  const kind = KINDS.find((k) => k === input.kind);
  const submissionKey = text(input.submissionKey);
  const propertyId = text(input.propertyId) || null;
  const needsProperty = kind !== "consultation";
  // These are set by the interface, not typed by people, so a problem is not a field error.
  if (!kind || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(submissionKey) ||
      needsProperty !== (propertyId !== null) || (propertyId && !/^UN-\d{1,9}$/.test(propertyId))) {
    return { ok: false, errors: { message: "This form could not be read. Please reload the page and try again." } };
  }

  const fullName = text(input.fullName).replace(/\s+/g, " ");
  if (fullName.length < 2) errors.fullName = "Enter your full name.";
  else if (fullName.length > LIMITS.name) errors.fullName = `Use at most ${LIMITS.name} characters.`;

  const phoneInput = text(input.phone);
  const phone = phoneInput.length <= LIMITS.phone ? normalizePhone(phoneInput) : null;
  if (!phoneInput) errors.phone = "Enter a phone number.";
  else if (!phone) errors.phone = "Enter a Cambodian number (012 345 678) or an international one starting with +.";

  const email = text(input.email) || null;
  if (email && (email.length > LIMITS.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) errors.email = "Enter a valid email address, or leave it empty.";

  const preferredContact = CONTACT_METHODS.find((m) => m.value === input.preferredContact)?.value;
  if (!preferredContact) errors.preferredContact = "Choose how we should contact you.";
  else if (preferredContact === "email" && !email) errors.email = "Enter an email address, or choose another contact method.";

  const topic = kind === "viewing" ? null : text(input.topic);
  if (kind !== "viewing" && !TOPICS[kind].includes(topic!)) errors.topic = "Choose an enquiry type.";

  const message = text(input.message) || null;
  if (message && message.length > LIMITS.message) errors.message = `Use at most ${LIMITS.message} characters.`;

  let date: string | null = null;
  let time: string | null = null;
  if (kind === "viewing") {
    const today = nowInPhnomPenh(now);
    date = text(input.date);
    time = text(input.time);
    const realDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && addDays(date, 0) === date;
    if (!realDate) errors.date = "Choose a preferred date.";
    else if (date < today.date) errors.date = "Choose today or a later date.";
    else if (date > addDays(today.date, MAX_DAYS_AHEAD)) errors.date = `Choose a date within ${MAX_DAYS_AHEAD} days.`;
    if (!TIME_SLOTS.includes(time)) errors.time = "Choose a preferred time.";
    else if (date === today.date && time <= today.time) errors.time = "That time has passed in Cambodia. Choose a later one.";
  }

  if (input.consent !== true) errors.consent = "We need your consent to process these details.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { submissionKey, kind, fullName, phone: phone!, email, preferredContact: preferredContact!, topic, message, propertyId, date, time },
  };
}

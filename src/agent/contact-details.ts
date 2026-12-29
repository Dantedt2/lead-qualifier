export const DETAIL_FIELDS = ["firstname", "lastname", "email", "phone"] as const;
export type DetailField = (typeof DETAIL_FIELDS)[number];
export type ContactDetails = Partial<Record<DetailField, string | null>>;

const VALID: Record<DetailField, RegExp> = {
  firstname: /^.{1,60}$/,
  lastname: /^.{1,60}$/,
  email: /^[^\s@/]{1,64}@[^\s@/]+\.[^\s@/]+$/,
  phone: /^\+?(?=(?:\D*\d){7,15}\D*$)[\d\s().-]{7,20}$/,
};

/** Checks what the model sent. Null means the lead did not correct that detail. */
export function parseDetails(input: unknown) {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const valid: [DetailField, string][] = [];
  const invalid: DetailField[] = [];
  for (const field of DETAIL_FIELDS) {
    const value = raw[field];
    if (typeof value !== "string") continue;
    const text = value.replace(/\s+/g, " ").trim();
    if (VALID[field].test(text)) valid.push([field, text]);
    else invalid.push(field);
  }
  return { valid, invalid };
}

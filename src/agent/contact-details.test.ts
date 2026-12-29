import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDetails } from "./contact-details.ts";

test("keeps only the corrected details, and ignores unknown fields", () => {
  const input = { firstname: null, email: " ana@example.com ", phone: "+34 600 000 002", dealstage: "closedwon" };
  assert.deepEqual(parseDetails(input), {
    valid: [["email", "ana@example.com"], ["phone", "+34 600 000 002"]],
    invalid: [],
  });
});

test("reports values that cannot be right instead of saving them", () => {
  assert.deepEqual(parseDetails({ firstname: " ", email: "ana.example.com", phone: "12-34---" }), {
    valid: [],
    invalid: ["firstname", "email", "phone"],
  });
  assert.deepEqual(parseDetails("ana@example.com"), { valid: [], invalid: [] });
});

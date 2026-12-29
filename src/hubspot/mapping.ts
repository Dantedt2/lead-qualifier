// Translates between the agent's data and HubSpot properties.
import type { Message } from "../agent/agent.ts";
import { parseAnswers, type Answers } from "../agent/qualification.ts";

export type Properties = Record<string, string | null | undefined>;

const PAYMENT_TO_SUPPORT = { can_pay: "no", installments_only: "installments_only", needs_support: "yes" } as const;
const CITY_NOT_SHARED = "Not shared";

export function toAnswers(properties: Properties): Answers {
  const payment = Object.entries(PAYMENT_TO_SUPPORT).find(([, value]) => value === properties.needs_economic_support);
  return parseAnswers({
    program: properties.program_of_interest,
    education_level: properties.education_level,
    availability: properties.class_availability,
    payment: payment?.[0],
    city: properties.city,
  });
}

export function toProperties(answers: Answers): Record<string, string> {
  const properties: Record<string, string> = {};
  if (answers.program) properties.program_of_interest = answers.program;
  if (answers.education_level) properties.education_level = answers.education_level;
  if (answers.availability) properties.class_availability = answers.availability;
  if (answers.payment) properties.needs_economic_support = PAYMENT_TO_SUPPORT[answers.payment];
  if (answers.city && answers.city !== CITY_NOT_SHARED) properties.city = answers.city;
  return properties;
}

/** One line per message, so that the team can read it and the chat can be resumed from it. */
export function formatTranscript(messages: Message[]) {
  return messages
    .map(({ role, content }) => `${role === "user" ? "Lead" : "Agent"}: ${content.replace(/\s+/g, " ").trim()}`)
    .join("\n");
}

export function parseTranscript(transcript: string | null | undefined): Message[] {
  return (transcript ?? "").split("\n").flatMap((line): Message[] => {
    const match = /^(Lead|Agent): (.+)$/.exec(line.trim());
    return match ? [{ role: match[1] === "Lead" ? "user" : "assistant", content: match[2] }] : [];
  });
}

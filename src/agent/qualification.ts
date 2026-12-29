// The client's rules. Code decides the verdict; the model only collects the answers.
import { PROGRAMS, type ProgramId } from "./catalogue.ts";

// Lowest to highest: "equal or better" compares positions in this list.
export const EDUCATION_LEVELS = [
  "below_bachiller",
  "bachiller",
  "higher_vocational",
  "university_degree",
  "postgraduate",
] as const;
const MINIMUM_EDUCATION = "bachiller";

export const CHOICES = {
  program: [...(Object.keys(PROGRAMS) as ProgramId[]), "not_offered"],
  education_level: EDUCATION_LEVELS,
  availability: ["morning", "evening", "both", "neither"],
  payment: ["can_pay", "installments_only", "needs_support"],
} as const;

const MAX_CITY_LENGTH = 100;

type ChoiceField = keyof typeof CHOICES;
export type Field = ChoiceField | "city" | "switch_program";
export type Answers = { [K in ChoiceField]?: (typeof CHOICES)[K][number] } & { city?: string };

export type Evaluation =
  | { verdict: "qualified" | "not_qualified"; reasons: string[] }
  | { verdict: null; missing: Field[] };

/** Keeps only valid values. Null means the lead has not answered, so it is dropped. */
export function parseAnswers(input: unknown): Answers {
  if (typeof input !== "object" || input === null) return {};
  const raw = input as Record<string, unknown>;
  const answers: Record<string, string> = {};
  for (const [field, allowed] of Object.entries(CHOICES)) {
    const value = raw[field];
    if (typeof value === "string" && (allowed as readonly string[]).includes(value)) answers[field] = value;
  }
  if (typeof raw.city === "string" && raw.city.trim()) answers.city = raw.city.trim().slice(0, MAX_CITY_LENGTH);
  return answers as Answers;
}

/**
 * Drops a program the lead already has open in another deal, so it can never qualify twice.
 * Also drops "not_offered": a lead with an open process is not someone without interest in our programs.
 */
export function dropOpenPrograms(answers: Answers, openPrograms: ProgramId[]): Answers {
  const { program, ...rest } = answers;
  if (!program || openPrograms.length === 0) return answers;
  return program === "not_offered" || openPrograms.includes(program) ? rest : answers;
}

/** The lead can only pay in instalments and their program does not allow them. */
export function needsSwitch({ program, payment }: Answers) {
  return payment === "installments_only" && !!program && program !== "not_offered" && !PROGRAMS[program].instalments;
}

/** `keepsProgram`: the lead was offered a program that allows instalments and refused to switch. */
export function evaluate(answers: Answers, keepsProgram = false): Evaluation {
  const { program, education_level, availability, payment, city } = answers;
  const offered = program && program !== "not_offered" ? PROGRAMS[program] : undefined;
  const blocked = needsSwitch(answers);

  const failures: string[] = [];
  if (program === "not_offered") failures.push("Not interested in any available program");
  if (education_level && EDUCATION_LEVELS.indexOf(education_level) < EDUCATION_LEVELS.indexOf(MINIMUM_EDUCATION))
    failures.push("Does not have Bachiller or equivalent studies");
  if (availability === "neither") failures.push("Not available in a morning or evening slot");
  if (payment === "needs_support") failures.push("Needs economic support");
  if (offered && blocked && (keepsProgram || failures.length > 0))
    failures.push(`Can only pay in instalments, which ${offered.name} does not allow`);
  if (failures.length > 0) return { verdict: "not_qualified", reasons: failures };

  const missing: Field[] = [];
  if (blocked) missing.push("switch_program");
  if (!program) missing.push("program");
  if (!education_level) missing.push("education_level");
  if (!availability) missing.push("availability");
  if (!payment) missing.push("payment");
  // Not a rule, but the verdict ends the chat, so it has to be asked before.
  if (offered?.inPersonCity && !city) missing.push("city");
  if (missing.length > 0) return { verdict: null, missing };

  return { verdict: "qualified", reasons: ["Meets all the requirements"] };
}

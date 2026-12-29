import { PROGRAMS, type ProgramId } from "../agent/catalogue.ts";
import { evaluate } from "../agent/qualification.ts";
import type { Deal, Lead } from "../hubspot/leads.ts";
import { toAnswers } from "../hubspot/mapping.ts";

/**
 * Programs the lead already has open in deals other than `current`.
 * If two untouched deals share a program, neither blocks the other: one of them has to be able to go on.
 */
export function openProgramsElsewhere(deals: Deal[], current: Deal): ProgramId[] {
  const programs = deals
    .filter((deal) => deal.id !== current.id && (!deal.nextStageId || deal.program !== current.program))
    .map((deal) => deal.program);
  return (Object.keys(PROGRAMS) as ProgramId[]).filter((id) => programs.includes(id));
}

/** A verdict closes the conversation, and so does having every answer already. */
export function hasEnded(lead: Lead) {
  const status = lead.properties.qualification_status;
  if (!status) return false;
  return status !== "in_progress" || evaluate(toAnswers(lead.properties)).verdict !== null;
}

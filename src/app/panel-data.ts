import { PROGRAMS, type ProgramId } from "../agent/catalogue.ts";
import type { Deal, Lead } from "../hubspot/leads.ts";
import { CONTACT_PROPERTIES } from "../hubspot/properties.ts";

export type PanelData = {
  fields: { label: string; value: string }[];
  deal: { program: string; stage: string } | null;
  saved: boolean;
};

const PANEL_FIELDS = [
  "qualification_status",
  "qualification_reason",
  "program_of_interest",
  "education_level",
  "class_availability",
  "needs_economic_support",
];

const priceFormat = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0, useGrouping: "always" });

export function describeProgram(id: string | null) {
  const program = id && id in PROGRAMS ? PROGRAMS[id as ProgramId] : null;
  return program && { name: program.name, price: priceFormat.format(program.priceEur) };
}

/** Takes the lead as stored in HubSpot, so the panel never shows something that was not saved. */
export function toPanel(stored: Lead, deal: Deal | undefined, saved: boolean): PanelData {
  const fields = PANEL_FIELDS.map((name) => {
    const property = CONTACT_PROPERTIES.find((candidate) => candidate.name === name)!;
    const value = stored.properties[name];
    return {
      label: property.label,
      value: property.options?.find((option) => option.value === value)?.label ?? value ?? "",
    };
  });
  fields.push({ label: "City", value: stored.properties.city ?? "" });
  return {
    fields,
    deal: deal ? { program: describeProgram(deal.program)?.name ?? "", stage: `${deal.stage} (${deal.step}/${deal.steps})` } : null,
    saved,
  };
}

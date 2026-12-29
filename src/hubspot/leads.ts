import { hubspot, HubSpotError } from "./client.ts";
import type { Properties } from "./mapping.ts";
import { CONTACT_PROPERTIES } from "./properties.ts";

const CONTACTS = "/crm/objects/2026-09/contacts";
const DEALS = "/crm/objects/2026-09/deals";
const CONTACT_FIELDS = ["firstname", "lastname", "email", "phone", "city", ...CONTACT_PROPERTIES.map((property) => property.name)];
const DEAL_TO_CONTACT = 3;

export type Deal = {
  id: string;
  program: string | null;
  stage: string;
  /** Position among the open stages, starting at 1. */
  step: number;
  steps: number;
  /** Only set in the first stage: the agent never moves a deal the team is already handling. */
  nextStageId: string | null;
};
export type Lead = { id: string; properties: Properties; openDeals: Deal[] };

type Pipeline = {
  id: string;
  stages: { id: string; label: string; displayOrder: number; metadata: { isClosed?: string } }[];
};

/** IDs end up in URLs, so anything that is not a number is rejected. */
export const isId = (value: unknown): value is string => typeof value === "string" && /^\d{1,20}$/.test(value);

async function getPipelines() {
  const { results } = await hubspot<{ results: Pipeline[] }>("GET", "/crm/pipelines/2026-09/deals");
  for (const pipeline of results) pipeline.stages.sort((a, b) => a.displayOrder - b.displayOrder);
  return results;
}

async function getOpenDeals(ids: string[]): Promise<Deal[]> {
  if (ids.length === 0) return [];
  const [deals, pipelines] = await Promise.all([
    hubspot<{ results: { id: string; properties: Properties }[] }>("POST", `${DEALS}/batch/read`, {
      properties: ["dealstage", "pipeline", "program_of_interest"],
      inputs: ids.map((id) => ({ id })),
    }),
    getPipelines(),
  ]);
  return deals.results.flatMap(({ id, properties }): Deal[] => {
    const pipeline = pipelines.find((candidate) => candidate.id === properties.pipeline);
    const open = pipeline?.stages.filter((stage) => stage.metadata.isClosed !== "true") ?? [];
    const index = open.findIndex((stage) => stage.id === properties.dealstage);
    if (index === -1) return [];
    return [
      {
        id,
        program: properties.program_of_interest || null,
        stage: open[index].label,
        step: index + 1,
        steps: open.length,
        nextStageId: index === 0 ? (open[1]?.id ?? null) : null,
      },
    ];
  });
}

export async function getLead(id: string): Promise<Lead | null> {
  try {
    const contact = await hubspot<{
      id: string;
      properties: Properties;
      associations?: { deals?: { results: { id: string }[] } };
    }>("GET", `${CONTACTS}/${id}?properties=${CONTACT_FIELDS.join(",")}&associations=deals`);
    const dealIds = new Set(contact.associations?.deals?.results.map((deal) => deal.id));
    return { id: contact.id, properties: contact.properties, openDeals: await getOpenDeals([...dealIds]) };
  } catch (error) {
    if (error instanceof HubSpotError && error.status === 404) return null;
    throw error;
  }
}

export async function updateContact(id: string, properties: Record<string, string>) {
  await hubspot("PATCH", `${CONTACTS}/${id}`, { properties });
}

export async function updateDeal(id: string, properties: Record<string, string>) {
  await hubspot("PATCH", `${DEALS}/${id}`, { properties });
}

/** HubSpot keeps deleted deals in its recycle bin, from where the team can restore them. */
export async function deleteDeal(id: string) {
  await hubspot("DELETE", `${DEALS}/${id}`);
}

export async function createDeal(contactId: string, name: string) {
  const [pipeline] = await getPipelines();
  const deal = await hubspot<{ id: string }>("POST", DEALS, {
    properties: { dealname: name, pipeline: pipeline.id, dealstage: pipeline.stages[0].id },
    associations: [
      { to: { id: contactId }, types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: DEAL_TO_CONTACT }] },
    ],
  });
  return deal.id;
}

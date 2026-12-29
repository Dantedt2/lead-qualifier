// Creates the missing HubSpot properties and options. Never removes or changes existing ones.
// Shows the plan by default; `npm run setup:hubspot -- --apply` makes the changes.
import { hubspot } from "../src/hubspot/client.ts";
import { CONTACT_PROPERTIES, DEAL_PROPERTIES, type Property } from "../src/hubspot/properties.ts";

type Option = { value: string; label: string; displayOrder?: number; hidden?: boolean };
type Existing = { name: string; type: string; options: Option[] };

const apply = process.argv.includes("--apply");

async function setup(objectType: "contacts" | "deals", groupName: string, properties: Property[]) {
  const path = `/crm/properties/2026-09/${objectType}`;
  const { results } = await hubspot<{ results: Existing[] }>("GET", path);

  for (const property of properties) {
    const options = property.options?.map((option, displayOrder) => ({ ...option, displayOrder, hidden: false })) ?? [];
    const name = `${objectType}.${property.name}`;
    const found = results.find((existing) => existing.name === property.name);

    if (!found) {
      if (apply) await hubspot("POST", path, { ...property, groupName, options });
      console.log(`${apply ? "created  " : "to create"} ${name} ${options.map((option) => option.value).join(", ")}`);
      continue;
    }
    if (found.type !== property.type) {
      console.error(`MISMATCH  ${name} is ${found.type} in HubSpot, expected ${property.type}`);
      process.exitCode = 1;
      continue;
    }
    const missing = options.filter((option) => !found.options.some((existing) => existing.value === option.value));
    if (missing.length === 0) {
      console.log(`exists    ${name}`);
      continue;
    }
    if (apply) await hubspot("PATCH", `${path}/${property.name}`, { options: [...found.options, ...missing] });
    console.log(`${apply ? "added    " : "to add   "} ${name}: ${missing.map((option) => option.value).join(", ")}`);
  }
}

await setup("contacts", "contactinformation", CONTACT_PROPERTIES);
await setup("deals", "dealinformation", DEAL_PROPERTIES);

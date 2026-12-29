// Writes a chat turn to HubSpot. What fails is kept and sent again the next time the lead is saved or loaded.
import { deleteDeal, getLead, updateContact, updateDeal, type Lead } from "./leads.ts";

type Changes = Record<string, string>;
/** Null deletes the deal. */
type DealChanges = Changes | null;
type Unsaved = { contact: Changes; deals: Record<string, DealChanges> };

// shortcut: unsaved changes live in server memory, use a queue if this runs on more than one server
const unsaved = new Map<string, Unsaved>();

/** Returns whether everything was saved. The contact goes first, so a deal never moves without its verdict. */
export async function saveTurn(contactId: string, contact: Changes, deal?: { id: string; changes: DealChanges }) {
  const previous = unsaved.get(contactId);
  const work: Unsaved = {
    contact: { ...previous?.contact, ...contact },
    deals: { ...previous?.deals },
  };
  if (deal) work.deals[deal.id] = deal.changes && { ...work.deals[deal.id], ...deal.changes };
  unsaved.set(contactId, work);

  try {
    if (Object.keys(work.contact).length > 0) {
      await updateContact(contactId, work.contact);
      work.contact = {};
    }
    for (const [id, changes] of Object.entries(work.deals)) {
      await (changes ? updateDeal(id, changes) : deleteDeal(id));
      delete work.deals[id];
    }
    unsaved.delete(contactId);
    return true;
  } catch (error) {
    console.error("HubSpot write failed:", error instanceof Error ? error.message : error);
    return false;
  }
}

/** `stored` is what HubSpot has. `current` adds what could not be saved yet. */
export async function loadLead(contactId: string) {
  const saved = !unsaved.has(contactId) || (await saveTurn(contactId, {}));
  const stored = await getLead(contactId);
  if (!stored) return null;
  const current: Lead = { ...stored, properties: { ...stored.properties, ...unsaved.get(contactId)?.contact } };
  return { stored, current, saved };
}

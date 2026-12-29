"use server";

import OpenAI from "openai";
import { redirect } from "next/navigation";
import { runTurn, type SaveDetail } from "../agent/agent.ts";
import { PROGRAMS } from "../agent/catalogue.ts";
import { greeting } from "../agent/prompt.ts";
import { HubSpotError } from "../hubspot/client.ts";
import { createDeal, isId, updateContact } from "../hubspot/leads.ts";
import { formatTranscript, parseTranscript, toAnswers, toProperties } from "../hubspot/mapping.ts";
import { loadLead, saveTurn } from "../hubspot/save.ts";
import { hasEnded, openProgramsElsewhere } from "./lead-status.ts";
import { toPanel, type PanelData } from "./panel-data.ts";

const MAX_MESSAGE_LENGTH = 1000;
// HubSpot text properties hold 65,536 characters. This also caps what one conversation can cost.
const MAX_TRANSCRIPT_LENGTH = 30_000;
const NOT_AVAILABLE = "Ahora mismo no podemos conectar con nuestro sistema. Inténtalo de nuevo en un momento.";

const EMPTY_CONVERSATION = {
  qualification_status: "",
  qualification_reason: "",
  program_of_interest: "",
  education_level: "",
  class_availability: "",
  needs_economic_support: "",
  conversation_transcript: "",
};

function logError(where: string, error: unknown) {
  console.error(`${where}:`, error instanceof Error ? error.message : error);
}

/** Continues the process of a deal, or starts a new one with its own deal when `dealId` is null or already with the team. */
export async function openProcess(contactId: string, dealId: string | null): Promise<{ error: string }> {
  if (!isId(contactId)) return { error: NOT_AVAILABLE };
  let target: string;
  try {
    const lead = await loadLead(contactId);
    if (!lead) return { error: NOT_AVAILABLE };
    const { properties, openDeals } = lead.current;
    const deal = openDeals.find((candidate) => candidate.id === dealId && candidate.nextStageId);
    if (deal) {
      target = deal.id;
      const ended = hasEnded(lead.current);
      const isCurrent = !properties.qualification_status || (!ended && (properties.program_of_interest || null) === deal.program);
      // The contact holds one conversation, so another deal starts a new one with its program.
      if (!isCurrent)
        await updateContact(contactId, { ...EMPTY_CONVERSATION, program_of_interest: ended ? "" : (deal.program ?? "") });
    } else {
      target = await createDeal(contactId, `Admissions - ${properties.firstname ?? contactId}`);
      await updateContact(contactId, EMPTY_CONVERSATION);
    }
  } catch (error) {
    logError("Process not opened", error);
    return { error: NOT_AVAILABLE };
  }
  redirect(`/?contactId=${contactId}&dealId=${target}`);
}

/** Null when HubSpot cannot be read. Loading also sends again whatever could not be saved. */
export async function refreshPanel(contactId: string, dealId: string): Promise<PanelData | null> {
  if (!isId(contactId)) return null;
  try {
    const lead = await loadLead(contactId);
    return lead && toPanel(lead.stored, lead.stored.openDeals.find((deal) => deal.id === dealId), lead.saved);
  } catch (error) {
    logError("Panel not refreshed", error);
    return null;
  }
}

export async function sendMessage(
  contactId: string,
  dealId: string,
  message: string,
): Promise<{ error: string } | { reply: string; ended: boolean; duplicate: boolean; panel: PanelData | null }> {
  if (!isId(contactId) || !isId(dealId) || typeof message !== "string" || !message.trim() || message.length > MAX_MESSAGE_LENGTH)
    return { error: "No se ha podido enviar el mensaje." };
  try {
    const lead = await loadLead(contactId);
    const deal = lead?.current.openDeals.find((candidate) => candidate.id === dealId);
    if (!lead || !deal?.nextStageId || hasEnded(lead.current))
      return { error: "Esta conversación ya ha terminado. Recarga la página." };

    const { properties } = lead.current;
    const transcript = parseTranscript(properties.conversation_transcript);
    const name = properties.firstname ?? undefined;
    const messages = transcript.length > 0 ? transcript : [{ role: "assistant" as const, content: greeting(name) }];
    if (formatTranscript(messages).length > MAX_TRANSCRIPT_LENGTH)
      return { error: "La conversación es demasiado larga. Nuestro equipo la revisará." };

    const openPrograms = openProgramsElsewhere(lead.current.openDeals, deal);
    const { firstname, lastname, email, phone } = properties;
    const conversation = {
      name,
      messages,
      answers: toAnswers(properties),
      openPrograms,
      details: { firstname, lastname, email, phone },
    };
    // Saved at once, not with the turn: the agent has to know whether HubSpot took it before it answers.
    const saveDetail: SaveDetail = async (field, value) => {
      try {
        await updateContact(contactId, { [field]: value });
        return null;
      } catch (error) {
        logError("Detail not saved", error);
        const rejected = error instanceof HubSpotError && error.status === 400;
        return rejected ? "rejected: not valid, or it cannot be used" : "the system is not available now";
      }
    };
    const turn = await runTurn(new OpenAI(), conversation, message, saveDetail);
    const { verdict } = turn.evaluation;
    const { program } = turn.answers;

    const dealChanges: Record<string, string> = {};
    if (program && program !== "not_offered" && program !== deal.program) {
      dealChanges.program_of_interest = program;
      dealChanges.amount = String(PROGRAMS[program].priceEur);
    } else if (!program && openPrograms.some((id) => id === deal.program)) {
      dealChanges.program_of_interest = "";
      dealChanges.amount = "";
    }
    if (verdict === "qualified") dealChanges.dealstage = deal.nextStageId;

    const reasons = turn.evaluation.verdict ? turn.evaluation.reasons.join("; ") : "";
    let dealUpdate: Parameters<typeof saveTurn>[2];
    // This deal is still in the first stage (checked above), so the one the team is handling is never deleted.
    if (turn.duplicate) dealUpdate = { id: dealId, changes: null };
    else if (Object.keys(dealChanges).length > 0) dealUpdate = { id: dealId, changes: dealChanges };

    await saveTurn(
      contactId,
      {
        // Cleared when the program turned out to be open in another deal.
        program_of_interest: "",
        ...toProperties(turn.answers),
        qualification_status: verdict ?? "in_progress",
        qualification_reason: turn.duplicate ? "Already has an open process for this program" : reasons,
        conversation_transcript: formatTranscript([
          ...messages,
          { role: "user", content: message },
          { role: "assistant", content: turn.reply },
        ]),
      },
      dealUpdate,
    );
    return { reply: turn.reply, ended: verdict !== null, duplicate: turn.duplicate, panel: await refreshPanel(contactId, dealId) };
  } catch (error) {
    logError("Chat turn failed", error);
    return { error: "No se ha podido enviar el mensaje. Inténtalo de nuevo." };
  }
}

import { randomUUID } from "node:crypto";
import { Suspense } from "react";
import { greeting } from "../agent/prompt.ts";
import { isId } from "../hubspot/leads.ts";
import { parseTranscript } from "../hubspot/mapping.ts";
import { loadLead } from "../hubspot/save.ts";
import { Chat } from "./chat.tsx";
import { hasEnded } from "./lead-status.ts";
import { toPanel } from "./panel-data.ts";
import { ProcessPicker } from "./process-picker.tsx";
import styles from "./app.module.css";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Home({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className={styles.card}>Cargando…</p>}>
      <Entry searchParams={searchParams} />
    </Suspense>
  );
}

async function Entry({ searchParams }: Props) {
  const { contactId, dealId } = await searchParams;
  if (!contactId)
    return (
      <main className={styles.card} lang="en">
        <p>Contact ID not provided, we don&apos;t know who you are.</p>
      </main>
    );
  const lead = isId(contactId) ? await loadLead(contactId) : null;
  if (!lead)
    return (
      <main className={styles.card}>
        <h1>Enlace no válido</h1>
        <p>Abre el enlace personal que te hemos enviado para empezar la conversación.</p>
      </main>
    );

  const { current, stored, saved } = lead;
  const { openDeals, properties } = current;
  const ended = hasEnded(current);
  const untouched = openDeals.length === 1 && !properties.qualification_status;
  const deal = untouched ? openDeals[0] : openDeals.find((candidate) => candidate.id === dealId);
  // A deal the team already handles can only be opened to read the conversation that ended there.
  if (!deal || (!deal.nextStageId && !ended)) return <ProcessPicker contactId={current.id} deals={openDeals} />;

  const transcript = parseTranscript(properties.conversation_transcript);
  return (
    <Chat
      // A new key on each load, so that starting again on the same deal clears the previous chat.
      key={randomUUID()}
      contactId={current.id}
      dealId={deal.id}
      initialMessages={
        transcript.length > 0 ? transcript : [{ role: "assistant", content: greeting(properties.firstname ?? undefined) }]
      }
      initiallyEnded={ended}
      initialPanel={toPanel(stored, deal, saved)}
    />
  );
}

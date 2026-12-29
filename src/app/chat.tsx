"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Message } from "../agent/agent.ts";
import { openProcess, refreshPanel, sendMessage } from "./actions.ts";
import type { PanelData } from "./panel-data.ts";
import { Panel } from "./panel.tsx";
import styles from "./app.module.css";

type Props = {
  contactId: string;
  dealId: string;
  initialMessages: Message[];
  initiallyEnded: boolean;
  initialPanel: PanelData;
};

export function Chat({ contactId, dealId, initialMessages, initiallyEnded, initialPanel }: Props) {
  const end = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState(initialMessages);
  const [panel, setPanel] = useState(initialPanel);
  const [panelStale, setPanelStale] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(initiallyEnded);
  const [duplicate, setDuplicate] = useState(false);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  function showPanel(latest: PanelData | null) {
    setPanelStale(!latest);
    if (latest) setPanel(latest);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch {
      setError("No hay conexión. Inténtalo de nuevo.");
    }
    setBusy(false);
  }

  function send(event: FormEvent) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || busy) return;
    setMessages([...messages, { role: "user", content: message }]);
    setDraft("");
    // The server did not keep the message, so it goes back to the input to be sent again.
    const undo = () => {
      setMessages(messages);
      setDraft(message);
    };
    run(async () => {
      const result = await sendMessage(contactId, dealId, message).catch((cause) => {
        undo();
        throw cause;
      });
      if ("error" in result) {
        undo();
        setError(result.error);
        return;
      }
      setMessages((current) => [...current, { role: "assistant", content: result.reply }]);
      setEnded(result.ended);
      setDuplicate(result.duplicate);
      showPanel(result.panel);
    });
  }

  return (
    <div className={styles.layout}>
      <main className={styles.chat}>
        <h1>Admisiones</h1>
        <div className={styles.messages} role="log" aria-live="polite">
          {messages.map((message, index) => (
            <p key={index} className={styles[message.role]}>
              {message.content}
            </p>
          ))}
          {busy && !ended && <p className={styles.assistant}>Escribiendo…</p>}
          <div ref={end} />
        </div>
        {error && <p role="alert">{error}</p>}
        {duplicate ? (
          <p>Esta conversación ha terminado.</p>
        ) : ended ? (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const result = await openProcess(contactId, dealId);
                if (result) setError(result.error);
              })
            }
          >
            Empezar de nuevo
          </button>
        ) : (
          <form className={styles.composer} onSubmit={send}>
            <input
              aria-label="Mensaje"
              placeholder="Escribe un mensaje"
              maxLength={1000}
              value={draft}
              readOnly={busy}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button disabled={busy || !draft.trim()}>Enviar</button>
          </form>
        )}
      </main>
      <Panel
        data={panel}
        stale={panelStale}
        busy={busy}
        onRetry={() => run(async () => showPanel(await refreshPanel(contactId, dealId)))}
      />
    </div>
  );
}

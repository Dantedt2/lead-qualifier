"use client";

import { useState, useTransition } from "react";
import type { Deal } from "../hubspot/leads.ts";
import { openProcess } from "./actions.ts";
import { describeProgram } from "./panel-data.ts";
import styles from "./app.module.css";

export function ProcessPicker({ contactId, deals }: { contactId: string; deals: Deal[] }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function open(dealId: string | null) {
    startTransition(async () => {
      const result = await openProcess(contactId, dealId);
      if (result) setError(result.error);
    });
  }

  return (
    <main className={styles.card}>
      <h1>{deals.length > 0 ? "Tienes un proceso abierto" : "Empieza tu proceso"}</h1>
      {deals.length > 0 && <p>¿Quieres continuar o prefieres empezar otro?</p>}
      <ul>
        {deals.map((deal) => {
          const program = describeProgram(deal.program);
          return (
            <li key={deal.id}>
              <strong>{program ? program.name : "Máster por elegir"}</strong>
              <span>
                {program && `${program.price} · `}Paso {deal.step} de {deal.steps}
              </span>
              {deal.nextStageId ? (
                <button type="button" disabled={pending} onClick={() => open(deal.id)}>
                  Continuar
                </button>
              ) : (
                <span>Nuestro equipo ya lo está llevando.</span>
              )}
            </li>
          );
        })}
      </ul>
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={pending} onClick={() => open(null)}>
        {deals.length > 0 ? "Empezar otro" : "Empezar"}
      </button>
    </main>
  );
}

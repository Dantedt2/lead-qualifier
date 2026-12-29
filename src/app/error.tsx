"use client";

import styles from "./app.module.css";

export default function ErrorPage() {
  return (
    <main className={styles.card}>
      <h1>Ahora mismo no podemos conectar</h1>
      <p>Inténtalo de nuevo en un momento.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Reintentar
      </button>
    </main>
  );
}

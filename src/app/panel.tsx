import type { PanelData } from "./panel-data.ts";
import styles from "./app.module.css";

type Props = { data: PanelData; stale: boolean; busy: boolean; onRetry: () => void };

export function Panel({ data, stale, busy, onRetry }: Props) {
  return (
    <aside className={styles.panel} aria-label="HubSpot record" lang="en">
      <h2>HubSpot</h2>
      {(stale || !data.saved) && (
        <div role="alert">
          <p>{stale ? "HubSpot could not be read. This may be out of date." : "Some changes are not saved in HubSpot yet."}</p>
          <button type="button" disabled={busy} onClick={onRetry}>
            Retry
          </button>
        </div>
      )}
      <h3>Contact</h3>
      <dl>
        {data.fields.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <h3>Deal</h3>
      <dl>
        <div>
          <dt>Stage</dt>
          <dd>{data.deal?.stage ?? "Deleted or no longer open"}</dd>
        </div>
        <div>
          <dt>Program</dt>
          <dd>{data.deal?.program || "—"}</dd>
        </div>
      </dl>
    </aside>
  );
}

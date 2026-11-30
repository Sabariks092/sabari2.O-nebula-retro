"use client";

import { initDatabaseAction, seedAction } from "../actions";
import { useAction } from "@/components/admin/toast";

export default function SetupPanel({ configured, ready, error, hasProfile }: { configured: boolean; ready: boolean; error: string | null; hasProfile: boolean }) {
  const [run, pending] = useAction();
  return (
    <section className="adm-card" style={{ marginBottom: 16 }}>
      <div className="adm-card-h">
        <h2>Set up</h2>
        <p>One-time steps</p>
      </div>
      <div className="adm-card-b adm-stack">
        {!configured && (
          <p className="adm-note bad">
            <b>DATABASE_URI is not set.</b> Add your Neon connection string to <code>.env</code> and restart the server.
          </p>
        )}
        {configured && error && (
          <p className="adm-note bad">
            <b>Can&apos;t reach the database:</b> {error}
          </p>
        )}
        {configured && !ready && (
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <div>
              <b>1. Create the tables</b>
              <p className="adm-muted">Profile, works, experience, skills, education and enquiries.</p>
            </div>
            <button className="adm-btn primary" disabled={pending} onClick={() => run(() => initDatabaseAction())}>
              {pending ? "Working…" : "Initialise database"}
            </button>
          </div>
        )}
        {configured && !hasProfile && (
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <div>
              <b>{ready ? "Import your current content" : "2. Import your current content"}</b>
              <p className="adm-muted">
                Copies everything from <code>content/*.ts</code> into the database so you can edit it here.
                Until then the site keeps showing those files.
              </p>
            </div>
            <button className="adm-btn primary" disabled={pending} onClick={() => run(() => seedAction("empty"))}>
              {pending ? "Importing…" : "Import content"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

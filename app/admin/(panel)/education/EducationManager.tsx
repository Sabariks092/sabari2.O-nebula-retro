"use client";

import { useState } from "react";
import { deleteEducationAction, reorderAction, saveEducationAction, setPublishedAction } from "../../actions";
import { Area, Month, Switch, Text } from "@/components/admin/fields";
import { useAction } from "@/components/admin/toast";
import type { Education } from "@/lib/types";
import { fmtPeriod } from "@/lib/view";

type Draft = Omit<Education, "id" | "sortOrder"> & { id: string | null };
const blank: Draft = {
  id: null, title: "", institution: "", location: null, startDate: null, endDate: null, current: false,
  score: null, description: "", featured: false, published: true,
};

export default function EducationManager({ items }: { items: Education[] }) {
  const [run, pending] = useAction();
  const [editing, setEditing] = useState<Draft | null>(null);
  const move = (i: number, d: number) => {
    const ids = items.map((x) => x.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => reorderAction("education", ids), { success: false });
  };

  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Education</h1>
          <p><b>Highlighted</b> entries get the large card; the rest are listed beside it.</p>
        </div>
        <button className="adm-btn primary" onClick={() => setEditing(blank)}>+ New education</button>
      </header>

      <section className="adm-card adm-table-wrap">
        {items.length ? (
          <table className="adm-table">
            <thead>
              <tr>
                <th className="narrow">Order</th>
                <th>Course / degree</th>
                <th>Period</th>
                <th>Score</th>
                <th className="narrow">Visible</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((e, i) => (
                <tr key={e.id}>
                  <td className="narrow">
                    <button className="adm-btn ghost icon sm" aria-label="Move up" disabled={pending || i === 0} onClick={() => move(i, -1)}>↑</button>
                    <button className="adm-btn ghost icon sm" aria-label="Move down" disabled={pending || i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
                  </td>
                  <td>
                    <div className="t-title">
                      {e.title} {e.featured && <span className="adm-badge accent" style={{ marginLeft: 6 }}>highlighted</span>}
                    </div>
                    <div className="t-sub">{e.institution}{e.location ? `, ${e.location}` : ""}</div>
                  </td>
                  <td className="t-sub">{fmtPeriod(e.startDate, e.endDate, e.current, true) || "—"}</td>
                  <td className="t-sub">{e.score || "—"}</td>
                  <td className="narrow">
                    <label className="adm-switch">
                      <input type="checkbox" checked={e.published} disabled={pending}
                        onChange={(ev) => run(() => setPublishedAction("education", e.id, ev.target.checked), { success: false })} />
                      <i />
                    </label>
                  </td>
                  <td className="t-actions">
                    <button className="adm-btn sm" onClick={() => setEditing({ ...e })}>Edit</button>
                    <button className="adm-btn sm ghost danger" disabled={pending}
                      onClick={() => run(() => deleteEducationAction(e.id), { confirm: `Delete “${e.title}”?` })}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="adm-empty"><b>No education yet</b>Add your degree, diploma, certifications or schooling.</p>
        )}
      </section>

      {editing && <EducationModal initial={editing} onClose={() => setEditing(null)} run={run} pending={pending} />}
    </>
  );
}

function EducationModal({ initial, onClose, run, pending }: { initial: Draft; onClose: () => void; run: ReturnType<typeof useAction>[0]; pending: boolean }) {
  const [e, setE] = useState(initial);
  const [fields, setFields] = useState<Record<string, string>>({});
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setE((x) => ({ ...x, [k]: v }));
  return (
    <div className="adm-modal" onMouseDown={(ev) => ev.target === ev.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label="Education">
      <form
        onSubmit={async (ev) => {
          ev.preventDefault();
          const r = await run(() => saveEducationAction(e));
          if (r?.ok) onClose();
          else if (r) setFields(r.fields ?? { _: r.error });
        }}
      >
        <div className="adm-card-h">
          <h2>{e.id ? "Edit education" : "New education"}</h2>
          <button type="button" className="adm-btn ghost icon sm" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <div className="adm-card-b adm-grid c2">
          <Text className="full" label="Course / degree" required value={e.title} onChange={(v) => set("title", v)} error={fields.title} />
          <Text label="Institution" required value={e.institution} onChange={(v) => set("institution", v)} error={fields.institution} />
          <Text label="Location" value={e.location} onChange={(v) => set("location", v || null)} />
          <Month label="Start" value={e.startDate} onChange={(v) => set("startDate", v)} />
          <Month label="End" value={e.current ? null : e.endDate} disabled={e.current} onChange={(v) => set("endDate", v)} />
          <Text label="Score / grade" placeholder="CGPA 8.2 · 86%" value={e.score} onChange={(v) => set("score", v || null)} />
          <div className="adm-stack" style={{ gap: 10, alignSelf: "end" }}>
            <Switch label="Currently studying" checked={e.current} onChange={(v) => set("current", v)} />
          </div>
          <Area className="full" label="Description" rows={3} maxLength={2000} value={e.description} onChange={(v) => set("description", v)} />
          <Switch label="Highlight (large card)" checked={e.featured} onChange={(v) => set("featured", v)} />
          <Switch label="Published" checked={e.published} onChange={(v) => set("published", v)} />
        </div>
        <div className="adm-pager" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="adm-btn ghost" onClick={onClose}>Cancel</button>
          <button className="adm-btn primary" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}

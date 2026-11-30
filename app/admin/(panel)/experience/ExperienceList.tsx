"use client";

import Link from "next/link";
import { deleteExperienceAction, reorderAction, setPublishedAction } from "../../actions";
import { useAction } from "@/components/admin/toast";
import { cl } from "@/components/admin/upload";
import type { Experience } from "@/lib/types";
import { fmtPeriod } from "@/lib/view";

export default function ExperienceList({ items }: { items: Experience[] }) {
  const [run, pending] = useAction();
  const move = (i: number, d: number) => {
    const ids = items.map((x) => x.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => reorderAction("experiences", ids), { success: false });
  };
  if (!items.length)
    return (
      <section className="adm-card">
        <p className="adm-empty">
          <b>No experience yet</b>
          <Link className="adm-btn sm" href="/admin/experience/new" style={{ marginTop: 10 }}>+ New experience</Link>
        </p>
      </section>
    );
  return (
    <section className="adm-card adm-table-wrap">
      <table className="adm-table">
        <thead>
          <tr>
            <th className="narrow">Order</th>
            <th>Role</th>
            <th>Period</th>
            <th>Type</th>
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
                <Link href={`/admin/experience/${e.id}`} className="adm-row" style={{ flexWrap: "nowrap" }}>
                  {e.logo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cl(e.logo.url, "c_fill,w_72,h_72,q_auto,f_auto")} alt="" width={36} height={36} style={{ borderRadius: 8, flex: "none" }} />
                  )}
                  <span>
                    <span className="t-title" style={{ display: "block" }}>
                      {e.role} {e.current && <span className="adm-badge ok" style={{ marginLeft: 6 }}>current</span>}
                    </span>
                    <span className="t-sub">{e.company}{e.location ? ` · ${e.location}` : ""}</span>
                  </span>
                </Link>
              </td>
              <td className="t-sub">{fmtPeriod(e.startDate, e.endDate, e.current, true) || "—"}</td>
              <td className="t-sub">{[e.employmentType, e.workMode].filter(Boolean).join(" · ") || "—"}</td>
              <td className="narrow">
                <label className="adm-switch">
                  <input type="checkbox" checked={e.published} disabled={pending}
                    onChange={(ev) => run(() => setPublishedAction("experiences", e.id, ev.target.checked), { success: ev.target.checked ? "Published" : "Hidden from the site" })} />
                  <i />
                </label>
              </td>
              <td className="t-actions">
                <Link className="adm-btn sm" href={`/admin/experience/${e.id}`}>Edit</Link>
                <button className="adm-btn sm ghost danger" disabled={pending}
                  onClick={() => run(() => deleteExperienceAction(e.id), { confirm: `Delete “${e.role} at ${e.company}”?` })}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

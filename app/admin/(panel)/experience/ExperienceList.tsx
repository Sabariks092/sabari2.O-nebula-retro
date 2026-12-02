"use client";

import Link from "next/link";
import { deleteExperienceAction, reorderAction, setPublishedAction } from "../../actions";
import { useSortable } from "@/components/admin/sortable";
import { useAction } from "@/components/admin/toast";
import { cl } from "@/components/admin/upload";
import type { Experience } from "@/lib/types";
import { fmtPeriod } from "@/lib/view";

export default function ExperienceList({ items }: { items: Experience[] }) {
  const [run, pending] = useAction();
  const sorter = useSortable(items, {
    id: (x) => x.id,
    disabled: pending,
    onCommit: async (next) => {
      const r = await run(() => reorderAction("experiences", next.map((x) => x.id)), { success: false });
      if (!r?.ok) sorter.reset();
    },
  });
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
            <th className="narrow" />
            <th>Role</th>
            <th>Period</th>
            <th>Type</th>
            <th className="narrow">Visible</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {sorter.list.map((e) => (
            <tr key={e.id} {...sorter.rowProps(e)}>
              <td className="narrow">
                <button {...sorter.handleProps(e)} />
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

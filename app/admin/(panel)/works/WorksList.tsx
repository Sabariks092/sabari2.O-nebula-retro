"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { deleteWorkAction, duplicateWorkAction, reorderAction, setPublishedAction } from "../../actions";
import { useAction } from "@/components/admin/toast";
import { cl } from "@/components/admin/upload";
import { WORK_KINDS, type Work } from "@/lib/types";

export default function WorksList({ works }: { works: Work[] }) {
  const [placement, setPlacement] = useState<"featured" | "archive">("featured");
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const [run, pending] = useAction();

  const inTab = works.filter((w) => w.placement === placement);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inTab.filter(
      (w) =>
        (!kind || w.kind === kind) &&
        (!q || [w.title, w.category, w.company, w.summary, ...w.skills].some((x) => x?.toLowerCase().includes(q))),
    );
  }, [inTab, kind, search]);
  const canReorder = !kind && !search.trim();

  const move = (i: number, d: number) => {
    const ids = inTab.map((w) => w.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => reorderAction("works", ids), { success: false });
  };

  return (
    <section className="adm-card">
      <div className="adm-tabs" style={{ margin: 0, padding: "0 10px" }} role="tablist">
        {(["featured", "archive"] as const).map((p) => (
          <button key={p} type="button" role="tab" aria-selected={placement === p} onClick={() => setPlacement(p)} style={{ textTransform: "capitalize" }}>
            {p}
            <span className="count">{works.filter((w) => w.placement === p).length}</span>
          </button>
        ))}
      </div>
      <div className="adm-toolbar">
        <input className="adm-input" placeholder="Search title, company, skill…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="adm-input" style={{ maxWidth: 180 }} value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">All types</option>
          {WORK_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
        <span className="grow" />
        {!canReorder && <span className="adm-muted" style={{ fontSize: 12 }}>Clear filters to reorder</span>}
      </div>

      {filtered.length ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th className="narrow">Order</th>
                <th className="narrow" />
                <th>Work</th>
                <th>Type</th>
                <th>Skills</th>
                <th className="narrow">Visible</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((w) => {
                const i = inTab.indexOf(w);
                const img = w.cover?.url || w.screenshots[0]?.url;
                return (
                  <tr key={w.id}>
                    <td className="narrow">
                      <button className="adm-btn ghost icon sm" aria-label="Move up" disabled={!canReorder || pending || i === 0} onClick={() => move(i, -1)}>↑</button>
                      <button className="adm-btn ghost icon sm" aria-label="Move down" disabled={!canReorder || pending || i === inTab.length - 1} onClick={() => move(i, 1)}>↓</button>
                    </td>
                    <td className="narrow">
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="adm-thumb" src={cl(img, "c_fill,w_128,h_80,q_auto,f_auto")} alt="" />
                      ) : (
                        <span className="adm-swatch" style={{ background: `linear-gradient(135deg, ${w.accent}, #12141a)` }} />
                      )}
                    </td>
                    <td>
                      <Link href={`/admin/works/${w.id}`}>
                        <div className="t-title">{w.title}</div>
                        <div className="t-sub">
                          {w.category || "No category"}
                          {w.status ? ` · ${w.status}` : ""}
                          {w.screenshots.length ? ` · ${w.screenshots.length} screenshot${w.screenshots.length > 1 ? "s" : ""}` : ""}
                        </div>
                      </Link>
                    </td>
                    <td>
                      <span className={`adm-badge ${w.kind === "professional" ? "accent" : ""}`}>{w.kind.replace("-", " ")}</span>
                      {w.company && <div className="t-sub" style={{ marginTop: 3 }}>{w.company}</div>}
                    </td>
                    <td className="t-sub"><span className="adm-clip" style={{ maxWidth: 220 }}>{w.skills.join(", ") || "—"}</span></td>
                    <td className="narrow">
                      <label className="adm-switch" title={w.published ? "Published" : "Hidden"}>
                        <input type="checkbox" checked={w.published} disabled={pending}
                          onChange={(e) => run(() => setPublishedAction("works", w.id, e.target.checked), { success: e.target.checked ? "Published" : "Hidden from the site" })} />
                        <i />
                      </label>
                    </td>
                    <td className="t-actions">
                      <Link className="adm-btn sm" href={`/admin/works/${w.id}`}>Edit</Link>
                      <button className="adm-btn sm ghost" disabled={pending} onClick={() => run(() => duplicateWorkAction(w.id))}>Duplicate</button>
                      <button className="adm-btn sm ghost danger" disabled={pending}
                        onClick={() => run(() => deleteWorkAction(w.id), { confirm: `Delete “${w.title}”? Its screenshots are removed from Cloudinary too.` })}>
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="adm-empty">
          <b>{inTab.length ? "Nothing matches the filters" : `No ${placement} works yet`}</b>
          {!inTab.length && <Link className="adm-btn sm" href="/admin/works/new" style={{ marginTop: 10 }}>+ New work</Link>}
        </p>
      )}
    </section>
  );
}

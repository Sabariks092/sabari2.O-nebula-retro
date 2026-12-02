"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { deleteWorkAction, duplicateWorkAction, moveWorkAction, reorderAction, setPublishedAction } from "../../actions";
import { useSortable } from "@/components/admin/sortable";
import { useAction } from "@/components/admin/toast";
import { cl } from "@/components/admin/upload";
import { WORK_KINDS, type Work } from "@/lib/types";

const OTHER = "Other work";
const catOf = (w: Work) => w.category || "";

/** Archive works grouped by category (in order of first appearance), flattened back into one list. */
function byCategory(list: Work[]) {
  const groups = new Map<string, Work[]>();
  for (const w of list) {
    if (!groups.has(catOf(w))) groups.set(catOf(w), []);
    groups.get(catOf(w))!.push(w);
  }
  return [...groups.entries()];
}

export default function WorksList({ works }: { works: Work[] }) {
  const [placement, setPlacement] = useState<"featured" | "archive">("featured");
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const [run, pending] = useAction();
  const grouped = placement === "archive";

  const inTab = useMemo(() => {
    const l = works.filter((w) => w.placement === placement);
    return grouped ? byCategory(l).flatMap(([, ws]) => ws) : l;
  }, [works, placement, grouped]);
  const categories = useMemo(() => [...new Set(works.map((w) => w.category).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [works]);
  const canReorder = !kind && !search.trim();

  const sorter = useSortable(inTab, {
    id: (w) => w.id,
    group: grouped ? catOf : undefined,
    setGroup: grouped ? (w, category) => ({ ...w, category }) : undefined,
    disabled: pending || !canReorder,
    onCommit: async (next, moved, before) => {
      const ids = (grouped ? byCategory(next).flatMap(([, ws]) => ws) : next).map((w) => w.id);
      const r =
        moved.category !== before.category
          ? await run(() => moveWorkAction(moved.id, { category: moved.category }, ids), { success: `Moved “${moved.title}” to ${moved.category || OTHER}` })
          : await run(() => reorderAction("works", ids), { success: false });
      if (!r?.ok) sorter.reset();
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sorter.list.filter(
      (w) =>
        (!kind || w.kind === kind) &&
        (!q || [w.title, w.category, w.company, w.summary, ...w.skills].some((x) => x?.toLowerCase().includes(q))),
    );
  }, [sorter.list, kind, search]);

  const moveTo = (w: Work, choice: string) => {
    if (choice === "new") {
      const name = window.prompt(`New category for “${w.title}”`, "")?.trim();
      if (!name) return;
      choice = `c:${name}`;
    }
    if (choice.startsWith("p:")) {
      const p = choice.slice(2) as Work["placement"];
      run(() => moveWorkAction(w.id, { placement: p }), { success: `Moved “${w.title}” to ${p === "featured" ? "Featured" : "Archive"}` });
    } else if (choice.startsWith("c:")) {
      const c = choice.slice(2);
      run(() => moveWorkAction(w.id, { category: c }), { success: `Moved “${w.title}” to ${c}` });
    }
  };

  const row = (w: Work) => {
    const img = w.cover?.url || w.screenshots[0]?.url;
    return (
      <tr key={w.id} {...sorter.rowProps(w)}>
        <td className="narrow"><button {...sorter.handleProps(w)} disabled={!canReorder || pending} /></td>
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
              {w.screenshots.length ? ` · ${w.screenshots.length} image${w.screenshots.length > 1 ? "s" : ""}` : ""}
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
          <select className="adm-input adm-move" value="" disabled={pending} aria-label={`Move “${w.title}”`}
            onChange={(e) => moveTo(w, e.target.value)}>
            <option value="">Move to…</option>
            <optgroup label="Placement">
              <option value="p:featured" disabled={w.placement === "featured"}>Featured ring</option>
              <option value="p:archive" disabled={w.placement === "archive"}>Archive list</option>
            </optgroup>
            <optgroup label="Category">
              {categories.map((c) => (
                <option key={c} value={`c:${c}`} disabled={c === w.category}>{c}</option>
              ))}
              <option value="new">+ New category…</option>
            </optgroup>
          </select>
          <Link className="adm-btn sm" href={`/admin/works/${w.id}`}>Edit</Link>
          <button className="adm-btn sm ghost" disabled={pending} onClick={() => run(() => duplicateWorkAction(w.id))}>Duplicate</button>
          <button className="adm-btn sm ghost danger" disabled={pending}
            onClick={() => run(() => deleteWorkAction(w.id), { confirm: `Delete “${w.title}”? Its images are removed from Cloudinary too.` })}>
            Delete
          </button>
        </td>
      </tr>
    );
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
        <span className="adm-muted" style={{ fontSize: 12 }}>
          {!canReorder ? "Clear filters to drag and reorder" : grouped ? "Drag ⋮⋮ to reorder, or into another category to move it" : "Drag ⋮⋮ to reorder"}
        </span>
      </div>

      {filtered.length ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th className="narrow" />
                <th className="narrow" />
                <th>Work</th>
                <th>Type</th>
                <th>Skills</th>
                <th className="narrow">Visible</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {grouped && canReorder
                ? byCategory(filtered).map(([cat, ws]) => (
                    <Fragment key={cat || OTHER}>
                      <tr className="adm-group-row" {...sorter.zoneProps(cat)}>
                        <td colSpan={7}>
                          <b>{cat || OTHER}</b> · {ws.length}
                        </td>
                      </tr>
                      {ws.map(row)}
                    </Fragment>
                  ))
                : filtered.map(row)}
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

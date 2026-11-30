"use client";

import { useState } from "react";
import {
  deleteCategoryAction,
  deleteSkillAction,
  reorderAction,
  saveCategoryAction,
  saveSkillAction,
  setPublishedAction,
} from "../../actions";
import { Select, Switch, Text } from "@/components/admin/fields";
import { ImageInput, cl, markSaved } from "@/components/admin/upload";
import { useAction } from "@/components/admin/toast";
import type { Skill, SkillCategory } from "@/lib/types";

const LEVELS = ["", "1", "2", "3", "4", "5"] as const;
const LEVEL_NAMES: Record<string, string> = { "": "—", "1": "1 · Beginner", "2": "2 · Familiar", "3": "3 · Comfortable", "4": "4 · Advanced", "5": "5 · Expert" };

export default function SkillsManager({ categories, skills }: { categories: SkillCategory[]; skills: Skill[] }) {
  const [run, pending] = useAction();
  const [newCat, setNewCat] = useState("");
  const [editing, setEditing] = useState<Skill | null>(null);

  const swap = (ids: string[], i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= ids.length) return null;
    const b = [...ids];
    [b[i], b[j]] = [b[j], b[i]];
    return b;
  };

  return (
    <div className="adm-stack">
      {categories.map((c, ci) => (
        <Category
          key={c.id}
          cat={c}
          skills={skills.filter((s) => s.categoryId === c.id)}
          first={ci === 0}
          last={ci === categories.length - 1}
          pending={pending}
          onMove={(d) => {
            const ids = swap(categories.map((x) => x.id), ci, d);
            if (ids) run(() => reorderAction("skill_categories", ids), { success: false });
          }}
          run={run}
          onEdit={setEditing}
          swap={swap}
        />
      ))}

      <form
        className="adm-card adm-card-b adm-row"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!newCat.trim()) return;
          const r = await run(() => saveCategoryAction({ name: newCat }));
          if (r?.ok) setNewCat("");
        }}
      >
        <input className="adm-input" style={{ maxWidth: 320 }} placeholder="New category, e.g. Cloud & DevOps" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
        <button className="adm-btn primary" disabled={pending || !newCat.trim()}>+ Add category</button>
      </form>

      {editing && <SkillModal skill={editing} categories={categories} onClose={() => setEditing(null)} run={run} pending={pending} />}
    </div>
  );
}

type Run = ReturnType<typeof useAction>[0];

function Category({
  cat, skills, first, last, pending, onMove, run, onEdit, swap,
}: {
  cat: SkillCategory; skills: Skill[]; first: boolean; last: boolean; pending: boolean; onMove: (d: number) => void;
  run: Run; onEdit: (s: Skill) => void; swap: (ids: string[], i: number, d: number) => string[] | null;
}) {
  const [name, setName] = useState(cat.name);
  const [draft, setDraft] = useState("");

  const addSkills = async () => {
    const names = draft.split(",").map((s) => s.trim()).filter(Boolean);
    for (const n of names) {
      if (skills.some((s) => s.name.toLowerCase() === n.toLowerCase())) continue;
      const r = await run(() => saveSkillAction({ categoryId: cat.id, name: n, inMarquee: false, inRing: false, published: true }), { success: false });
      if (!r?.ok) return;
    }
    setDraft("");
  };

  return (
    <section className="adm-card">
      <div className="adm-card-h">
        <div className="adm-row" style={{ flex: 1, flexWrap: "nowrap" }}>
          <input className="adm-input" style={{ maxWidth: 280, fontWeight: 600 }} value={name} onChange={(e) => setName(e.target.value)}
            onBlur={() => name.trim() && name !== cat.name && run(() => saveCategoryAction({ id: cat.id, name }), { success: "Category renamed" })}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), (e.target as HTMLInputElement).blur())} aria-label="Category name" />
          <span className="adm-muted" style={{ fontSize: 12 }}>{skills.length} skill{skills.length === 1 ? "" : "s"}</span>
        </div>
        <div className="adm-actions">
          <button className="adm-btn ghost icon sm" aria-label="Move category up" disabled={pending || first} onClick={() => onMove(-1)}>↑</button>
          <button className="adm-btn ghost icon sm" aria-label="Move category down" disabled={pending || last} onClick={() => onMove(1)}>↓</button>
          <button className="adm-btn ghost sm danger" disabled={pending}
            onClick={() => run(() => deleteCategoryAction(cat.id), { confirm: `Delete “${cat.name}” and its ${skills.length} skills?` })}>Delete</button>
        </div>
      </div>

      {skills.length > 0 && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th className="narrow">Order</th>
                <th>Skill</th>
                <th>Level</th>
                <th>Years</th>
                <th className="narrow">Band</th>
                <th className="narrow">Ring</th>
                <th className="narrow">Visible</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {skills.map((s, i) => (
                <tr key={s.id}>
                  <td className="narrow">
                    <button className="adm-btn ghost icon sm" aria-label="Move up" disabled={pending || i === 0}
                      onClick={() => { const ids = swap(skills.map((x) => x.id), i, -1); if (ids) run(() => reorderAction("skills", ids), { success: false }); }}>↑</button>
                    <button className="adm-btn ghost icon sm" aria-label="Move down" disabled={pending || i === skills.length - 1}
                      onClick={() => { const ids = swap(skills.map((x) => x.id), i, 1); if (ids) run(() => reorderAction("skills", ids), { success: false }); }}>↓</button>
                  </td>
                  <td>
                    <span className="adm-row" style={{ gap: 8, flexWrap: "nowrap" }}>
                      {s.icon && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cl(s.icon.url, "c_fit,w_48,h_48,q_auto,f_auto")} alt="" width={20} height={20} />
                      )}
                      <span className="t-title">{s.name}</span>
                    </span>
                  </td>
                  <td className="t-sub">{s.level ? LEVEL_NAMES[String(s.level)] : "—"}</td>
                  <td className="t-sub">{s.years ?? "—"}</td>
                  <td className="narrow"><input type="checkbox" className="adm-check" checked={s.inMarquee} disabled={pending} aria-label="Show in band"
                    onChange={(e) => run(() => saveSkillAction({ ...s, inMarquee: e.target.checked }), { success: false })} /></td>
                  <td className="narrow"><input type="checkbox" className="adm-check" checked={s.inRing} disabled={pending} aria-label="Show on ring"
                    onChange={(e) => run(() => saveSkillAction({ ...s, inRing: e.target.checked }), { success: false })} /></td>
                  <td className="narrow">
                    <label className="adm-switch">
                      <input type="checkbox" checked={s.published} disabled={pending}
                        onChange={(e) => run(() => setPublishedAction("skills", s.id, e.target.checked), { success: false })} />
                      <i />
                    </label>
                  </td>
                  <td className="t-actions">
                    <button className="adm-btn sm" onClick={() => onEdit(s)}>Edit</button>
                    <button className="adm-btn sm ghost danger" disabled={pending}
                      onClick={() => run(() => deleteSkillAction(s.id), { confirm: `Delete “${s.name}”?` })}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form className="adm-toolbar" style={{ borderBottom: 0, borderTop: skills.length ? "1px solid var(--line)" : 0 }}
        onSubmit={(e) => { e.preventDefault(); addSkills(); }}>
        <input className="adm-input" placeholder="Add skills (comma separated)" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className="adm-btn sm" disabled={pending || !draft.trim()}>+ Add</button>
      </form>
    </section>
  );
}

function SkillModal({ skill, categories, onClose, run, pending }: { skill: Skill; categories: SkillCategory[]; onClose: () => void; run: Run; pending: boolean }) {
  const [s, setS] = useState(skill);
  const set = <K extends keyof Skill>(k: K, v: Skill[K]) => setS((x) => ({ ...x, [k]: v }));
  return (
    <div className="adm-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label="Edit skill">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await run(() => saveSkillAction(s));
          if (r?.ok) {
            markSaved([s.icon]);
            onClose();
          }
        }}
      >
        <div className="adm-card-h">
          <h2>Edit skill</h2>
          <button type="button" className="adm-btn ghost icon sm" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <div className="adm-card-b adm-grid c2">
          <Text label="Name" required value={s.name} onChange={(v) => set("name", v)} />
          <Select label="Category" value={s.categoryId} onChange={(v) => set("categoryId", v)} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
          <Select label="Proficiency" value={s.level ? String(s.level) : ""} onChange={(v) => set("level", v ? Number(v) : null)}
            options={LEVELS.map((l) => ({ value: l, label: LEVEL_NAMES[l] }))} />
          <Text label="Years of experience" type="number" value={s.years == null ? "" : String(s.years)}
            onChange={(v) => set("years", v === "" ? null : Math.max(0, Number(v)))} />
          <div className="adm-stack" style={{ gap: 10 }}>
            <Switch label="Show in the scrolling band" checked={s.inMarquee} onChange={(v) => set("inMarquee", v)} />
            <Switch label="Show on the planet word ring" checked={s.inRing} onChange={(v) => set("inRing", v)} />
            <Switch label="Published" checked={s.published} onChange={(v) => set("published", v)} />
          </div>
          <ImageInput kind="skills" label="Icon / logo" hint="Optional, square SVG or PNG" square value={s.icon} onChange={(a) => set("icon", a)} />
        </div>
        <div className="adm-pager" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="adm-btn ghost" onClick={onClose}>Cancel</button>
          <button className="adm-btn primary" disabled={pending}>{pending ? "Saving…" : "Save skill"}</button>
        </div>
      </form>
    </div>
  );
}

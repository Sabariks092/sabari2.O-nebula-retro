"use client";

import { useState } from "react";
import {
  deleteCategoryAction,
  deleteSkillAction,
  moveSkillAction,
  reorderAction,
  saveCategoryAction,
  saveSkillAction,
  setPublishedAction,
} from "../../actions";
import { Field, Select, Switch, Text } from "@/components/admin/fields";
import { mergeDrag, useSortable } from "@/components/admin/sortable";
import { ImageInput, cl, markSaved } from "@/components/admin/upload";
import { useAction } from "@/components/admin/toast";
import { skillIcons } from "@/content/skills";
import type { Skill, SkillCategory } from "@/lib/types";

const LEVELS = ["", "1", "2", "3", "4", "5"] as const;
const LEVEL_NAMES: Record<string, string> = { "": "—", "1": "1 · Beginner", "2": "2 · Familiar", "3": "3 · Comfortable", "4": "4 · Advanced", "5": "5 · Expert" };

/** Icons shipped in /public/skills, offered as one-click choices in the skill editor. */
const BUILTIN_ICONS = [...new Set(Object.values(skillIcons))].map((url) => ({
  url,
  label: url.split("/").pop()!.replace(/\.svg$/, ""),
}));

type Run = ReturnType<typeof useAction>[0];

export default function SkillsManager({ categories, skills }: { categories: SkillCategory[]; skills: Skill[] }) {
  const [run, pending] = useAction();
  const [newCat, setNewCat] = useState("");
  const [editing, setEditing] = useState<Skill | null>(null);
  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? "category";

  const cats = useSortable(categories, {
    id: (c) => c.id,
    disabled: pending,
    onCommit: async (next) => {
      const r = await run(() => reorderAction("skill_categories", next.map((c) => c.id)), { success: false });
      if (!r?.ok) cats.reset();
    },
  });

  // one list for every skill, so a skill can be dragged from one category into another
  const sk = useSortable(skills, {
    id: (s) => s.id,
    group: (s) => s.categoryId,
    setGroup: (s, categoryId) => ({ ...s, categoryId }),
    disabled: pending,
    onCommit: async (next, moved, before) => {
      const ids = next.filter((s) => s.categoryId === moved.categoryId).map((s) => s.id);
      const r =
        moved.categoryId !== before.categoryId
          ? await run(() => moveSkillAction(moved.id, moved.categoryId, ids), { success: `Moved “${moved.name}” to ${catName(moved.categoryId)}` })
          : await run(() => reorderAction("skills", ids), { success: false });
      if (!r?.ok) sk.reset();
    },
  });

  const moveTo = (s: Skill, categoryId: string) =>
    categoryId !== s.categoryId &&
    run(() => moveSkillAction(s.id, categoryId), { success: `Moved “${s.name}” to ${catName(categoryId)}` });

  return (
    <div className="adm-stack">
      <p className="adm-muted" style={{ margin: 0, fontSize: 13 }}>
        Drag <b>⋮⋮</b> to reorder categories and skills. Drop a skill into another category to move it, or use its <b>Category</b> menu.
      </p>

      {cats.list.map((c) => (
        <Category
          key={c.id}
          cat={c}
          categories={categories}
          skills={sk.list.filter((s) => s.categoryId === c.id)}
          pending={pending}
          run={run}
          onEdit={setEditing}
          onMove={moveTo}
          cardProps={mergeDrag(cats.rowProps(c), sk.zoneProps(c.id))}
          gripProps={cats.handleProps(c)}
          skillRow={sk.rowProps}
          skillGrip={sk.handleProps}
          draggingSkill={sk.dragging}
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

type Sortable<T> = ReturnType<typeof useSortable<T>>;

function Category({
  cat, categories, skills, pending, run, onEdit, onMove, cardProps, gripProps, skillRow, skillGrip, draggingSkill,
}: {
  cat: SkillCategory;
  categories: SkillCategory[];
  skills: Skill[];
  pending: boolean;
  run: Run;
  onEdit: (s: Skill) => void;
  onMove: (s: Skill, categoryId: string) => unknown;
  cardProps: ReturnType<Sortable<SkillCategory>["rowProps"]> & ReturnType<Sortable<Skill>["zoneProps"]>;
  gripProps: ReturnType<Sortable<SkillCategory>["handleProps"]>;
  skillRow: Sortable<Skill>["rowProps"];
  skillGrip: Sortable<Skill>["handleProps"];
  draggingSkill: boolean;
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
    <section className="adm-card" {...cardProps}>
      <div className="adm-card-h">
        <div className="adm-row" style={{ flex: 1, flexWrap: "nowrap" }}>
          <button {...gripProps} aria-label={`Drag to reorder the “${cat.name}” category`} />
          <input className="adm-input" style={{ maxWidth: 280, fontWeight: 600 }} value={name} onChange={(e) => setName(e.target.value)}
            onBlur={() => name.trim() && name !== cat.name && run(() => saveCategoryAction({ id: cat.id, name }), { success: "Category renamed" })}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), (e.target as HTMLInputElement).blur())} aria-label="Category name" />
          <span className="adm-muted" style={{ fontSize: 12 }}>{skills.length} skill{skills.length === 1 ? "" : "s"}</span>
        </div>
        <div className="adm-actions">
          <button className="adm-btn ghost sm danger" disabled={pending}
            onClick={() => run(() => deleteCategoryAction(cat.id), { confirm: `Delete “${cat.name}” and its ${skills.length} skills?` })}>Delete</button>
        </div>
      </div>

      {skills.length > 0 ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th className="narrow" />
                <th>Skill</th>
                <th>Category</th>
                <th>Level</th>
                <th>Years</th>
                <th className="narrow">Band</th>
                <th className="narrow">Ring</th>
                <th className="narrow">Visible</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {skills.map((s) => (
                <tr key={s.id} {...skillRow(s)}>
                  <td className="narrow"><button {...skillGrip(s)} /></td>
                  <td>
                    <span className="adm-row" style={{ gap: 8, flexWrap: "nowrap" }}>
                      {s.icon && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cl(s.icon.url, "c_fit,w_48,h_48,q_auto,f_auto")} alt="" width={20} height={20} />
                      )}
                      <span className="t-title">{s.name}</span>
                    </span>
                  </td>
                  <td>
                    <select className="adm-input adm-move" value={s.categoryId} disabled={pending} aria-label={`Move “${s.name}” to category`}
                      onChange={(e) => onMove(s, e.target.value)}>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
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
      ) : (
        draggingSkill && <div className="adm-drop-empty adm-dragzone">Drop here to move the skill into “{cat.name}”</div>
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
          <Select label="Category" hint="Changing it moves the skill to the end of that category" value={s.categoryId}
            onChange={(v) => set("categoryId", v)} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
          <Select label="Proficiency" value={s.level ? String(s.level) : ""} onChange={(v) => set("level", v ? Number(v) : null)}
            options={LEVELS.map((l) => ({ value: l, label: LEVEL_NAMES[l] }))} />
          <Text label="Years of experience" type="number" value={s.years == null ? "" : String(s.years)}
            onChange={(v) => set("years", v === "" ? null : Math.max(0, Number(v)))} />
          <div className="adm-stack" style={{ gap: 10 }}>
            <Switch label="Show in the scrolling band" checked={s.inMarquee} onChange={(v) => set("inMarquee", v)} />
            <Switch label="Show on the planet word ring" checked={s.inRing} onChange={(v) => set("inRing", v)} />
            <Switch label="Published" checked={s.published} onChange={(v) => set("published", v)} />
          </div>
          <div className="adm-stack" style={{ gap: 6 }}>
            <ImageInput kind="skills" label="Icon / logo" hint="Optional, square SVG or PNG" square value={s.icon} onChange={(a) => set("icon", a)} />
            {BUILTIN_ICONS.length > 0 && (
              <Field label="Or use a bundled icon">
                <div className="adm-icon-picks">
                  {BUILTIN_ICONS.map((i) => (
                    <button key={i.url} type="button" className={`adm-btn sm ${s.icon?.url === i.url ? "primary" : "ghost"}`}
                      onClick={() => set("icon", { url: i.url, publicId: "", resourceType: "image", format: "svg" })}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={i.url} alt="" />
                      {i.label}
                    </button>
                  ))}
                </div>
              </Field>
            )}
          </div>
        </div>
        <div className="adm-pager" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="adm-btn ghost" onClick={onClose}>Cancel</button>
          <button className="adm-btn primary" disabled={pending}>{pending ? "Saving…" : "Save skill"}</button>
        </div>
      </form>
    </div>
  );
}

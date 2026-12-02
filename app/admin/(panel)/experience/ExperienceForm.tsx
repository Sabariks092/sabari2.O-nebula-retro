"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteExperienceAction, saveExperienceAction } from "../../actions";
import { Area, Combo, List, Month, SaveBar, Switch, Tags, Text, same, useUnsavedGuard } from "@/components/admin/fields";
import { ImageInput, markSaved } from "@/components/admin/upload";
import { useAction } from "@/components/admin/toast";
import { EMPLOYMENT_TYPES, WORK_MODES, type Experience } from "@/lib/types";

type Draft = Omit<Experience, "id" | "sortOrder"> & { id: string | null };

const blank: Draft = {
  id: null, role: "", company: "", companyUrl: null, location: null, employmentType: "Full-time", workMode: null,
  startDate: null, endDate: null, current: false, summary: "", points: [], skills: [], logo: null, published: true,
};

export default function ExperienceForm({ item, skillHints }: { item: Experience | null; skillHints: string[] }) {
  const router = useRouter();
  const start: Draft = item ? { ...blank, ...item, id: item.id } : blank;
  const [saved, setSaved] = useState(start);
  const [e, setE] = useState(start);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [run, pending] = useAction();
  const dirty = !same(e, saved);
  useUnsavedGuard(dirty);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setE((s) => ({ ...s, [k]: v }));
  const err = (k: string) => fields[k];

  async function save() {
    const r = await run(() => saveExperienceAction(e), { refresh: false });
    if (!r) return;
    if (!r.ok) return setFields(r.fields ?? { _: r.error });
    setFields({});
    markSaved([e.logo]);
    const next = { ...e, id: r.data as string };
    setSaved(next);
    setE(next);
    if (!e.id) router.replace(`/admin/experience/${r.data}`);
    else router.refresh();
  }

  return (
    <form onSubmit={(ev) => { ev.preventDefault(); save(); }}>
      <div className="adm-two">
        <div className="adm-stack">
          <section className="adm-card">
            <div className="adm-card-h"><h2>Role</h2></div>
            <div className="adm-card-b adm-grid c2">
              <Text label="Job title" required value={e.role} onChange={(v) => set("role", v)} error={err("role")} />
              <Text label="Company" required value={e.company} onChange={(v) => set("company", v)} error={err("company")} />
              <Text label="Company website" value={e.companyUrl} placeholder="https://…" onChange={(v) => set("companyUrl", v || null)} error={err("companyUrl")} />
              <Text label="Location" value={e.location} placeholder="City, State" onChange={(v) => set("location", v || null)} />
              <div className="full">
                <ImageInput kind="experience" label="Company logo" hint="Optional. Square PNG / SVG works best; shown beside the company name on the site." square
                  value={e.logo} onChange={(a) => set("logo", a)} />
              </div>
              <Combo label="Employment type" value={e.employmentType} options={[...EMPLOYMENT_TYPES]} onChange={(v) => set("employmentType", v || null)} />
              <Combo label="Work mode" value={e.workMode} options={[...WORK_MODES]} onChange={(v) => set("workMode", v || null)} />
              <Month label="Start" required value={e.startDate} onChange={(v) => set("startDate", v)} error={err("startDate")} />
              <Month label="End" value={e.current ? null : e.endDate} disabled={e.current} onChange={(v) => set("endDate", v)} error={err("endDate")} />
              <div className="full">
                <Switch label="I currently work here" hint="Shows “Present” and the Current badge" checked={e.current} onChange={(v) => set("current", v)} />
              </div>
            </div>
          </section>
          <section className="adm-card">
            <div className="adm-card-h"><h2>What you did</h2></div>
            <div className="adm-card-b adm-stack">
              <Area label="Summary" rows={3} maxLength={2000} value={e.summary} onChange={(v) => set("summary", v)} />
              <List label="Responsibilities & achievements" addLabel="Add point" value={e.points} onChange={(v) => set("points", v)} />
              <Tags label="Skills used" hint="Shown as tags under the card" value={e.skills} suggestions={skillHints} onChange={(v) => set("skills", v)} />
            </div>
          </section>
        </div>
        <aside className="adm-stack">
          <section className="adm-card">
            <div className="adm-card-h"><h2>Display</h2></div>
            <div className="adm-card-b adm-stack">
              <Switch label="Published" checked={e.published} onChange={(v) => set("published", v)} />
            </div>
          </section>
          {e.id && (
            <button type="button" className="adm-btn danger" disabled={pending}
              onClick={async () => {
                const r = await run(() => deleteExperienceAction(e.id!), { confirm: "Delete this experience?", refresh: false });
                if (r?.ok) { setSaved(e); router.replace("/admin/experience"); }
              }}>Delete this experience</button>
          )}
        </aside>
      </div>
      <SaveBar dirty={dirty} pending={pending} error={Object.keys(fields).length ? Object.values(fields)[0] : null} label={e.id ? "Save changes" : "Create experience"}>
        {dirty && e.id && <button type="button" className="adm-btn ghost" onClick={() => { setE(saved); setFields({}); }}>Discard</button>}
      </SaveBar>
    </form>
  );
}

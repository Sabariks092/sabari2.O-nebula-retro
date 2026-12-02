"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteWorkAction, saveWorkAction } from "../../actions";
import { Area, Color, Combo, Links, List, Month, SaveBar, Segmented, Switch, Tags, Text, same, useUnsavedGuard } from "@/components/admin/fields";
import { GalleryInput, ImageInput, markSaved } from "@/components/admin/upload";
import { useAction } from "@/components/admin/toast";
import { WORK_KINDS, type Work } from "@/lib/types";

type Draft = Omit<Work, "id" | "sortOrder" | "updatedAt"> & { id: string | null };

const blank: Draft = {
  id: null,
  slug: "",
  title: "",
  category: "",
  kind: "personal",
  company: null,
  companyUrl: null,
  companyLogo: null,
  role: null,
  status: null,
  summary: "",
  description: "",
  highlights: [],
  skills: [],
  startDate: null,
  endDate: null,
  ongoing: false,
  githubUrl: null,
  liveUrl: null,
  links: [],
  cover: null,
  screenshots: [],
  accent: "#7c5cff",
  placement: "featured",
  published: true,
};

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export default function WorkForm({
  work,
  hints,
}: {
  work: Work | null;
  hints: { categories: string[]; companies: string[]; skills: string[] };
}) {
  const router = useRouter();
  const start: Draft = work ? { ...blank, ...work, id: work.id } : blank;
  const [saved, setSaved] = useState(start);
  const [w, setW] = useState(start);
  const [slugTouched, setSlugTouched] = useState(!!work);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [run, pending] = useAction();
  const dirty = !same(w, saved);
  useUnsavedGuard(dirty);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setW((s) => ({ ...s, [k]: v }));
  const err = (k: string) => fields[k];
  const needsCompany = w.kind === "professional" || w.kind === "freelance";

  async function save() {
    const r = await run(() => saveWorkAction(w), { refresh: false });
    if (!r) return;
    if (!r.ok) return setFields(r.fields ?? { _: r.error });
    setFields({});
    markSaved([w.cover, w.companyLogo, ...w.screenshots]);
    const id = r.data as string;
    const next = { ...w, id };
    setSaved(next);
    setW(next);
    if (!w.id) router.replace(`/admin/works/${id}`);
    else router.refresh();
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="adm-two">
        <div className="adm-stack">
          <section className="adm-card">
            <div className="adm-card-h"><h2>Basics</h2></div>
            <div className="adm-card-b adm-grid c2">
              <Text label="Work title" required value={w.title} error={err("title")}
                onChange={(v) => setW((s) => ({ ...s, title: v, slug: slugTouched ? s.slug : slugify(v) }))} />
              <Text label="Slug" required hint="Unique ID used in URLs and keys" value={w.slug} error={err("slug")}
                onChange={(v) => { setSlugTouched(true); set("slug", v.toLowerCase().replace(/[^a-z0-9-]+/g, "-")); }} />
              <Combo label="Category" hint={w.placement === "archive" ? "Archive works are grouped under this heading" : "e.g. Mobile app, Web app, npm package"}
                value={w.category} options={hints.categories} onChange={(v) => set("category", v)} />
              <Text label="Status" hint="Optional, e.g. “In development”, “Live”, “Redesign”" value={w.status} onChange={(v) => set("status", v || null)} />
              <Segmented className="full" label="Type" value={w.kind} options={WORK_KINDS} onChange={(v) => set("kind", v)} />
              {needsCompany && (
                <>
                  <Combo label={w.kind === "freelance" ? "Client" : "Company worked for"} required={w.kind === "professional"}
                    value={w.company} options={hints.companies} onChange={(v) => set("company", v || null)} error={err("company")} />
                  <Text label={w.kind === "freelance" ? "Client website" : "Company website"} value={w.companyUrl} placeholder="https://…"
                    onChange={(v) => set("companyUrl", v || null)} error={err("companyUrl")} />
                  <div className="full">
                    <ImageInput kind="works" square label={w.kind === "freelance" ? "Client logo" : "Company logo"}
                      hint="Optional. Shown beside the company name on the site. If empty, the logo from a matching Experience entry is used."
                      value={w.companyLogo} onChange={(a) => set("companyLogo", a)} />
                  </div>
                </>
              )}
              <Text label="Your role" hint="e.g. Lead developer, Backend, Solo" value={w.role} onChange={(v) => set("role", v || null)} />
              <div />
              <Area className="full" label="Short description" hint="Shown on the site" rows={4} maxLength={1500}
                value={w.summary} onChange={(v) => set("summary", v)} error={err("summary")} />
              <Area className="full" label="Detailed description" hint="Problem, approach, outcome. Shown in the work’s Details dialog on the site (blank line = new paragraph)" rows={6} maxLength={10000}
                value={w.description} onChange={(v) => set("description", v)} />
              <List className="full" label="Key highlights" hint="Features, results, numbers" addLabel="Add highlight"
                value={w.highlights} onChange={(v) => set("highlights", v)} />
            </div>
          </section>

          <section className="adm-card">
            <div className="adm-card-h"><h2>Skills & timeline</h2></div>
            <div className="adm-card-b adm-grid c3">
              <Tags className="full" label="Skills / tech used" hint="Shown as tags. Suggestions come from your Skills list." value={w.skills}
                suggestions={hints.skills} onChange={(v) => set("skills", v)} />
              <Month label="Start" value={w.startDate} onChange={(v) => set("startDate", v)} error={err("startDate")} />
              <Month label="End" value={w.ongoing ? null : w.endDate} disabled={w.ongoing} onChange={(v) => set("endDate", v)} error={err("endDate")} />
              <div style={{ alignSelf: "end", paddingBottom: 8 }}>
                <Switch label="Ongoing" checked={w.ongoing} onChange={(v) => set("ongoing", v)} />
              </div>
            </div>
          </section>

          <section className="adm-card">
            <div className="adm-card-h"><h2>Links</h2></div>
            <div className="adm-card-b adm-grid c2">
              <Text label="Live demo URL" value={w.liveUrl} placeholder="https://…" onChange={(v) => set("liveUrl", v || null)} error={err("liveUrl")} />
              <Text label="GitHub / code URL" value={w.githubUrl} placeholder="https://github.com/…" onChange={(v) => set("githubUrl", v || null)} error={err("githubUrl")} />
              <Links className="full" label="Other links" hint="Downloads, npm, Play Store, case study… shown before Live demo and Code. The first link is the main button."
                value={w.links} onChange={(v) => set("links", v)} error={Object.entries(fields).find(([k]) => k.startsWith("links"))?.[1]} />
            </div>
          </section>

          <section className="adm-card">
            <div className="adm-card-h"><h2>Images</h2><p>{w.screenshots.length}/30 · stored in Cloudinary</p></div>
            <div className="adm-card-b adm-stack">
              <GalleryInput kind="works" value={w.screenshots} onChange={(v) => set("screenshots", v)} coverUrl={w.cover?.url}
                onMakeCover={(a) => set("cover", { ...a, caption: null })}
                hint="Upload several images at once (select, drop or paste). Drag ⋮⋮ to reorder; “Cover” makes one the 3D card image. All images appear in the work’s Details gallery; featured works also show up to five thumbnails in the Work panel." />
            </div>
          </section>
        </div>

        <aside className="adm-stack">
          <section className="adm-card">
            <div className="adm-card-h"><h2>Display</h2></div>
            <div className="adm-card-b adm-stack">
              <Switch label="Published" hint="Hidden works stay here but not on the site" checked={w.published} onChange={(v) => set("published", v)} />
              <Segmented label="Placement" value={w.placement} onChange={(v) => set("placement", v)}
                options={[{ value: "featured", label: "Featured ring" }, { value: "archive", label: "Archive list" }]} />
              <ImageInput kind="works" label="Cover image" hint="The 3D card. 16:10, ~1600×1000. Falls back to the first screenshot, then a generated card."
                value={w.cover} onChange={(a) => set("cover", a)} />
              <Color label="Accent colour" hint="Glow on the generated card" value={w.accent} onChange={(v) => set("accent", v)} error={err("accent")} />
            </div>
          </section>
          {w.id && (
            <button type="button" className="adm-btn danger" disabled={pending}
              onClick={async () => {
                const r = await run(() => deleteWorkAction(w.id!), { confirm: `Delete “${saved.title}”? Its images are removed from Cloudinary too.`, refresh: false });
                if (r?.ok) { setSaved(w); router.replace("/admin/works"); }
              }}>
              Delete this work
            </button>
          )}
        </aside>
      </div>

      <SaveBar dirty={dirty} pending={pending} error={Object.keys(fields).length ? Object.values(fields)[0] : null} label={w.id ? "Save changes" : "Create work"}>
        {dirty && w.id && <button type="button" className="adm-btn ghost" onClick={() => { setW(saved); setFields({}); }}>Discard</button>}
      </SaveBar>
    </form>
  );
}

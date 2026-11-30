"use client";

import { useState } from "react";
import { saveProfileAction } from "../../actions";
import { Area, Links, List, SaveBar, Switch, Text, same, useUnsavedGuard } from "@/components/admin/fields";
import { FileInput, ImageInput, markSaved } from "@/components/admin/upload";
import { useAction } from "@/components/admin/toast";
import type { Profile } from "@/lib/types";

const nameWords = (n: string) => n.trim().split(" ").filter(Boolean);

const FORM_FIELDS: [keyof Profile["contact"]["form"], string][] = [
  ["nameLabel", "Name label"],
  ["namePlaceholder", "Name placeholder"],
  ["emailLabel", "Email label"],
  ["emailPlaceholder", "Email placeholder"],
  ["phoneLabel", "Phone label"],
  ["phonePlaceholder", "Phone placeholder"],
  ["topicLabel", "Topic dropdown label"],
  ["messageLabel", "Message label"],
  ["messagePlaceholder", "Message placeholder"],
];

const TABS = ["Identity", "Contact & socials", "Resume", "Hero & about", "Section headings", "Contact form"] as const;
type Tab = (typeof TABS)[number];
type SectionKey = keyof Profile["sections"];
const SECTION_NAMES: Record<SectionKey, string> = {
  skills: "Skills",
  work: "Work (featured carousel)",
  moreWork: "More work (archive list)",
  experience: "Experience",
  education: "Education",
};

export default function ProfileForm({ initial }: { initial: Profile }) {
  const [saved, setSaved] = useState(initial);
  const [p, setP] = useState(initial);
  const [tab, setTab] = useState<Tab>("Identity");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [run, pending] = useAction();
  const dirty = !same(p, saved);
  useUnsavedGuard(dirty);

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((s) => ({ ...s, [k]: v }));
  const sub = <K extends "hero" | "about" | "contact" | "recognition" | "availability">(k: K, patch: Partial<Profile[K]>) =>
    setP((s) => ({ ...s, [k]: { ...s[k], ...patch } }));
  const setSection = (k: SectionKey, patch: Partial<Profile["sections"][SectionKey]>) =>
    setP((s) => ({ ...s, sections: { ...s.sections, [k]: { ...s.sections[k], ...patch } } }));
  const err = (k: string) => fields[k];

  async function save() {
    const r = await run(() => saveProfileAction(p));
    if (r?.ok) {
      setSaved(p);
      setFields({});
      markSaved([p.avatar, p.resumeFile]);
    } else if (r && !r.ok) setFields(r.fields ?? { _: r.error });
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="adm-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === "Identity" && (
        <section className="adm-card">
          <div className="adm-card-b adm-grid c2">
            <Text label="Full name" required value={p.name} onChange={(v) => set("name", v)} error={err("name")} />
            <Text label="Role / title" value={p.role} onChange={(v) => set("role", v)} placeholder="Full Stack Developer" />
            <Text label="First name" hint="Header brand and the giant footer word. Empty = first word of your name" placeholder={nameWords(p.name)[0]} value={p.firstName} onChange={(v) => set("firstName", v)} />
            <Text label="Initials" hint="Logo mark, up to 4 letters. Empty = from your name" placeholder="Auto" value={p.initials} maxLength={4} onChange={(v) => set("initials", v.toUpperCase())} />
            <Text label="Location" value={p.location} onChange={(v) => set("location", v)} />
            <Text label="Website URL" hint="Your deployed domain (used for SEO)" value={p.siteUrl} onChange={(v) => set("siteUrl", v)} error={err("siteUrl")} placeholder="https://…" />
            <Area className="full" label="SEO description" hint="Search results and link previews. Empty = “name, role. tagline”" placeholder="Auto from your name, role and tagline" rows={3} maxLength={500} value={p.description} onChange={(v) => set("description", v)} />
            <div className="full adm-grid c2">
              <div className="adm-stack" style={{ gap: 10 }}>
                <Switch label="Show “available” badge" hint="A small pill in the hero, next to the line under the buttons" checked={p.availability.open} onChange={(v) => sub("availability", { open: v })} />
                <Text label="Availability text" value={p.availability.text} onChange={(v) => sub("availability", { text: v })} placeholder="Open to full-time roles" />
              </div>
              <ImageInput kind="profile" label="Photo / avatar" hint="Optional" square value={p.avatar} onChange={(a) => set("avatar", a)} />
            </div>
            <Text className="full" label="Footer line" hint="Empty = “Designed and built by <your name>.”" placeholder={`Designed and built by ${p.name.trim().replace(/\.$/, "")}.`} value={p.footerLine} onChange={(v) => set("footerLine", v)} />
          </div>
        </section>
      )}

      {tab === "Contact & socials" && (
        <section className="adm-card">
          <div className="adm-card-b adm-grid c3">
            <Text label="Email" type="email" value={p.email} onChange={(v) => set("email", v)} error={err("email")} hint="Shown in Contact and the footer. Leave empty to hide." />
            <Text label="Phone" type="tel" value={p.phone} onChange={(v) => set("phone", v)} placeholder="+91 …" hint="Leave empty to hide" />
            <Text label="WhatsApp number" type="tel" value={p.whatsapp} onChange={(v) => set("whatsapp", v)} placeholder="+91 …" hint="Opens a wa.me chat. Leave empty to hide." />
            <Links className="full" label="Social & profile links" hint="LinkedIn, GitHub, LeetCode, Dribbble… shown in About, Contact, footer and menu"
              value={p.socials} onChange={(v) => set("socials", v)} error={Object.entries(fields).find(([k]) => k.startsWith("socials"))?.[1]} />
          </div>
        </section>
      )}

      {tab === "Resume" && (
        <section className="adm-card">
          <div className="adm-card-b adm-grid c2">
            <FileInput kind="resume" label="Resume file" hint="Uploaded to Cloudinary. Takes priority over the link." value={p.resumeFile} onChange={(a) => set("resumeFile", a)} />
            <div className="adm-stack">
              <Text label="…or a resume link" hint="Google Drive, Notion, etc. Used when no file is uploaded." value={p.resumeUrl} onChange={(v) => set("resumeUrl", v)} error={err("resumeUrl")} placeholder="https://…" />
              <Text label="Button label" value={p.resumeLabel} onChange={(v) => set("resumeLabel", v)} placeholder="Resume" />
              <p className="adm-note">The resume shows as a button in the hero, in About, in Contact and in the footer. Remove both the file and the link to hide it.</p>
            </div>
          </div>
        </section>
      )}

      {tab === "Hero & about" && (
        <>
          <section className="adm-card">
            <div className="adm-card-h"><h2>Hero</h2></div>
            <div className="adm-card-b adm-grid c3">
              <Text label="Greeting" value={p.hero.hi} onChange={(v) => sub("hero", { hi: v })} />
              <Text label="Name, line 1" hint="Empty = from your full name" placeholder={nameWords(p.name)[0]} value={p.hero.nameLine1} onChange={(v) => sub("hero", { nameLine1: v })} />
              <Text label="Name, line 2" hint="Empty = rest of your full name" placeholder={nameWords(p.name).slice(1).join(" ")} value={p.hero.nameLine2} onChange={(v) => sub("hero", { nameLine2: v })} />
              <Area className="span2" label="Tagline" rows={2} maxLength={400} value={p.hero.tagline} onChange={(v) => sub("hero", { tagline: v })} />
              <Text label="Small line under the buttons" value={p.hero.where} onChange={(v) => sub("hero", { where: v })} />
            </div>
          </section>
          <section className="adm-card">
            <div className="adm-card-h"><h2>About</h2></div>
            <div className="adm-card-b adm-grid c2">
              <Text label="Kicker" value={p.about.kicker} onChange={(v) => sub("about", { kicker: v })} />
              <div />
              <List label="Heading lines" hint="The last line gets the accent style" multiline={false} max={6} addLabel="Add line"
                value={p.about.heading} onChange={(v) => sub("about", { heading: v })} />
              <List label="Paragraphs" addLabel="Add paragraph" value={p.about.paragraphs} onChange={(v) => sub("about", { paragraphs: v })} />
            </div>
          </section>
          <section className="adm-card">
            <div className="adm-card-h"><h2>Recognition</h2><p>Shown under Experience. Leave the text empty to hide.</p></div>
            <div className="adm-card-b adm-grid c2">
              <Text label="Heading" value={p.recognition.heading} onChange={(v) => sub("recognition", { heading: v })} />
              <Text label="Text" value={p.recognition.text} onChange={(v) => sub("recognition", { text: v })} />
            </div>
          </section>
        </>
      )}

      {tab === "Section headings" && (
        <>
          <p className="adm-note" style={{ marginBottom: 16 }}>
            Wrap words in <code>*asterisks*</code> to give them the accent style, e.g. <code>Where I&apos;ve *worked*</code>.
          </p>
          {(Object.keys(SECTION_NAMES) as SectionKey[]).map((k) => (
            <section key={k} className="adm-card">
              <div className="adm-card-h"><h2>{SECTION_NAMES[k]}</h2></div>
              <div className="adm-card-b adm-grid c3">
                <Text label="Kicker" value={p.sections[k].kicker} onChange={(v) => setSection(k, { kicker: v })} />
                <Text className="span2" label="Heading" value={p.sections[k].heading} onChange={(v) => setSection(k, { heading: v })} />
                <Area className="full" label="Intro paragraph" rows={2} hint="Optional" value={p.sections[k].lead} onChange={(v) => setSection(k, { lead: v })} />
              </div>
            </section>
          ))}
        </>
      )}

      {tab === "Contact form" && (
        <section className="adm-card">
          <div className="adm-card-b adm-grid c2">
            <Text label="Kicker" value={p.contact.kicker} onChange={(v) => sub("contact", { kicker: v })} />
            <Text label="Heading" hint="*Accent* words allowed" value={p.contact.heading} onChange={(v) => sub("contact", { heading: v })} />
            <Area className="full" label="Intro" rows={3} value={p.contact.intro} onChange={(v) => sub("contact", { intro: v })} />
            <List label="“What's this about?” options" hint="The topic dropdown on the form; shown on each enquiry" multiline={false} max={12} addLabel="Add option"
              value={p.contact.topics} onChange={(v) => sub("contact", { topics: v })} />
            <div className="adm-stack">
              <Text label="Button text" value={p.contact.button} onChange={(v) => sub("contact", { button: v })} />
              <Text label="Success message" value={p.contact.sent} onChange={(v) => sub("contact", { sent: v })} />
              <Text label="Failure message" value={p.contact.failed} onChange={(v) => sub("contact", { failed: v })} />
              <Text label="“Reach me directly” heading" value={p.contact.directHeading} onChange={(v) => sub("contact", { directHeading: v })} />
            </div>
          </div>
        </section>
      )}
      {tab === "Contact form" && (
        <section className="adm-card">
          <div className="adm-card-h"><h2>Form fields</h2><p>Labels and placeholder text on the enquiry form.</p></div>
          <div className="adm-card-b adm-grid c2">
            {FORM_FIELDS.map(([key, label]) => (
              <Text key={key} label={label} value={p.contact.form[key]} onChange={(v) => sub("contact", { form: { ...p.contact.form, [key]: v } })} />
            ))}
          </div>
        </section>
      )}

      <SaveBar dirty={dirty} pending={pending} error={Object.values(fields)[0] ?? null}>
        {dirty && <button type="button" className="adm-btn ghost" onClick={() => { setP(saved); setFields({}); }}>Discard</button>}
      </SaveBar>
    </form>
  );
}

import { about, contact, hero, site } from "@/content/site";
import { marquee, skillIcons, skills, skillsIntro } from "@/content/skills";
import { archive, projects, ringWords, workIntro } from "@/content/projects";
import { education, experienceIntro, jobs, recognition } from "@/content/experience";
import { profileSchema, workSchema, type Education, type Experience, type Profile, type Skill, type Work } from "./types";

/**
 * The original static content (content/*.ts) converted to database records.
 * Used to seed an empty database, and as the site's fallback before the database is set up.
 */

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};
function parseMonth(s: string): string | null {
  const m = s.trim().match(/^([A-Za-z]+)\.?\s+(\d{4})$/);
  if (!m) return null;
  const mo = MONTHS[m[1].slice(0, 3).toLowerCase()];
  return mo ? `${m[2]}-${String(mo).padStart(2, "0")}-01` : null;
}
function parsePeriod(p: string) {
  const [a, b = ""] = p.split(/\s+(?:–|-|to)\s+/);
  const current = /present/i.test(b);
  return { start: parseMonth(a), end: current ? null : parseMonth(b), current };
}

type Seed = {
  profile: Profile;
  works: Omit<Work, "id" | "sortOrder" | "updatedAt">[];
  experiences: Omit<Experience, "id" | "sortOrder">[];
  skillGroups: { name: string; skills: Omit<Skill, "id" | "sortOrder" | "categoryId">[] }[];
  education: Omit<Education, "id" | "sortOrder">[];
};

const isCode = (href: string) => /github\.com/i.test(href);

export function buildSeed(): Seed {
  const profile = profileSchema.parse({
    name: site.name,
    // empty = worked out from the full name, so renaming yourself updates the whole site
    firstName: "",
    initials: "",
    role: site.role,
    location: site.location,
    siteUrl: site.url === "https://example.com" ? null : site.url,
    description: "",
    email: site.email,
    phone: site.phone,
    whatsapp: "",
    socials: site.socials,
    resumeUrl: null,
    resumeLabel: "Resume",
    availability: { open: true, text: "Open to full-time roles and freelance work" },
    hero: {
      hi: hero.hi,
      nameLine1: "",
      nameLine2: "",
      tagline: hero.tagline,
      where: hero.where,
    },
    about: { kicker: about.kicker, heading: about.heading, paragraphs: about.paragraphs },
    sections: {
      skills: { kicker: skillsIntro.kicker, heading: "What I *work with*", lead: skillsIntro.lead },
      work: { kicker: workIntro.kicker, heading: "Things I've *built.*", lead: workIntro.lead },
      moreWork: { kicker: "More work", heading: "The whole *range.*", lead: "" },
      experience: { kicker: experienceIntro.kicker, heading: "Where I've *worked*", lead: experienceIntro.lead },
      education: { kicker: education.kicker, heading: "Where it *started*", lead: "" },
    },
    contact: {
      kicker: contact.kicker,
      heading: "Have something in mind? *Let's talk.*",
      intro: contact.intro,
      topics: contact.fields.type.options,
      button: contact.button,
      sent: contact.sent,
      failed: contact.failed,
      directHeading: contact.directHeading,
      form: {
        nameLabel: contact.fields.name.label,
        namePlaceholder: contact.fields.name.placeholder,
        emailLabel: contact.fields.email.label,
        emailPlaceholder: contact.fields.email.placeholder,
        phoneLabel: contact.fields.phone.label,
        phonePlaceholder: contact.fields.phone.placeholder,
        topicLabel: contact.fields.type.label,
        messageLabel: contact.fields.message.label,
        messagePlaceholder: contact.fields.message.placeholder,
      },
    },
    recognition,
    footerLine: "",
  });

  const ringSet = new Set(ringWords.map((w) => w.toLowerCase()));
  const marqueeSet = new Set(marquee.map((w) => w.toLowerCase()));

  const featured = projects.map((p) => {
    const github = p.links.find((l) => isCode(l.href) && /code|github/i.test(l.label));
    const live = p.links.find((l) => /^(live|web version)$/i.test(l.label));
    const professional = p.slug === "achariya-redesign";
    return workSchema.parse({
      slug: p.slug,
      title: p.title,
      category: p.category,
      kind: professional ? "professional" : "personal",
      company: professional ? "Achariya World Class Education" : null,
      status: p.status ?? null,
      summary: p.summary,
      skills: p.tags,
      githubUrl: github?.href ?? null,
      liveUrl: live?.href ?? null,
      links: p.links.filter((l) => l !== github && l !== live),
      cover: p.image ? { url: p.image, publicId: "" } : null,
      accent: p.accent,
      placement: "featured",
    });
  });

  const slugs = new Set(featured.map((w) => w.slug));
  const slugify = (s: string) => {
    let base = s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "work";
    let n = 2;
    const orig = base;
    while (slugs.has(base)) base = `${orig}-${n++}`;
    slugs.add(base);
    return base;
  };

  const archived = archive.flatMap((g) =>
    g.items.map((it) => {
      const github = it.links.find((l) => isCode(l.href));
      const live = it.links.find((l) => /^live$/i.test(l.label));
      return workSchema.parse({
        slug: slugify(it.title),
        title: it.title,
        category: g.heading,
        kind: "personal",
        summary: it.what,
        skills: it.stack ? it.stack.split(/\s*,\s*/) : [],
        githubUrl: github?.href ?? null,
        liveUrl: live?.href ?? null,
        links: it.links.filter((l) => l !== github && l !== live),
        placement: "archive",
      });
    }),
  );

  const experiences = jobs.map((j) => {
    const p = parsePeriod(j.period);
    return {
      role: j.role,
      company: j.company,
      companyUrl: null,
      location: j.place,
      employmentType: "Full-time",
      workMode: "On-site",
      startDate: p.start,
      endDate: p.end,
      current: !!j.current || p.current,
      summary: j.summary,
      points: j.points,
      skills: [],
      logo: null,
      published: true,
    };
  });

  const skillGroups = skills.map((g) => ({
    name: g.area,
    skills: g.tools.map((t) => ({
      name: t,
      level: null,
      years: null,
      icon: skillIcons[t.toLowerCase()]
        ? { url: skillIcons[t.toLowerCase()], publicId: "", resourceType: "image" as const, format: "svg" }
        : null,
      inMarquee: marqueeSet.has(t.toLowerCase()),
      inRing: ringSet.has(t.toLowerCase()),
      published: true,
    })),
  }));

  const deg = education.degree;
  const dp = parsePeriod(deg.period);
  const edu = [
    {
      title: deg.title,
      institution: deg.school,
      location: null,
      startDate: dp.start,
      endDate: dp.end,
      current: dp.current,
      score: deg.score,
      description: deg.text,
      logo: null,
      featured: true,
      published: true,
    },
    ...education.schooling.map((s) => {
      const p = parsePeriod(s.period);
      return {
        title: s.course,
        institution: s.school,
        location: null,
        startDate: p.start,
        endDate: p.end,
        current: p.current,
        score: s.score,
        description: "",
        logo: null,
        featured: false,
        published: true,
      };
    }),
  ];

  return { profile, works: [...featured, ...archived], experiences, skillGroups, education: edu };
}

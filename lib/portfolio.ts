import "server-only";
import { unstable_cache } from "next/cache";
import { dbConfigured } from "./db";
import * as repo from "./repo";
import { buildSeed } from "./seed";
import type { Education, Experience, Profile, Skill, SkillCategory, Work } from "./types";
import { fmtPeriod, type PortfolioView, type ViewLink, type ViewProject } from "./view";

export const PORTFOLIO_TAG = "portfolio";

const NAV: ViewLink[] = [
  { label: "Home", href: "#top" },
  { label: "About", href: "#about" },
  { label: "Skills", href: "#skills" },
  { label: "Work", href: "#work" },
  { label: "Experience", href: "#experience" },
  { label: "Contact", href: "#contact" },
];

type Source = {
  profile: Profile;
  works: Work[];
  experiences: Experience[];
  categories: SkillCategory[];
  skills: Skill[];
  education: Education[];
};

/** Other links, then Live demo and Code; the same URL is only listed once. */
function workLinks(w: Work): ViewLink[] {
  const all: ViewLink[] = [...w.links];
  if (w.liveUrl) all.push({ label: "Live demo", href: w.liveUrl });
  if (w.githubUrl) all.push({ label: "Code", href: w.githubUrl });
  const seen = new Set<string>();
  return all.filter((l) => {
    const key = l.href.trim().replace(/\/+$/, "").toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function toView(src: Source, source: PortfolioView["source"]): PortfolioView {
  const p = src.profile;
  // anything left empty in the admin is worked out from the full name
  const fullName = p.name.trim();
  const words = fullName.split(/\s+/);
  const first = p.firstName || words[0] || fullName;
  const restOfName = fullName.startsWith(first) ? fullName.slice(first.length).trim() : words.slice(1).join(" ");
  const lastWord = words[words.length - 1].replace(/[^\p{L}]/gu, "");
  const initials = (p.initials || (words.length > 1 && lastWord ? words[0][0] + lastWord[0] : fullName.slice(0, 2))).toUpperCase();
  const resumeHref = p.resumeFile?.url || p.resumeUrl || "";
  const resume = resumeHref ? { label: p.resumeLabel || "Resume", href: resumeHref } : null;

  const published = src.works.filter((w) => w.published);
  const featured = published.filter((w) => w.placement === "featured");
  const archived = published.filter((w) => w.placement === "archive");

  // a work without its own company logo borrows the one from an Experience entry for the same company
  const expLogos = new Map(
    src.experiences.filter((e) => e.logo?.url).map((e) => [e.company.trim().toLowerCase(), e.logo!.url] as const),
  );
  const toProject = (w: Work): ViewProject => ({
    slug: w.slug,
    title: w.title,
    category: w.category,
    kind: w.kind,
    company: w.company,
    companyUrl: w.companyUrl,
    companyLogo: w.companyLogo?.url || (w.company ? expLogos.get(w.company.trim().toLowerCase()) : null) || null,
    role: w.role,
    period: fmtPeriod(w.startDate, w.endDate, w.ongoing, true) || null,
    status: w.status,
    summary: w.summary,
    description: w.description,
    highlights: w.highlights,
    tags: w.skills,
    links: workLinks(w),
    image: w.cover?.url || w.screenshots[0]?.url || null,
    screenshots: [...(w.cover && !w.screenshots.some((s) => s.publicId === w.cover!.publicId && s.url === w.cover!.url) ? [w.cover] : []), ...w.screenshots]
      .map((s) => ({ url: s.url, caption: s.caption })),
    accent: w.accent,
  });
  const projects = featured.map(toProject);

  const groups = new Map<string, PortfolioView["archive"][number]>();
  for (const w of archived) {
    const key = w.category || "Other work";
    if (!groups.has(key)) groups.set(key, { heading: key, items: [] });
    groups.get(key)!.items.push({
      title: w.title,
      what: w.summary,
      stack: w.skills.join(", "),
      links: workLinks(w).map((l) => (l.label === "Code" ? { ...l, label: "GitHub" } : l)),
      project: toProject(w),
    });
  }

  const pubSkills = src.skills.filter((s) => s.published);
  const skills = src.categories
    .map((c) => {
      const items = pubSkills
        .filter((s) => s.categoryId === c.id)
        .map((s) => ({ name: s.name, icon: s.icon?.url ?? null, level: s.level ?? null, years: s.years ?? null }));
      return { area: c.name, tools: items.map((s) => s.name), items };
    })
    .filter((g) => g.tools.length);
  const marquee = pubSkills.filter((s) => s.inMarquee).map((s) => s.name);
  const ringWords = pubSkills.filter((s) => s.inRing).map((s) => s.name);

  const edu = src.education
    .filter((e) => e.published)
    .map((e) => ({
      featured: e.featured,
      item: {
        title: e.title,
        institution: e.institution + (e.location ? `, ${e.location}` : ""),
        period: fmtPeriod(e.startDate, e.endDate, e.current, true),
        score: e.score,
        text: e.description,
        logo: e.logo?.url ?? null,
      },
    }));

  const ctas: PortfolioView["hero"]["ctas"] = [
    { label: "See my work", href: "#work", solid: true },
    { label: "Let's talk", href: "#contact", solid: false },
  ];
  if (resume) ctas.push({ label: resume.label, href: resume.href, solid: false, external: true });

  return {
    source,
    site: {
      name: p.name,
      firstName: first,
      initials,
      avatar: p.avatar?.url ?? null,
      role: p.role,
      location: p.location,
      url: p.siteUrl || "",
      description: p.description || [[p.name, p.role].filter(Boolean).join(", "), p.hero.tagline].filter(Boolean).join(". "),
      email: p.email,
      phone: p.phone,
      whatsapp: p.whatsapp,
      socials: p.socials,
      resume,
      availability: p.availability,
      // hide links to sections that have nothing to show
      nav: NAV.filter(
        (n) =>
          (n.href !== "#work" || projects.length > 0) &&
          (n.href !== "#experience" || src.experiences.some((e) => e.published)),
      ),
    },
    hero: {
      hi: p.hero.hi,
      name: p.hero.nameLine1 || p.hero.nameLine2 ? [p.hero.nameLine1, p.hero.nameLine2] : [first, restOfName],
      tagline: p.hero.tagline,
      where: p.hero.where || [p.role, p.location].filter(Boolean).join(" · "),
      ctas,
    },
    about: p.about,
    sections: p.sections,
    contact: p.contact,
    recognition: p.recognition,
    footer: { line: p.footerLine || `Designed and built by ${p.name.trim().replace(/\.$/, "")}.` },
    skills,
    marquee: marquee.length ? marquee : pubSkills.slice(0, 14).map((s) => s.name),
    projects,
    archive: [...groups.values()],
    ringWords: ringWords.length ? ringWords : pubSkills.slice(0, 12).map((s) => s.name),
    jobs: src.experiences
      .filter((e) => e.published)
      .map((e) => ({
        role: e.role,
        company: e.company,
        companyUrl: e.companyUrl,
        place: e.location ?? "",
        period: fmtPeriod(e.startDate, e.endDate, e.current),
        current: e.current,
        employmentType: e.employmentType,
        workMode: e.workMode,
        summary: e.summary,
        points: e.points,
        skills: e.skills,
        logo: e.logo?.url ?? null,
      })),
    education: {
      featured: edu.filter((e) => e.featured).map((e) => e.item),
      rest: edu.filter((e) => !e.featured).map((e) => e.item),
    },
  };
}

/** The static content files, shaped like database rows. */
export function staticSource(): Source {
  const seed = buildSeed();
  const categories = seed.skillGroups.map((g, i) => ({ id: `cat-${i}`, name: g.name, sortOrder: i }));
  return {
    profile: seed.profile,
    works: seed.works.map((w, i) => ({ ...w, id: `w-${i}`, sortOrder: i })),
    experiences: seed.experiences.map((e, i) => ({ ...e, id: `e-${i}`, sortOrder: i })),
    categories,
    skills: seed.skillGroups.flatMap((g, gi) =>
      g.skills.map((s, i) => ({ ...s, id: `s-${gi}-${i}`, categoryId: `cat-${gi}`, sortOrder: i })),
    ),
    education: seed.education.map((e, i) => ({ ...e, id: `ed-${i}`, sortOrder: i })),
  };
}

/** Throws when the database is unreachable, so a failure is never cached. */
async function load(): Promise<PortfolioView> {
  if (!dbConfigured()) return toView(staticSource(), "static");
  const ready = await repo.schemaReady();
  const profile = ready ? await repo.getProfile() : null;
  // not set up yet (no tables / profile row): keep showing the content files
  if (!profile) return toView(staticSource(), "static");
  const [works, experiences, categories, skills, education] = await Promise.all([
    repo.listWorks({ publishedOnly: true }),
    repo.listExperiences({ publishedOnly: true }),
    repo.listSkillCategories(),
    repo.listSkills({ publishedOnly: true }),
    repo.listEducation({ publishedOnly: true }),
  ]);
  return toView({ profile, works, experiences, categories, skills, education }, "db");
}

/** Cached until an admin save calls updateTag(PORTFOLIO_TAG). */
// revalidate is only a safety net (e.g. rows edited straight in Neon); admin saves refresh instantly
const cached = unstable_cache(load, ["portfolio-view-v3"], { tags: [PORTFOLIO_TAG], revalidate: 300 });

export async function getPortfolio(): Promise<PortfolioView> {
  try {
    return await cached();
  } catch (err) {
    console.error("[portfolio] database unavailable, using static content:", err);
    return toView(staticSource(), "static");
  }
}

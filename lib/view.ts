/* What the public site renders. Built from the database (or the static content files as a fallback). */

export interface ViewLink {
  label: string;
  href: string;
}

export interface ViewProject {
  slug: string;
  title: string;
  category: string;
  kind: string;
  company?: string | null;
  companyUrl?: string | null;
  /** company / client logo (falls back to the logo of an Experience entry with the same company) */
  companyLogo?: string | null;
  role?: string | null;
  period?: string | null;
  status?: string | null;
  summary: string;
  /** long write-up and bullet highlights, shown in the project details dialog */
  description: string;
  highlights: string[];
  tags: string[];
  links: ViewLink[];
  /** cover image for the 3D card (falls back to a generated placeholder) */
  image?: string | null;
  screenshots: { url: string; caption?: string | null }[];
  accent: string;
}

export interface ViewArchiveItem {
  title: string;
  what: string;
  stack: string;
  links: ViewLink[];
  /** everything about the work, for the details dialog */
  project: ViewProject;
}

export interface ViewJob {
  role: string;
  company: string;
  companyUrl?: string | null;
  place: string;
  period: string;
  current?: boolean;
  employmentType?: string | null;
  workMode?: string | null;
  summary: string;
  points: string[];
  skills: string[];
  logo?: string | null;
}

export interface ViewSkill {
  name: string;
  icon?: string | null;
  level?: number | null;
  years?: number | null;
}

export interface ViewEducation {
  title: string;
  institution: string;
  period: string;
  score?: string | null;
  logo?: string | null;
  text: string;
}

export interface SectionHead {
  kicker: string;
  heading: string;
  lead: string;
}

export interface PortfolioView {
  site: {
    name: string;
    firstName: string;
    initials: string;
    avatar?: string | null;
    role: string;
    location: string;
    url: string;
    description: string;
    email: string;
    phone: string;
    whatsapp: string;
    socials: ViewLink[];
    resume: ViewLink | null;
    availability: { open: boolean; text: string };
    nav: ViewLink[];
  };
  hero: { hi: string; name: [string, string]; tagline: string; where: string; ctas: { label: string; href: string; solid: boolean; external?: boolean }[] };
  about: { kicker: string; heading: string[]; paragraphs: string[] };
  sections: { skills: SectionHead; work: SectionHead; moreWork: SectionHead; experience: SectionHead; education: SectionHead };
  contact: {
    kicker: string;
    heading: string;
    intro: string;
    topics: string[];
    button: string;
    sent: string;
    failed: string;
    directHeading: string;
    form: Record<
      | "nameLabel" | "namePlaceholder" | "emailLabel" | "emailPlaceholder" | "phoneLabel"
      | "phonePlaceholder" | "topicLabel" | "messageLabel" | "messagePlaceholder",
      string
    >;
  };
  recognition: { heading: string; text: string };
  footer: { line: string };
  skills: { area: string; tools: string[]; items: ViewSkill[] }[];
  marquee: string[];
  projects: ViewProject[];
  archive: { heading: string; items: ViewArchiveItem[] }[];
  ringWords: string[];
  jobs: ViewJob[];
  education: { featured: ViewEducation[]; rest: ViewEducation[] };
  /** where the data came from: "db" or "static" (content/*.ts fallback) */
  source: "db" | "static";
}

const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_SHORT = MONTHS_LONG.map((m) => m.slice(0, 3));

/** "2025-11-01" -> "November 2025" (or "Nov 2025" when short). */
export function fmtMonth(d: string | null | undefined, short = false) {
  if (!d) return "";
  const [y, m] = d.split("-").map(Number);
  if (!y || !m) return "";
  return `${(short ? MONTHS_SHORT : MONTHS_LONG)[m - 1]} ${y}`;
}

export function fmtPeriod(start: string | null | undefined, end: string | null | undefined, ongoing: boolean, short = false) {
  const a = fmtMonth(start, short);
  const b = ongoing ? "Present" : fmtMonth(end, short);
  if (a && b) return a === b ? a : `${a} – ${b}`;
  return a || b || "";
}

/** Split "Where I've *worked*" into plain / emphasised parts. */
export function emParts(text: string): { t: string; em: boolean }[] {
  const out: { t: string; em: boolean }[] = [];
  const re = /\*([^*]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: text.slice(last, m.index), em: false });
    out.push({ t: m[1], em: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ t: text.slice(last), em: false });
  return out;
}

export const stripEm = (text: string) => text.replace(/\*([^*]+)\*/g, "$1");

/** True when a work has more to show than its card (opens the details dialog). */
export function hasDetails(p: ViewProject) {
  return Boolean(p.description || p.highlights.length || p.screenshots.length);
}

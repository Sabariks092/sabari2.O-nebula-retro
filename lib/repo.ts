import "server-only";
import { json, q } from "./db";
import { MIGRATIONS, SCHEMA } from "./schema";
import { WORK_DETAILS, WORK_DETAILS_MIGRATION } from "./work-details";
import {
  profileSchema,
  type Asset,
  type Education,
  type Enquiry,
  type EnquiryStatus,
  type Experience,
  type Profile,
  type Skill,
  type SkillCategory,
  type Work,
} from "./types";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Postgres date -> "YYYY-MM-DD" (the driver returns Date objects for `date`). */
const day = (v: unknown): string | null => {
  if (!v) return null;
  if (v instanceof Date) {
    const y = v.getFullYear(), m = String(v.getMonth() + 1).padStart(2, "0"), d = String(v.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(v).slice(0, 10);
};
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? ""));

/* ---------------- setup ---------------- */

export async function initSchema() {
  for (const stmt of SCHEMA) await q(stmt);
}

/** One-time fill of work descriptions, highlights and skills from lib/work-details.ts. */
async function applyWorkDetails() {
  const done = await q(`SELECT 1 FROM schema_migrations WHERE id = $1`, [WORK_DETAILS_MIGRATION]);
  if (done.length) return;
  const rows = await q<Row>(`SELECT id, slug, summary, description, highlights, skills FROM works WHERE slug = ANY($1)`, [
    Object.keys(WORK_DETAILS),
  ]);
  for (const r of rows) {
    const d = WORK_DETAILS[r.slug];
    const description = d.description && (!r.description?.trim() || r.description.trim() === r.summary?.trim()) ? d.description : r.description;
    const highlights: string[] = r.highlights?.length ? r.highlights : (d.highlights ?? []);
    let skills: string[] = r.skills ?? [];
    if (d.skills) {
      if (d.replaceSkills) skills = d.skills;
      else for (const s of d.skills) if (!skills.some((x) => x.toLowerCase() === s.toLowerCase())) skills = [...skills, s];
    }
    await q(`UPDATE works SET description = $2, highlights = $3::jsonb, skills = $4::jsonb, updated_at = now() WHERE id = $1`, [
      r.id, description, json(highlights), json(skills),
    ]);
  }
  await q(`INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT DO NOTHING`, [WORK_DETAILS_MIGRATION]);
}

export async function schemaReady(): Promise<boolean> {
  const r = await q<{ n: number }>(
    `SELECT count(*)::int AS n FROM information_schema.tables
     WHERE table_schema = 'public' AND table_name = ANY($1)`,
    [["profile", "works", "experiences", "skill_categories", "skills", "education", "enquiries"]],
  );
  const ready = r[0]?.n === 7;
  if (ready) await migrate();
  return ready;
}

/** Applies MIGRATIONS once per server instance (retried on the next call if it fails). */
let migrated: Promise<void> | null = null;
export function migrate() {
  migrated ??= (async () => {
    for (const stmt of MIGRATIONS) await q(stmt);
    await applyWorkDetails();
  })().catch((err) => {
    migrated = null;
    throw err;
  });
  return migrated;
}

export async function counts() {
  const [r] = await q<Row>(`SELECT
    (SELECT count(*)::int FROM works) AS works,
    (SELECT count(*)::int FROM works WHERE placement = 'featured' AND published) AS featured,
    (SELECT count(*)::int FROM experiences) AS experiences,
    (SELECT count(*)::int FROM skills) AS skills,
    (SELECT count(*)::int FROM skill_categories) AS categories,
    (SELECT count(*)::int FROM education) AS education,
    (SELECT count(*)::int FROM enquiries) AS enquiries,
    (SELECT count(*)::int FROM enquiries WHERE status = 'new') AS "newEnquiries",
    (SELECT count(*)::int FROM profile) AS profile`);
  return r as {
    works: number; featured: number; experiences: number; skills: number; categories: number;
    education: number; enquiries: number; newEnquiries: number; profile: number;
  };
}

/** Allowed tables for the generic reorder / publish helpers. */
export const ORDERABLE = ["works", "experiences", "skill_categories", "skills", "education"] as const;
export type Orderable = (typeof ORDERABLE)[number];

export async function reorder(table: Orderable, ids: string[]) {
  if (!ORDERABLE.includes(table)) throw new Error("bad table");
  if (!ids.length) return;
  await q(
    `UPDATE ${table} AS t SET sort_order = v.ord
     FROM unnest($1::uuid[]) WITH ORDINALITY AS v(id, ord) WHERE t.id = v.id`,
    [ids],
  );
}

export async function setPublished(table: Exclude<Orderable, "skill_categories">, id: string, published: boolean) {
  if (!ORDERABLE.includes(table) || table === ("skill_categories" as string)) throw new Error("bad table");
  await q(`UPDATE ${table} SET published = $2 WHERE id = $1`, [id, published]);
}

const nextOrder = async (table: Orderable, where = "", params: unknown[] = []) =>
  (await q<{ n: number }>(`SELECT coalesce(max(sort_order), 0)::int + 1 AS n FROM ${table} ${where}`, params))[0].n;

/* ---------------- profile ---------------- */

export async function getProfile(): Promise<Profile | null> {
  const [r] = await q<Row>(`SELECT data FROM profile WHERE id = 1`);
  if (!r) return null;
  const parsed = profileSchema.safeParse(r.data);
  return parsed.success ? parsed.data : (r.data as Profile);
}

export async function saveProfile(p: Profile) {
  await q(
    `INSERT INTO profile (id, data, updated_at) VALUES (1, $1::jsonb, now())
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [json(p)],
  );
}

/* ---------------- works ---------------- */

const toWork = (r: Row): Work => ({
  id: r.id,
  slug: r.slug,
  title: r.title,
  category: r.category,
  kind: r.kind,
  company: r.company,
  companyUrl: r.company_url,
  companyLogo: r.company_logo ?? null,
  role: r.role,
  status: r.status,
  summary: r.summary,
  description: r.description,
  highlights: r.highlights ?? [],
  skills: r.skills ?? [],
  startDate: day(r.start_date),
  endDate: day(r.end_date),
  ongoing: r.ongoing,
  githubUrl: r.github_url,
  liveUrl: r.live_url,
  links: r.links ?? [],
  cover: r.cover,
  screenshots: r.screenshots ?? [],
  accent: r.accent,
  placement: r.placement,
  published: r.published,
  sortOrder: r.sort_order,
  updatedAt: iso(r.updated_at),
});

export async function listWorks(opts: { publishedOnly?: boolean } = {}) {
  const rows = await q<Row>(
    `SELECT * FROM works ${opts.publishedOnly ? "WHERE published" : ""}
     ORDER BY CASE placement WHEN 'featured' THEN 0 ELSE 1 END, sort_order, created_at`,
  );
  return rows.map(toWork);
}

export async function getWork(id: string) {
  const [r] = await q<Row>(`SELECT * FROM works WHERE id = $1`, [id]);
  return r ? toWork(r) : null;
}

export async function upsertWork(w: Omit<Work, "id" | "sortOrder" | "updatedAt"> & { id?: string | null }) {
  const vals = [
    w.slug, w.title, w.category, w.kind, w.company, w.companyUrl, w.role, w.status, w.summary, w.description,
    json(w.highlights), json(w.skills), w.startDate, w.ongoing ? null : w.endDate, w.ongoing, w.githubUrl, w.liveUrl,
    json(w.links), json(w.cover ?? null), json(w.screenshots), w.accent, w.placement, w.published,
    json(w.companyLogo ?? null),
  ];
  if (w.id) {
    const [r] = await q<Row>(
      `UPDATE works SET slug=$2, title=$3, category=$4, kind=$5, company=$6, company_url=$7, role=$8, status=$9,
         summary=$10, description=$11, highlights=$12::jsonb, skills=$13::jsonb, start_date=$14, end_date=$15,
         ongoing=$16, github_url=$17, live_url=$18, links=$19::jsonb, cover=$20::jsonb, screenshots=$21::jsonb,
         accent=$22, placement=$23, published=$24, company_logo=$25::jsonb, updated_at=now()
       WHERE id = $1 RETURNING id`,
      [w.id, ...vals],
    );
    if (!r) throw new Error("Work not found");
    return r.id as string;
  }
  const order = await nextOrder("works");
  const [r] = await q<Row>(
    `INSERT INTO works (slug, title, category, kind, company, company_url, role, status, summary, description,
       highlights, skills, start_date, end_date, ongoing, github_url, live_url, links, cover, screenshots,
       accent, placement, published, company_logo, sort_order)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13,$14,$15,$16,$17,$18::jsonb,$19::jsonb,
       $20::jsonb,$21,$22,$23,$24::jsonb,$25) RETURNING id`,
    [...vals, order],
  );
  return r.id as string;
}

/** Moves a work to another category and/or placement (appended to the end of a new placement). */
export async function moveWork(id: string, to: { category?: string; placement?: "featured" | "archive" }) {
  const [cur] = await q<Row>(`SELECT placement FROM works WHERE id = $1`, [id]);
  if (!cur) throw new Error("Work not found");
  const placement = to.placement ?? cur.placement;
  const order = placement !== cur.placement ? await nextOrder("works", "WHERE placement = $1", [placement]) : null;
  await q(
    `UPDATE works SET category = coalesce($2, category), placement = $3, sort_order = coalesce($4, sort_order),
       updated_at = now() WHERE id = $1`,
    [id, to.category ?? null, placement, order],
  );
}

export async function deleteWork(id: string) {
  const [r] = await q<Row>(`DELETE FROM works WHERE id = $1 RETURNING cover, screenshots, company_logo`, [id]);
  return r ? ([r.cover, r.company_logo, ...(r.screenshots ?? [])].filter(Boolean) as Asset[]) : [];
}

export async function slugTaken(slug: string, exceptId?: string | null) {
  const r = await q(`SELECT 1 FROM works WHERE slug = $1 AND ($2::uuid IS NULL OR id <> $2::uuid)`, [slug, exceptId ?? null]);
  return r.length > 0;
}

/* ---------------- experiences ---------------- */

const toExp = (r: Row): Experience => ({
  id: r.id,
  role: r.role,
  company: r.company,
  companyUrl: r.company_url,
  location: r.location,
  employmentType: r.employment_type,
  workMode: r.work_mode,
  startDate: day(r.start_date),
  endDate: day(r.end_date),
  current: r.current,
  summary: r.summary,
  points: r.points ?? [],
  skills: r.skills ?? [],
  logo: r.logo,
  published: r.published,
  sortOrder: r.sort_order,
});

export async function listExperiences(opts: { publishedOnly?: boolean } = {}) {
  const rows = await q<Row>(
    `SELECT * FROM experiences ${opts.publishedOnly ? "WHERE published" : ""} ORDER BY sort_order, start_date DESC`,
  );
  return rows.map(toExp);
}

export async function getExperience(id: string) {
  const [r] = await q<Row>(`SELECT * FROM experiences WHERE id = $1`, [id]);
  return r ? toExp(r) : null;
}

export async function upsertExperience(e: Omit<Experience, "id" | "sortOrder"> & { id?: string | null }) {
  const vals = [
    e.role, e.company, e.companyUrl, e.location, e.employmentType, e.workMode, e.startDate,
    e.current ? null : e.endDate, e.current, e.summary, json(e.points), json(e.skills), json(e.logo ?? null), e.published,
  ];
  if (e.id) {
    const [r] = await q<Row>(
      `UPDATE experiences SET role=$2, company=$3, company_url=$4, location=$5, employment_type=$6, work_mode=$7,
         start_date=$8, end_date=$9, current=$10, summary=$11, points=$12::jsonb, skills=$13::jsonb, logo=$14::jsonb,
         published=$15, updated_at=now() WHERE id=$1 RETURNING id`,
      [e.id, ...vals],
    );
    if (!r) throw new Error("Experience not found");
    return r.id as string;
  }
  const order = await nextOrder("experiences");
  const [r] = await q<Row>(
    `INSERT INTO experiences (role, company, company_url, location, employment_type, work_mode, start_date, end_date,
       current, summary, points, skills, logo, published, sort_order)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13::jsonb,$14,$15) RETURNING id`,
    [...vals, order],
  );
  return r.id as string;
}

export async function deleteExperience(id: string) {
  const [r] = await q<Row>(`DELETE FROM experiences WHERE id = $1 RETURNING logo`, [id]);
  return r?.logo ? [r.logo as Asset] : [];
}

/* ---------------- skills ---------------- */

const toSkill = (r: Row): Skill => ({
  id: r.id,
  categoryId: r.category_id,
  name: r.name,
  level: r.level,
  years: r.years == null ? null : Number(r.years),
  icon: r.icon,
  inMarquee: r.in_marquee,
  inRing: r.in_ring,
  published: r.published,
  sortOrder: r.sort_order,
});

export async function listSkillCategories(): Promise<SkillCategory[]> {
  const rows = await q<Row>(`SELECT id, name, sort_order FROM skill_categories ORDER BY sort_order, created_at`);
  return rows.map((r) => ({ id: r.id, name: r.name, sortOrder: r.sort_order }));
}

export async function listSkills(opts: { publishedOnly?: boolean } = {}) {
  const rows = await q<Row>(
    `SELECT s.* FROM skills s JOIN skill_categories c ON c.id = s.category_id
     ${opts.publishedOnly ? "WHERE s.published" : ""} ORDER BY c.sort_order, s.sort_order, s.created_at`,
  );
  return rows.map(toSkill);
}

export async function upsertCategory(c: { id?: string | null; name: string }) {
  if (c.id) {
    await q(`UPDATE skill_categories SET name = $2 WHERE id = $1`, [c.id, c.name]);
    return c.id;
  }
  const order = await nextOrder("skill_categories");
  const [r] = await q<Row>(`INSERT INTO skill_categories (name, sort_order) VALUES ($1, $2) RETURNING id`, [c.name, order]);
  return r.id as string;
}

export async function deleteCategory(id: string) {
  const rows = await q<Row>(`SELECT icon FROM skills WHERE category_id = $1 AND icon IS NOT NULL`, [id]);
  await q(`DELETE FROM skill_categories WHERE id = $1`, [id]);
  return rows.map((r) => r.icon as Asset);
}

export async function getSkill(id: string) {
  const [r] = await q<Row>(`SELECT * FROM skills WHERE id = $1`, [id]);
  return r ? toSkill(r) : null;
}

export async function upsertSkill(s: Omit<Skill, "id" | "sortOrder"> & { id?: string | null }) {
  const vals = [s.categoryId, s.name, s.level ?? null, s.years ?? null, json(s.icon ?? null), s.inMarquee, s.inRing, s.published];
  if (s.id) {
    await q(
      `UPDATE skills SET category_id=$2, name=$3, level=$4, years=$5, icon=$6::jsonb, in_marquee=$7, in_ring=$8,
         published=$9 WHERE id=$1`,
      [s.id, ...vals],
    );
    return s.id;
  }
  const order = await nextOrder("skills", "WHERE category_id = $1", [s.categoryId]);
  const [r] = await q<Row>(
    `INSERT INTO skills (category_id, name, level, years, icon, in_marquee, in_ring, published, sort_order)
     VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9) RETURNING id`,
    [...vals, order],
  );
  return r.id as string;
}

/** Moves a skill to another category: to the end, or into the given order of that category's ids. */
export async function moveSkill(id: string, categoryId: string, order?: string[]) {
  const [c] = await q(`SELECT 1 FROM skill_categories WHERE id = $1`, [categoryId]);
  if (!c) throw new Error("Category not found");
  if (order?.length) {
    await q(`UPDATE skills SET category_id = $2 WHERE id = $1`, [id, categoryId]);
    await reorder("skills", order);
  } else {
    const n = await nextOrder("skills", "WHERE category_id = $1", [categoryId]);
    await q(`UPDATE skills SET category_id = $2, sort_order = $3 WHERE id = $1`, [id, categoryId, n]);
  }
}

export async function deleteSkill(id: string) {
  const [r] = await q<Row>(`DELETE FROM skills WHERE id = $1 RETURNING icon`, [id]);
  return r?.icon ? [r.icon as Asset] : [];
}

/* ---------------- education ---------------- */

const toEdu = (r: Row): Education => ({
  id: r.id,
  title: r.title,
  institution: r.institution,
  location: r.location,
  startDate: day(r.start_date),
  endDate: day(r.end_date),
  current: r.current,
  score: r.score,
  description: r.description,
  logo: r.logo ?? null,
  featured: r.featured,
  published: r.published,
  sortOrder: r.sort_order,
});

export async function listEducation(opts: { publishedOnly?: boolean } = {}) {
  const rows = await q<Row>(
    `SELECT * FROM education ${opts.publishedOnly ? "WHERE published" : ""} ORDER BY sort_order, start_date DESC`,
  );
  return rows.map(toEdu);
}

export async function getEducation(id: string) {
  const [r] = await q<Row>(`SELECT * FROM education WHERE id = $1`, [id]);
  return r ? toEdu(r) : null;
}

export async function upsertEducation(e: Omit<Education, "id" | "sortOrder"> & { id?: string | null }) {
  const vals = [
    e.title, e.institution, e.location, e.startDate, e.current ? null : e.endDate, e.current, e.score, e.description,
    e.featured, e.published, json(e.logo ?? null),
  ];
  if (e.id) {
    await q(
      `UPDATE education SET title=$2, institution=$3, location=$4, start_date=$5, end_date=$6, current=$7, score=$8,
         description=$9, featured=$10, published=$11, logo=$12::jsonb, updated_at=now() WHERE id=$1`,
      [e.id, ...vals],
    );
    return e.id;
  }
  const order = await nextOrder("education");
  const [r] = await q<Row>(
    `INSERT INTO education (title, institution, location, start_date, end_date, current, score, description, featured,
       published, logo, sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12) RETURNING id`,
    [...vals, order],
  );
  return r.id as string;
}

export async function deleteEducation(id: string) {
  const [r] = await q<Row>(`DELETE FROM education WHERE id = $1 RETURNING logo`, [id]);
  return r?.logo ? [r.logo as Asset] : [];
}

/* ---------------- enquiries ---------------- */

const toEnquiry = (r: Row): Enquiry => ({
  id: r.id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  topic: r.topic,
  message: r.message,
  status: r.status,
  notes: r.notes,
  ip: r.ip,
  userAgent: r.user_agent,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
});

export async function insertEnquiry(e: {
  name: string; email: string; phone: string; topic: string; message: string; ip: string | null; userAgent: string | null;
}) {
  const [r] = await q<Row>(
    `INSERT INTO enquiries (name, email, phone, topic, message, ip, user_agent)
     VALUES ($1,$2,nullif($3,''),nullif($4,''),$5,$6,$7) RETURNING id`,
    [e.name, e.email, e.phone, e.topic, e.message, e.ip, e.userAgent],
  );
  return r.id as string;
}

/** Recent submissions from the same IP (simple flood guard for the public form). */
export async function recentEnquiriesFrom(ip: string, minutes: number) {
  const [r] = await q<{ n: number }>(
    `SELECT count(*)::int AS n FROM enquiries WHERE ip = $1 AND created_at > now() - make_interval(mins => $2)`,
    [ip, minutes],
  );
  return r.n;
}

export async function listEnquiries(opts: { status?: EnquiryStatus | "all" | "inbox"; search?: string; page?: number; pageSize?: number }) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.status === "inbox" || !opts.status) where.push(`status <> 'archived'`);
  else if (opts.status !== "all") {
    params.push(opts.status);
    where.push(`status = $${params.length}`);
  }
  if (opts.search) {
    params.push(`%${opts.search.replace(/[%_\\]/g, (m) => "\\" + m)}%`);
    const p = `$${params.length}`;
    where.push(`(name ILIKE ${p} OR email ILIKE ${p} OR message ILIKE ${p} OR coalesce(topic,'') ILIKE ${p} OR coalesce(phone,'') ILIKE ${p})`);
  }
  const size = opts.pageSize ?? 25;
  const page = Math.max(1, opts.page ?? 1);
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [rows, total] = await Promise.all([
    q<Row>(`SELECT * FROM enquiries ${w} ORDER BY created_at DESC LIMIT ${size} OFFSET ${(page - 1) * size}`, params),
    q<{ n: number }>(`SELECT count(*)::int AS n FROM enquiries ${w}`, params),
  ]);
  return { items: rows.map(toEnquiry), total: total[0].n, page, pageSize: size };
}

export async function enquiryStatusCounts() {
  const rows = await q<{ status: EnquiryStatus; n: number }>(`SELECT status, count(*)::int AS n FROM enquiries GROUP BY status`);
  const out: Record<string, number> = { new: 0, read: 0, replied: 0, archived: 0 };
  for (const r of rows) out[r.status] = r.n;
  return out as Record<EnquiryStatus, number>;
}

export async function getEnquiry(id: string) {
  const [r] = await q<Row>(`SELECT * FROM enquiries WHERE id = $1`, [id]);
  return r ? toEnquiry(r) : null;
}

export async function updateEnquiry(id: string, patch: { status?: EnquiryStatus; notes?: string }) {
  await q(
    `UPDATE enquiries SET status = coalesce($2, status), notes = coalesce($3, notes), updated_at = now() WHERE id = $1`,
    [id, patch.status ?? null, patch.notes ?? null],
  );
}

export async function bulkEnquiries(ids: string[], action: EnquiryStatus | "delete") {
  if (!ids.length) return;
  if (action === "delete") await q(`DELETE FROM enquiries WHERE id = ANY($1::uuid[])`, [ids]);
  else await q(`UPDATE enquiries SET status = $2, updated_at = now() WHERE id = ANY($1::uuid[])`, [ids, action]);
}

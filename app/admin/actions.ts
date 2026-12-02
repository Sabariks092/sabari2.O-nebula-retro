"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import {
  AuthError,
  authConfigured,
  checkCredentials,
  endSession,
  loginFailed,
  loginSucceeded,
  loginThrottle,
  requireAdmin,
  startSession,
} from "@/lib/auth";
import { destroyAssets, removedAssets } from "@/lib/cloudinary";
import { q } from "@/lib/db";
import * as repo from "@/lib/repo";
import { PORTFOLIO_TAG } from "@/lib/portfolio";
import { buildSeed } from "@/lib/seed";
import {
  ENQUIRY_STATUSES,
  WORK_PLACEMENTS,
  educationSchema,
  experienceSchema,
  profileSchema,
  skillCategorySchema,
  skillSchema,
  workSchema,
  type ActionResult,
} from "@/lib/types";

/* ---------------- plumbing ---------------- */

function zodFields(err: z.ZodError) {
  const fields: Record<string, string> = {};
  for (const i of err.issues) {
    const k = i.path.join(".") || "_";
    if (!fields[k]) fields[k] = i.message;
  }
  return fields;
}

/** Runs an admin mutation: checks the session, maps errors to a result, refreshes the public site. */
async function run<T>(fn: () => Promise<T>, opts: { refresh?: boolean; message?: string } = {}): Promise<ActionResult<T>> {
  try {
    await requireAdmin();
    const data = await fn();
    if (opts.refresh !== false) updateTag(PORTFOLIO_TAG);
    return { ok: true, data, message: opts.message };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    if (err instanceof z.ZodError) {
      const fields = zodFields(err);
      return { ok: false, error: Object.values(fields)[0] ?? "Check the highlighted fields", fields };
    }
    if (err instanceof UserError) return { ok: false, error: err.message };
    console.error("[admin action]", err);
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: /duplicate key/.test(msg) ? "That value is already used by another item." : "Something went wrong: " + msg };
  }
}

class UserError extends Error {}
const uuid = z.string().uuid();

/* ---------------- auth ---------------- */

export async function loginAction(_: unknown, form: FormData): Promise<{ error: string; email?: string } | undefined> {
  if (!authConfigured()) {
    return { error: "Admin login is not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_SESSION_SECRET (32+ chars) in .env." };
  }
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  const email = String(form.get("email") ?? "");
  const wait = loginThrottle(ip);
  if (wait) return { error: `Too many attempts. Try again in ${wait} min.`, email };

  const password = String(form.get("password") ?? "");
  if (!checkCredentials(email, password)) {
    loginFailed(ip);
    await new Promise((r) => setTimeout(r, 600));
    return { error: "Wrong email or password.", email };
  }
  loginSucceeded(ip);
  await startSession(email);
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

/* ---------------- setup ---------------- */

export async function initDatabaseAction() {
  return run(() => repo.initSchema(), { message: "Database tables are ready." });
}

/**
 * Imports content/*.ts into the database. mode "empty" only fills tables that have no rows;
 * "replace" wipes works, experience, skills and education first (enquiries are never touched).
 */
export async function seedAction(mode: "empty" | "replace") {
  return run(async () => {
    await repo.initSchema();
    const seed = buildSeed();
    const c = await repo.counts();
    if (mode === "replace") {
      await q(`DELETE FROM works`);
      await q(`DELETE FROM experiences`);
      await q(`DELETE FROM skill_categories`);
      await q(`DELETE FROM education`);
    }
    const fresh = mode === "replace";
    if (fresh || !c.profile) await repo.saveProfile(seed.profile);
    if (fresh || !c.works) for (const w of seed.works) await repo.upsertWork(w);
    if (fresh || !c.experiences) for (const e of seed.experiences) await repo.upsertExperience(e);
    if (fresh || !c.categories) {
      for (const g of seed.skillGroups) {
        const categoryId = await repo.upsertCategory({ name: g.name });
        for (const s of g.skills) await repo.upsertSkill({ ...s, categoryId });
      }
    }
    if (fresh || !c.education) for (const e of seed.education) await repo.upsertEducation(e);
  }, { message: "Content imported." });
}

/* ---------------- generic ---------------- */

const orderable = z.enum(repo.ORDERABLE);

export async function reorderAction(table: string, ids: string[]) {
  return run(() => repo.reorder(orderable.parse(table), z.array(uuid).parse(ids)));
}

export async function setPublishedAction(table: string, id: string, published: boolean) {
  return run(() =>
    repo.setPublished(z.enum(["works", "experiences", "skills", "education"]).parse(table), uuid.parse(id), !!published),
  );
}

/** Deletes files that were uploaded during an edit and then discarded without saving. */
export async function discardUploadsAction(publicIds: { publicId: string; resourceType?: string; url: string }[]) {
  return run(
    () =>
      destroyAssets(
        publicIds.slice(0, 50).map((a) => ({
          url: a.url,
          publicId: a.publicId,
          resourceType: (["image", "raw", "video"].includes(a.resourceType ?? "") ? a.resourceType : "image") as "image",
        })),
      ),
    { refresh: false },
  );
}

/* ---------------- profile ---------------- */

export async function saveProfileAction(input: unknown) {
  return run(async () => {
    const next = profileSchema.parse(input);
    const prev = await repo.getProfile();
    await repo.saveProfile(next);
    if (prev) await destroyAssets(removedAssets([prev.avatar, prev.resumeFile], [next.avatar, next.resumeFile]));
  }, { message: "Profile saved." });
}

/* ---------------- works ---------------- */

export async function saveWorkAction(input: unknown) {
  return run(async () => {
    const w = workSchema.parse(input);
    if (await repo.slugTaken(w.slug, w.id)) throw new UserError(`The slug "${w.slug}" is already used by another work.`);
    if (w.endDate && w.startDate && w.endDate < w.startDate && !w.ongoing) throw new UserError("End date is before the start date.");
    const prev = w.id ? await repo.getWork(w.id) : null;
    const id = await repo.upsertWork(w);
    if (prev) {
      await destroyAssets(
        removedAssets([prev.cover, prev.companyLogo, ...prev.screenshots], [w.cover, w.companyLogo, ...w.screenshots]),
      );
    }
    return id;
  }, { message: "Work saved." });
}

/** Moves a work to another category and/or placement; `order` (ids of that placement) saves a drag position too. */
export async function moveWorkAction(id: string, to: { category?: string; placement?: string }, order?: string[]) {
  return run(async () => {
    const workId = uuid.parse(id);
    await repo.moveWork(workId, {
      category: to.category == null ? undefined : z.string().trim().max(80).parse(to.category),
      placement: to.placement == null ? undefined : z.enum(WORK_PLACEMENTS).parse(to.placement),
    });
    if (order?.length) await repo.reorder("works", z.array(uuid).max(500).parse(order));
  }, { message: "Work moved." });
}

export async function deleteWorkAction(id: string) {
  return run(async () => destroyAssets(await repo.deleteWork(uuid.parse(id))), { message: "Work deleted." });
}

export async function duplicateWorkAction(id: string) {
  return run(async () => {
    const w = await repo.getWork(uuid.parse(id));
    if (!w) throw new UserError("Work not found");
    let slug = `${w.slug}-copy`;
    for (let n = 2; await repo.slugTaken(slug); n++) slug = `${w.slug}-copy-${n}`;
    // the copy doesn't share uploaded files (deleting one would break the other)
    return repo.upsertWork({ ...w, id: null, slug, title: `${w.title} (copy)`, published: false, cover: null, companyLogo: null, screenshots: [] });
  }, { message: "Work duplicated as a hidden draft." });
}

/* ---------------- experience ---------------- */

export async function saveExperienceAction(input: unknown) {
  return run(async () => {
    const e = experienceSchema.parse(input);
    if (e.endDate && e.startDate && e.endDate < e.startDate && !e.current) throw new UserError("End date is before the start date.");
    if (!e.current && !e.endDate) throw new UserError("Add an end date, or tick “I currently work here”.");
    const prev = e.id ? await repo.getExperience(e.id) : null;
    const id = await repo.upsertExperience(e);
    if (prev) await destroyAssets(removedAssets([prev.logo], [e.logo]));
    return id;
  }, { message: "Experience saved." });
}

export async function deleteExperienceAction(id: string) {
  return run(async () => destroyAssets(await repo.deleteExperience(uuid.parse(id))), { message: "Experience deleted." });
}

/* ---------------- skills ---------------- */

export async function saveCategoryAction(input: unknown) {
  return run(async () => repo.upsertCategory(skillCategorySchema.parse(input)), { message: "Category saved." });
}

export async function deleteCategoryAction(id: string) {
  return run(async () => destroyAssets(await repo.deleteCategory(uuid.parse(id))), { message: "Category deleted." });
}

export async function saveSkillAction(input: unknown) {
  return run(async () => {
    const s = skillSchema.parse(input);
    const prev = s.id ? await repo.getSkill(s.id) : null;
    const id = await repo.upsertSkill(s);
    // a new category: append it there instead of keeping its position number from the old one
    if (prev && prev.categoryId !== s.categoryId) await repo.moveSkill(id, s.categoryId);
    if (prev) await destroyAssets(removedAssets([prev.icon], [s.icon]));
    return id;
  }, { message: "Skill saved." });
}

/** Moves a skill to another category; `order` (that category's ids) keeps the dropped position. */
export async function moveSkillAction(id: string, categoryId: string, order?: string[]) {
  return run(
    () => repo.moveSkill(uuid.parse(id), uuid.parse(categoryId), order ? z.array(uuid).max(500).parse(order) : undefined),
    { message: "Skill moved." },
  );
}

export async function deleteSkillAction(id: string) {
  return run(async () => destroyAssets(await repo.deleteSkill(uuid.parse(id))), { message: "Skill deleted." });
}

/* ---------------- education ---------------- */

export async function saveEducationAction(input: unknown) {
  return run(async () => {
    const e = educationSchema.parse(input);
    if (e.endDate && e.startDate && e.endDate < e.startDate && !e.current) throw new UserError("End date is before the start date.");
    const prev = e.id ? await repo.getEducation(e.id) : null;
    const id = await repo.upsertEducation(e);
    if (prev) await destroyAssets(removedAssets([prev.logo], [e.logo]));
    return id;
  }, { message: "Education saved." });
}

export async function deleteEducationAction(id: string) {
  return run(async () => destroyAssets(await repo.deleteEducation(uuid.parse(id))), { message: "Education deleted." });
}

/* ---------------- enquiries ---------------- */

const enquiryStatus = z.enum(ENQUIRY_STATUSES);

export async function updateEnquiryAction(id: string, patch: { status?: string; notes?: string }) {
  return run(
    () =>
      repo.updateEnquiry(uuid.parse(id), {
        status: patch.status ? enquiryStatus.parse(patch.status) : undefined,
        notes: patch.notes != null ? z.string().max(5000).parse(patch.notes) : undefined,
      }),
    { refresh: false, message: "Saved." },
  );
}

export async function bulkEnquiriesAction(ids: string[], action: string) {
  return run(
    () => repo.bulkEnquiries(z.array(uuid).max(200).parse(ids), z.enum([...ENQUIRY_STATUSES, "delete"]).parse(action)),
    { refresh: false },
  );
}

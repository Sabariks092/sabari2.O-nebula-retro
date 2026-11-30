import type { Metadata } from "next";
import Link from "next/link";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import ExperienceForm from "../ExperienceForm";

export const metadata: Metadata = { title: "New experience" };

export default async function NewExperience() {
  await requireDb();
  const skills = await repo.listSkills();
  return (
    <>
      <header className="adm-head">
        <div>
          <Link className="adm-crumb" href="/admin/experience">← Experience</Link>
          <h1>New experience</h1>
        </div>
      </header>
      <ExperienceForm item={null} skillHints={[...new Set(skills.map((s) => s.name))]} />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import ExperienceForm from "../ExperienceForm";

export const metadata: Metadata = { title: "Edit experience" };

export default async function EditExperience({ params }: { params: Promise<{ id: string }> }) {
  await requireDb();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [item, skills] = await Promise.all([repo.getExperience(id), repo.listSkills()]);
  if (!item) notFound();
  return (
    <>
      <header className="adm-head">
        <div>
          <Link className="adm-crumb" href="/admin/experience">← Experience</Link>
          <h1>{item.role}</h1>
          <p>{item.company}</p>
        </div>
      </header>
      <ExperienceForm item={item} skillHints={[...new Set(skills.map((s) => s.name))]} />
    </>
  );
}

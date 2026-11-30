import type { Metadata } from "next";
import Link from "next/link";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import ExperienceList from "./ExperienceList";

export const metadata: Metadata = { title: "Experience" };

export default async function ExperiencePage() {
  await requireDb();
  const items = await repo.listExperiences();
  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Experience</h1>
          <p>Jobs and roles on the Experience timeline, in the order shown here.</p>
        </div>
        <Link className="adm-btn primary" href="/admin/experience/new">+ New experience</Link>
      </header>
      <ExperienceList items={items} />
    </>
  );
}

import type { Metadata } from "next";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import SkillsManager from "./SkillsManager";

export const metadata: Metadata = { title: "Skills" };

export default async function SkillsPage() {
  await requireDb();
  const [categories, skills] = await Promise.all([repo.listSkillCategories(), repo.listSkills()]);
  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Skills</h1>
          <p>Grouped by category on the Skills section. Flag skills for the scrolling band (<b>Band</b>) and the word ring around the planet (<b>Ring</b>).</p>
        </div>
      </header>
      <SkillsManager categories={categories} skills={skills} />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import WorkForm from "../WorkForm";
import { hintsFrom } from "../hints";

export const metadata: Metadata = { title: "New work" };

export default async function NewWork() {
  await requireDb();
  const [works, skills] = await Promise.all([repo.listWorks(), repo.listSkills()]);
  return (
    <>
      <header className="adm-head">
        <div>
          <Link className="adm-crumb" href="/admin/works">← Works</Link>
          <h1>New work</h1>
        </div>
      </header>
      <WorkForm work={null} hints={hintsFrom(works, skills.map((s) => s.name))} />
    </>
  );
}

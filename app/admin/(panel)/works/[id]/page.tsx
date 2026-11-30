import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import WorkForm from "../WorkForm";
import { hintsFrom } from "../hints";

export const metadata: Metadata = { title: "Edit work" };

export default async function EditWork({ params }: { params: Promise<{ id: string }> }) {
  await requireDb();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [work, works, skills] = await Promise.all([repo.getWork(id), repo.listWorks(), repo.listSkills()]);
  if (!work) notFound();
  return (
    <>
      <header className="adm-head">
        <div>
          <Link className="adm-crumb" href="/admin/works">← Works</Link>
          <h1>{work.title}</h1>
          <p>Last updated {work.updatedAt ? new Date(work.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—"}</p>
        </div>
      </header>
      <WorkForm work={work} hints={hintsFrom(works, skills.map((s) => s.name))} />
    </>
  );
}

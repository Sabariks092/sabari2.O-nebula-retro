import type { Metadata } from "next";
import Link from "next/link";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import WorksList from "./WorksList";

export const metadata: Metadata = { title: "Works" };

export default async function WorksPage() {
  await requireDb();
  const works = await repo.listWorks();
  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Works</h1>
          <p>
            <b>Featured</b> works sit on the 3D card ring and the Work carousel. <b>Archive</b> works are listed under “More work”, grouped by category.
          </p>
        </div>
        <Link className="adm-btn primary" href="/admin/works/new">+ New work</Link>
      </header>
      <WorksList works={works} />
    </>
  );
}

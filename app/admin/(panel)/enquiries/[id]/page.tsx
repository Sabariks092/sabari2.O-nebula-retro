import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import EnquiryDetail from "./EnquiryDetail";

export const metadata: Metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireDb();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [e, profile] = await Promise.all([repo.getEnquiry(id), repo.getProfile()]);
  if (!e) notFound();
  return (
    <>
      <header className="adm-head">
        <div>
          <Link className="adm-crumb" href="/admin/enquiries">← Enquiries</Link>
          <h1>{e.name}</h1>
          <p>{e.topic || "Enquiry"} · {new Date(e.createdAt).toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" })}</p>
        </div>
      </header>
      <EnquiryDetail e={e} myName={profile?.firstName || profile?.name || ""} />
    </>
  );
}

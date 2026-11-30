import type { Metadata } from "next";
import Link from "next/link";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import { ENQUIRY_STATUSES, type EnquiryStatus } from "@/lib/types";
import EnquiryTable from "./EnquiryTable";

export const metadata: Metadata = { title: "Enquiries" };

type Tab = EnquiryStatus | "inbox" | "all";
const TABS: { key: Tab; label: string }[] = [
  { key: "inbox", label: "Inbox" },
  { key: "new", label: "New" },
  { key: "read", label: "Read" },
  { key: "replied", label: "Replied" },
  { key: "archived", label: "Archived" },
  { key: "all", label: "All" },
];

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireDb();
  const sp = await searchParams;
  const status: Tab = (["inbox", "all", ...ENQUIRY_STATUSES] as string[]).includes(sp.status ?? "") ? (sp.status as Tab) : "inbox";
  const search = (sp.q ?? "").slice(0, 100);
  const page = Math.max(1, Number(sp.page) || 1);
  const [list, counts] = await Promise.all([repo.listEnquiries({ status, search, page, pageSize: 25 }), repo.enquiryStatusCounts()]);
  const total = counts.new + counts.read + counts.replied + counts.archived;
  const countFor = (t: Tab) => (t === "inbox" ? total - counts.archived : t === "all" ? total : counts[t]);
  const href = (p: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    const m = { status, q: search || undefined, page: undefined, ...p };
    for (const [k, v] of Object.entries(m)) if (v !== undefined && v !== "" && !(k === "status" && v === "inbox") && !(k === "page" && String(v) === "1")) u.set(k, String(v));
    const s = u.toString();
    return `/admin/enquiries${s ? `?${s}` : ""}`;
  };
  const pages = Math.max(1, Math.ceil(list.total / list.pageSize));

  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Enquiries</h1>
          <p>Messages sent through the contact form on your site.</p>
        </div>
      </header>
      <section className="adm-card">
        <nav className="adm-tabs" style={{ margin: 0, padding: "0 10px" }} aria-label="Status">
          {TABS.map((t) => (
            <Link key={t.key} href={href({ status: t.key, page: undefined })} aria-current={status === t.key ? "page" : undefined}>
              {t.label}
              <span className="count">{countFor(t.key)}</span>
            </Link>
          ))}
        </nav>
        <form className="adm-toolbar" action="/admin/enquiries">
          {status !== "inbox" && <input type="hidden" name="status" value={status} />}
          <input className="adm-input" name="q" defaultValue={search} placeholder="Search name, email, message…" />
          <button className="adm-btn sm">Search</button>
          {search && <Link className="adm-btn sm ghost" href={href({ q: undefined })}>Clear</Link>}
        </form>
        <EnquiryTable items={list.items} />
        <div className="adm-pager">
          <span>
            {list.total ? `${(page - 1) * list.pageSize + 1}–${Math.min(page * list.pageSize, list.total)} of ${list.total}` : "0 results"}
          </span>
          <span className="adm-actions">
            {page > 1 ? <Link className="adm-btn sm" href={href({ page: page - 1 })}>← Newer</Link> : <span className="adm-btn sm" aria-disabled="true" style={{ opacity: 0.4 }}>← Newer</span>}
            {page < pages ? <Link className="adm-btn sm" href={href({ page: page + 1 })}>Older →</Link> : <span className="adm-btn sm" aria-disabled="true" style={{ opacity: 0.4 }}>Older →</span>}
          </span>
        </div>
      </section>
    </>
  );
}

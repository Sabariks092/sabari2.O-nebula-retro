"use client";

import Link from "next/link";
import { useState } from "react";
import { bulkEnquiriesAction } from "../../actions";
import { useAction } from "@/components/admin/toast";
import type { Enquiry } from "@/lib/types";

export const statusClass = (s: string) => (s === "new" ? "accent" : s === "replied" ? "ok" : s === "archived" ? "" : "warn");

const when = (d: string) => {
  const t = new Date(d);
  const diff = (Date.now() - t.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  return t.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: t.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
};

export default function EnquiryTable({ items }: { items: Enquiry[] }) {
  const [sel, setSel] = useState<string[]>([]);
  const [run, pending] = useAction();
  const all = items.length > 0 && sel.length === items.length;
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const bulk = async (action: string) => {
    const r = await run(() => bulkEnquiriesAction(sel, action), {
      confirm: action === "delete" ? `Delete ${sel.length} enquir${sel.length === 1 ? "y" : "ies"} permanently?` : undefined,
      success: action === "delete" ? "Deleted" : `Marked as ${action}`,
    });
    if (r?.ok) setSel([]);
  };

  if (!items.length) return <p className="adm-empty"><b>Nothing here</b>New messages from your contact form will show up in the inbox.</p>;

  return (
    <>
      {sel.length > 0 && (
        <div className="adm-toolbar" style={{ background: "var(--panel-2)" }}>
          <span>{sel.length} selected</span>
          <button className="adm-btn sm" disabled={pending} onClick={() => bulk("read")}>Mark read</button>
          <button className="adm-btn sm" disabled={pending} onClick={() => bulk("new")}>Mark unread</button>
          <button className="adm-btn sm" disabled={pending} onClick={() => bulk("replied")}>Mark replied</button>
          <button className="adm-btn sm" disabled={pending} onClick={() => bulk("archived")}>Archive</button>
          <button className="adm-btn sm danger" disabled={pending} onClick={() => bulk("delete")}>Delete</button>
        </div>
      )}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th className="narrow">
                <input type="checkbox" aria-label="Select all" checked={all} onChange={() => setSel(all ? [] : items.map((i) => i.id))} />
              </th>
              <th>From</th>
              <th>Message</th>
              <th className="narrow">Status</th>
              <th className="narrow">Received</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id} className={e.status === "new" ? "adm-row-unread" : undefined}>
                <td className="narrow">
                  <input type="checkbox" aria-label={`Select ${e.name}`} checked={sel.includes(e.id)} onChange={() => toggle(e.id)} />
                </td>
                <td>
                  <Link href={`/admin/enquiries/${e.id}`}>
                    <div className="t-title">{e.name}</div>
                    <div className="t-sub">{e.email}{e.phone ? ` · ${e.phone}` : ""}</div>
                  </Link>
                </td>
                <td>
                  <Link href={`/admin/enquiries/${e.id}`}>
                    {e.topic && <span className="adm-badge" style={{ marginRight: 6, textTransform: "none" }}>{e.topic}</span>}
                    <span className="t-sub adm-clip" style={{ display: "-webkit-box" }}>{e.message}</span>
                  </Link>
                </td>
                <td className="narrow"><span className={`adm-badge dot ${statusClass(e.status)}`}>{e.status}</span></td>
                <td className="narrow t-sub" title={new Date(e.createdAt).toLocaleString("en-IN")}>{when(e.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

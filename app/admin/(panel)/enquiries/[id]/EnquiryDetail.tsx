"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { bulkEnquiriesAction, updateEnquiryAction } from "../../../actions";
import { useAction } from "@/components/admin/toast";
import { ENQUIRY_STATUSES, type Enquiry } from "@/lib/types";
import { statusClass } from "../EnquiryTable";

export default function EnquiryDetail({ e, myName }: { e: Enquiry; myName: string }) {
  const router = useRouter();
  const [run, pending] = useAction();
  const [notes, setNotes] = useState(e.notes);
  const opened = useRef(false);

  // opening a new enquiry marks it as read
  useEffect(() => {
    if (e.status === "new" && !opened.current) {
      opened.current = true;
      void updateEnquiryAction(e.id, { status: "read" }).then(() => router.refresh());
    }
  }, [e.id, e.status, router]);

  const subject = encodeURIComponent(`Re: ${e.topic || "your message"}`);
  const body = encodeURIComponent(
    `Hi ${e.name.split(" ")[0]},\n\nThanks for reaching out.\n\n\n${myName ? `— ${myName}\n` : ""}\n> ${e.message.split("\n").join("\n> ")}`,
  );
  const phone = e.phone?.replace(/[^\d+]/g, "") ?? "";

  return (
    <div className="adm-two">
      <div className="adm-stack">
        <section className="adm-card">
          <div className="adm-card-h">
            <h2>Message</h2>
            <span className={`adm-badge dot ${statusClass(e.status)}`}>{e.status}</span>
          </div>
          <div className="adm-card-b">
            <p className="adm-message">{e.message}</p>
          </div>
          <div className="adm-pager" style={{ justifyContent: "flex-start", flexWrap: "wrap" }}>
            <a className="adm-btn primary" href={`mailto:${e.email}?subject=${subject}&body=${body}`}
              onClick={() => e.status !== "replied" && run(() => updateEnquiryAction(e.id, { status: "replied" }), { success: false })}>
              Reply by email
            </a>
            {phone && <a className="adm-btn" href={`https://wa.me/${phone.replace(/^\+/, "")}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
            {phone && <a className="adm-btn" href={`tel:${phone}`}>Call</a>}
            <button className="adm-btn" onClick={() => navigator.clipboard.writeText(e.email).then(() => run(async () => ({ ok: true }), { success: "Email copied", refresh: false }))}>
              Copy email
            </button>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-h">
            <h2>Private notes</h2>
            <p>Only visible here</p>
          </div>
          <div className="adm-card-b adm-stack" style={{ gap: 10 }}>
            <div className="adm-field">
              <textarea rows={4} value={notes} onChange={(ev) => setNotes(ev.target.value)} placeholder="Follow-up, budget, next steps…" maxLength={5000} />
            </div>
            <div>
              <button className="adm-btn" disabled={pending || notes === e.notes} onClick={() => run(() => updateEnquiryAction(e.id, { notes }), { success: "Notes saved" })}>
                Save notes
              </button>
            </div>
          </div>
        </section>
      </div>

      <aside className="adm-stack">
        <section className="adm-card">
          <div className="adm-card-h"><h2>Details</h2></div>
          <dl className="adm-card-b adm-kv" style={{ margin: 0 }}>
            <dt>Name</dt><dd>{e.name}</dd>
            <dt>Email</dt><dd><a href={`mailto:${e.email}`}>{e.email}</a></dd>
            <dt>Phone</dt><dd>{e.phone || "—"}</dd>
            <dt>Topic</dt><dd>{e.topic || "—"}</dd>
            <dt>Received</dt><dd>{new Date(e.createdAt).toLocaleString("en-IN")}</dd>
            <dt>Updated</dt><dd>{new Date(e.updatedAt).toLocaleString("en-IN")}</dd>
            <dt>IP</dt><dd className="adm-mono">{e.ip || "—"}</dd>
            <dt>Browser</dt><dd className="adm-muted" style={{ fontSize: 12 }}>{e.userAgent || "—"}</dd>
          </dl>
        </section>
        <section className="adm-card">
          <div className="adm-card-h"><h2>Status</h2></div>
          <div className="adm-card-b adm-stack" style={{ gap: 10 }}>
            <div className="adm-seg" role="group" aria-label="Status">
              {ENQUIRY_STATUSES.map((s) => (
                <button key={s} type="button" aria-pressed={e.status === s} disabled={pending}
                  onClick={() => run(() => updateEnquiryAction(e.id, { status: s }), { success: `Marked as ${s}` })}>{s}</button>
              ))}
            </div>
            <button className="adm-btn danger" disabled={pending}
              onClick={async () => {
                const r = await run(() => bulkEnquiriesAction([e.id], "delete"), { confirm: "Delete this enquiry permanently?", refresh: false, success: "Deleted" });
                if (r?.ok) router.replace("/admin/enquiries");
              }}>Delete enquiry</button>
          </div>
        </section>
      </aside>
    </div>
  );
}

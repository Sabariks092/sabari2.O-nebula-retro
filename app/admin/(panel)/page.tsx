import type { Metadata } from "next";
import Link from "next/link";
import { authConfigured } from "@/lib/auth";
import { verifyCloudinary } from "@/lib/cloudinary";
import { dbState } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import SetupPanel from "./SetupPanel";

export const metadata: Metadata = { title: "Dashboard" };

const fmt = (d: string) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default async function Dashboard() {
  const db = await dbState();
  const cld = await verifyCloudinary();
  const counts = db.ready ? await repo.counts() : null;
  const recent = db.ready ? (await repo.listEnquiries({ status: "inbox", pageSize: 6 })).items : [];

  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Dashboard</h1>
          <p>Everything on your portfolio comes from here. Changes go live as soon as you save.</p>
        </div>
      </header>

      {(!db.ready || !counts?.profile) && (
        <SetupPanel configured={db.configured} ready={db.ready} error={db.error} hasProfile={!!counts?.profile} />
      )}

      {counts && (
        <div className="adm-stats">
          <Link className="adm-stat" href="/admin/enquiries">
            <b>{counts.newEnquiries}</b>
            <span>new enquiries · <em>{counts.enquiries} total</em></span>
          </Link>
          <Link className="adm-stat" href="/admin/works">
            <b>{counts.works}</b>
            <span>works · <em>{counts.featured} featured</em></span>
          </Link>
          <Link className="adm-stat" href="/admin/experience">
            <b>{counts.experiences}</b>
            <span>experience entries</span>
          </Link>
          <Link className="adm-stat" href="/admin/skills">
            <b>{counts.skills}</b>
            <span>skills · <em>{counts.categories} categories</em></span>
          </Link>
          <Link className="adm-stat" href="/admin/education">
            <b>{counts.education}</b>
            <span>education entries</span>
          </Link>
        </div>
      )}

      <div className="adm-two">
        <section className="adm-card">
          <div className="adm-card-h">
            <h2>Latest enquiries</h2>
            <Link className="adm-btn sm" href="/admin/enquiries">Open inbox</Link>
          </div>
          {recent.length ? (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <tbody>
                  {recent.map((e) => (
                    <tr key={e.id} className={e.status === "new" ? "adm-row-unread" : undefined}>
                      <td>
                        <Link href={`/admin/enquiries/${e.id}`}>
                          <div className="t-title">{e.name}</div>
                          <div className="t-sub adm-clip">{e.topic ? `${e.topic} · ` : ""}{e.message}</div>
                        </Link>
                      </td>
                      <td className="narrow t-sub">{fmt(e.createdAt)}</td>
                      <td className="narrow">
                        <span className={`adm-badge dot ${e.status === "new" ? "accent" : e.status === "replied" ? "ok" : ""}`}>{e.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="adm-empty">
              <b>No enquiries yet</b>
              Messages from the contact form on your site land here.
            </p>
          )}
        </section>

        <aside className="adm-card">
          <div className="adm-card-h">
            <h2>Connections</h2>
          </div>
          <div className="adm-card-b adm-stack" style={{ gap: 12 }}>
            <Status ok={db.ready} label="Neon database" detail={db.ready ? "Connected" : db.configured ? db.error ?? "Tables not created" : "DATABASE_URI missing"} />
            <Status ok={cld.ok} label="Cloudinary" detail={cld.message} />
            <Status ok={authConfigured()} label="Admin login" detail="ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_SESSION_SECRET" />
            <hr className="adm-sep" />
            <Link className="adm-btn" href="/admin/profile">Edit contact info & resume</Link>
            <Link className="adm-btn" href="/admin/works/new">Add a work</Link>
          </div>
        </aside>
      </div>
    </>
  );
}

function Status({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <div className="adm-row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
      <div style={{ minWidth: 0 }}>
        <div>{label}</div>
        <div className="t-sub adm-muted" style={{ fontSize: 12, overflowWrap: "anywhere" }}>{detail}</div>
      </div>
      <span className={`adm-badge dot ${ok ? "ok" : "bad"}`}>{ok ? "ok" : "check"}</span>
    </div>
  );
}

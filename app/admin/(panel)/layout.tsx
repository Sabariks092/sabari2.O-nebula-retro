import { requireAdminPage } from "@/lib/auth";
import { dbConfigured } from "@/lib/db";
import * as repo from "@/lib/repo";
import { Toaster } from "@/components/admin/toast";
import { logoutAction } from "../actions";
import SideNav from "./SideNav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminPage();
  let newEnquiries = 0;
  if (dbConfigured()) {
    try {
      if (await repo.schemaReady()) newEnquiries = (await repo.enquiryStatusCounts()).new;
    } catch {
      /* dashboard shows the connection error */
    }
  }
  return (
    <div className="adm-shell">
      <aside className="adm-side">
        <a className="adm-brand" href="/admin">
          <i>SA</i>
          <span>
            Super admin
            <small>Portfolio control panel</small>
          </span>
        </a>
        <SideNav newEnquiries={newEnquiries} />
        <div className="adm-side-foot">
          <span className="who" title={session.email}>{session.email}</span>
          <a className="adm-btn sm ghost" href="/" target="_blank" rel="noopener noreferrer">View site ↗</a>
          <form action={logoutAction}>
            <button className="adm-btn sm ghost" type="submit">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="adm-main">
        <div className="adm-page">{children}</div>
      </main>
      <Toaster />
    </div>
  );
}

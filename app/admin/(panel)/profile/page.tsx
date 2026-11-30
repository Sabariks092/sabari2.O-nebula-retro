import type { Metadata } from "next";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import { buildSeed } from "@/lib/seed";
import ProfileForm from "./ProfileForm";

export const metadata: Metadata = { title: "Profile & contact" };

export default async function ProfilePage() {
  await requireDb();
  const profile = (await repo.getProfile()) ?? buildSeed().profile;
  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Profile & contact</h1>
          <p>Your identity, contact details, resume, and the text of every section on the site.</p>
        </div>
      </header>
      <ProfileForm initial={profile} />
    </>
  );
}

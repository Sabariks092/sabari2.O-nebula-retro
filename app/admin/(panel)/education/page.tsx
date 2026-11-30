import type { Metadata } from "next";
import { requireDb } from "@/lib/admin-data";
import * as repo from "@/lib/repo";
import EducationManager from "./EducationManager";

export const metadata: Metadata = { title: "Education" };

export default async function EducationPage() {
  await requireDb();
  const items = await repo.listEducation();
  return <EducationManager items={items} />;
}

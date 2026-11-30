import type { Metadata } from "next";
import { authConfigured } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="adm-login">
      <LoginForm next={next ?? ""} configured={authConfigured()} />
    </main>
  );
}

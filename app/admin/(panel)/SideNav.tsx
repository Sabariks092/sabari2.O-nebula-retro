"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Dashboard", ico: "◧" },
  { href: "/admin/profile", label: "Profile & contact", ico: "◉" },
  { href: "/admin/works", label: "Works", ico: "▦" },
  { href: "/admin/experience", label: "Experience", ico: "◆" },
  { href: "/admin/skills", label: "Skills", ico: "✦" },
  { href: "/admin/education", label: "Education", ico: "◎" },
  { href: "/admin/enquiries", label: "Enquiries", ico: "✉" },
];

export default function SideNav({ newEnquiries }: { newEnquiries: number }) {
  const path = usePathname();
  return (
    <nav className="adm-nav" aria-label="Admin">
      {ITEMS.map((it) => {
        const on = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
        return (
          <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined}>
            <span className="ico" aria-hidden="true">{it.ico}</span>
            {it.label}
            {it.href === "/admin/enquiries" && newEnquiries > 0 && <span className="count">{newEnquiries}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

import type { Metadata } from "next";
import Backdrop from "@/components/backdrop/Backdrop";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import RevealObserver from "@/components/ui/RevealObserver";
import { getPortfolio } from "@/lib/portfolio";
import "../globals.css";
import "../ui.css";
import "../retro.css";

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getPortfolio();
  const title = `${site.name} | ${site.role}`;
  return {
    title,
    description: site.description,
    authors: [{ name: site.name }],
    metadataBase: site.url ? new URL(site.url) : undefined,
    openGraph: { title, description: site.description, type: "website" },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const data = await getPortfolio();
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Backdrop projects={data.projects} ringWords={data.ringWords} />
      <Header site={data.site} />
      <main id="main">{children}</main>
      <Footer site={data.site} footer={data.footer} />
      <RevealObserver />
    </>
  );
}

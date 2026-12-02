import { NextResponse, type NextRequest } from "next/server";
import { getPortfolio } from "@/lib/portfolio";
import type { PortfolioView, ViewProject } from "@/lib/view";

function corsHeaders(req: NextRequest): HeadersInit {
  const requestedHeaders = req.headers.get("access-control-request-headers");
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": requestedHeaders || "Content-Type, Accept, Authorization",
    "Access-Control-Max-Age": "86400",
  };
}

function toAbsoluteUrl(url: string | null | undefined, origin: string): string | null {
  if (!url) return null;
  if (url.startsWith("/") && !url.startsWith("//")) return `${origin}${url}`;
  return url;
}

function resolveProjectAssets(project: ViewProject, origin: string): ViewProject {
  return {
    ...project,
    image: toAbsoluteUrl(project.image, origin),
    companyLogo: toAbsoluteUrl(project.companyLogo, origin),
    screenshots: project.screenshots.map((s) => ({
      ...s,
      url: toAbsoluteUrl(s.url, origin) ?? s.url,
    })),
  };
}

function resolveAssets(data: PortfolioView, origin: string): PortfolioView {
  return {
    ...data,
    site: {
      ...data.site,
      avatar: toAbsoluteUrl(data.site.avatar, origin),
      resume: data.site.resume
        ? { ...data.site.resume, href: toAbsoluteUrl(data.site.resume.href, origin) ?? data.site.resume.href }
        : null,
    },
    hero: {
      ...data.hero,
      ctas: data.hero.ctas.map((c) => ({
        ...c,
        href: toAbsoluteUrl(c.href, origin) ?? c.href,
      })),
    },
    skills: data.skills.map((group) => ({
      ...group,
      items: group.items.map((item) => ({
        ...item,
        icon: toAbsoluteUrl(item.icon, origin),
      })),
    })),
    projects: data.projects.map((p) => resolveProjectAssets(p, origin)),
    archive: data.archive.map((group) => ({
      ...group,
      items: group.items.map((item) => ({
        ...item,
        project: resolveProjectAssets(item.project, origin),
      })),
    })),
    jobs: data.jobs.map((job) => ({
      ...job,
      logo: toAbsoluteUrl(job.logo, origin),
    })),
    education: {
      featured: data.education.featured.map((e) => ({ ...e, logo: toAbsoluteUrl(e.logo, origin) })),
      rest: data.education.rest.map((e) => ({ ...e, logo: toAbsoluteUrl(e.logo, origin) })),
    },
  };
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(req),
  });
}

function getOrigin(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "") || "https";
  return host ? `${proto}://${host}` : req.nextUrl.origin;
}

export async function GET(req: NextRequest) {
  try {
    const data = await getPortfolio();
    const payload = resolveAssets(data, getOrigin(req));

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        ...corsHeaders(req),
        "Cache-Control": "public, max-age=0, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[api/portfolio] failed to load portfolio:", err);
    return NextResponse.json(
      { error: "Failed to load portfolio data" },
      { status: 500, headers: corsHeaders(req) },
    );
  }
}

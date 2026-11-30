import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Skills from "@/components/sections/Skills";
import WorkSection from "@/components/sections/WorkSection";
import MoreWork from "@/components/sections/MoreWork";
import Experience from "@/components/sections/Experience";
import Education from "@/components/sections/Education";
import Contact from "@/components/sections/Contact";
import { getPortfolio } from "@/lib/portfolio";

/** Each section carries a data-scene that drives the 3D world behind it. Content comes from the admin panel. */
export default async function Home() {
  const d = await getPortfolio();
  return (
    <>
      <Hero hero={d.hero} availability={d.site.availability} />
      <About about={d.about} site={d.site} />
      <Skills head={d.sections.skills} skills={d.skills} marquee={d.marquee} />
      {d.projects.length > 0 && <WorkSection head={d.sections.work} projects={d.projects} />}
      {d.archive.length > 0 && <MoreWork head={d.sections.moreWork} archive={d.archive} />}
      {d.jobs.length > 0 && <Experience head={d.sections.experience} jobs={d.jobs} recognition={d.recognition} />}
      {d.education.featured.length + d.education.rest.length > 0 && (
        <Education head={d.sections.education} education={d.education} />
      )}
      <Contact contact={d.contact} site={d.site} />
    </>
  );
}

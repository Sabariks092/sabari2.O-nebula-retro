export const experienceIntro = {
  kicker: "Experience",
  heading: "Where I've worked",
  lead:
    "I've had the opportunity to work in small development teams where I could take ownership of more than just individual tasks. That experience helped me understand the complete software development lifecycle — from understanding requirements to deploying and maintaining applications in production.",
};

export interface Job {
  role: string;
  company: string;
  place: string;
  period: string;
  current?: boolean;
  summary: string;
  points: string[];
}

export const jobs: Job[] = [
  {
    role: "Full Stack Developer",
    company: "Achariya World Class Education",
    place: "Villianur, Puducherry",
    period: "November 2025 – Present",
    current: true,
    summary: "Currently working on developing and maintaining software platforms across education and business operations.",
    points: [
      "Independently develop, deploy and maintain 10+ production web platforms across multiple domains and subdomains.",
      "Build full-stack applications, including learning management systems, online examination platforms, careers portals and partnership platforms.",
      "Developed an end-to-end MERN-based e-commerce platform from scratch, including authentication, REST APIs, database workflows and third-party payment integrations.",
      "Design and implement backend APIs, database structures, authentication systems, JWT authorization and role-based access control.",
      "Develop administrative dashboards and operational workflows for students, partners and internal teams.",
      "Manage production deployments, server administration, domain configuration, migrations and ongoing application maintenance.",
      "Troubleshoot production issues and implement long-term improvements to application reliability and maintainability.",
    ],
  },
  {
    role: "Junior Full Stack Developer",
    company: "Agam Creative Studio",
    place: "Kathirkaamam, Puducherry",
    period: "March 2025 – October 2025",
    summary:
      "Started my professional development journey as the second developer in the company, contributing to the transition from traditional website development towards modern component-driven applications.",
    points: [
      "Helped modernize legacy WordPress, HTML and PHP-based projects by introducing React-based development.",
      "Built and delivered production websites across multiple industries and business domains.",
      "Introduced reusable frontend components and development patterns that contributed to approximately 50% higher production capacity.",
      "Collaborated with the digital marketing team on technical SEO and code-level website optimization.",
      "Handled client requirements, customizations, hosting, server configuration, deployment and production support.",
      "Worked across multiple concurrent projects, taking responsibility from initial implementation through delivery and maintenance.",
    ],
  },
];

export const recognition = {
  heading: "Recognition",
  text: "Soul Sync, Simplar Academy Hall of Fame 2025.",
};

export const education = {
  kicker: "Education",
  heading: "Where it started",
  degree: {
    title: "B.E. in Computer Science and Engineering",
    school: "Surya Group of Institutions, Villupuram",
    period: "Oct 2020 to May 2024",
    score: "CGPA 7.71",
    text: "This is where I built my base in data structures, algorithms, object-oriented programming, databases, operating systems and computer networks.",
  },
  schooling: [
    {
      course: "HSC (Class 12), Science with Computer Science",
      school: "St. Joseph's Higher Secondary School, Cuddalore",
      period: "Jun 2019 to Apr 2020",
      score: "72.6%",
    },
    {
      course: "SSLC (Class 10)",
      school: "St. Joseph's Higher Secondary School, Cuddalore",
      period: "Apr 2017 to Apr 2018",
      score: "86.8%",
    },
  ],
};

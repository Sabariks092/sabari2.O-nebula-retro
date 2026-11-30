export const skillsIntro = {
  kicker: "Skills",
  heading: "What I work with",
  lead: "I pick tools based on what the project needs. These are the ones I reach for.",
};

export const skills: { area: string; tools: string[] }[] = [
  { area: "Frontend", tools: ["React", "Next.js", "TypeScript", "JavaScript", "HTML", "CSS", "Tailwind CSS", "Bootstrap"] },
  { area: "State management", tools: ["Redux Toolkit", "Zustand"] },
  { area: "Mobile", tools: ["React Native", "Expo"] },
  { area: "Backend", tools: ["Node.js", "Express", "REST APIs", "Socket.IO", "MERN stack"] },
  { area: "Databases", tools: ["MongoDB", "PostgreSQL", "SQLite", "Firebase"] },
  { area: "Auth and integrations", tools: ["JWT", "OAuth", "Role-based access control", "Webhooks", "Payment integrations"] },
  { area: "Desktop and tooling", tools: ["Electron", "Node.js command-line tools", "Google Apps Script"] },
  { area: "Delivery", tools: ["Git", "GitHub", "CI/CD", "Deployment", "Server management"] },
  { area: "Design", tools: ["Figma"] },
];

/** Short names for the scrolling band. */
export const marquee = [
  "React", "Next.js", "TypeScript", "React Native", "Expo", "Node.js", "Express",
  "MongoDB", "PostgreSQL", "Firebase", "Socket.IO", "Electron", "Tailwind CSS", "Figma",
];

/**
 * Projects. Source: "Sabari — Portfolio Website Content.md" (Work section).
 *
 * `projects` are the headline projects: they sit on the 3D card ring around the globe
 * and step through the pinned Work carousel. `archive` holds the rest of the work list.
 *
 * image: optional screenshot in /public (e.g. "/projects/cardigo.webp", ~1600x1000).
 *        Without one, a styled placeholder card is generated from the title + accent colour.
 */
export interface ProjectLink {
  label: string;
  href: string;
}

export interface Project {
  slug: string;
  title: string;
  category: string; // short label, e.g. "Mobile app"
  status?: string; // e.g. "In development, Android first"
  summary: string;
  tags: string[];
  links: ProjectLink[];
  image?: string;
  accent: string;
}

export const workIntro = {
  kicker: "Work",
  heading: "Things I've built",
  lead: "Some of these solve my own problems, some were made for businesses, and some are how I learned. Here's the whole range.",
};

export const projects: Project[] = [
  {
    slug: "cardigo",
    title: "Cardigo",
    category: "Mobile app",
    status: "In development, Android first",
    summary:
      "Your cardio, your progress. A tracker for walking, jogging and running. Recording runs in a native engine, so it keeps going with the screen locked. If the phone dies mid-run, you come back to a paused activity instead of a lost one. It works offline first, and a share studio lets you place your route over your own photos.",
    tags: ["React Native", "Expo", "TypeScript", "SQLite", "MapLibre", "Skia", "Next.js", "PostgreSQL"],
    links: [
      { label: "Download APK v0.0.5", href: "https://github.com/Sabariks092/cardiomen/raw/v0.0.5/apk/cardiomen-0.0.5.apk" },
      { label: "Web version", href: "https://cardigo-web.vercel.app" },
      { label: "Code", href: "https://github.com/Sabariks092/cardiomen" },
    ],
    accent: "#ff7a59",
  },
  {
    slug: "hydration-buddy",
    title: "Hydration Buddy",
    category: "Desktop software",
    status: "Windows",
    summary:
      "We all forget to drink water. So a little animated character walks onto your screen and reminds you. There are five buddies to choose from, quiet hours, your own messages and a seven-day chart. Everything stays on your PC. I packed the animations as AVIF, which brought them down from 62 MB to about 5 MB.",
    tags: ["Electron", "Node.js"],
    links: [
      { label: "Download for Windows", href: "https://github.com/Sabariks092/hyderation-buddy/raw/main/releases/Hydration%20Buddy%20Setup%201.3.0.exe" },
      { label: "Code", href: "https://github.com/Sabariks092/hyderation-buddy" },
    ],
    accent: "#4fc3f7",
  },
  {
    slug: "one-image-optimizer",
    title: "One Image Optimizer",
    category: "npm package",
    summary:
      "Preparing images for a website is dull, so I turned it into one command. It compresses large images, renames them by folder and converts them to WebP, and it asks before changing anything.",
    tags: ["Node.js", "Sharp"],
    links: [
      { label: "npm", href: "https://www.npmjs.com/package/one-image-optimizer" },
      { label: "Code", href: "https://github.com/Sabariks092/ONE-IMAGE-OPTIMIZER_NPM_PACKAGE" },
    ],
    accent: "#cb3837",
  },
  {
    slug: "instasaver",
    title: "InstaSaver",
    category: "Telegram bot",
    summary:
      "Paste a public Instagram post or reel link into the chat and the media comes back to you. It can also fetch profile pictures and stories from public accounts.",
    tags: ["Node.js", "Telegram Bot API", "RapidAPI"],
    links: [{ label: "Code", href: "https://github.com/Sabariks092/InstaSaver_telegrambot" }],
    accent: "#e1306c",
  },
  {
    slug: "mental-health-platform",
    title: "Mental health support platform",
    category: "Web platform · Backend",
    summary:
      "The server behind a platform with therapist bookings and reviews, journals, community posts, events, guides and real-time chat.",
    tags: ["Node.js", "Express", "MongoDB", "Socket.IO", "JWT"],
    links: [{ label: "Code", href: "https://github.com/Sabariks092/empathetic-mind-hub-server" }],
    accent: "#7c5cff",
  },
  {
    slug: "imagenation",
    title: "Imagenation",
    category: "Web app",
    summary: "Describe a picture in words and get an image back. Each generation uses one credit from the user's account.",
    tags: ["React", "Node.js", "Express", "MongoDB", "ClipDrop API"],
    links: [{ label: "Code", href: "https://github.com/Sabariks092/1Imagenation" }],
    accent: "#b98cff",
  },
  {
    slug: "daily-thirukkural",
    title: "Daily Thirukkural",
    category: "Web app",
    summary:
      "A calm way to read the Thirukkural daily. You can search and save kurals, and follow your reading habit on a calendar heatmap and charts.",
    tags: ["React", "TypeScript", "Firebase", "Zustand", "Recharts"],
    links: [{ label: "Code", href: "https://github.com/Sabariks092/dailythirukkural" }],
    accent: "#ffb37a",
  },
  {
    slug: "samuptime",
    title: "SamUptime",
    category: "Web app · Tooling",
    summary:
      "A small dashboard that keeps Render-hosted services awake, with Google Sheets and Apps Script doing the work in the background.",
    tags: ["HTML", "CSS", "JavaScript", "Google Apps Script"],
    links: [{ label: "Code", href: "https://github.com/Sabariks092/sam-uptime" }],
    accent: "#3be58c",
  },
  {
    slug: "whats-cookin",
    title: "What's Cookin'",
    category: "Web app",
    summary: "Search and filter recipes, then open any one for the details.",
    tags: ["React", "TheMealDB API"],
    links: [
      { label: "Live", href: "https://1whatscookin.netlify.app/" },
      { label: "Code", href: "https://github.com/Sabariks092/WhatsCookin-" },
    ],
    accent: "#f6c445",
  },
  {
    slug: "instaweather",
    title: "InstaWeather",
    category: "Web app",
    summary: "Current weather and the forecast in a clean, simple view.",
    tags: ["React", "WeatherAPI", "Material UI"],
    links: [{ label: "Code", href: "https://github.com/Sabariks092/InstaWeather" }],
    accent: "#6fe3ee",
  },
  {
    slug: "achariya-redesign",
    title: "Achariya World Class Education",
    category: "Business website",
    status: "Redesign",
    summary:
      "A redesign for a school network with 38 campuses across Tamil Nadu and Puducherry. My work includes a rebuilt navigation system, structured campus data and a masonry showcase for student achievements.",
    tags: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    links: [],
    accent: "#f28bc0",
  },
];

export interface ArchiveItem {
  title: string;
  what: string;
  stack: string;
  links: ProjectLink[];
}

export const archive: { heading: string; items: ArchiveItem[] }[] = [
  {
    heading: "Business and brand websites",
    items: [
      { title: "Math Hacks", what: "Vedic maths academy site with registration, an admin page and certificates emailed after approval", stack: "React, Tailwind CSS, Apps Script", links: [{ label: "GitHub", href: "https://github.com/Sabariks092/maths-hack-academy" }] },
      { title: "Star Metal Store", what: "Website for a Pondicherry wholesaler of kitchen and hotel equipment, trading since 1988", stack: "React, Tailwind CSS", links: [{ label: "GitHub", href: "https://github.com/Sabariks092/star-metal-store" }] },
      { title: "Shivam Machine Tools", what: "Machinery catalogue and blog for a Chennai dealer", stack: "React, Tailwind CSS", links: [{ label: "GitHub", href: "https://github.com/Sabariks092/shivan-machine-tools" }] },
      { title: "PrintKit", what: "Product website for a print studio", stack: "React, TypeScript, Tailwind CSS", links: [{ label: "GitHub", href: "https://github.com/Sabariks092/printkit" }] },
      { title: "Wild South Raiders", what: "Podcast website with episodes, FAQ and contact", stack: "Next.js, TypeScript, Framer Motion", links: [{ label: "GitHub", href: "https://github.com/Sabariks092/wsr" }] },
      { title: "Error Studio", what: "Photography and videography studio site, customised from a React template", stack: "React", links: [{ label: "GitHub", href: "https://github.com/Sabariks092/error-studio" }] },
      { title: "Samhub Innovations", what: "Branding agency site, customised from a Next.js template", stack: "Next.js", links: [{ label: "GitHub", href: "https://github.com/Sabariks092/samhub2.0" }] },
      { title: "Dreams One Way Taxi", what: "Puducherry taxi booking site, customised from a template", stack: "HTML, Bootstrap, JavaScript", links: [{ label: "GitHub", href: "https://github.com/Sabariks092/dreamsonewaytaxi" }] },
      { title: "TN-31 Holidays", what: "Travel website layout, recreated from a reference design", stack: "HTML, Bootstrap, JavaScript", links: [{ label: "GitHub", href: "https://github.com/Sabariks092/tn31holidays" }] },
    ],
  },
  {
    heading: "Portfolio websites",
    items: [
      { title: "My earlier portfolio", what: "A React site with animated and 3D elements, adapted from an open-source design", stack: "React", links: [{ label: "Live", href: "https://sabarikportfolio.netlify.app/" }, { label: "Code", href: "https://github.com/Sabariks092/-SabariK-Portfolio" }] },
      { title: "Abirami K, UI/UX designer", what: "A portfolio customised from ThemeWagon's Picto template, with a PHP enquiry form", stack: "", links: [{ label: "Code", href: "https://github.com/Sabariks092/Abirami-K-PORTFOLIIO" }] },
    ],
  },
  {
    heading: "Early practice",
    items: [
      { title: "ABC Academy", what: "A React layout for an education website, from my learning days", stack: "React", links: [{ label: "Code", href: "https://github.com/Sabariks092/ABC-academy" }] },
    ],
  },
];

/** Words written around the planet on the thin text ring. */
export const ringWords = [
  "React", "Next.js", "TypeScript", "React Native", "Expo", "Node.js", "Express",
  "MongoDB", "PostgreSQL", "Socket.IO", "Electron", "Firebase",
];

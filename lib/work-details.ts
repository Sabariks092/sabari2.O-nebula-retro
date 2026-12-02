/**
 * Detailed write-ups for every work, in the same shape as "Lot More Wins": a description paragraph
 * (shown in the Details dialog), three highlights and the full list of skills used.
 *
 * Applied once to the database by migrate() in lib/repo.ts (migration "2026-12-work-details"):
 * - description is set only when it is empty or just repeats the summary
 * - highlights are set only when there are none
 * - skills are merged into the existing list (case-insensitive), or replaced when `replaceSkills`
 * Anything edited in the admin afterwards is never overwritten.
 */
export type WorkDetail = {
  description?: string;
  highlights?: string[];
  skills?: string[];
  replaceSkills?: boolean;
};

export const WORK_DETAILS_MIGRATION = "2026-12-work-details";

export const WORK_DETAILS: Record<string, WorkDetail> = {
  cardigo: {
    description:
      "Cardigo records walks, jogs and runs. Tracking runs in a native recording engine, so a session keeps going with the screen locked, and if the phone dies mid-run the activity comes back paused instead of lost. Activities are stored offline first in SQLite and drawn on MapLibre maps. A share studio built with Skia lays the route over your own photos. The Android-first app is built with React Native, Expo and TypeScript, with a Next.js web app and PostgreSQL alongside it.",
    highlights: [
      "Native recording engine that keeps tracking with the screen locked",
      "Crash-safe sessions: a dead battery leaves a paused activity, not a lost one",
      "Offline-first storage and a share studio that puts routes over your photos",
    ],
  },

  "le-pondicherry-cheese": {
    description:
      "An online store for an artisan cheese maker in Pondicherry. The Next.js storefront has a searchable catalogue with category and price filters, sorting, ratings and offer pricing, plus a wishlist and cart kept in Zustand. Customers sign in with Google through NextAuth, and shipping and pricing follow the customer's region. Wholesale, portfolio and journal pages tell the brand's story. An Express and MongoDB API backs the store, with email sent through Resend and a Google Sheets integration.",
    skills: ["Google Sheets API"],
  },

  "hydration-buddy": {
    description:
      "A Windows desktop app, built with Electron, that reminds you to drink water. At each reminder an animated character walks onto the screen; there are five buddies to choose from. You can set quiet hours and write your own reminder messages, and a seven-day chart shows how you are doing. Everything is stored locally on the PC. The animations are packed as AVIF, which brought them down from 62 MB to about 5 MB, and the app ships as a Windows installer.",
    highlights: [
      "Five animated buddies that walk onto the screen to remind you",
      "Quiet hours, custom messages and a seven-day chart, all stored on the PC",
      "Animations packed as AVIF: 62 MB down to about 5 MB",
    ],
  },

  "wild-south-raiders": {
    description:
      "A website for the Wild South Raiders podcast, built with Next.js, TypeScript and Tailwind CSS. It lists the episodes, answers common questions in an FAQ and has a contact section, with Framer Motion animations throughout. Images are prepared with one-image-optimizer, my own npm package.",
    highlights: ["Episode listings for the podcast", "FAQ and contact sections", "Framer Motion animations and optimised WebP images"],
    skills: ["Tailwind CSS", "one-image-optimizer"],
  },

  "error-studio": {
    description:
      "A website for a photography and videography studio, customised from a React template: the studio's work, services and contact details, restyled and rewritten for the brand.",
    highlights: ["Customised React template for a creative studio", "Showcase of photography and video work", "Services and contact sections"],
  },

  "one-image-optimizer": {
    description:
      "A command-line tool published on npm that turns preparing images for a website into one command. It compresses large images, renames them by their folder and converts them to WebP using Sharp, and it asks for confirmation before changing anything. It is used in several of my own projects to get images ready before shipping.",
    highlights: [
      "One command to compress, rename and convert images to WebP",
      "Asks before changing any file",
      "Published on npm and used across my own projects",
    ],
    skills: ["npm", "CLI"],
  },

  "hope-kombucha": {
    description:
      "A brand website for Hope Life's living probiotic kombucha. A Swiper carousel presents the flavours, followed by the brand story, client reviews and the outlets that stock it. Scrolling is smoothed with Lenis, and GSAP and Framer Motion drive the animations across the page.",
    highlights: [
      "Flavour carousel built with Swiper",
      "Brand story, client reviews and outlet listings",
      "Smooth scrolling with Lenis and animation with GSAP and Framer Motion",
    ],
  },

  "daily-thirukkural": {
    description:
      "A calm web app for reading the Thirukkural every day. You can search the kurals and save the ones you like, and your reading habit is tracked on a calendar heatmap and in charts drawn with Recharts. It is built with React and TypeScript, keeps state in Zustand and uses Firebase.",
    highlights: ["A kural to read every day, with search", "Saved kurals for later", "Reading habit on a calendar heatmap and charts"],
  },

  "mental-health-platform": {
    description:
      "The Node.js and Express server behind a mental health support platform. It handles therapist bookings and reviews, personal journals, community posts, events and guides, and real-time chat over Socket.IO. Data is stored in MongoDB and users are authenticated with JWT.",
    highlights: [
      "Therapist bookings and reviews",
      "Journals, community posts, events and guides",
      "Real-time chat with Socket.IO and JWT authentication",
    ],
    skills: ["REST APIs"],
  },

  "heguru-partnership-program": {
    description:
      "A partner program where members refer students to Heguru and earn rewards. Partners sign in with their mobile number, track their referrals and payouts, and receive push notifications. The Next.js and TypeScript app runs on the web and ships as Android and iOS apps through Capacitor. Data is stored in PostgreSQL with Prisma, payouts go through Cashfree, Firebase handles notifications and Resend sends email.",
  },

  "achariya-arts-science-college": {
    description:
      "The website for Achariya Arts and Science College, affiliated to Pondicherry University. It covers admissions, academics, placements, campus life, IQAC and NIRF, along with news and events, behind a large multi-level navigation. Reports and documents open in a built-in PDF viewer, and an admin dashboard keeps the content current. It is built with React, TypeScript and Vite, styled with Tailwind CSS and shadcn/ui, with TanStack Query for data and React Hook Form with Zod for forms.",
  },

  "miway-teaching-aids": {
    description:
      "The website for MIWAY, a neuroscience-based educational publisher. It presents their philosophy, curriculum and partner schools, with a partner enquiry flow for schools that want to work with them. A content admin, secured with NextAuth, sits behind the site. It is built with Next.js, TypeScript and Tailwind CSS, with Prisma for data, Cloudinary for images, Zod for validation and Framer Motion for animation.",
    highlights: [
      "Philosophy, curriculum and partner school pages",
      "Partner enquiry flow for schools",
      "Content admin with NextAuth, Prisma and Cloudinary",
    ],
  },

  samuptime: {
    description:
      "A small dashboard that keeps services hosted on Render awake, so they don't spin down between requests. The front end is plain HTML, CSS and JavaScript, and Google Sheets with Apps Script does the work in the background.",
    highlights: [
      "Keeps Render-hosted services from going to sleep",
      "Simple dashboard in plain HTML, CSS and JavaScript",
      "Google Sheets and Apps Script run the background checks",
    ],
    skills: ["Google Sheets"],
  },

  instasaver: {
    description:
      "A Telegram bot built with Node.js. Paste a public Instagram post or reel link into the chat and the media is sent back to you. It can also fetch profile pictures and stories from public accounts. It uses the Telegram Bot API, with the Instagram data fetched through RapidAPI.",
    highlights: ["Send a post or reel link, get the media back", "Fetches profile pictures and stories from public accounts", "Runs entirely inside a Telegram chat"],
  },

  "math-hacks": {
    description:
      "A website for a Vedic maths academy, built with React, Vite and Tailwind CSS. Students register online, an admin page is used to review and approve registrations, and once approved a certificate is emailed to the student. Google Apps Script handles the registrations and emails behind the scenes.",
    highlights: ["Online registration for students", "Admin page to review and approve registrations", "Certificates emailed automatically after approval"],
    skills: ["Vite"],
  },

  "prompt-template-manager": {
    description:
      "A browser extension for keeping prompt templates per website. It detects the domain of the current tab and shows the templates you saved for that site. Templates persist across browser sessions and can be copied to the clipboard or inserted straight into the active text field. It is published on the Microsoft Edge Add-ons store.",
    highlights: [
      "Shows the templates saved for the site you are on",
      "Copy to clipboard or insert straight into the active text field",
      "Templates persist across browser sessions",
    ],
    skills: ["HTML", "CSS", "JavaScript", "Browser Extension APIs"],
    replaceSkills: true,
  },

  "easy-reload": {
    highlights: [
      "Per-tab refresh intervals with a live countdown on the toolbar badge",
      "Keep-alive logic so timers keep running while the service worker would sleep",
      "Detects manual reloads and navigation to avoid double refreshes",
    ],
    skills: ["Browser Extension APIs"],
  },

  "shivam-machine-tools": {
    description:
      "A machinery catalogue and blog for a machine tools dealer in Chennai, built with React, Vite and Tailwind CSS with React Router for the pages. The product content was gathered from the dealer's PDF catalogues and existing pages with small Node.js scripts using pdf.js and Cheerio.",
    highlights: ["Machinery catalogue organised by product", "Blog for the dealer", "Content extracted from PDF catalogues with Node.js scripts"],
    skills: ["Vite", "React Router", "Node.js"],
  },

  "samhub-innovations": {
    description: "A website for a branding agency, customised from a Next.js template and reworked for the agency's services, work and contact details.",
    highlights: ["Customised Next.js template", "Agency services and work", "Contact section"],
  },

  "achariya-online-exam": {
    description:
      "An online examination and assessment system. Question papers can be imported from Word, PDF and Excel files, and new questions can be generated with Gemini. Students take timed tests, results are recorded, and certificates are generated as PDFs. It is built with Next.js and TypeScript on PostgreSQL with Prisma, with Cloudinary for files and Nodemailer for email.",
    highlights: [
      "Question papers imported from Word, PDF and Excel",
      "AI-assisted question generation with Gemini",
      "Timed tests, results and PDF certificates",
    ],
  },

  "achariya-careers-portal": {
    description:
      "A careers portal listing openings across Achariya's schools, college and corporate office. Candidates apply through a form with resume upload, and HR manage job posts from an admin panel. Every application is logged to Google Sheets and HR get an email alert. It is built with React, TypeScript and Vite, styled with Tailwind CSS, with Firebase and Google Apps Script behind it.",
    highlights: [
      "Openings grouped by school, college and corporate",
      "Apply form with resume upload",
      "Applications logged to Google Sheets with email alerts to HR",
    ],
  },

  "star-metal-store": {
    description:
      "A website for a Pondicherry wholesaler of kitchen and hotel equipment, trading since 1988. It is built with React, Vite and Tailwind CSS, with React Router for the pages, and its product images are prepared with one-image-optimizer, my own npm package.",
    highlights: ["Product range for kitchen and hotel equipment", "Business story since 1988", "Optimised WebP images"],
    skills: ["Vite", "React Router", "one-image-optimizer"],
  },

  printkit: {
    description:
      "A full-stack storefront and admin CMS for a print studio, built with Next.js and TypeScript on Neon PostgreSQL, with product images stored in Cloudinary. From the admin panel the studio manages its product catalogue, categories, attributes and pricing matrix, a hero carousel with separate desktop, tablet and mobile images, Google reviews, contact details, and the quote enquiries that come in from the site.",
    highlights: [
      "Admin CMS for products, categories, attributes and pricing",
      "Hero carousel with separate desktop, tablet and mobile images",
      "Quote enquiry inbox, reviews and a Cloudinary media library",
    ],
    skills: ["Next.js", "PostgreSQL", "Neon", "Cloudinary"],
  },

  "dreams-one-way-taxi": {
    description:
      "A taxi booking website for a one-way taxi service in Puducherry, customised from a template with HTML, Bootstrap and JavaScript.",
    highlights: ["Customised template for a taxi service", "Booking enquiry for one-way trips", "Responsive layout with Bootstrap"],
  },

  "tn-31-holidays": {
    description: "A travel website layout recreated from a reference design using HTML, Bootstrap and JavaScript, as practice in matching a design closely.",
    highlights: ["Layout recreated from a reference design", "Responsive Bootstrap layout", "Plain HTML, CSS and JavaScript"],
  },

  "achariya-lms": {
    description:
      "An internal learning platform for Achariya's students and teachers. Teachers publish courses made of modules and assessments; students work through them and take on challenges that earn credits on a leaderboard. A social feed shares achievements, and a heatmap shows how consistently each student learns. It is built with React and Zustand on a Node.js, Express and MongoDB backend, with Gemini for AI features and Twilio for messaging.",
    highlights: [
      "Courses, modules and assessments",
      "Challenges, credits and a leaderboard",
      "Achievement feed and a learning consistency heatmap",
    ],
  },

  "hope-cafe-partner-hub": {
    description:
      "A channel partner program for HOPE Cafe. Partners refer guests and earn commission; each guest gets a live QR pass, and the outlet scans it to settle the bill and apply the discount. Marketing and super-admin panels manage the partner network and payouts. It is built with Next.js and TypeScript, packaged for mobile with Capacitor, on PostgreSQL with Prisma, with Razorpay for payments and React Hook Form with Zod for forms.",
    highlights: [
      "Partner referrals with commission tracking",
      "Live QR passes that outlets scan to apply the discount",
      "Marketing and super-admin panels for the network and payouts",
    ],
  },

  "miway-conclave-scanner": {
    description:
      "The entry system for the MIWAY Conclave 2026 event: delegates get QR passes, staff scan them from a phone at the door to check people in, and attendance is synced to Google Sheets. Delegates are managed from the same app, built with Next.js and Prisma.",
    highlights: ["QR passes for every delegate", "Check-in by scanning from a phone at the door", "Attendance synced to Google Sheets"],
  },

  "acchm-website": {
    description:
      "The website for Achariya College of Catering and Hotel Management, covering courses, admissions and placements, with a blog managed from its own admin login. Enquiries from the site are sent to Google Sheets through Apps Script. It is built with PHP and SQLite and runs in Docker.",
    highlights: ["Courses, admissions and placements pages", "Blog with its own admin login", "Enquiries sent to Google Sheets"],
  },
};

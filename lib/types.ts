import { z } from "zod";

/* Shared by the admin forms (client) and the server actions / repositories. */

const str = (max: number) => z.string().trim().max(max);
const optStr = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));
const url = z
  .string()
  .trim()
  .max(2000)
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => !v || /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(v), "Must start with https://, mailto:, tel: or /");
/** "YYYY-MM" or "YYYY-MM-DD" from <input type="month|date">; stored as a date. */
const monthDate = z
  .string()
  .trim()
  .nullish()
  .transform((v) => (v ? (v.length === 7 ? `${v}-01` : v.slice(0, 10)) : null))
  .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Invalid date");
const strList = (max = 60, item = 400) => z.array(str(item)).max(max).transform((a) => a.filter(Boolean));

export const assetSchema = z.object({
  url: z.string().trim().max(2000).regex(/^(https?:\/\/|\/)/i, "Invalid file URL"),
  publicId: z.string().max(500).default(""),
  resourceType: z.enum(["image", "raw", "video"]).default("image"),
  width: z.number().int().nullish(),
  height: z.number().int().nullish(),
  bytes: z.number().int().nullish(),
  format: z.string().max(20).nullish(),
  caption: z.string().trim().max(300).nullish(),
});
export type Asset = z.infer<typeof assetSchema>;

export const linkSchema = z.object({
  label: str(80).min(1, "Link label is required"),
  href: z
    .string()
    .trim()
    .min(1, "Link URL is required")
    .max(2000)
    .refine((v) => /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(v), "Link must start with https://, mailto:, tel: or /"),
});
export type Link = z.infer<typeof linkSchema>;

/* ---------------- profile ---------------- */

/** Default "What's this about?" options on the enquiry form (editable in Profile → Contact form). */
export const ENQUIRY_TOPICS = ["Job Opportunity", "Freelance Work", "Collaborations", "Others"] as const;

export const FORM_LABELS = {
  nameLabel: "Your name",
  namePlaceholder: "What should I call you?",
  emailLabel: "Email",
  emailPlaceholder: "Where can I reply?",
  phoneLabel: "Phone or WhatsApp",
  phonePlaceholder: "If you'd rather talk",
  topicLabel: "What's this about?",
  messageLabel: "Message",
  messagePlaceholder: "Tell me a little about what you need",
};
type FormLabelKey = keyof typeof FORM_LABELS;
const formLabels = z
  .object(
    Object.fromEntries(Object.entries(FORM_LABELS).map(([k, v]) => [k, str(160).default(v)])) as Record<
      FormLabelKey,
      z.ZodDefault<z.ZodString>
    >,
  )
  .default(FORM_LABELS);

const sectionHead = z.object({
  kicker: str(80).default(""),
  heading: str(200).default(""),
  lead: str(1500).default(""),
});

export const profileSchema = z.object({
  // identity
  name: str(120).min(1, "Name is required"),
  firstName: str(60).default(""),
  initials: str(4).default(""),
  role: str(120).default(""),
  location: str(160).default(""),
  siteUrl: url,
  description: str(500).default(""),
  avatar: assetSchema.nullish(),
  availability: z
    .object({ open: z.boolean().default(false), text: str(160).default("") })
    .default({ open: false, text: "" }),

  // contact
  email: z
    .string()
    .trim()
    .max(200)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid email")
    .default(""),
  phone: str(40).default(""),
  whatsapp: str(40).default(""),
  socials: z.array(linkSchema).max(20).default([]),

  // resume
  resumeUrl: url,
  resumeFile: assetSchema.nullish(),
  resumeLabel: str(60).default("Resume"),

  // copy
  hero: z
    .object({
      hi: str(60).default("Hi, I'm"),
      nameLine1: str(80).default(""),
      nameLine2: str(80).default(""),
      tagline: str(400).default(""),
      where: str(200).default(""),
    })
    .default({ hi: "Hi, I'm", nameLine1: "", nameLine2: "", tagline: "", where: "" }),
  about: z
    .object({
      kicker: str(80).default(""),
      heading: strList(6, 120).default([]),
      paragraphs: strList(10, 1500).default([]),
    })
    .default({ kicker: "", heading: [], paragraphs: [] }),
  sections: z
    .object({
      skills: sectionHead.default({ kicker: "Skills", heading: "What I *work with*", lead: "" }),
      work: sectionHead.default({ kicker: "Work", heading: "Things I've *built.*", lead: "" }),
      moreWork: sectionHead.default({ kicker: "More work", heading: "The whole *range.*", lead: "" }),
      experience: sectionHead.default({ kicker: "Experience", heading: "Where I've *worked*", lead: "" }),
      education: sectionHead.default({ kicker: "Education", heading: "Where it *started*", lead: "" }),
    })
    .default({
      skills: { kicker: "Skills", heading: "What I *work with*", lead: "" },
      work: { kicker: "Work", heading: "Things I've *built.*", lead: "" },
      moreWork: { kicker: "More work", heading: "The whole *range.*", lead: "" },
      experience: { kicker: "Experience", heading: "Where I've *worked*", lead: "" },
      education: { kicker: "Education", heading: "Where it *started*", lead: "" },
    }),
  contact: z
    .object({
      kicker: str(80).default("Enquiry"),
      heading: str(200).default("Have something in mind? *Let's talk.*"),
      intro: str(1500).default(""),
      topics: strList(12, 60).default([...ENQUIRY_TOPICS]),
      button: str(60).default("Send message"),
      sent: str(300).default("Thanks, your message is in."),
      failed: str(300).default("That didn't go through. Please try again."),
      directHeading: str(80).default("Reach me directly"),
      form: formLabels,
    })
    .default({
      kicker: "Enquiry",
      heading: "Have something in mind? *Let's talk.*",
      intro: "",
      topics: [...ENQUIRY_TOPICS],
      button: "Send message",
      sent: "Thanks, your message is in.",
      failed: "That didn't go through. Please try again.",
      directHeading: "Reach me directly",
      form: FORM_LABELS,
    }),
  recognition: z
    .object({ heading: str(80).default("Recognition"), text: str(500).default("") })
    .default({ heading: "Recognition", text: "" }),
  footerLine: str(200).default(""),
});
export type Profile = z.infer<typeof profileSchema>;

/* ---------------- works ---------------- */

export const WORK_KINDS = ["personal", "professional", "freelance", "academic", "open-source"] as const;
export const WORK_PLACEMENTS = ["featured", "archive"] as const;

export const workSchema = z
  .object({
    id: z.string().uuid().nullish(),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes"),
    title: str(160).min(1, "Title is required"),
    category: str(80).default(""),
    kind: z.enum(WORK_KINDS).default("personal"),
    company: optStr(160),
    companyUrl: url,
    /** logo of the company / client, shown beside its name on the site */
    companyLogo: assetSchema.nullish(),
    role: optStr(120),
    status: optStr(120),
    summary: str(1500).default(""),
    description: str(10000).default(""),
    highlights: strList(30, 500).default([]),
    skills: strList(40, 60).default([]),
    startDate: monthDate,
    endDate: monthDate,
    ongoing: z.boolean().default(false),
    githubUrl: url,
    liveUrl: url,
    links: z.array(linkSchema).max(12).default([]),
    cover: assetSchema.nullish(),
    screenshots: z.array(assetSchema).max(30).default([]),
    accent: z
      .string()
      .trim()
      .regex(/^#[0-9a-f]{6}$/i, "Accent must be a hex colour like #7c5cff")
      .default("#7c5cff"),
    placement: z.enum(WORK_PLACEMENTS).default("featured"),
    published: z.boolean().default(true),
  })
  .refine((w) => w.kind !== "professional" || !!w.company, {
    message: "Professional work needs the company you did it for",
    path: ["company"],
  });
export type WorkInput = z.input<typeof workSchema>;
export type Work = z.output<typeof workSchema> & { id: string; sortOrder: number; updatedAt?: string };

/* ---------------- experience ---------------- */

export const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Internship", "Contract", "Freelance", "Apprenticeship"] as const;
export const WORK_MODES = ["On-site", "Hybrid", "Remote"] as const;

export const experienceSchema = z.object({
  id: z.string().uuid().nullish(),
  role: str(160).min(1, "Role is required"),
  company: str(160).min(1, "Company is required"),
  companyUrl: url,
  location: optStr(160),
  employmentType: optStr(40),
  workMode: optStr(40),
  startDate: monthDate.refine((v) => !!v, "Start date is required"),
  endDate: monthDate,
  current: z.boolean().default(false),
  summary: str(2000).default(""),
  points: strList(30, 600).default([]),
  skills: strList(40, 60).default([]),
  logo: assetSchema.nullish(),
  published: z.boolean().default(true),
});
export type Experience = z.output<typeof experienceSchema> & { id: string; sortOrder: number };

/* ---------------- skills ---------------- */

export const skillCategorySchema = z.object({
  id: z.string().uuid().nullish(),
  name: str(80).min(1, "Category name is required"),
});
export type SkillCategory = { id: string; name: string; sortOrder: number };

export const skillSchema = z.object({
  id: z.string().uuid().nullish(),
  categoryId: z.string().uuid(),
  name: str(60).min(1, "Skill name is required"),
  level: z.number().int().min(1).max(5).nullish(),
  years: z.number().min(0).max(60).nullish(),
  icon: assetSchema.nullish(),
  inMarquee: z.boolean().default(false),
  inRing: z.boolean().default(false),
  published: z.boolean().default(true),
});
export type Skill = z.output<typeof skillSchema> & { id: string; sortOrder: number };

/* ---------------- education ---------------- */

export const educationSchema = z.object({
  id: z.string().uuid().nullish(),
  title: str(200).min(1, "Course / degree is required"),
  institution: str(200).min(1, "Institution is required"),
  location: optStr(160),
  startDate: monthDate,
  endDate: monthDate,
  current: z.boolean().default(false),
  score: optStr(60),
  description: str(2000).default(""),
  logo: assetSchema.nullish(),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
});
export type Education = z.output<typeof educationSchema> & { id: string; sortOrder: number };

/* ---------------- enquiries ---------------- */

export const ENQUIRY_STATUSES = ["new", "read", "replied", "archived"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];
export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  topic: string | null;
  message: string;
  status: EnquiryStatus;
  notes: string;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  updatedAt: string;
};

/** Result shape returned by every admin server action. */
export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fields?: Record<string, string> };

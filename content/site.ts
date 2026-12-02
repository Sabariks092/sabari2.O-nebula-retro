/**
 * Site-wide copy. Source: "Sabari — Portfolio Website Content.md" in this folder.
 */
export const site = {
  name: "Sabari Shanmuga Priyan K.",
  firstName: "Sabari",
  initials: "SK",
  role: "Full Stack Developer",
  location: "Puducherry and Tamil Nadu, India",
  url: "https://example.com", // TODO: set the deployed domain
  description:
    "Sabari Shanmuga Priyan K., Full Stack Developer. I build things people can actually use, from the first screen to the server behind it.",

  /** Leave empty to hide. The content doc still has "[your email]" / "[your number]" placeholders. */
  email: "",
  phone: "",

  socials: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/sabarishanmugapriyan-k/" },
    { label: "GitHub", href: "https://github.com/Sabariks092" },
    { label: "LeetCode", href: "https://leetcode.com/SabariShanmugaPriyanK" },
  ],

  nav: [
    { label: "Home", href: "#top" },
    { label: "About", href: "#about" },
    { label: "Skills", href: "#skills" },
    { label: "Work", href: "#work" },
    { label: "Experience", href: "#experience" },
    { label: "Contact", href: "#contact" },
  ],
};

export const hero = {
  hi: "Hi, I'm",
  name: ["Sabari", "Shanmuga Priyan K."],
  tagline: "I build things people can actually use, from the first screen to the server behind it.",
  ctas: [
    { label: "See my work", href: "#work", solid: true },
    { label: "Let's talk", href: "#contact", solid: false },
  ],
  where: "Full Stack Developer · Puducherry and Tamil Nadu, India",
};

export const about = {
  kicker: "Things I've built",
  heading: ["Build it from scratch,", "make it useful,", "keep improving it."],
  paragraphs: [
    "A collection of software I've worked on — from production applications and mobile ecosystems to small utilities that solve everyday problems.",
    "Some started as ideas. Some came from real business requirements. Others were built simply because I wanted to understand how something worked.",
    "Different problems, different technologies, one common approach: build it from scratch, make it useful, and keep improving it.",
  ],
};

export const contact = {
  kicker: "Enquiry",
  heading: "Have something in mind? Let's talk.",
  intro:
    "Maybe it's a role on your team, a website for your business or an idea you haven't fully shaped yet. Send me a few lines about it. You don't need a detailed brief to start the conversation.",
  fields: {
    name: { label: "Your name", placeholder: "What should I call you?" },
    email: { label: "Email", placeholder: "Where can I reply?" },
    phone: { label: "Phone or WhatsApp", placeholder: "If you'd rather talk" },
    type: {
      label: "What's this about?",
      options: ["Job Opportunity", "Freelance Work", "Collaborations", "Others"],
    },
    message: { label: "Message", placeholder: "Tell me a little about what you need" },
  },
  button: "Send message",
  sent: "Thanks, your message is in. I'll get back to you soon.",
  failed: "That didn't go through. Please try again, or email me directly.",
  directHeading: "Reach me directly",
};

export const footer = {
  line: "Designed and built by Sabari Shanmuga Priyan K.",
};

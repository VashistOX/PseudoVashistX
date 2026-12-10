const env = (typeof import.meta !== "undefined" && import.meta.env) || process.env || {};

export const SITE = {
  name: "Pseudo VashistX",
  tagline: "Ancient Wisdom. Modern Code.",
  description: "Write pseudocode, run it in your browser and step through it line by line. Free pseudocode editor with 35 practice challenges, including OOP, flowcharts and Hinglish help.",
};

// Publisher and legal details. Set these as environment variables on your host (see README).
// Nothing is invented: a value that is not set is simply left out of the pages.
export const OWNER = {
  brand: "VashistX",
  publisher: env.PUBLIC_OWNER_NAME || "VashistX",
  email: env.PUBLIC_CONTACT_EMAIL || "",
  youtube: env.PUBLIC_YOUTUBE_URL || "",
  jurisdiction: env.PUBLIC_JURISDICTION || "India",
  updated: "10 December 2026",
  updatedISO: "2026-12-10",
  year: 2026,
};

export const NAV = [
  { href: "/app/", label: "Editor" },
  { href: "/challenges/", label: "Challenges" },
  { href: "/wisdom/", label: "Wisdom" },
  { href: "/learn/", label: "Learn" },
];

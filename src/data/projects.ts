import type { ProjectRecord } from "../lib/content-types";

export type ProjectCategory = "Full-Stack" | "Frontend / UI-UX";

export interface Project {
  id?: string;
  title: string;
  subtitle: string;
  category: ProjectCategory;
  year: string;
  number: string;
  description: string;
  details: string[];
  stack: string[];
  accent: "violet" | "coral" | "blue";
  thumbnailUrl?: string | null;
  repoUrl?: string | null;
  featured?: boolean;
  href?: string;
  label?: string;
}

export function mapProjectRecord(record: ProjectRecord, index: number): Project {
  const accent = (["violet", "coral", "blue"] as const)[index % 3];
  const category: ProjectCategory =
    record.category === "Full-Stack" ? "Full-Stack" : "Frontend / UI-UX";

  return {
    id: record.id,
    title: record.title,
    subtitle:
      record.description.length > 100
        ? `${record.description.slice(0, 97).trimEnd()}…`
        : record.description,
    category,
    year: record.period,
    number: String(index + 1).padStart(2, "0"),
    description: record.description,
    details: record.highlights,
    stack: record.tech_stack,
    accent,
    thumbnailUrl: record.thumbnail_url,
    repoUrl: record.repo_url,
    featured: record.featured,
    href: record.live_url ?? undefined,
    label: record.live_url ? "Visit live site" : undefined,
  };
}

export const projects: Project[] = [
  {
    title: "Sakura Gardens Villa",
    subtitle: "A welcoming home, in two languages.",
    category: "Frontend / UI-UX",
    year: "2025",
    number: "01",
    description:
      "A warm, accessible website for a residential care home in San Jose, built to help families feel at home before they even arrive.",
    details: [
      "Migrated the existing Wix site to a bespoke Astro and TypeScript build across six routes, preserving the original content while giving the experience a more personal, polished feel.",
      "Built bilingual English and Japanese content with clear navigation, responsive layouts, and mobile-first care information.",
      "Coordinated custom-domain DNS and SSL cutover, then set up GitHub Actions for reliable continuous deployment.",
    ],
    stack: ["Astro", "TypeScript", "Tailwind CSS", "GitHub Actions"],
    accent: "violet",
    href: "https://sakuragardensvilla.com",
    label: "Visit live site",
  },
  {
    title: "Bytes",
    subtitle: "Good food shouldn't go to waste.",
    category: "Full-Stack",
    year: "2024",
    number: "02",
    description:
      "A surplus-food sharing platform connecting verified local restaurants with community members through convenient QR-code lockers.",
    details: [
      "Designed user flows and high-fidelity Figma wireframes for restaurant partners and community members.",
      "Evaluated the experience with a 19-point Nielsen heuristic review and used the findings to refine accessibility and wayfinding.",
      "Created a lightweight Node.js and JSON backend, organizing user and organization data into clear users.js and organizations.js modules.",
    ],
    stack: ["Node.js", "JSON", "HTML / CSS / JS", "Figma"],
    accent: "coral",
  },
  {
    title: "Theta Tau Chapter",
    subtitle: "A better home for chapter life.",
    category: "Frontend / UI-UX",
    year: "2024 — now",
    number: "03",
    description:
      "Keeping a student engineering chapter's online home clear, current, and easy to use.",
    details: [
      "Serve as webmaster, maintaining and improving the chapter's website over time.",
      "Refine layout usability, improve event visibility, and keep information easy to find for members and prospective students.",
      "Make ongoing responsive design improvements so chapter resources work smoothly across devices.",
    ],
    stack: ["HTML / CSS", "JavaScript", "UI / UX"],
    accent: "blue",
  },
];

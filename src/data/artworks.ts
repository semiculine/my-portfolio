import type { ArtworkRecord } from "../lib/content-types";
import { withBase } from "../lib/paths";

export type ArtworkCategory =
  | "Original Characters"
  | "Portraits"
  | "Fan Art"
  | "UI & Graphic Design";

export interface Artwork {
  id?: string;
  title: string;
  category: ArtworkCategory;
  image: string;
  description: string;
  tools: string[];
  year: string;
  tone: string;
}

export function mapArtworkRecord(record: ArtworkRecord, index: number): Artwork {
  const category =
    artworkFilters.find(
      (item): item is ArtworkCategory => item !== "All" && item === record.category,
    ) ??
    "Original Characters";
  const year = new Date(record.created_at).getFullYear().toString();

  return {
    id: record.id,
    title: record.title,
    category,
    image: record.image_url,
    description: record.description,
    tools: record.tools,
    year,
    tone: (["tall", "short", "medium"] as const)[index % 3],
  };
}

export const artworks: Artwork[] = [
  {
    title: "Blue Hour",
    category: "Original Characters",
    image: withBase("art/blue-hour.svg"),
    description: "An original character waiting out the last blue light of a summer evening.",
    tools: ["Procreate", "Adobe Photoshop"],
    year: "2025",
    tone: "tall",
  },
  {
    title: "Soft Landing",
    category: "Portraits",
    image: withBase("art/soft-landing.svg"),
    description: "A loose, warm portrait study about quiet moments and softer edges.",
    tools: ["Procreate"],
    year: "2025",
    tone: "short",
  },
  {
    title: "Daydreamer",
    category: "Fan Art",
    image: withBase("art/daydreamer.svg"),
    description: "A little fan-art love letter to the characters who make a story feel like home.",
    tools: ["Adobe Photoshop", "Procreate"],
    year: "2024",
    tone: "medium",
  },
  {
    title: "Gather",
    category: "UI & Graphic Design",
    image: withBase("art/gather.svg"),
    description: "An identity and interface exploration for finding your people around the table.",
    tools: ["Figma", "Illustrator"],
    year: "2025",
    tone: "medium",
  },
  {
    title: "Pocket Garden",
    category: "Original Characters",
    image: withBase("art/pocket-garden.svg"),
    description: "A tiny character sketch from a little made-up garden, with room to grow.",
    tools: ["Procreate"],
    year: "2024",
    tone: "short",
  },
  {
    title: "A Small Invitation",
    category: "UI & Graphic Design",
    image: withBase("art/invitation.svg"),
    description: "A playful print-and-digital invitation set, made for a cozy afternoon gathering.",
    tools: ["Illustrator", "Figma"],
    year: "2024",
    tone: "tall",
  },
];

export const artworkFilters = [
  "All",
  "Original Characters",
  "Portraits",
  "Fan Art",
  "UI & Graphic Design",
] as const;

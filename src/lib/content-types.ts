export interface ProjectRecord {
  id: string;
  title: string;
  category: string;
  period: string;
  description: string;
  highlights: string[];
  tech_stack: string[];
  live_url: string | null;
  repo_url: string | null;
  featured: boolean;
  thumbnail_url: string | null;
  created_at: string;
}

export interface ArtworkRecord {
  id: string;
  title: string;
  category: string;
  tools: string[];
  description: string;
  image_url: string;
  crop_x?: number;
  crop_y?: number;
  crop_zoom?: number;
  created_at: string;
}

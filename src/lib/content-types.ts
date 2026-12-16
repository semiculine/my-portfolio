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

export type CommissionStatus = "open" | "waitlist" | "closed";
export type CommissionRequestStatus =
  | "new"
  | "accepted"
  | "in_progress"
  | "completed"
  | "declined";
export type ShopCategory = "Prints" | "Stickers" | "Digital" | "Zines";

export interface CommissionSettings {
  id: number;
  status: CommissionStatus;
  slots_available: number;
  turnaround: string;
  tos: string;
}

export interface CommissionTier {
  id: string;
  title: string;
  price: string;
  sample_image_url: string | null;
  description: string;
  deliverables: string[];
  sort_order: number;
  created_at: string;
}

export interface CommissionRequest {
  id: string;
  client_name: string;
  client_email: string;
  social_handle: string | null;
  tier_title: string;
  description: string;
  reference_links: string[];
  status: CommissionRequestStatus;
  created_at: string;
}

export interface ShopItem {
  id: string;
  title: string;
  category: ShopCategory;
  price: string;
  description: string;
  image_url: string;
  checkout_url: string;
  in_stock: boolean;
  sort_order: number;
  created_at: string;
}

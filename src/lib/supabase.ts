import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL
  ?.trim()
  .replace(/^["']|["']$/g, "")
  .replace(/\/+$/, "");
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY
  ?.trim()
  .replace(/^["']|["']$/g, "");

function isValidSupabaseUrl(value: string | undefined): value is string {
  if (!value) return false;

  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      url.pathname === "/" &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

const validSupabaseUrl = isValidSupabaseUrl(supabaseUrl) ? supabaseUrl : null;

export const isSupabaseConfigured = Boolean(validSupabaseUrl && supabaseAnonKey);

export const supabase =
  typeof window !== "undefined" && validSupabaseUrl && supabaseAnonKey
    ? createClient(validSupabaseUrl, supabaseAnonKey, {
        auth: {
          autoRefreshToken: true,
          detectSessionInUrl: true,
          persistSession: true,
        },
      })
    : null;
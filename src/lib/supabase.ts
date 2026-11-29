import { createClient } from "@supabase/supabase-js";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Environment variable ${name} is required.`);
  return value;
}

export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url) throw new Error("Environment variable NEXT_PUBLIC_SUPABASE_URL is required.");
  if (!key) throw new Error("Environment variable NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required.");
  return createClient(
    url,
    key
  );
}

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("Environment variable NEXT_PUBLIC_SUPABASE_URL is required.");
  return createClient(
    url,
    requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

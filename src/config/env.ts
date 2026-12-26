/**
 * Typed environment configuration for FILMBOX viewer frontend.
 * Only public Vite variables (`VITE_*`) are read here.
 * Admin/service_role keys must NEVER exist in this application.
 */

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
const rawCacheTtl = Number(import.meta.env.VITE_CATALOG_CACHE_TTL_MS ?? 120_000);

function isPlaceholder(value: string): boolean {
  if (!value) return true;
  const upper = value.toUpperCase();
  return (
    upper.includes('YOUR_PROJECT_ID') ||
    upper.includes('YOUR_SUPABASE_ANON_KEY') ||
    upper.includes('TU-PROYECTO')
  );
}

export const env = {
  supabaseUrl: rawUrl,
  supabaseAnonKey: rawAnonKey,
  catalogCacheTtlMs: Number.isFinite(rawCacheTtl) && rawCacheTtl > 0 ? rawCacheTtl : 120_000,
  isSupabaseConfigured: !isPlaceholder(rawUrl) && !isPlaceholder(rawAnonKey),
} as const;

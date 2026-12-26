#!/usr/bin/env node
/**
 * One-time converter: legacy Peliculas.json -> idempotent Supabase PostgreSQL SQL migration.
 * Does NOT make the runtime app depend on JSON; outputs SQL to import into PostgreSQL once.
 *
 * Usage:
 *   node scripts/migrate-from-legacy-json.mjs <path-to-Peliculas.json> <output-sql-path>
 */
import fs from 'node:fs';
import path from 'node:path';

const inputPath = process.argv[2];
const outputPath = process.argv[3];

if (!inputPath || !outputPath) {
  console.error('Usage: node scripts/migrate-from-legacy-json.mjs <Peliculas.json> <output.sql>');
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(path.resolve(inputPath), 'utf8'));
if (!Array.isArray(raw)) {
  console.error('Input JSON must be an array.');
  process.exit(1);
}

function sqlString(val) {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function toSlug(title, used) {
  const base = String(title)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'titulo';

  let candidate = base;
  let counter = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  used.add(candidate);
  return candidate;
}

function parseDurationMinutes(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  if (typeof value === 'string') {
    const match = value.match(/(\d+)/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return null;
}

function parseYear(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1888 && n <= 2100 ? n : null;
}

function parseRating(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 10 ? Number(n.toFixed(1)) : null;
}

function cleanSynopsis(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (/^sinopsis de .+\.{3}$/i.test(trimmed)) return '';
  return trimmed;
}

function cleanUrl(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (trimmed.includes('dQw4w9WgXcQ')) return null;
    return trimmed;
  } catch {
    return null;
  }
}

const usedSlugs = new Set();
const lines = [];
const now = Date.now();

lines.push('-- =============================================================================');
lines.push('-- FILMBOX — Migration 004: Import Legacy Catalog from filmboxapp.github.io');
lines.push(`-- Source entries migrated: ${raw.length}`);
lines.push('-- Idempotent: safe to re-run without duplicating movies or playback sources.');
lines.push('-- Note: Titles migrated as published movies so the live catalog stays intact.');
lines.push('--       Reclassify series and assign genres/synopses from FILMBOX ADMIN.');
lines.push('-- =============================================================================');
lines.push('');
lines.push('BEGIN;');
lines.push('');

let insertedCount = 0;

raw.forEach((item, index) => {
  const title = String(item.title ?? '').replace(/\s+/g, ' ').trim();
  if (!title) return;

  const slug = toSlug(title, usedSlugs);
  const description = cleanSynopsis(item.synopsis ?? item.description);
  const posterUrl = cleanUrl(item.poster ?? item.poster_url);
  const backdropUrl = cleanUrl(item.background ?? item.backdrop_url);
  const releaseYear = parseYear(item.year ?? item.release_year);
  const rating = parseRating(item.rating);
  const quality = String(item.quality ?? 'HD').trim().toUpperCase() || 'HD';
  const duration = parseDurationMinutes(item.duration);
  const primaryLink = cleanUrl(item.link);
  const altVideo = cleanUrl(item.video);

  // Preserve original top-to-bottom order so item[0] appears newest in "Recién agregadas"
  const createdAt = new Date(now - index * 60_000).toISOString();

  lines.push(`-- [${index + 1}/${raw.length}] ${title}`);
  lines.push(
    `INSERT INTO public.movies (` +
      `title, slug, description, poster_url, backdrop_url, release_year, rating, quality, duration, availability_label, is_trending, status, published_at, created_at` +
    `) VALUES (` +
      `${sqlString(title)}, ${sqlString(slug)}, ${sqlString(description)}, ${sqlString(posterUrl)}, ${sqlString(backdropUrl)}, ` +
      `${releaseYear === null ? 'NULL' : releaseYear}, ${rating === null ? 'NULL' : rating}, ${sqlString(quality)}, ` +
      `${duration === null ? 'NULL' : duration}, 'Disponible', ${index < 12 ? 'TRUE' : 'FALSE'}, 'published', ${sqlString(createdAt)}, ${sqlString(createdAt)}` +
    `) ON CONFLICT (slug) DO NOTHING;`
  );

  if (primaryLink) {
    lines.push(
      `INSERT INTO public.movie_sources (movie_id, playback_url, quality, source_name, source_type, language, priority, is_active) ` +
      `SELECT m.id, ${sqlString(primaryLink)}, ${sqlString(quality)}, 'FILMBOX Player', 'embed', 'ES', 1, TRUE ` +
      `FROM public.movies m ` +
      `WHERE m.slug = ${sqlString(slug)} ` +
      `AND NOT EXISTS (SELECT 1 FROM public.movie_sources ms WHERE ms.movie_id = m.id AND ms.playback_url = ${sqlString(primaryLink)});`
    );
  }

  if (altVideo && altVideo !== primaryLink) {
    lines.push(
      `INSERT INTO public.movie_sources (movie_id, playback_url, quality, source_name, source_type, language, priority, is_active) ` +
      `SELECT m.id, ${sqlString(altVideo)}, ${sqlString(quality)}, 'Servidor Alternativo', 'embed', 'ES', 2, TRUE ` +
      `FROM public.movies m ` +
      `WHERE m.slug = ${sqlString(slug)} ` +
      `AND NOT EXISTS (SELECT 1 FROM public.movie_sources ms WHERE ms.movie_id = m.id AND ms.playback_url = ${sqlString(altVideo)});`
    );
  }

  lines.push('');
  insertedCount += 1;
});

lines.push('COMMIT;');
lines.push('');

fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
fs.writeFileSync(path.resolve(outputPath), lines.join('\n'), 'utf8');
console.log(`Generated ${outputPath} with ${insertedCount} real catalog items.`);

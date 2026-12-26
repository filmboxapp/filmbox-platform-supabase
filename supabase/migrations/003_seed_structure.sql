-- =============================================================================
-- FILMBOX — Migration 003: Taxonomy & Home Sections Structure
-- Seeds ONLY the official genres and the 13 home catalog sections.
-- NO fictional movies or series are inserted here.
-- Real content is published via SQL or the future FILMBOX ADMIN platform.
-- =============================================================================

INSERT INTO public.genres (name, slug, display_order)
VALUES
  ('Acción', 'accion', 1),
  ('Terror', 'terror', 2),
  ('Comedia', 'comedia', 3),
  ('Drama', 'drama', 4),
  ('Ciencia ficción', 'ciencia-ficcion', 5),
  ('Suspenso', 'suspenso', 6),
  ('Animación', 'animacion', 7),
  ('Romance', 'romance', 8),
  ('Documentales', 'documentales', 9)
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  display_order = EXCLUDED.display_order;

-- 13 Home horizontal sections driven dynamically from PostgreSQL
INSERT INTO public.home_sections (title, slug, section_type, genre_id, display_order, max_items, is_active)
VALUES
  ('Recién agregadas', 'recien-agregadas', 'recent', NULL, 1, 20, TRUE),
  ('En tendencia', 'en-tendencia', 'trending', NULL, 2, 20, TRUE),
  ('Películas', 'peliculas', 'movies', NULL, 3, 20, TRUE),
  ('Series', 'series', 'series', NULL, 4, 20, TRUE),
  ('Acción', 'accion', 'genre', (SELECT id FROM public.genres WHERE slug = 'accion'), 5, 20, TRUE),
  ('Terror', 'terror', 'genre', (SELECT id FROM public.genres WHERE slug = 'terror'), 6, 20, TRUE),
  ('Comedia', 'comedia', 'genre', (SELECT id FROM public.genres WHERE slug = 'comedia'), 7, 20, TRUE),
  ('Drama', 'drama', 'genre', (SELECT id FROM public.genres WHERE slug = 'drama'), 8, 20, TRUE),
  ('Ciencia ficción', 'ciencia-ficcion', 'genre', (SELECT id FROM public.genres WHERE slug = 'ciencia-ficcion'), 9, 20, TRUE),
  ('Suspenso', 'suspenso', 'genre', (SELECT id FROM public.genres WHERE slug = 'suspenso'), 10, 20, TRUE),
  ('Animación', 'animacion', 'genre', (SELECT id FROM public.genres WHERE slug = 'animacion'), 11, 20, TRUE),
  ('Romance', 'romance', 'genre', (SELECT id FROM public.genres WHERE slug = 'romance'), 12, 20, TRUE),
  ('Documentales', 'documentales', 'genre', (SELECT id FROM public.genres WHERE slug = 'documentales'), 13, 20, TRUE)
ON CONFLICT (slug) DO UPDATE
SET
  title = EXCLUDED.title,
  section_type = EXCLUDED.section_type,
  genre_id = EXCLUDED.genre_id,
  display_order = EXCLUDED.display_order,
  max_items = EXCLUDED.max_items,
  is_active = EXCLUDED.is_active;

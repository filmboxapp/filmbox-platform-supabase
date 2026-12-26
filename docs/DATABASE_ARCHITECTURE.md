# Arquitectura de Base de Datos — FILMBOX

FILMBOX utiliza **PostgreSQL (Supabase)** con un esquema relacional normalizado diseñado para soportar tanto la aplicación pública de espectadores como el futuro panel independiente **FILMBOX ADMIN**.

## Diagrama Entidad-Relación

```mermaid
erDiagram
  movies ||--o{ movie_genres : "has"
  genres ||--o{ movie_genres : "tags"
  movies ||--o{ movie_sources : "played_by"
  movies ||--o{ home_section_items : "curated_in"

  series ||--o{ series_genres : "has"
  genres ||--o{ series_genres : "tags"
  series ||--o{ seasons : "contains"
  seasons ||--o{ episodes : "contains"
  episodes ||--o{ episode_sources : "mirrors"
  series ||--o{ home_section_items : "curated_in"

  genres ||--o{ home_sections : "auto_filters"
  home_sections ||--o{ home_section_items : "orders"
```

## Resumen de tablas

| Tabla | Rol | Lectura pública (`anon`) | Escritura |
| --- | --- | --- | --- |
| `movies` | Películas (metadata, calidad, duración, `is_trending`, `status`) | Solo `status = 'published'` | `super_admin`, `editor` |
| `series` | Series (metadata, calidad, `is_trending`, `status`) | Solo `status = 'published'` | `super_admin`, `editor` |
| `genres` | Taxonomía oficial de géneros | Sí | `super_admin`, `editor` |
| `movie_genres` / `series_genres` | Relaciones N:M de géneros | Solo si el título es `published` | `super_admin`, `editor` |
| `movie_sources` | Enlaces de reproducción multi-calidad/servidor | Solo `is_active = true` y película `published` | `super_admin`, `editor` |
| `seasons` | Temporadas únicas por `(series_id, season_number)` | Solo `published` y serie `published` | `super_admin`, `editor` |
| `episodes` | Episodios únicos por `(season_id, episode_number)` con `playback_url` | Solo `published` y padres `published` | `super_admin`, `editor` |
| `episode_sources` | Servidores espejo opcionales por episodio | Solo `is_active = true` y padres `published` | `super_admin`, `editor` |
| `home_sections` | Configuración dinámica de las 13 secciones horizontales | Solo `is_active = true` | `super_admin`, `editor`, `curator` |
| `home_section_items` | Orden manual de cards (exactamente 1 `movie_id` o `series_id`) | Solo si sección activa y título `published` | `super_admin`, `editor`, `curator` |
| `admin_profiles` | Control de acceso RBAC para el futuro **FILMBOX ADMIN** | Bloqueado | Solo `super_admin` |
| `admin_audit_logs` | Auditoría de acciones administrativas | Bloqueado | Admins autenticados |

## Tipos de sección en `home_sections`

- `recent`: ordena películas y series publicadas por `created_at DESC`.
- `trending`: prioriza `is_trending = true` y ordena por `rating DESC`.
- `movies`: filtra únicamente películas publicadas.
- `series`: filtra únicamente series publicadas.
- `genre`: filtra automáticamente por `genre_id` (películas y series que pertenezcan a ese género).
- `manual`: usa exactamente los registros y `display_order` definidos en `home_section_items`.

## Búsqueda optimizada

La migración `002_rls_and_storage.sql` habilita `pg_trgm` con índices GIN en `movies.title` y `series.title`, y expone la función RPC `public.search_published_catalog(search_query, media_filter, genre_slug, result_limit, result_offset)` para búsquedas rápidas tolerantes a variaciones.

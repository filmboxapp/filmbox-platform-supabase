# FILMBOX — Plataforma de Streaming de Películas y Series

Nueva arquitectura modular de **FILMBOX** impulsada por **React 19 + TypeScript + Vite + Vanilla CSS** y una base de datos real **Supabase PostgreSQL**. Elimina por completo cualquier dependencia de `Peliculas.json` o catálogos estáticos, y deja preparado el esquema, RLS y Storage para el futuro proyecto independiente **FILMBOX ADMIN**.

## Características principales

- **Identidad visual FILMBOX**: fondo negro profundo `#070707`, rojo `#E50914`, tipografía `Inter`, microinteracciones suaves, skeleton loading y soporte responsive para móvil, escritorio y TV.
- **Catálogo por 13 secciones horizontales dinámicas**: `Recién agregadas`, `En tendencia`, `Películas`, `Series`, `Acción`, `Terror`, `Comedia`, `Drama`, `Ciencia ficción`, `Suspenso`, `Animación`, `Romance` y `Documentales`.
- **Cards cinematográficas**: pósteres con `object-fit: contain` (sin recorte ni distorsión), título, badge de calidad (`4K`, `HD`, `CAM`, etc.), estado de disponibilidad y navegación lateral con flechas + scroll táctil.
- **Navegación inferior estilo píldora** con iconos SVG: `Inicio`, `Buscar`, `Mi lista` e `Historial`.
- **Sin cuentas para espectadores**: `Mi lista`, `Historial` (con progreso de reproducción) y búsquedas recientes se almacenan en `localStorage`.
- **Reproductor integrado**: soporta HLS (`.m3u8` vía `hls.js`), MP4/WebM nativo HTML5 y embeds seguros (`YouTube`, `Vimeo`, reproductores externos), selector de servidores/calidades, cambio de temporadas/episodios, botón *Siguiente episodio* y recuperación ante errores.
- **Sin panel administrativo embebido**: la seguridad RLS bloquea cualquier escritura anónima y reserva CRUD y Storage para usuarios autenticados registrados en `public.admin_profiles` desde el futuro **FILMBOX ADMIN**.

## Estructura del proyecto

```text
filmbox/
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql      # Tablas, enums, índices trigram, triggers
│   │   ├── 002_rls_and_storage.sql     # RLS, RBAC admin, RPC búsqueda, buckets Storage
│   │   └── 003_seed_structure.sql      # Géneros y las 13 secciones (sin películas falsas)
│   └── seed_sample_demo.sql.example    # Plantilla comentada para publicar contenido real
├── docs/
│   ├── DATABASE_ARCHITECTURE.md        # Diagrama ER y reglas de consulta
│   └── ADMIN_INTEGRATION.md            # Contrato exacto para el futuro FILMBOX ADMIN
├── src/
│   ├── config/                         # Variables de entorno y cliente Supabase (anon)
│   ├── types/                          # Modelos de base de datos y dominio
│   ├── utils/                          # Caché TTL, formateadores, detección de video
│   ├── services/                       # Capa de acceso a datos (cero SQL en componentes)
│   ├── hooks/                          # Estado de catálogo, detalle, búsqueda, router
│   ├── components/                     # Header, BottomNav, MediaCard, Carousel, Player
│   ├── views/                          # Home, Search, Watchlist, History, Detail, Player
│   └── styles/                         # Sistema de diseño en Vanilla CSS modular
└── .env.example
```

## Puesta en marcha

1. **Instalar dependencias**
   ```bash
   npm install
   ```

2. **Configurar Supabase PostgreSQL**
   - Crea un proyecto en [Supabase](https://supabase.com/).
   - En **SQL Editor**, ejecuta en orden:
     1. `supabase/migrations/001_initial_schema.sql`
     2. `supabase/migrations/002_rls_and_storage.sql`
     3. `supabase/migrations/003_seed_structure.sql`
     4. `supabase/migrations/004_import_legacy_filmbox_catalog.sql` *(importa los 153 títulos reales migrados desde el antiguo `Peliculas.json` de `filmboxapp.github.io`, ya eliminado de la app)*

3. **Variables de entorno**
   Copia `.env.example` a `.env` y completa únicamente las credenciales **públicas**:
   ```env
   VITE_SUPABASE_URL=https://TU_PROYECTO.supabase.co
   VITE_SUPABASE_ANON_KEY=TU_CLAVE_ANON_PUBLICA
   ```
   > **Seguridad:** jamás coloques la clave `service_role` en este frontend.

4. **Ejecutar en desarrollo / compilar**
   ```bash
   npm run dev
   npm run build
   npm run lint
   ```

5. **Publicar contenido real**
   Consulta `supabase/seed_sample_demo.sql.example` para insertar nuevas películas, series, temporadas, episodios y fuentes reales, o conecta el futuro proyecto **FILMBOX ADMIN** siguiendo [`docs/ADMIN_INTEGRATION.md`](./docs/ADMIN_INTEGRATION.md).

## Despliegue en GitHub Pages (`filmboxapp.github.io`)

El repositorio incluye [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml):
1. En GitHub → **Settings → Secrets and variables → Actions**, agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
2. En **Settings → Pages → Source**, selecciona **GitHub Actions**.
3. Al hacer push a `main`, GitHub compilará `dist/` e inyectará las credenciales públicas automáticamente.

También es compatible con Vercel, Netlify o Cloudflare Pages.

# Guía de Integración para el futuro FILMBOX ADMIN

Esta aplicación (**FILMBOX Viewer**) está completamente desacoplada del futuro panel **FILMBOX ADMIN**. Ambos proyectos se conectarán al **mismo proyecto Supabase**, pero con responsabilidades y permisos separados.

## 1. Principio de seguridad

- **FILMBOX Viewer** solo usa `VITE_SUPABASE_ANON_KEY` y nunca inicia sesión.
- **FILMBOX ADMIN** debe usar **Supabase Auth** (`email/password` o SSO) y **nunca** incrustar la clave `service_role` en el navegador.
- Toda operación de escritura pasa por las políticas RLS que llaman a `public.is_filmbox_admin()` y `public.has_admin_role(ARRAY[...])`.

## 2. Dar de alta al primer administrador

1. Crea un usuario en **Supabase Dashboard → Authentication → Users**.
2. Registra su UUID en `public.admin_profiles` (SQL Editor):
   ```sql
   INSERT INTO public.admin_profiles (user_id, email, display_name, role, is_active)
   VALUES ('UUID-DEL-USUARIO', 'admin@tudominio.com', 'Admin Principal', 'super_admin', TRUE);
   ```

Roles disponibles:
- `super_admin`: control total (catálogo, secciones, Storage y gestión de `admin_profiles`).
- `editor`: CRUD de películas, series, temporadas, episodios, fuentes, géneros, secciones y Storage.
- `curator`: gestión exclusiva de `home_sections` y `home_section_items`.

## 3. Buckets de Supabase Storage preparados

Todos tienen lectura pública y escritura restringida a `super_admin` / `editor`:
- `posters` (límite 5 MB — JPEG, PNG, WebP, AVIF)
- `backdrops` (límite 8 MB — JPEG, PNG, WebP, AVIF)
- `thumbnails` (límite 5 MB — JPEG, PNG, WebP, AVIF)

Ejemplo desde **FILMBOX ADMIN**:
```ts
const path = `movies/${slug}-${Date.now()}.webp`;
await supabase.storage.from('posters').upload(path, file, { upsert: true });
const { data } = supabase.storage.from('posters').getPublicUrl(path);
// Guardar data.publicUrl en movies.poster_url
```

## 4. Operaciones soportadas sin tocar FILMBOX Viewer

Cuando **FILMBOX ADMIN** realice cualquiera de estas acciones, el sitio principal se actualizará automáticamente al recargar (o al vencer el caché TTL de 2 minutos):

- Publicar / despublicar / archivar cambiando `status` (`'draft' | 'published' | 'archived'`).
- Subir pósteres, backdrops y miniaturas a Storage y actualizar sus URLs.
- Administrar temporadas (`seasons`), episodios (`episodes`) y fuentes espejo (`movie_sources`, `episode_sources`).
- Cambiar calidades (`4K`, `HD`, `CAM`, etc.) y `availability_label`.
- Crear/editar/reordenar secciones en `home_sections`.
- Elegir y ordenar cards manualmente en `home_section_items` (`display_order`).
- Registrar cambios en `admin_audit_logs`.

## 5. Tipos TypeScript compartidos

Puedes copiar `src/types/database.ts` directamente al repositorio de **FILMBOX ADMIN** para mantener el contrato 100% sincronizado entre ambos proyectos.

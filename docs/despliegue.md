# Guía de Despliegue en Producción — Vexly

Esta guía explica cómo desplegar **Vexly** en **Vercel (Free Tier)** conectado a tu proyecto de **Supabase** y **Google AI Studio**, y cómo instalarlo como **PWA** en iPhone (iOS) o Android.

---

## 1. Requisitos Previos

1. Repositorio sincronizado en GitHub (`main` actualizado).
2. Proyecto de **Supabase** con:
   * Tablas creadas (`npm run db:push`).
   * Políticas RLS, trigger de perfiles y bucket privado `documents` aplicados ([src/db/rls.sql](../src/db/rls.sql)).
3. Clave gratuita de **Google AI Studio** (`GOOGLE_GENERATIVE_AI_API_KEY`).

---

## 2. Desplegar en Vercel (Coste \$0)

1. Entra en [vercel.com](https://vercel.com) e inicia sesión con GitHub.
2. Pulsa **Add New… → Project** e importa el repositorio **`Vexly`**.
3. Vercel detectará automáticamente **Next.js**. Antes de pulsar Deploy, abre **Environment Variables** y añade:

| Variable | Valor |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://tu-proyecto.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Tu clave `sb_publishable_...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Tu clave `sb_secret_...` |
| `DATABASE_URL` | Tu cadena PostgreSQL (Transaction Pooler, puerto `6543`) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Tu API key de Google AI Studio |
| `NEXT_PUBLIC_APP_URL` | `https://tu-app.vercel.app` *(puedes añadirla tras el primer deploy)* |

4. Pulsa **Deploy** y espera ~1 minuto a que termine el build.

---

## 3. Configurar URLs de Autenticación en Supabase

Para que el registro por email y el login redirijan correctamente a tu dominio de producción:

1. Abre tu proyecto en **Supabase Dashboard**.
2. Ve a **Authentication → URL Configuration**.
3. Configura:
   * **Site URL:** `https://tu-app.vercel.app`
   * **Redirect URLs:** añade:
     * `https://tu-app.vercel.app/**`
     * `http://localhost:3000/**` *(para seguir desarrollando en local)*
4. Pulsa **Save**.

---

## 4. Instalar Vexly como App en tu Móvil (PWA)

### En iPhone (iOS Safari)
1. Abre `https://tu-app.vercel.app` en **Safari**.
2. Pulsa el botón **Compartir** (cuadrado con flecha hacia arriba en la barra inferior).
3. Elige **Añadir a pantalla de inicio** → **Añadir**.
4. Vexly aparecerá con su icono Cobalt-Mint (`apple-touch-icon.png`) y se abrirá a pantalla completa sin barras de navegador.

### En Android (Chrome)
1. Abre `https://tu-app.vercel.app` en **Chrome**.
2. Toca el menú `⋮` → **Instalar aplicación** (o **Añadir a pantalla de inicio**).

---

## 5. Checklist de Verificación Post-Despliegue

* [ ] Registro / inicio de sesión en `/login` redirige a `/`.
* [ ] Subir un PDF en `/syllabus` genera el plan y el Día 1 sin errores.
* [ ] Completar una sesión actualiza el progreso en **Hoy**, suma el día en **Calendario** y actualiza tu **Racha**.
* [ ] Abrir un PDF original desde `/syllabus/[documentId]` genera la URL firmada correctamente.
* [ ] Personalizar avatar y desplegar estadísticas en `/profile` guarda y persiste al recargar.

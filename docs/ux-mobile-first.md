# Experiencia Mobile-First, Misiones Diarias y Rachas — Vexly

Este documento describe el sistema visual implementado según [`DESIGN.md`](../DESIGN.md), la navegación móvil, todas las pantallas clave y el funcionamiento del motor de **Misión Diaria**, **Calendario** y **Rachas**.

---

## 1. Sistema Visual (`DESIGN.md`)

* **Estilo:** **Luminous Glassmorphism + Material 3 Expressive** con soporte automático de **modo claro** (`#FBF8FF`) y **modo oscuro** (`#12131B`) según la preferencia del dispositivo.
* **Paleta principal:** **Cobalt Electric** (`#0028C2` / `#2D47D9`) para acciones principales y foco + **Mint Teal** (`#00A896`) para misiones cumplidas, rachas y destacados de IA.
* **Tipografía:** **Bricolage Grotesque** (títulos y contadores), **DM Sans** (cuerpo y navegación) y **Space Mono** (`tabular-nums` para rachas, plazos, fechas y porcentajes).
* **Layout móvil:** columna centrada `max-w-[480px]`, padding horizontal `20px` (`px-5`), ritmo vertical `24px`, dock inferior frosted-glass de `72px` + safe area (`pb-28` en `<main>`).
* **Micro-interacciones (Framer Motion):** píldora activa deslizante (`layoutId`) en `BottomNav`, transiciones deslizantes entre tareas (`220ms`), flip suave en flashcards, skeletons Liquid Glass con shimmer Cobalt-Mint y barras de carga animadas.

---

## 2. Navegación Principal (Bottom Navigation Dock)

| Pestaña | Ruta | Propósito |
| :--- | :--- | :--- |
| **Hoy** | `/` | Tarjeta Hero de misión diaria en vivo, acceso directo a la próxima sesión y resúmenes planificados. |
| **Plan** | `/plans` | Lista de planes de estudio activos y acceso al cronograma detallado (`/plans/[planId]`). |
| **Temario** | `/syllabus` | Subida de PDFs, biblioteca con borrado seguro, detalle de temas/PDF/resúmenes (`/syllabus/[documentId]`). |
| **Calendario** | `/calendar` | Calendario mensual interactivo, racha actual, récord histórico y detalle por día. |

*(En el **TopBar** aparecen el logo de Vexly, la píldora de racha activa en Mint Teal y el avatar personalizado del usuario que lleva a `/profile`).*

---

## 3. Pantallas y Módulos Implementados

### 3.1 Hoy (`/`)
* **Tarjeta Hero Liquid Glass (Misión diaria):** muestra el progreso en tiempo real (`X / Y · %`), barra Mint y cambia a estado **"Misión cumplida"** con tu racha activa al alcanzar la meta.
* **Tu plan de estudio:** enlace directo al plan activo y su próxima jornada pendiente.
* **Resúmenes planificados:** accesos rápidos a tus resúmenes agendados por día o semana.

### 3.2 Planes y Modos de Estudio (`/plans/[planId]`, `/session/*`)
* **Detalle del Plan (`/plans/[planId]`):** Hero con fechas estimadas y progreso, tarjetas de **Repaso libre** y **Tema completo**, cronograma día por día (sin bloqueo por fecha: puedes estudiar cualquier día o repetir los completados) y lista de temas detectados.
* **Modo Estudio enfocado (`/session/[dayId]`):** sin barra inferior para máxima concentración:
  1. **Flashcards:** giro táctil animado, pista opcional, puntos clave y valoración *"Necesito repasar"* / *"La domino"*.
  2. **Verdadero y falso:** botones táctiles grandes + feedback inmediato con explicación.
  3. **Múltiple elección:** 4 opciones (`A/B/C/D` en `Space Mono`) + feedback inmediato.
  4. **Preguntas cortas:** se guardan durante la sesión y se **corrigen todas juntas en 1 lote por IA** al finalizar, mostrando nota `0–100`, puntos acertados, a reforzar y feedback.
* **Módulo de Repaso Libre (`/session/review/[planId]`):** filtra entre *Pendientes y falladas*, *Solo flashcards* o *Todo el plan mezclado* para repasar cuando quieras.
* **Módulo Final · Tema Completo (`/session/final/[planId]`):** evaluación integradora nueva generada por IA cubriendo todas las secciones del PDF.

### 3.3 Temario y Resúmenes Planificados (`/syllabus` y `/syllabus/[documentId]`)
* **Subida de PDF (`PdfUploader`):** elige plazo (`3 / 7 / 14 / 30 días`), dedicación (`15 / 30 / 45 / 60 min`) y nivel (`Básico / Intermedio / Avanzado`).
* **Eliminación segura:** botón con confirmación táctil en línea que borra el PDF de Storage y limpia en cascada en PostgreSQL.
* **Detalle del temario (`/syllabus/[documentId]`):** botón **"Ver PDF original"** (URL firmada temporal) + pestañas animadas **Temas** (texto desplegable + conceptos clave + *"Resumir este tema"*) y **Resúmenes** (generador *Breve / Medio / Detallado* planificable **por día** o **por semana**, lector Markdown limpio y check de *Repasado*).

### 3.4 Calendario y Rachas (`/calendar`)
* Tarjetas de **Racha actual** y **Mejor racha**, conteo de días cumplidos en el mes y navegación entre meses.
* **Mint Teal + fuego:** misión cumplida; **Cobalt suave + punto:** actividad parcial; **anillo Cobalt:** hoy.
* Al tocar cualquier fecha se despliega su resumen (tareas completadas, minutos y estado).

### 3.5 Perfil, Avatares y Estadísticas (`/profile`)
1. **Tarjeta de identidad (desplegable "Editar"):** edición de nombre visible y galería de 12 avatares predefinidos (DiceBear v9) + botón **"Sorpréndeme"** que se refleja en vivo en el TopBar.
2. **Estadísticas de estudio (desplegable "Ver"):** anillo animado de precisión global, KPIs (`Racha / Récord`, `Tiempo estudio`, `Temarios / Planes`, `Resúmenes`), gráfica de barras de los **últimos 7 días** y barras de **rendimiento por formato** (`Flashcards`, `V/F`, `Múltiple elección`, `Preguntas cortas`).
3. **Ajustes y cuenta:** selector de objetivo diario (`3 / 5 / 8 / 10` tareas), zona horaria y cierre de sesión.

---

## 4. Motor de Misión Diaria y Rachas (`src/lib/gamification/engine.ts`)

* Todas las fechas se calculan usando `Intl.DateTimeFormat("en-CA", { timeZone: profile.timezone })`, garantizando reinicio a medianoche local del usuario.
* Cualquier actividad completada (**flashcard**, **V/F**, **múltiple elección**, **lote de preguntas cortas** o **resumen marcado como repasado**) invoca `recordStudyActivity`:
  1. Incrementa `daily_missions.current_count` y actualiza `streak_logs`.
  2. Al alcanzar `target_count`, marca la misión como `completed` e ilumina el día en el calendario.
  3. Recalcula `current_streak` y `longest_streak` de forma idempotente (nunca suma dos veces en el mismo día; si el último día cumplido fue anterior a ayer, la racha efectiva vuelve a `0`).

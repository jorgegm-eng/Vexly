# Experiencia Mobile-First, Misiones Diarias y Rachas — Vexly

Este documento define la arquitectura de interfaz **mobile-first**, las pantallas clave de **Vexly** y las reglas exactas del sistema de **Misión Diaria**, **Calendario de cumplimiento** y **Rachas (Streaks)**.

---

## 1. Principios de Diseño Mobile-First

* **Diseño pensado primero para una mano (360px – 430px):** Controles principales y barra de navegación situados en la zona inferior alcanzable con el pulgar.
* **Áreas táctiles generosas:** Todos los botones, opciones de quiz y controles de flashcards tienen una altura mínima de `44px–48px`.
* **Escalable a escritorio:** En pantallas medianas/grandes (`md:` / `lg:`), la app se centra en un contenedor limpio o transforma la barra inferior en una barra lateral compacta sin duplicar lógica.
* **Micro-sesiones sin fricción:** Abrir la app y empezar a repasar toma **un solo toque** desde la tarjeta de Misión Diaria en la pantalla principal.
* **Instalable como PWA:** Modo `standalone`, barra de estado integrada y pantalla de carga rápida.

---

## 2. Navegación Principal (Bottom Navigation Bar)

La aplicación se estructura en **4 pestañas principales** fijas en la parte inferior:

| Pestaña | Ruta | Propósito |
| :--- | :--- | :--- |
| **Hoy** | `/` | Misión diaria, racha actual, resumen rápido del progreso y acceso directo a la sesión de hoy. |
| **Plan** | `/plans` | Planes de estudio activos, cronograma con plazos estimados y acceso a las sesiones de tareas. |
| **Temario** | `/syllabus` | Biblioteca de PDFs subidos, vista de secciones/temas y generador/planificador de resúmenes. |
| **Calendario** | `/calendar` | Calendario mensual de días cumplidos, historial de rachas y estadísticas de estudio. |

*(El acceso a **Perfil / Ajustes** y **Subir nuevo temario (+)** se muestra en la barra superior contextual o como botón de acción flotante en `/syllabus`).*

---

## 3. Pantallas y Flujos de Usuario

### 3.1 Pantalla "Hoy" (`/`)
* **Header compacto:** Saludo + insignia de racha activa (`🔥 5 días`).
* **Tarjeta de Misión Diaria (Protagonista):**
  * Muestra el objetivo del día (ej. *"Completa 5 tareas de estudio"*), barra de progreso (`3 / 5`) y botón CTA principal **"Continuar misión"**.
  * Cuando se completa, muestra estado de logro y actualiza el día en el calendario.
* **Próxima sesión del plan:** Tarjeta directa al día correspondiente del plan activo con tiempo estimado (ej. *"Día 3: Normalización SQL · ~25 min"*).
* **Resúmenes planificados para hoy / esta semana:** Acceso rápido a los resúmenes agendados por el usuario.

### 3.2 Apartado de Temario y Resúmenes (`/syllabus` y `/syllabus/[documentId]`)
* **Lista de documentos subidos:** Muestra título, número de páginas, fecha de subida y estado (`Listo`, `Analizando...`).
* **Detalle del temario (`/syllabus/[documentId]`):**
  * **Pestaña "Temas":** Índice interactivo generado por la IA con las secciones del PDF, conceptos clave y botón para abrir/visualizar el PDF original.
  * **Pestaña "Resúmenes":**
    * Botón **"Crear resumen con IA"** → el usuario elige:
      1. Alcance: *Documento completo* o *Secciones específicas*.
      2. Extensión: *Breve*, *Medio* o *Detallado*.
      3. Planificación: *Por días* (elige fecha concreta) o *Por semanas* (elige semana del calendario).
    * Lista de resúmenes generados agrupados por **Día** o **Semana**, con vista de lectura limpia en Markdown y check de *"Repasado"*.

### 3.3 Plan de Estudio y Sesión de Tareas (`/plans/[planId]` y `/plans/session/[dayId]`)
* **Vista del Plan:** Línea temporal vertical con los días planificados, fecha estimada, duración aproximada y porcentaje completado.
* **Modo Estudio (`/plans/session/[dayId]`):** Pantalla enfocada sin barra inferior (con barra de progreso superior y botón de salir):
  1. **Flashcard (`flashcard`):** Tarjeta táctil que gira al tocar (*tap to flip*) con pista opcional y botones inferiores *"Necesito repasar"* / *"La domino"*.
  2. **Verdadero / Falso (`true_false`):** Enunciado claro + dos botones grandes táctiles (*Verdadero* / *Falso*) + feedback inmediato con explicación.
  3. **Múltiple elección (`multiple_choice`):** Pregunta + 4 opciones en tarjetas apiladas verticalmente + feedback visual (verde/rojo) y explicación.
  4. **Pregunta corta (`short_answer`):** Enunciado + campo de texto limpio + botón *"Evaluar con IA"*, que muestra puntuación (0-100), puntos acertados, qué faltó y feedback breve.
* **Pantalla de cierre de sesión:** Resumen de aciertos, tareas completadas y progreso hacia la misión diaria.

### 3.4 Calendario y Rachas (`/calendar`)
* **Tarjetas superiores de racha:**
  * Racha actual (`current_streak`)
  * Mejor racha histórica (`longest_streak`)
  * Total de días cumplidos en el mes
* **Calendario mensual interactivo:**
  * **Día cumplido (misión completada):** Resaltado con icono de fuego / color primario.
  * **Día con actividad parcial:** Indicador sutil (punto secundario).
  * **Día actual:** Borde destacado.
* **Detalle del día seleccionado:** Al tocar cualquier fecha en el calendario, un panel inferior (*bottom sheet* o tarjeta) muestra cuántas tareas se completaron, el tiempo estimado y si se cumplió la misión diaria.

---

## 4. Mecánica de Misión Diaria y Algoritmo de Rachas

### 4.1 Generación de la Misión Diaria
* Se evalúa usando la fecha local del usuario (`profiles.timezone`), nunca UTC fijo, para evitar que la misión se reinicie a mitad de la tarde o noche.
* Al primer acceso del día, si no existe registro en `daily_missions` para `(user_id, localToday)`:
  * Si el usuario tiene un plan activo con tareas pendientes para hoy: se crea la misión *"Completa X tareas hoy"* (donde `X = min(daily_goal_tasks, tareas_pendientes)` o `daily_goal_tasks` por defecto).
  * Si no tiene tareas pendientes en planes pero tiene resúmenes planificados: *"Repasa tu resumen planificado de hoy"*.
  * En cualquier otro caso: *"Completa 5 tareas o repasa tus flashcards"*.

### 4.2 Cálculo de Racha (Timezone-Safe)
```mermaid
flowchart TD
    A["Usuario completa una tarea"] --> B["Incrementar daily_missions.current_count"]
    B --> C{"current_count >= target_count\ny status == pending?"}
    C -- No --> D["Actualizar streak_logs\n(tasks_completed + 1)"]
    C -- Sí --> E["Marcar misión como completed"]
    E --> F["Upsert en streak_logs\n(mission_completed = true)"]
    F --> G{"last_completed_date == ayer?"}
    G -- Sí --> H["current_streak = current_streak + 1"]
    G -- No --> I{"last_completed_date == hoy?"}
    I -- Sí --> J["Sin cambios (ya sumada hoy)"]
    I -- No --> K["current_streak = 1"]
    H --> L["longest_streak = max(longest_streak, current_streak)\nlast_completed_date = hoy"]
    K --> L
```

### 4.3 Reglas de Integridad de Racha
1. **Idempotencia:** Completar más tareas después de cumplir la misión diaria sigue sumando en `streak_logs.tasks_completed`, pero nunca incrementa la racha dos veces el mismo día.
2. **Visualización de racha rota:** Al leer el perfil del usuario, si `last_completed_date < ayer` (en la zona horaria del usuario), la racha mostrada es `0` (lista para iniciar una nueva racha al cumplir la misión de hoy).
3. **Transacción atómica:** La actualización de `daily_missions`, `streak_logs` y `profiles` se ejecuta dentro de una transacción SQL en Drizzle para evitar estados inconsistentes si el usuario completa varias tareas rápido.

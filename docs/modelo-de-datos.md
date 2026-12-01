# Modelo de Datos — Vexly

Este documento define el esquema relacional de **Vexly** sobre **PostgreSQL (Supabase)** gestionado con **Drizzle ORM**. El modelo cubre cinco dominios principales:

1. **Usuarios y preferencias** (`profiles`)
2. **Temario y documentos** (`documents`, `document_sections`)
3. **Resúmenes planificados** (`summaries`)
4. **Planes de estudio y tareas** (`study_plans`, `study_plan_days`, `study_tasks`, `task_attempts`)
5. **Misiones diarias, calendario y rachas** (`daily_missions`, `streak_logs`)

---

## 1. Diagrama Entidad-Relación (ER)

```mermaid
erDiagram
    PROFILES ||--o{ DOCUMENTS : "sube"
    PROFILES ||--o{ STUDY_PLANS : "tiene"
    PROFILES ||--o{ SUMMARIES : "genera"
    PROFILES ||--o{ DAILY_MISSIONS : "recibe"
    PROFILES ||--o{ STREAK_LOGS : "registra"

    DOCUMENTS ||--o{ DOCUMENT_SECTIONS : "se divide en"
    DOCUMENTS ||--o{ STUDY_PLANS : "origina"
    DOCUMENTS ||--o{ SUMMARIES : "se resume en"

    DOCUMENT_SECTIONS ||--o{ SUMMARIES : "puede resumirse en"
    DOCUMENT_SECTIONS ||--o{ STUDY_TASKS : "fundamenta"

    STUDY_PLANS ||--o{ STUDY_PLAN_DAYS : "se planifica en"
    STUDY_PLAN_DAYS ||--o{ STUDY_TASKS : "contiene"
    STUDY_TASKS ||--o{ TASK_ATTEMPTS : "tiene intentos"

    PROFILES {
        uuid id PK "FK -> auth.users.id"
        text display_name
        text avatar_url
        text timezone "Default: UTC"
        int daily_goal_tasks "Default: 5"
        int current_streak "Default: 0"
        int longest_streak "Default: 0"
        date last_completed_date
        timestamptz created_at
    }

    DOCUMENTS {
        uuid id PK
        uuid user_id FK
        text title
        text file_name
        text storage_path
        int file_size_bytes
        int page_count
        text extracted_text
        text status "uploading|processing|ready|failed"
        text error_message
        timestamptz created_at
    }

    DOCUMENT_SECTIONS {
        uuid id PK
        uuid document_id FK
        int order_index
        text title
        text content
        int page_start
        int page_end
        int estimated_minutes
        text[] key_concepts
    }

    SUMMARIES {
        uuid id PK
        uuid user_id FK
        uuid document_id FK
        uuid section_id FK "Nullable (resumen global o por tema)"
        text title
        text content_markdown
        text length_preset "brief|medium|detailed"
        text plan_granularity "day|week"
        date scheduled_date
        int scheduled_week
        boolean is_reviewed
        timestamptz created_at
    }

    STUDY_PLANS {
        uuid id PK
        uuid user_id FK
        uuid document_id FK
        text title
        text description
        text difficulty "beginner|intermediate|advanced"
        date start_date
        date target_end_date
        int total_estimated_minutes
        text status "active|completed|paused|archived"
        timestamptz created_at
    }

    STUDY_PLAN_DAYS {
        uuid id PK
        uuid plan_id FK
        int day_number
        date scheduled_date
        text focus_title
        int estimated_minutes
        text status "pending|in_progress|completed"
        boolean tasks_generated
    }

    STUDY_TASKS {
        uuid id PK
        uuid plan_day_id FK
        uuid section_id FK "Nullable"
        int order_index
        text task_type "flashcard|short_answer|true_false|multiple_choice"
        jsonb payload "Estructura tipada por tipo"
        text status "pending|completed|needs_review"
        timestamptz completed_at
    }

    TASK_ATTEMPTS {
        uuid id PK
        uuid task_id FK
        uuid user_id FK
        jsonb user_answer
        boolean is_correct
        int score "0-100"
        text ai_feedback
        int duration_seconds
        timestamptz created_at
    }

    DAILY_MISSIONS {
        uuid id PK
        uuid user_id FK
        date mission_date "Unique con user_id"
        text title
        text mission_type "complete_tasks|review_cards|study_minutes|complete_day"
        int target_count
        int current_count
        text status "pending|completed"
        timestamptz completed_at
    }

    STREAK_LOGS {
        uuid id PK
        uuid user_id FK
        date activity_date "Unique con user_id"
        boolean mission_completed
        int tasks_completed
        int study_minutes
        timestamptz created_at
    }
```

---

## 2. Enums (PostgreSQL)

```sql
CREATE TYPE document_status AS ENUM ('uploading', 'processing', 'ready', 'failed');
CREATE TYPE summary_length AS ENUM ('brief', 'medium', 'detailed');
CREATE TYPE plan_granularity AS ENUM ('day', 'week');
CREATE TYPE plan_difficulty AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE plan_status AS ENUM ('active', 'completed', 'paused', 'archived');
CREATE TYPE day_status AS ENUM ('pending', 'in_progress', 'completed');
CREATE TYPE task_type AS ENUM ('flashcard', 'short_answer', 'true_false', 'multiple_choice');
CREATE TYPE task_status AS ENUM ('pending', 'completed', 'needs_review');
CREATE TYPE mission_type AS ENUM ('complete_tasks', 'review_cards', 'complete_plan_day', 'review_summary');
CREATE TYPE mission_status AS ENUM ('pending', 'completed');
```

---

## 3. Detalle de Tablas y Responsabilidades

* **`profiles`**:
  * `id` (`uuid`, PK, FK → `auth.users.id` ON DELETE CASCADE)
  * `display_name` (`text`) — nombre visible editable en Perfil.
  * `avatar_url` (`text`, nullable) — URL del avatar predefinido o aleatorio (DiceBear v9) mostrado en Perfil y TopBar.
  * `timezone` (`text`, default `'Europe/Madrid'`) — crítico para que la misión diaria y la racha cambien a medianoche local del usuario.
  * `daily_goal_tasks` (`integer`, default `5`) — objetivo diario editable (`3 / 5 / 8 / 10` tareas) que define la misión diaria.
  * `current_streak` (`integer`, default `0`), `longest_streak` (`integer`, default `0`), `last_completed_date` (`date`, nullable).
  * `created_at`, `updated_at` (`timestamptz`)

### 3.2 `documents` y `document_sections`
Representan el temario subido por el usuario en formato PDF y su desglose lógico.

* **`documents`**:
  * `storage_path`: ruta en Supabase Storage (`{user_id}/{document_id}.pdf`).
  * `extracted_text`: texto completo extraído con `unpdf`.
  * `status`: controla el estado de carga y análisis (`uploading` → `processing` → `ready` / `failed`).
* **`document_sections`**:
  * Cuando la IA analiza el PDF, lo divide en bloques/temas ordenados (`order_index`).
  * Cada sección almacena su título, rango de páginas (`page_start`, `page_end`), texto perteneciente a esa sección, tiempo estimado de estudio y `key_concepts` (`text[]`).
  * Permite mostrar el **índice interactivo del temario** y generar resúmenes o ejercicios específicos de una sola sección sin enviar todo el PDF a la IA.

### 3.3 `summaries`
Almacena los resúmenes generados por IA del temario completo o de una sección concreta, con soporte para **planificarlos por días o por semanas**.
* `document_id` (FK → `documents.id` ON DELETE CASCADE)
* `section_id` (FK → `document_sections.id` ON DELETE SET NULL, nullable — si es `null`, resume el documento completo)
* `content_markdown`: resumen estructurado en Markdown (títulos, bullets, puntos clave, definiciones).
* `length_preset`: `brief` (esquema rápido), `medium` (equilibrado), `detailed` (profundo).
* `plan_granularity`: `day` o `week`.
* `scheduled_date` (`date`, nullable): día exacto asignado cuando se planifica por días.
* `scheduled_week` (`integer`, nullable) + `scheduled_week_start` (`date`, nullable): semana asignada cuando se planifica por semanas.
* `is_reviewed` (`boolean`, default `false`): permite marcar el resumen como leído/repasado.

### 3.4 `study_plans` y `study_plan_days`
Modelan el plan de estudio creado por la IA con plazos estimados.
* **`study_plans`**:
  * Incluye `start_date`, `target_end_date`, `total_estimated_minutes` y `difficulty`.
  * Un documento puede tener un plan activo (o varios si el usuario crea uno nuevo para repaso intensivo).
* **`study_plan_days`**:
  * Desglosa el plan en jornadas concretas (`day_number >= 1`, `scheduled_date`, `focus_title`, `estimated_minutes`).
  * **Convención `day_number = 0`:** reservado para el **Módulo Final (Tema completo)** de ese plan (`/session/final/[planId]`), que abarca todas las secciones del PDF y reutiliza intacta la estructura de `study_tasks` y `task_attempts`.
  * `tasks_generated` (`boolean`, default `false`): permite **generación diferida (lazy)** de tareas para días futuros y para el módulo final.

### 3.5 `study_tasks` y `task_attempts`
Cada día del plan contiene una secuencia ordenada de tareas de distintos tipos. Para mantener un esquema limpio y extensible, el contenido específico de cada tipo de tarea se almacena en una columna **`payload` (`jsonb`)** validada estrictamente por Zod en aplicación.

#### Contratos JSONB de `study_tasks.payload`

1. **`flashcard`** (Card de repaso)
```json
{
  "front": "¿Qué es la normalización en bases de datos relacionales?",
  "back": "Proceso de organizar tablas y columnas para reducir redundancia y evitar anomalías de inserción, actualización y borrado.",
  "hint": "Piensa en las formas normales (1FN, 2FN, 3FN).",
  "keyPoints": ["Reduce redundancia", "Mejora integridad de datos"]
}
```

2. **`true_false`** (Verdadero o Falso)
```json
{
  "statement": "La tercera forma normal (3FN) permite dependencias transitivas entre atributos no clave.",
  "correctAnswer": false,
  "explanation": "Falso. Precisamente la 3FN elimina las dependencias transitivas entre atributos que no son clave."
}
```

3. **`multiple_choice`** (Múltiple elección)
```json
{
  "question": "¿Cuál de las siguientes propiedades ACID garantiza que una transacción se ejecuta por completo o no se ejecuta?",
  "options": [
    { "id": "a", "text": "Consistencia" },
    { "id": "b", "text": "Atomicidad" },
    { "id": "c", "text": "Aislamiento" },
    { "id": "d", "text": "Durabilidad" }
  ],
  "correctOptionId": "b",
  "explanation": "La atomicidad asegura la regla del 'todo o nada' en una transacción."
}
```

4. **`short_answer`** (Pregunta corta evaluable por IA)
```json
{
  "question": "Explica brevemente la diferencia entre clave primaria y clave foránea.",
  "referenceAnswer": "La clave primaria identifica de forma única cada fila de una tabla, mientras que la clave foránea referencia a la clave primaria de otra tabla para mantener integridad referencial.",
  "rubricPoints": [
    "Identificación única en la propia tabla (PK)",
    "Referencia a otra tabla / relación (FK)",
    "Integridad referencial"
  ]
}
```

* **`task_attempts`**: guarda cada intento del usuario (`user_answer`, `is_correct`, `score`, `ai_feedback`, `duration_seconds`), permitiendo ver el historial de errores, repetir preguntas falladas y medir progreso real.

### 3.6 `daily_missions` y `streak_logs`
Soportan el sistema de **Misión Diaria**, **Calendario de cumplimiento** y **Rachas**.

* **`daily_missions`**:
  * Restricción `UNIQUE (user_id, mission_date)`.
  * Se genera automáticamente al primer acceso del día del usuario (usando su `timezone`) según sus planes activos o su `daily_goal_tasks` (ej. *"Completa 5 tareas hoy"* o *"Termina el Día 3 de tu plan"*).
  * `current_count` se incrementa atómicamente al completar tareas; al alcanzar `target_count`, pasa a `completed`.
* **`streak_logs`**:
  * Restricción `UNIQUE (user_id, activity_date)`.
  * Es la fuente de verdad que alimenta el **Calendario visual** (días cumplidos en verde/fuego, días con actividad parcial, días sin actividad) y permite recalcular rachas de forma auditable.

---

## 4. Índices Recomendados

```sql
-- Consultas frecuentes por usuario y fecha
CREATE INDEX idx_documents_user_created ON documents (user_id, created_at DESC);
CREATE INDEX idx_sections_doc_order ON document_sections (document_id, order_index);
CREATE INDEX idx_summaries_user_schedule ON summaries (user_id, scheduled_date);
CREATE INDEX idx_plans_user_status ON study_plans (user_id, status);
CREATE INDEX idx_plan_days_plan_date ON study_plan_days (plan_id, scheduled_date);
CREATE INDEX idx_tasks_day_order ON study_tasks (plan_day_id, order_index);
CREATE INDEX idx_attempts_task_created ON task_attempts (task_id, created_at DESC);
CREATE INDEX idx_missions_user_date ON daily_missions (user_id, mission_date DESC);
CREATE INDEX idx_streak_logs_user_date ON streak_logs (user_id, activity_date DESC);
```

---

## 5. Políticas de Row Level Security (RLS)

Todas las tablas habilitan `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`.

* **Tablas con `user_id` directo** (`profiles`, `documents`, `summaries`, `study_plans`, `task_attempts`, `daily_missions`, `streak_logs`):
  ```sql
  CREATE POLICY "user_owns_rows" ON documents
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  ```
* **Tablas hijas** (`document_sections`, `study_plan_days`, `study_tasks`):
  Verifican pertenencia a través de su entidad padre mediante `EXISTS`:
  ```sql
  CREATE POLICY "user_owns_plan_days" ON study_plan_days
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM study_plans p
      WHERE p.id = study_plan_days.plan_id AND p.user_id = auth.uid()
    )
  );
  ```
* **Supabase Storage (bucket `documents`)**:
  Solo permite leer/escribir/borrar objetos cuya carpeta raíz coincida con `auth.uid()::text`.

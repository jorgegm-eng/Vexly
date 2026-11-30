# Stack Tecnológico — Vexly

Este documento detalla las decisiones tecnológicas de **Vexly**, su justificación frente a los requisitos del proyecto y la estrategia para operar con una arquitectura moderna y viable desde **coste \$0** en sus primeras fases.

---

## 1. Resumen del Stack

| Capa | Tecnología | Rol principal |
| :--- | :--- | :--- |
| **Framework Fullstack** | **Next.js (App Router) + TypeScript** | UI mobile-first, Server Components, Server Actions, Route Handlers y soporte PWA. |
| **Estilos y Componentes** | **Tailwind CSS + shadcn/ui** | Sistema de diseño modular, accesible y optimizado para pantallas táctiles. |
| **Animaciones y Gestos** | **Framer Motion** | Interacciones táctiles en flashcards (*flip/swipe*), feedback en quizzes y celebraciones de rachas. |
| **Validación y Tipado** | **Zod** | Validación de formularios, payloads de API y *Structured Outputs* de la IA. |
| **Estado del Cliente / Caché** | **TanStack Query** | Sincronización fluida, actualizaciones optimistas (marcar tareas/misiones) y caché en móvil. |
| **Base de Datos** | **Supabase (PostgreSQL)** | Persistencia relacional de usuarios, temarios, planes, tareas, resúmenes, misiones y rachas. |
| **ORM y Migraciones** | **Drizzle ORM + Drizzle Kit** | Consultas tipadas en TypeScript y migraciones SQL reproducibles. |
| **Autenticación** | **Supabase Auth (`@supabase/ssr`)** | Registro/login (Email + Google OAuth) integrado con cookies seguras en Next.js. |
| **Almacenamiento de Archivos** | **Supabase Storage** | Almacenamiento privado de PDFs por usuario con políticas RLS. |
| **Orquestación de IA** | **Vercel AI SDK (`ai`)** | Abstracción agnóstica de proveedor, `generateObject` (JSON tipado) y streaming de texto. |
| **Proveedor de IA Principal** | **Google Gemini API (`gemini-2.5-flash`)** | Análisis de temarios, generación de planes, preguntas, flashcards, resúmenes y corrección. |
| **Proveedor de IA Respaldo** | **Groq / OpenRouter (Free Tier)** | *Fallback* automático en caso de alcanzar límites de tasa del tier gratuito principal. |
| **Parseo de PDFs** | **`unpdf`** | Extracción de texto y paginación en entorno Node/Next.js sin binarios nativos pesados. |
| **Despliegue y Hosting** | **Vercel** | CI/CD automático desde Git, previews móviles en cada PR y gestión de variables de entorno. |

---

## 2. Justificación por Área

### 2.1 Frontend y Experiencia Mobile-First
* **Next.js (App Router) + TypeScript:** Permite mantener frontend y backend en un único repositorio con tipado compartido de extremo a extremo. Las llamadas a la IA y la lógica sensible se ejecutan exclusivamente en servidor (Server Actions / Route Handlers), evitando exponer claves API.
* **PWA (Progressive Web App):** Al ser mobile-first, Vexly incluirá `manifest.json`, iconos adaptativos y configuración de Service Worker para permitir "Añadir a pantalla de inicio" en iOS y Android, logrando una experiencia muy cercana a una app nativa sin pasar por tiendas de aplicaciones.
* **Tailwind CSS + shadcn/ui:** Ofrece control total sobre el diseño móvil (navegación inferior fija, *bottom sheets*, botones con áreas táctiles ≥ 44px) sin depender de librerías pesadas.

### 2.2 Capa de IA Gratuita en la Nube
* **Google Gemini 2.5 Flash (Google AI Studio Free Tier):**
  * **Coste \$0** en la nube sin necesidad de hardware local.
  * **Ventana de contexto amplia**, ideal para analizar temarios extensos y PDFs completos manteniendo coherencia global al diseñar un plan de estudio.
  * Soporte nativo para salidas JSON estructuradas.
* **Vercel AI SDK (`ai`):** Desacopla la lógica de Vexly del proveedor concreto. Cambiar de Gemini a Groq (`llama-3.3-70b-versatile`) o OpenRouter (`:free`) requiere cambiar una única línea de configuración del modelo.

### 2.3 Base de Datos, Auth y Storage (Supabase + Drizzle)
* **PostgreSQL relacional:** El dominio de Vexly es inherentemente relacional: un usuario tiene documentos, cada documento se divide en secciones y genera planes de estudio, cada plan tiene días y tareas tipadas, y cada día se vincula a misiones y rachas. SQL garantiza integridad referencial y consultas eficientes para el calendario y estadísticas.
* **Supabase todo-en-uno:** Centraliza PostgreSQL, autenticación y almacenamiento de PDFs bajo las mismas políticas de seguridad **Row Level Security (RLS)**.
* **Drizzle ORM:** A diferencia de ORMs más pesados, Drizzle tiene un arranque instantáneo (clave en entornos serverless de Vercel), genera SQL predecible y ofrece autocompletado estricto en TypeScript.

---

## 3. Estrategia de Coste \$0 y Límites del Free Tier

Para operar de forma estable dentro de los límites gratuitos de **Vercel**, **Supabase** y **Google AI Studio**:

1. **Persistencia agresiva de generaciones IA:** Ningún plan, resumen, flashcard o quiz se regenera bajo demanda al navegar; todo se genera una vez y se guarda en PostgreSQL.
2. **Extracción local de texto del PDF:** Al subir un PDF, `unpdf` extrae el texto en el servidor y lo guarda estructurado por secciones en BD. Las tareas posteriores (resúmenes, quizzes) trabajan sobre el texto de las secciones concretas, reduciendo drásticamente el consumo de tokens.
3. **Generación por lotes y bajo demanda:** El análisis inicial genera la estructura del plan y los primeros bloques; los paquetes de tareas de días futuros pueden generarse progresivamente o en lotes controlados para no saturar las peticiones por minuto (RPM).
4. **Límites de archivo en MVP:** Restricción inicial de tamaño por PDF (ej. máx. 10-15 MB y/o 80 páginas) con validación en cliente y servidor antes de subir a Supabase Storage.
5. **Fallback de proveedor:** Si el proveedor principal devuelve `429 Too Many Requests`, la capa de IA puede reintentar con *backoff* exponencial o derivar la petición de texto al proveedor secundario gratuito configurado.

---

## 4. Variables de Entorno Previstas

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=

# IA (Principal + Fallback opcional)
GOOGLE_GENERATIVE_AI_API_KEY=
GROQ_API_KEY=

# App
NEXT_PUBLIC_APP_URL=
```

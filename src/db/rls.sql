-- ============================================================================
-- Vexly — Políticas RLS, Trigger de Perfil y Storage Privado (Supabase SQL)
-- Ejecutar en Supabase SQL Editor después de aplicar las migraciones Drizzle.
-- ============================================================================

-- 1. Trigger automático para crear un registro en public.profiles al registrarse
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 2. Activar Row Level Security (RLS) en todas las tablas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_plan_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streak_logs ENABLE ROW LEVEL SECURITY;

-- 3. Políticas para tablas con user_id directo
CREATE POLICY "profiles_own_row" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "documents_own_rows" ON public.documents
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "summaries_own_rows" ON public.summaries
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "study_plans_own_rows" ON public.study_plans
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "task_attempts_own_rows" ON public.task_attempts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "daily_missions_own_rows" ON public.daily_missions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "streak_logs_own_rows" ON public.streak_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 4. Políticas para tablas hijas (verificación a través de entidad padre)
CREATE POLICY "document_sections_own_rows" ON public.document_sections
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = document_sections.document_id AND d.user_id = auth.uid()
    )
  );

CREATE POLICY "study_plan_days_own_rows" ON public.study_plan_days
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.study_plans p
      WHERE p.id = study_plan_days.plan_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "study_tasks_own_rows" ON public.study_tasks
  FOR ALL USING (
    EXISTS (
      SELECT 1
      FROM public.study_plan_days d
      JOIN public.study_plans p ON p.id = d.plan_id
      WHERE d.id = study_tasks.plan_day_id AND p.user_id = auth.uid()
    )
  );

-- 5. Bucket privado en Supabase Storage para PDFs
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "storage_documents_own_folder" ON storage.objects
  FOR ALL
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

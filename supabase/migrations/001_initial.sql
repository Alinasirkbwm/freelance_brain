-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- ─────────────────────────────────────────
-- TABLES
-- ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  stripe_customer_id TEXT,
  stripe_sub_id TEXT,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  company TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.brain_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  raw_text TEXT NOT NULL,
  summary TEXT,
  embedding vector(1536),
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.digests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  content TEXT NOT NULL
);

-- ─────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_brain_entries_user_id ON public.brain_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_brain_entries_client_id ON public.brain_entries(client_id);
CREATE INDEX IF NOT EXISTS idx_clients_user_id ON public.clients(user_id);
CREATE INDEX IF NOT EXISTS idx_digests_user_id ON public.digests(user_id);

CREATE INDEX IF NOT EXISTS idx_brain_entries_embedding
  ON public.brain_entries
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- ─────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brain_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_select_own" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "users_insert_own" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "users_update_own" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "users_delete_own" ON public.users FOR DELETE USING (auth.uid() = id);

CREATE POLICY "clients_select_own" ON public.clients FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "clients_insert_own" ON public.clients FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "clients_update_own" ON public.clients FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "clients_delete_own" ON public.clients FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "brain_entries_select_own" ON public.brain_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "brain_entries_insert_own" ON public.brain_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "brain_entries_update_own" ON public.brain_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "brain_entries_delete_own" ON public.brain_entries FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "digests_select_own" ON public.digests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "digests_insert_own" ON public.digests FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ─────────────────────────────────────────
-- AUTO-CREATE USER ROW ON SIGNUP
-- ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─────────────────────────────────────────
-- VECTOR SIMILARITY SEARCH FUNCTION
-- ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION match_brain_entries(
  query_embedding vector(1536),
  match_user_id UUID,
  match_client_id UUID DEFAULT NULL,
  match_count INT DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  client_id UUID,
  raw_text TEXT,
  summary TEXT,
  tags TEXT[],
  created_at TIMESTAMPTZ,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    be.id,
    be.client_id,
    be.raw_text,
    be.summary,
    be.tags,
    be.created_at,
    1 - (be.embedding <=> query_embedding) AS similarity
  FROM public.brain_entries be
  WHERE
    be.user_id = match_user_id
    AND be.embedding IS NOT NULL
    AND (match_client_id IS NULL OR be.client_id = match_client_id)
  ORDER BY be.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

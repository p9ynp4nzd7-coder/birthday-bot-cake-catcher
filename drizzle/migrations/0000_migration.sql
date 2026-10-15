CREATE TABLE public.gifts (
  id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  key_hash text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.gifts TO service_role;
ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;
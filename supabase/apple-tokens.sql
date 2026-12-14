-- Trovino — token da Apple de quem usa "Entrar com a Apple", para revogar ao apagar a conta
-- (App Store, Guideline 5.1.1(v)). Só as funções do servidor (service role) leem e escrevem:
-- RLS ligado e nenhuma política para o app.
create table if not exists public.apple_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  refresh_token text not null,
  updated_at timestamptz not null default now()
);
alter table public.apple_tokens enable row level security;
revoke all on public.apple_tokens from anon, authenticated;

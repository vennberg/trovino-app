-- Trovino · comentários dos vinhos escaneados (aditivo: cria uma tabela nova e uma função de leitura;
-- não altera nada que já existe). Cole no SQL Editor do projeto Supabase do Trovino e clique em Run.
create table if not exists public.wine_comments (
  id uuid primary key default gen_random_uuid(),
  wine_id text not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rating smallint check (rating between 1 and 5),
  body text not null check (char_length(btrim(body)) between 2 and 500),
  created_at timestamptz not null default now()
);
create index if not exists wine_comments_wine_idx on public.wine_comments (wine_id, created_at desc);

alter table public.wine_comments enable row level security;
-- cada pessoa escreve e apaga só os próprios comentários; a leitura é pela função abaixo
drop policy if exists "wine_comments insert own" on public.wine_comments;
create policy "wine_comments insert own" on public.wine_comments
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "wine_comments delete own" on public.wine_comments;
create policy "wine_comments delete own" on public.wine_comments
  for delete to authenticated using (user_id = auth.uid());
drop policy if exists "wine_comments read own" on public.wine_comments;
create policy "wine_comments read own" on public.wine_comments
  for select to authenticated using (user_id = auth.uid());

-- Lista os comentários de um vinho com o nome e o personagem de quem escreveu (do perfil no jogo).
create or replace function public.trovino_comments(p_wine text)
returns table (id uuid, name text, g text, rating smallint, body text, created_at timestamptz, is_me boolean)
language sql stable security definer set search_path = public as $$
  select c.id,
         coalesce(nullif(ps.state->'r3'->'profile'->>'name', ''), ps.display_name, 'Viajante') as name,
         coalesce(ps.state->'r3'->'profile'->>'g', 'm') as g,
         c.rating, c.body, c.created_at,
         c.user_id = auth.uid() as is_me
  from public.wine_comments c
  left join public.player_state ps on ps.user_id = c.user_id
  where c.wine_id = p_wine
  order by c.created_at desc
  limit 60;
$$;
revoke all on function public.trovino_comments(text) from public, anon;
grant execute on function public.trovino_comments(text) to authenticated;

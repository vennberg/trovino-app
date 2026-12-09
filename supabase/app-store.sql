-- Trovino · exigências da App Store para comentários (Guideline 1.2: filtrar, denunciar, bloquear)
-- Aditivo: cria duas tabelas, uma coluna e funções; troca a função de leitura dos comentários.
-- Cole no SQL Editor do projeto Supabase do Trovino e clique em Run. Pode rodar de novo sem problema.
-- Precisa ter rodado antes: comments.sql e offers-admin.sql (usa trovino_is_admin).

-- 1) Comentário escondido (3 denúncias ou decisão da moderação)
alter table public.wine_comments add column if not exists hidden boolean not null default false;

-- 2) Denúncias
create table if not exists public.wine_comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.wine_comments (id) on delete cascade,
  reporter uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason text not null check (reason in ('ofensivo', 'sexual', 'spam', 'menor', 'outro')),
  created_at timestamptz not null default now(),
  unique (comment_id, reporter)
);
alter table public.wine_comment_reports enable row level security;
-- ninguém lê/escreve direto: só pelas funções abaixo

-- 3) Bloqueios entre pessoas
create table if not exists public.user_blocks (
  blocker uuid not null default auth.uid() references auth.users (id) on delete cascade,
  blocked uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
alter table public.user_blocks enable row level security;
drop policy if exists "user_blocks own" on public.user_blocks;
create policy "user_blocks own" on public.user_blocks for select to authenticated using (blocker = auth.uid());

-- 4) Filtro de palavrões e links no banco (a mesma lista do app, em src/game/comments.js)
create or replace function public.trovino_is_offensive(p text)
returns boolean language sql immutable as $$
  select lower(translate(coalesce(p, ''), 'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ', 'aaaaaeeeeiiiiooooouuuucaaaaaeeeeiiiiooooouuuuc'))
    ~ '\m(porra|caralh\w*|merda|puta\w*|put[oa]s?|fdp|vsf|vtnc|pqp|buceta|cu|cuzao|viad\w*|bicha|sapatao|macac[oa]|criou?l[oa]|retardad[oa]|arrombad[oa]|piranha|vagabund[oa]|corno|otari[oa]|babaca|desgracad[oa]|fuck\w*|shit|bitch|nigg\w*|cunt)\M'
    or p ~* '(https?://|www\.)';
$$;

create or replace function public.trovino_comment_guard()
returns trigger language plpgsql as $$
begin
  if public.trovino_is_offensive(new.body) then
    raise exception 'Comentário com palavras ou links não permitidos.' using errcode = 'check_violation';
  end if;
  return new;
end $$;
drop trigger if exists wine_comments_guard on public.wine_comments;
create trigger wine_comments_guard before insert or update of body on public.wine_comments
  for each row execute function public.trovino_comment_guard();

-- 5) Denunciar (some na hora para quem denunciou; com 3 denúncias sai do ar para todos)
create or replace function public.trovino_report_comment(p_comment uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'entre na conta para denunciar'; end if;
  insert into wine_comment_reports (comment_id, reporter, reason)
  values (p_comment, auth.uid(), coalesce(p_reason, 'outro'))
  on conflict (comment_id, reporter) do nothing;
  select count(*) into n from wine_comment_reports where comment_id = p_comment;
  if n >= 3 then update wine_comments set hidden = true where id = p_comment; end if;
end $$;
revoke all on function public.trovino_report_comment(uuid, text) from public, anon;
grant execute on function public.trovino_report_comment(uuid, text) to authenticated;

-- 6) Bloquear o autor de um comentário (sem expor o id da pessoa ao app)
create or replace function public.trovino_block_author(p_comment uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'entre na conta para bloquear'; end if;
  select user_id into v from wine_comments where id = p_comment;
  if v is null or v = auth.uid() then return; end if;
  insert into user_blocks (blocker, blocked) values (auth.uid(), v) on conflict do nothing;
end $$;
revoke all on function public.trovino_block_author(uuid) from public, anon;
grant execute on function public.trovino_block_author(uuid) to authenticated;

-- 7) Leitura dos comentários: sem os escondidos, sem os que eu denunciei e sem quem eu bloqueei
create or replace function public.trovino_comments(p_wine text)
returns table (id uuid, name text, g text, rating smallint, body text, created_at timestamptz, is_me boolean)
language sql stable security definer set search_path = public as $$
  select c.id,
         case when public.trovino_is_offensive(coalesce(ps.state->'r3'->'profile'->>'name', ps.display_name)) then 'Viajante'
              else coalesce(nullif(ps.state->'r3'->'profile'->>'name', ''), ps.display_name, 'Viajante') end as name,
         coalesce(ps.state->'r3'->'profile'->>'g', 'm') as g,
         c.rating, c.body, c.created_at,
         c.user_id = auth.uid() as is_me
  from public.wine_comments c
  left join public.player_state ps on ps.user_id = c.user_id
  where c.wine_id = p_wine
    and (not c.hidden or c.user_id = auth.uid())
    and not exists (select 1 from wine_comment_reports r where r.comment_id = c.id and r.reporter = auth.uid())
    and not exists (select 1 from user_blocks b where b.blocker = auth.uid() and b.blocked = c.user_id)
  order by c.created_at desc
  limit 60;
$$;
revoke all on function public.trovino_comments(text) from public, anon;
grant execute on function public.trovino_comments(text) to authenticated;

-- 7b) Ranking: nomes ofensivos aparecem como "Viajante" (mesma função do ranking.sql, só com o filtro)
create or replace function public.trovino_ranking(p_period text default 'week')
returns table (name text, pts integer, total integer, g text, is_me boolean)
language sql stable security definer set search_path = public as $$
  with lim as (
    select to_char(case p_period
      when 'month' then date_trunc('month', now() at time zone 'America/Sao_Paulo')
      else date_trunc('week', now() at time zone 'America/Sao_Paulo') end, 'YYYY-MM-DD') as since
  ), base as (
    select ps.user_id,
           coalesce(nullif(ps.state->'r3'->'profile'->>'name', ''), ps.display_name, 'Viajante') as name,
           coalesce((ps.state->'r3'->>'xp')::int, 0) as total,
           coalesce(ps.state->'r3'->'profile'->>'g', 'm') as g,
           ps.state->'r3'->'xplog' as log
    from public.player_state ps
    where ps.state ? 'r3'
  ), scored as (
    select b.*, case when p_period = 'all' then b.total
      else coalesce((select sum(v::int) from jsonb_each_text(coalesce(b.log, '{}'::jsonb)) as e(k, v), lim where e.k >= lim.since), 0)::int end as pts
    from base b
  )
  select case when public.trovino_is_offensive(name) then 'Viajante' else left(name, 24) end, pts, total, g, user_id = auth.uid()
  from scored
  where pts > 0 or user_id = auth.uid()
  order by pts desc, total desc
  limit 50;
$$;
revoke all on function public.trovino_ranking(text) from public, anon;
grant execute on function public.trovino_ranking(text) to authenticated;

-- 8) Moderação (só para quem está em app_admins): fila de denúncias e ação
create or replace function public.trovino_moderation_queue()
returns table (comment_id uuid, wine_id text, body text, author text, reports bigint, reasons text, hidden boolean, last_report timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, c.wine_id, c.body, coalesce(ps.display_name, '?'), count(r.id), string_agg(distinct r.reason, ', '), c.hidden, max(r.created_at)
  from wine_comment_reports r
  join wine_comments c on c.id = r.comment_id
  left join player_state ps on ps.user_id = c.user_id
  where public.trovino_is_admin()
  group by c.id, c.wine_id, c.body, ps.display_name, c.hidden
  order by max(r.created_at) desc;
$$;
revoke all on function public.trovino_moderation_queue() from public, anon;
grant execute on function public.trovino_moderation_queue() to authenticated;

drop policy if exists "wine_comments admin delete" on public.wine_comments;
create policy "wine_comments admin delete" on public.wine_comments
  for delete to authenticated using (public.trovino_is_admin());

-- Para moderar pelo painel: select * from trovino_moderation_queue();  (rodando logado como admin)
-- ou, no SQL Editor (como dono do banco), a fila completa:
--   select c.id, c.body, count(*) denuncias from wine_comment_reports r join wine_comments c on c.id = r.comment_id group by 1,2 order by 3 desc;
--   delete from wine_comments where id = '...';   -- remove de vez

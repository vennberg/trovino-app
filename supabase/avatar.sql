-- Trovino · avatar na liga e no ranking (só recria duas funções de leitura; não altera tabelas nem dados).
-- Cole no SQL Editor do projeto Supabase do Trovino e clique em Run. Rode depois de ranking.sql, league.sql e app-store.sql
-- (de onde vem o filtro de nomes ofensivos, trovino_is_offensive).
-- O que muda: as duas funções passam a devolver também a coluna avatar (o que cada pessoa montou no editor,
-- gravado em player_state.state->'r3'->'profile'->'avatar'). As versões antigas do app ignoram a coluna nova.
-- O Postgres não troca as colunas de uma função com "create or replace": por isso o drop, na mesma transação.
begin;

drop function if exists public.trovino_ranking(text);
create function public.trovino_ranking(p_period text default 'week')
returns table (name text, pts integer, total integer, g text, is_me boolean, avatar jsonb)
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
           case when jsonb_typeof(ps.state->'r3'->'profile'->'avatar') = 'object' then ps.state->'r3'->'profile'->'avatar' end as avatar,
           ps.state->'r3'->'xplog' as log
    from public.player_state ps
    where ps.state ? 'r3'
  ), scored as (
    select b.*, case when p_period = 'all' then b.total
      else coalesce((select sum(v::int) from jsonb_each_text(coalesce(b.log, '{}'::jsonb)) as e(k, v), lim where e.k >= lim.since), 0)::int end as pts
    from base b
  )
  select case when public.trovino_is_offensive(name) then 'Viajante' else left(name, 24) end, pts, total, g, user_id = auth.uid(), avatar
  from scored
  where pts > 0 or user_id = auth.uid()
  order by pts desc, total desc
  limit 50;
$$;
revoke all on function public.trovino_ranking(text) from public, anon;
grant execute on function public.trovino_ranking(text) to authenticated;

drop function if exists public.trovino_league(text);
create function public.trovino_league(p_period text default 'week')
returns table (name text, pts integer, total integer, g text, is_me boolean, div integer, avatar jsonb)
language sql stable security definer set search_path = public as $$
  with lim as (
    select to_char(w - case when p_period = 'last' then interval '7 days' else interval '0 days' end, 'YYYY-MM-DD') as since,
           to_char(w + case when p_period = 'last' then interval '0 days' else interval '7 days' end, 'YYYY-MM-DD') as until
    from (select date_trunc('week', now() at time zone 'America/Sao_Paulo') as w) x
  ), base as (
    select ps.user_id,
           coalesce(nullif(ps.state->'r3'->'profile'->>'name', ''), ps.display_name, 'Viajante') as name,
           coalesce((ps.state->'r3'->>'xp')::int, 0) as total,
           coalesce(ps.state->'r3'->'profile'->>'g', 'm') as g,
           case when jsonb_typeof(ps.state->'r3'->'profile'->'avatar') = 'object' then ps.state->'r3'->'profile'->'avatar' end as avatar,
           ps.state->'r3'->'xplog' as log,
           coalesce(
             (ps.state->'r3'->'league'->'hist'->>(select since from lim))::int,
             case when p_period = 'last' then null else (ps.state->'r3'->'league'->>'div')::int end,
             0) as div
    from public.player_state ps
    where ps.state ? 'r3'
  ), scored as (
    select b.*,
           coalesce((select sum(v::int) from jsonb_each_text(coalesce(b.log, '{}'::jsonb)) as e(k, v), lim
                     where e.k >= lim.since and e.k < lim.until), 0)::int as pts
    from base b
  ), mine as (
    select s.div from scored s where s.user_id = auth.uid()
  )
  select case when public.trovino_is_offensive(s.name) then 'Viajante' else left(s.name, 24) end, s.pts, s.total, s.g, s.user_id = auth.uid(), s.div, s.avatar
  from scored s
  where s.div = coalesce((select m.div from mine m), 0)
    and (s.pts > 0 or s.user_id = auth.uid())
  order by s.pts desc, s.total desc
  limit 50;
$$;
revoke all on function public.trovino_league(text) from public, anon;
grant execute on function public.trovino_league(text) to authenticated;

commit;

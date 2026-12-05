-- Trovino · liga semanal (aditivo: só cria uma função de leitura, não altera tabelas).
-- Cole no SQL Editor do projeto Supabase do Trovino e clique em Run.
-- Lê o XP diário que o app grava em player_state.state->'r3'->'xplog' e devolve o ranking.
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
  select left(name, 24), pts, total, g, user_id = auth.uid()
  from scored
  where pts > 0 or user_id = auth.uid()
  order by pts desc, total desc
  limit 50;
$$;
revoke all on function public.trovino_ranking(text) from public, anon;
grant execute on function public.trovino_ranking(text) to authenticated;

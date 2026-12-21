-- Trovino · liga semanal com divisões (aditivo: só cria uma função de leitura, não altera tabelas).
-- Cole no SQL Editor do projeto Supabase do Trovino e clique em Run.
-- Divisões: 0 Rosé, 1 Branco, 2 Tinto, 3 Reserva, 4 Gran Reserva, 5 Grand Cru.
-- O app grava a divisão de cada semana em player_state.state->'r3'->'league'->'hist' ({ 'AAAA-MM-DD': div },
-- chave = segunda-feira da semana) e a atual em ->'league'->'div'. Quem ainda não tem liga entra no Rosé.
-- p_period: 'week' (semana atual) ou 'last' (semana passada, usada pelo app para subir ou descer de divisão).
create or replace function public.trovino_league(p_period text default 'week')
returns table (name text, pts integer, total integer, g text, is_me boolean, div integer)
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
  select left(s.name, 24), s.pts, s.total, s.g, s.user_id = auth.uid(), s.div
  from scored s
  where s.div = coalesce((select m.div from mine m), 0)
    and (s.pts > 0 or s.user_id = auth.uid())
  order by s.pts desc, s.total desc
  limit 50;
$$;
revoke all on function public.trovino_league(text) from public, anon;
grant execute on function public.trovino_league(text) to authenticated;

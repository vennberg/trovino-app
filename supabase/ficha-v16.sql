-- Trovino: nova ficha do vinho (sabor, fichas unidas) e limite do Barrica.
-- Rodar inteiro no SQL Editor do Supabase, ANTES de publicar as funções scan-label e barrica. Pode rodar de novo sem problema.
begin;

-- 1) colunas novas
alter table public.label_wines add column if not exists taste jsonb;          -- { body, tannin, acidity, aromas[], serve, grapes_guess[] }
alter table public.label_wines add column if not exists merged_into uuid;     -- ficha repetida aponta para a ficha certa (nada é apagado)

-- 2) limite diário do Barrica: só o servidor lê e escreve
create table if not exists public.barrica_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default (now() at time zone 'America/Maceio')::date,
  used int not null default 0,
  primary key (user_id, day)
);
alter table public.barrica_usage enable row level security;
revoke all on public.barrica_usage from anon, authenticated;

create or replace function public.trovino_barrica_use(p_user uuid, p_max int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_day date := (now() at time zone 'America/Maceio')::date; v_ok int;
begin
  delete from barrica_usage where user_id = p_user and day < v_day - 7;
  insert into barrica_usage as b (user_id, day, used) values (p_user, v_day, 1)
  on conflict (user_id, day) do update set used = b.used + 1 where b.used < p_max
  returning 1 into v_ok;
  return v_ok is not null;
end $$;
revoke all on function public.trovino_barrica_use(uuid, int) from public, anon, authenticated;
grant execute on function public.trovino_barrica_use(uuid, int) to service_role;

-- 3) unir fichas repetidas: leituras, notas, comentários e links vão para a ficha certa
create or replace function pg_temp.unir(p_de uuid, p_para uuid) returns void language plpgsql as $$
begin
  -- já unida ou inexistente: não faz nada
  if not exists (select 1 from public.label_wines where id = p_de and merged_into is null)
     or not exists (select 1 from public.label_wines where id = p_para) then return; end if;
  update public.label_scans set wine_id = p_para where wine_id = p_de;
  update public.wine_comments set wine_id = p_para::text where wine_id = p_de::text;
  update public.wine_offers set wine_id = p_para::text where wine_id = p_de::text;
  update public.label_wines k set
    scans_count = k.scans_count + d.scans_count, rating_sum = k.rating_sum + d.rating_sum, rating_count = k.rating_count + d.rating_count,
    photo_path = coalesce(k.photo_path, d.photo_path), product_photo_path = coalesce(k.product_photo_path, d.product_photo_path),
    producer = coalesce(k.producer, d.producer), updated_at = now()
  from public.label_wines d where k.id = p_para and d.id = p_de;
  update public.label_wines set merged_into = p_para, scans_count = 0, rating_sum = 0, rating_count = 0 where id = p_de;
end $$;

-- Bico Amarelo (Esporão): "Pico Amarillo", "Pico Amarelo" e "Esporão Pico Amarelo" são o mesmo rótulo (conferido nas fotos)
select pg_temp.unir('dcc65432-dedb-456d-85ab-6b5dae521d43', '10291eca-a2e8-4688-93b9-a19059192f04');
select pg_temp.unir('c37302c9-8f8e-4c43-81b9-c54ed2140f83', '10291eca-a2e8-4688-93b9-a19059192f04');
select pg_temp.unir('b051e905-922e-42c7-8f82-afc72b0720de', '10291eca-a2e8-4688-93b9-a19059192f04');

-- a leitura chutou uvas e região (Vinhão é uva tinta, e Alentejo é a sede do produtor). Dados do site da Esporão:
-- https://esporao.com/en/wine/bico-amarelo/2023
update public.label_wines set grapes = array['Loureiro', 'Alvarinho', 'Avesso'], region = 'Vinho Verde', appellation = 'Vinho Verde DOC'
 where id = '10291eca-a2e8-4688-93b9-a19059192f04' and region = 'Alentejo';

-- Pêra-Manca: a ficha marcada como tinto tem foto do branco 2016, e a descrição dela fala de tinto. Fica a ficha do branco.
select pg_temp.unir('d043ce2e-6804-41ec-9433-9672c0f0f2a9', '966ee2a9-b929-4a17-be80-8c898e618e26');

-- Almaúnica: mesma grafia em todas as fichas (a chave de busca não muda, pois ignora acento)
update public.label_wines set producer = 'Almaúnica' where producer in ('Almaunica', 'Almáunica');

commit;

-- Conferência: deve mostrar 4 fichas unidas
select id, producer, name, merged_into from public.label_wines where merged_into is not null;

-- Trovino · foto real da garrafa + links de compra (Amazon / Mercado Livre).
-- Aditivo: cria colunas, um bucket de fotos, uma tabela de ofertas e uma função. Não apaga nada.
-- Cole no SQL Editor do projeto Supabase do Trovino e clique em Run. Pode rodar de novo sem problema.

-- 1) Onde fica a foto: a de cada leitura e a "foto oficial" do vinho no catálogo (a primeira enviada).
alter table public.label_scans add column if not exists photo_path text;
alter table public.label_wines add column if not exists photo_path text;

-- 2) Bucket público de fotos (leitura aberta pelo link; envio só de quem está logado, na própria pasta).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wine-photos', 'wine-photos', true, 1048576, array['image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 1048576, allowed_mime_types = array['image/jpeg', 'image/webp'];

drop policy if exists "wine-photos upload own folder" on storage.objects;
create policy "wine-photos upload own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'wine-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 3) Liga a foto enviada à leitura e, se o vinho ainda não tem foto, ao vinho do catálogo.
create or replace function public.trovino_set_scan_photo(p_scan uuid, p_path text)
returns text
language plpgsql security definer set search_path = public as $$
declare v_wine public.label_scans.wine_id%type; v_photo text;
begin
  if auth.uid() is null or p_path is null or p_path not like auth.uid()::text || '/%' then
    raise exception 'caminho inválido';
  end if;
  update label_scans set photo_path = p_path
   where id = p_scan and user_id = auth.uid()
   returning wine_id into v_wine;
  if v_wine is null then raise exception 'leitura não encontrada'; end if;
  update label_wines set photo_path = coalesce(photo_path, p_path) where id = v_wine
   returning photo_path into v_photo;
  return v_photo;
end $$;
revoke all on function public.trovino_set_scan_photo(uuid, text) from public, anon;
grant execute on function public.trovino_set_scan_photo(uuid, text) to authenticated;

-- 4) Ofertas de compra (links de afiliado). Uma linha por vinho por loja.
--    O app casa a oferta com o vinho escaneado pelo produtor + nome (ou pelo wine_id, se preenchido).
create table if not exists public.wine_offers (
  id bigint generated always as identity primary key,
  producer text,                         -- ex.: Catena Zapata (como no rótulo)
  name text not null,                    -- ex.: Malbec Argentino
  store text not null check (store in ('amazon', 'mercadolivre')),
  url text not null check (url ~ '^https://'),  -- o link de afiliado completo
  price numeric(10, 2),                  -- opcional, em R$ (deixe vazio se preferir não mostrar)
  wine_id text,                          -- opcional: id do vinho no catálogo (label_wines.id), para ligar direto
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.wine_offers enable row level security;
drop policy if exists "wine_offers public read" on public.wine_offers;
create policy "wine_offers public read" on public.wine_offers
  for select to anon, authenticated using (active);
-- Escrita só pelo painel do Supabase (Table Editor) ou por SQL, nunca pelo app.

-- Exemplo (troque pelos seus vinhos e links):
-- insert into public.wine_offers (producer, name, store, url, price) values
--   ('Catena Zapata', 'Catena Malbec', 'amazon', 'https://amzn.to/XXXX', 149.90),
--   ('Catena Zapata', 'Catena Malbec', 'mercadolivre', 'https://mercadolivre.com/sec/XXXX', 139.90);

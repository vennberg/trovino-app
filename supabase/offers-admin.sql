-- Trovino · área de administrador para cadastrar os links de compra (afiliados) pelo próprio app.
-- Aditivo. Rode DEPOIS de wine-photos-offers.sql. Antes de clicar em Run, troque SEU_USUARIO
-- (perto do fim) pelo seu nome de usuário do Trovino, o mesmo que você digita para entrar no app.
-- Onde ver: no app, Perfil > Preferências da expedição > Conta (aparece o usuário logado).
-- Ou no Supabase: Authentication > Users. O e-mail aparece como usuario@usuarios.trovino.app;
-- o usuário é a parte antes do @.

create table if not exists public.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;
drop policy if exists "app_admins read self" on public.app_admins;
create policy "app_admins read self" on public.app_admins
  for select to authenticated using (user_id = auth.uid());

create or replace function public.trovino_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.app_admins where user_id = auth.uid());
$$;
revoke all on function public.trovino_is_admin() from public, anon;
grant execute on function public.trovino_is_admin() to authenticated;

-- Administradores leem tudo (inclusive links pausados) e criam, editam e apagam ofertas.
drop policy if exists "wine_offers admin read" on public.wine_offers;
create policy "wine_offers admin read" on public.wine_offers
  for select to authenticated using (public.trovino_is_admin());
drop policy if exists "wine_offers admin insert" on public.wine_offers;
create policy "wine_offers admin insert" on public.wine_offers
  for insert to authenticated with check (public.trovino_is_admin());
drop policy if exists "wine_offers admin update" on public.wine_offers;
create policy "wine_offers admin update" on public.wine_offers
  for update to authenticated using (public.trovino_is_admin()) with check (public.trovino_is_admin());
drop policy if exists "wine_offers admin delete" on public.wine_offers;
create policy "wine_offers admin delete" on public.wine_offers
  for delete to authenticated using (public.trovino_is_admin());

-- Você como administrador (troque SEU_USUARIO, em minúsculas):
insert into public.app_admins (user_id)
select id from auth.users where email = lower('SEU_USUARIO') || '@usuarios.trovino.app'
on conflict do nothing;
-- Confira: deve aparecer 1 linha.
select u.email from public.app_admins a join auth.users u on u.id = a.user_id;

-- trovino.io: mensagens do formulário de contato e parcerias da página de apresentação.
-- O site só consegue INSERIR (chave pública). Para ler: Table Editor > site_contatos, ou a consulta no fim.
create table if not exists public.site_contatos (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  assunto text not null,
  nome text not null check (char_length(nome) between 2 and 120),
  email text not null check (char_length(email) between 5 and 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  empresa text check (char_length(empresa) <= 160),
  mensagem text not null check (char_length(mensagem) between 10 and 4000),
  pagina text check (char_length(pagina) <= 300),
  respondido boolean not null default false
);

-- assuntos aceitos (inclui o aviso de lançamento na App Store); pode rodar de novo sem problema
alter table public.site_contatos drop constraint if exists site_contatos_assunto_check;
alter table public.site_contatos add constraint site_contatos_assunto_check
  check (assunto in ('Parceria', 'Imprensa', 'Dúvida', 'Depoimento', 'Lançamento'));

alter table public.site_contatos enable row level security;
drop policy if exists "site envia contato" on public.site_contatos;
create policy "site envia contato" on public.site_contatos
  for insert to anon, authenticated with check (respondido = false);
grant insert on public.site_contatos to anon, authenticated;
-- Sem política de select: ninguém de fora lê as mensagens.

-- Últimas mensagens:
-- select criado_em, assunto, nome, email, empresa, mensagem from public.site_contatos order by criado_em desc limit 50;

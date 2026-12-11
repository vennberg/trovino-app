-- Trovino v1.2: adega e curiosidades do Barrica.
-- Colunas novas no catálogo de rótulos. A leitura (função scan-label) preenche na primeira vez
-- que o vinho aparece e completa depois, se estiverem vazias. Pode rodar mais de uma vez.
alter table public.label_wines add column if not exists style text;                    -- tinto_leve | tinto_encorpado | branco | rose | espumante | fortificado
alter table public.label_wines add column if not exists drink_from smallint;           -- anos depois da safra em que começa a ficar bom
alter table public.label_wines add column if not exists drink_to smallint;             -- anos depois da safra até quando ainda está bom
alter table public.label_wines add column if not exists winery_fact text;              -- curiosidade do produtor escrita pela IA (revisar no painel)
alter table public.label_wines add column if not exists winery_fact_confidence real;   -- 0 a 1; o app só usa com 0,8 ou mais
alter table public.label_wines add column if not exists winery_fact_ok boolean;        -- revisão humana: true aprovada, false recusada, null sem revisão

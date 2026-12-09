-- Trovino · foto de produto (fundo branco/transparente) para os vinhos.
-- Aditivo: só cria colunas e libera PNG no bucket. Cole no SQL Editor e clique em Run.

-- foto escolhida pela busca automática na internet (função wine-image)
alter table public.label_wines add column if not exists product_photo_path text;
alter table public.label_wines add column if not exists image_checked_at timestamptz;

-- foto manual, colocada por você no cadastro do link de compra (tem prioridade sobre a busca)
alter table public.wine_offers add column if not exists image_url text;
alter table public.wine_offers drop constraint if exists wine_offers_image_https;
alter table public.wine_offers add constraint wine_offers_image_https check (image_url is null or image_url ~ '^https://');

-- o bucket wine-photos passa a aceitar PNG (fundo transparente) de até 2 MB
update storage.buckets set allowed_mime_types = array['image/jpeg', 'image/webp', 'image/png'], file_size_limit = 2097152 where id = 'wine-photos';

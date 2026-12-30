-- Desfaz o 2º teste de 30/12/2026: apaga a leitura sem conta e a ficha repetida "Global Wines / Rio Sol Brut Rosé".
begin;
delete from public.label_scans where user_id is null and id = 'a6480124-4560-4d59-b039-3b360a9abe36';
delete from public.label_wines w where id = '7893b821-9561-4cbe-814c-e14f8c2b0d4f' and not exists (select 1 from public.label_scans s where s.wine_id = w.id);
commit;

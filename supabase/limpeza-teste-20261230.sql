-- Apaga só o que o teste de 30/12/2026 criou: duas leituras sem conta e a ficha errada "Global Wines / Brut Rosé".
begin;
delete from public.label_scans where user_id is null and id in ('7a8a68ca-fc3a-460b-ad97-0e5ae25b47a2', '2e1941a6-2316-4496-954b-7f53ecbe3f76');
update public.label_wines set scans_count = scans_count - 1 where id = '10291eca-a2e8-4688-93b9-a19059192f04' and scans_count > 5;
delete from public.label_wines w where id = '1d54e697-8d65-4513-9a5c-c5e9e4d35dc5' and not exists (select 1 from public.label_scans s where s.wine_id = w.id);
commit;

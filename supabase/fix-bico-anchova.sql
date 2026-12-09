-- Limpa a foto errada do Bico d'Ânchova (a busca pegou o Bico Amarelo) para a função buscar de novo.
update public.label_wines set product_photo_path = null, image_checked_at = null
where id = 'f475a3b6-4add-4e03-a86c-6d1f51a43267';

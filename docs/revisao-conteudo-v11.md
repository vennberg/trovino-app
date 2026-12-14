# Revisão de especialista: conteúdo da versão 1.1

O conteúdo novo foi escrito do zero para o Trovino. Os temas vieram de uma análise de mercado, mas nenhum texto, título ou nome de outro app foi copiado. Antes de publicar, um sommelier ou enólogo deve conferir os pontos abaixo. Cada linha traz o id do exercício (busque no `src/data/game.json`) e o que conferir.

**Legenda:** 🔴 fato com número, data ou regra legal que precisa de fonte · 🟡 opinião técnica ou harmonização (pode ter outra resposta aceitável) · 🟢 conferência rápida

## Escola do Vinho (grátis)

A Escola agora tem duas partes. **O básico** tem 8 unidades e termina na Prova do básico (`ev_basico`, 16 perguntas copiadas das unidades), que abre os países. **Do vinhedo à mesa** continua grátis depois e termina no Diploma.

### As seis categorias (`ev_u16`)
- 🟡 `ev_u16_l1_e5`: régua do mais leve ao mais intenso (espumante brut < branco jovem < tinto encorpado < fortificado).
- 🟡 `ev_u16_l2_e1` e `ev_u16_l2_e2`: pares de ocasião e categoria.
- 🔴 `ev_u16_l3_e3`: no Brasil, "suave" no rótulo do vinho de mesa quer dizer doce.

### Uvas que abrem portas (`ev_u17`)
- 🟡 `ev_u17_l1_e1`, `ev_u17_l2_e1` e os dois exercícios de roda de aromas: o estilo típico de cada uva.
- 🟢 `ev_u17_l2_e3`: Chardonnay e Pinot Noir como base do método tradicional.
- 🔴 `ev_u17_l3_e2`: a Carménère foi confundida com Merlot no Chile por mais de cem anos.
- 🟡 `ev_u17_l3_e5`: régua de tanino (Pinot Noir < Merlot < Malbec < Tannat).

### Unidade 2: Pedindo vinho sem medo (`ev_u10`)
- 🟡 `ev_u10_l1_e3`: uma garrafa rende "umas 5 taças" (dose de ~150 ml no restaurante).
- 🟡 `ev_u10_l3_e2`: diz que, por costume, não se devolve um vinho sem defeito só porque você não gostou.
- 🔴 `ev_u10_l3_e4` e `ev_u10_l3_e6`: taxa de rolha. O texto diz só que o valor varia e que há casas que não aceitam, sem citar valores nem lei. Conferir se existe alguma regra estadual ou municipal que valha citar.

### Adivinhe antes de abrir (`ev_u11`)
- 🔴 `ev_u11_l1_e4`: queda de ~0,6 °C a cada 100 m de altitude.
- 🟡 `ev_u11_l2_e1`: régua do mais leve ao mais encorpado (Pinot Noir < Merlot < Malbec < Tannat).
- 🔴 `ev_u11_l3_e3`: diz que "Reserva" tem regra solta em muitos países do Novo Mundo. Conferir a regra atual de Argentina, Chile e Brasil.
- 🔴 `ev_u11_l3_e4`: tempos mínimos de Crianza (2 anos, 1 em barrica), Reserva (3 anos, 1 em barrica) e Gran Reserva (5 anos, 2 em barrica) para tintos de Rioja.

### Espumantes (`ev_u12_l1`, agora dentro de "Borbulhas, mesa e serviço") e Doces, fortificados e laranja (`ev_u12`)
- 🔴 `ev_u12_l1_e4`: ordem de doçura (Nature < Extra brut < Brut < Demi-sec < Doce). A ordem é segura; não há gramas por litro no texto.
- 🔴 `ev_u12_l1_e5`: o Moscatel espumante tem "muitas vezes menos de 8%" de álcool.
- 🟢 `ev_u12_l1_e2`: o método de tanque é o de muito espumante brasileiro do dia a dia e do Prosecco.
- 🔴 `ev_u12_l3_e1`: fortificados ficam "perto de 15% a 22%" de álcool.
- 🟢 `ev_u12_l3_e3`: o Jerez é fortificado depois da fermentação e por isso costuma ser seco.
- 🟢 `ev_u12_l3_e4`: o vinho laranja tem origem na Geórgia, fermentado em ânforas (qvevri).

### Quando o vinho dá defeito (`ev_u13`)
- 🟢 `ev_u13_l1_e1` e `ev_u13_l1_e5`: TCA (2,4,6-tricloroanisol), cheiro de papelão molhado ou mofo, sem risco à saúde.
- 🟢 `ev_u13_l1_e3`: cristais de tartarato são inofensivos.
- 🔴 `ev_u13_l1_e4`: Nova Zelândia e Austrália adotaram a tampa de rosca em massa.
- 🔴 `ev_u13_l2_e4`: temperatura de guarda de 12 a 16 °C.
- 🟡 `ev_u13_l3_e1` e `ev_u13_l3_e2`: redução (cheiro de ovo ou fósforo) costuma melhorar ao arejar.

### Mitos do vinho (`ev_u14`)
- 🔴 `ev_u14_l1_e3`: frutas secas como damasco têm muito mais sulfito que o vinho.
- 🔴 `ev_u14_l1_e4`: o álcool é a causa mais comum da dor de cabeça, e as histaminas aparecem como hipótese. Conferir se a formulação é segura.
- 🔴 `ev_u14_l1_e5`: tintos secos levam menos sulfito adicionado que brancos e doces.
- 🔴 `ev_u14_l2_e3`: faixas de temperatura de serviço (espumante 6–8 °C, branco e rosé 8–12, tinto leve 12–14, encorpado 16–18).
- 🔴 `ev_u14_l2_e4`: diz que, às cegas, é comum as pessoas preferirem vinhos mais baratos. Pede uma referência de estudo, se o texto for mantido.
- 🔴 `ev_u14_l3_e2`: a maioria dos vinhos da Nova Zelândia usa tampa de rosca.
- 🔴 `ev_u14_l3_e4`: misturar tinto com branco para fazer rosé é quase só permitido em espumantes na Europa.
- 🟢 `ev_u14_l3_e3`: o mito da mineralidade, alinhado ao conceito que já existe na Argentina.

### Harmonização à brasileira (`ev_u15`)
- 🟡 A unidade toda é harmonização, onde há mais de uma resposta boa. Conferir sobretudo:
  - `ev_u15_l1_e2`: feijoada com espumante brut.
  - `ev_u15_l1_e4`: os pares de cada corte de churrasco.
  - `ev_u15_l2_e1`: moqueca baiana com branco encorpado ou rosé.
  - `ev_u15_l2_e4`: os pares de peixe.
  - `ev_u15_l3_e2`: os pares de pizza.
  - `ev_u15_l3_e4`: paçoca com Porto.
  - `ev_u15_l3_e5`: canjica com colheita tardia ou Moscatel.

## Países (Premium)

### Argentina: San Juan, Salta e Patagônia
Estas unidades vêm dos seeds `seed_san_juan.sql`, `seed_salta.sql` e `seed_patagonia.sql` da pasta do projeto, que já tinham fonte para cada fato (INV e outras). Elas estavam prontas mas nunca tinham entrado no app. Os números de hectares e as datas devem ser conferidos de novo contra a fonte citada em `knowledge/conteudo/argentina-*.md`. Os vistos de Salta, San Juan e Patagônia passam a ser ganhos nessas unidades.

### Brasil: Vinhos de inverno (`brsd_unit_vinhos_de_inverno`)
- 🔴 `brsd_ex_06` e `brsd_ex_07`: como funciona a dupla poda (a 1ª produção é descartada, a 2ª poda é por volta de janeiro e a colheita vai de junho a agosto).
- 🔴 `brsd_ex_10`: a técnica foi adaptada pela Epamig, em Minas Gerais, no começo dos anos 2000.
- 🔴 `brsd_ex_11`: as regiões (Sul de Minas, interior de SP e projetos em GO, DF e BA).
- 🟡 `brsd_ex_14`: costelinha com tutu e Syrah.

### Brasil na taça (`brtc_unit_brasil_na_taca`)
- 🔴 `brtc_ex_01`, `brtc_ex_02` e `brtc_ex_04`: definição legal de "vinho fino" (só Vitis vinifera) e de "vinho de mesa" (em geral de uvas americanas e híbridas), pela Lei 7.678/1988 e regulamentação.
- 🔴 `brtc_ex_03`: Vale dos Vinhedos foi IP em 2002 e DO em 2012.
- 🟢 `brtc_ex_07`: vinhedos da Serra Catarinense acima de 900 m.
- O Desafio do Passaporte do Brasil (`br_passport_challenge`) reúne 20 perguntas já existentes das unidades do Brasil, com ids novos (`brpp_ex_*`).

### Chile na taça (`cltc_unit_chile_na_taca`)
- 🔴 `cltc_ex_04`: a Carménère foi identificada em 1994 (era confundida com Merlot).
- 🔴 `cltc_ex_05`: os termos Costa, Entre Cordilleras e Andes nos rótulos desde 2011.
- 🟡 `cltc_ex_09` e `cltc_ex_10`: harmonizações chilenas.
- O Desafio do Passaporte do Chile (`cl_passport_challenge`) reúne 20 perguntas já existentes das unidades do Chile, com ids novos (`clpp_ex_*`).

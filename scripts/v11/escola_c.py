# Escola do Vinho v1.1, parte C: as duas unidades que completam o "básico" antes dos países.
from lib import mc, tf, mp, fb, od, pc, aw, lesson, unit, C

# =====================================================================
# As seis categorias
# =====================================================================
u_cats = unit('ev_u16', 'As seis categorias',
    'Branco, rosé, tinto, espumante, de sobremesa e fortificado. O que cada um entrega, que ocasião pede qual, e por que a categoria vem antes da uva.',
    'taca', [
  lesson('ev_u16_l1', 'Seis jeitos de vinho',
    'Você vai conhecer as seis grandes categorias de vinho e o que cada uma costuma entregar.', [
    mp('ev_u16_l1_e1', 'Ligue cada categoria ao que ela costuma entregar.', [
       ('Branco', 'Frescor e acidez, de leve a cremoso'), ('Tinto', 'Fruta, corpo e tanino'),
       ('Espumante', 'Bolhas e sensação de festa'), ('Fortificado', 'Mais álcool e sabor intenso, em dose pequena')],
       'Cada categoria é uma experiência diferente. Rosé e vinho de sobremesa completam as seis.', C('wine_colors', 'fortified_wine')),
    mc('ev_u16_l1_e2', 'Quais são as seis categorias de vinho?',
       ['Branco, rosé, tinto, espumante, de sobremesa e fortificado', 'Seco, doce, caro, barato, velho e novo', 'Malbec, Merlot, Cabernet, Chardonnay, Syrah e Tannat', 'França, Itália, Espanha, Chile, Argentina e Brasil'],
       exp='Categoria é o "tipo" de vinho. Uva e país vêm depois: existe Chardonnay branco tranquilo e Chardonnay espumante, por exemplo.', refs=C('wine_colors')),
    tf('ev_u16_l1_e3', 'algumas categorias se definem pela cor (branco, rosé, tinto) e outras pelo jeito de fazer (espumante, fortificado).', True,
       'Verdadeiro. Um espumante pode ser branco ou rosé; um fortificado pode ser branco ou tinto. Por isso as categorias se cruzam um pouco.', C('wine_colors', 'fortified_wine')),
    mc('ev_u16_l1_e4', 'Um vinho de sobremesa é doce porque...',
       ['A uva foi concentrada (colheita tardia, uva-passa, gelo) e sobrou açúcar natural', 'Recebeu calda de açúcar', 'Foi feito com uvas de mesa', 'Ficou aberto muito tempo'],
       exp='O doce vem da própria uva. A acidez equilibra, para não virar xarope.', refs=C('late_harvest')),
    od('ev_u16_l1_e5', 'Ordene do MAIS LEVE ao MAIS INTENSO, no estilo típico.',
       ['Espumante brut', 'Branco jovem', 'Tinto encorpado', 'Fortificado'],
       'É uma régua geral: bolha e frescor na ponta leve, álcool e concentração na ponta intensa.', C('body', 'fortified_wine')),
    fb('ev_u16_l1_e6', 'O vinho que recebe aguardente e fica com mais álcool, como o Porto, é da categoria ___.', ['fortificado', 'fortificados'], ['fortificado', 'espumante', 'rosé', 'branco'],
       'Fortificado se serve em taça pequena, como digestivo ou com sobremesa.', C('fortified_wine')),
  ], 'Seis tipos de vinho, uma taça só: eu! Vem conhecer a família.', 'Família apresentada. Agora você sabe por onde começar a escolher.', host='taca'),
  lesson('ev_u16_l2', 'A ocasião escolhe',
    'Você vai escolher a categoria certa pela ocasião, pelo clima e pela comida.', [
    mp('ev_u16_l2_e1', 'Ligue a ocasião à categoria que costuma cair bem.', [
       ('Tarde de calor na praia', 'Branco, rosé ou espumante bem gelado'), ('Churrasco de domingo', 'Tinto'),
       ('Brinde de aniversário', 'Espumante'), ('Sobremesa de frutas', 'Vinho de sobremesa')],
       'A ocasião resolve metade da escolha. A outra metade é o seu gosto.', C('pairing_basics', 'serving_temperature')),
    mc('ev_u16_l2_e2', 'Noite fria, lareira acesa e uma tábua de queijos fortes. Qual categoria combina?',
       ['Tinto encorpado ou um fortificado', 'Espumante bem leve', 'Rosé de piscina', 'Água com gás'],
       exp='Frio pede vinho com mais corpo e calor na boca. Queijos fortes e um Porto são um par clássico.', refs=C('body', 'fortified_wine', 'pairing_basics')),
    tf('ev_u16_l2_e3', 'espumante só serve para brindar.', False,
       'Falso. Bolha e acidez acompanham muita comida: frituras, frutos do mar, queijos e até feijoada.', ['sparkling_traditional'] + C('pairing_basics')),
    mc('ev_u16_l2_e4', 'Qual é a primeira pergunta para escolher um vinho sem errar?',
       ['Qual é a ocasião e o que vamos comer?', 'Qual é o vinho mais famoso?', 'Qual tem o rótulo mais bonito?', 'Qual é o mais velho?'],
       exp='Ocasião e comida apontam a categoria. Daí você escolhe a uva e o preço.', refs=C('pairing_basics')),
    tf('ev_u16_l2_e5', 'rosé de mesa é feito misturando vinho tinto com vinho branco.', False,
       'Falso. Na maioria das vezes ele vem de uvas tintas que ficam pouco tempo com a casca. A cor clara é sinal desse contato curto.', C('wine_colors', 'maceration')),
    fb('ev_u16_l2_e6', 'Para escolher bem: primeiro a ___, depois a uva.', ['categoria'], ['categoria', 'garrafa', 'safra', 'rolha'],
       'Categoria primeiro, uva depois. É o caminho mais curto até um vinho que combina com o momento.', C('wine_colors', 'pairing_basics')),
  ], 'Me conta a ocasião que eu te digo a categoria. Combinado?', 'Ocasião lida, categoria escolhida. Que olho bom!', host='taca'),
  lesson('ev_u16_l3', 'Seco, doce e o meio do caminho',
    'Você vai entender o que é vinho seco, meio-seco e doce, e como isso aparece no rótulo.', [
    mc('ev_u16_l3_e1', 'O que quer dizer vinho "seco"?',
       ['Que quase todo o açúcar da uva virou álcool e o vinho não é doce', 'Que o vinho tem pouca água', 'Que o vinho deixa a boca áspera', 'Que é um vinho velho'],
       exp='Seco é o contrário de doce. A sensação de "secar a boca" é outra coisa: é o tanino.', refs=C('sugar_and_alcohol', 'fermentation')),
    tf('ev_u16_l3_e2', 'um tinto pode ser seco e, mesmo assim, ter sabor de fruta madura.', True,
       'Verdadeiro. Fruta madura no nariz não é açúcar na boca. Muita gente confunde "frutado" com "doce".', C('sugar_and_alcohol', 'primary_aromas')),
    mp('ev_u16_l3_e3', 'Ligue o termo à doçura.', [('Seco', 'Sem açúcar perceptível'), ('Meio-seco (demi-sec)', 'Levemente adocicado'), ('Suave ou doce', 'Doce de verdade')],
       'No Brasil, "suave" no rótulo do vinho de mesa quer dizer doce.', C('sugar_and_alcohol', 'wine_label')),
    mc('ev_u16_l3_e4', 'A sensação de boca "seca" e áspera depois de um tinto jovem vem do...',
       ['Tanino', 'Açúcar', 'Gás carbônico', 'Rótulo'],
       exp='Tanino "seca" a boca, como caqui verde. Um vinho pode ser seco (sem açúcar) e ter pouco tanino, como um branco.', refs=C('tannin')),
    tf('ev_u16_l3_e5', 'a maioria dos vinhos finos tranquilos (brancos, rosés e tintos) é seca.', True,
       'Verdadeiro. Vinho doce é uma categoria própria. Quando o rótulo não diz nada, o normal é seco.', C('sugar_and_alcohol')),
    fb('ev_u16_l3_e6', 'Vinho sem açúcar perceptível é chamado de ___.', ['seco'], ['seco', 'suave', 'licoroso', 'frisante'],
       'Seco = sem doçura. Guarde isso e metade das confusões de restaurante some.', C('sugar_and_alcohol')),
  ], 'Doce ou seco? Essa dúvida derruba muita gente. Hoje não!', 'Agora você nunca mais confunde frutado com doce.', host='rolha'),
])

# =====================================================================
# Uvas que abrem portas
# =====================================================================
u_anchor = unit('ev_u17', 'Uvas que abrem portas',
    'Seis uvas que você encontra em qualquer carta: Cabernet Sauvignon, Merlot, Pinot Noir, Syrah, Chardonnay e Sauvignon Blanc. E a ponte para Malbec, Carménère e Tannat, que você vai conhecer nos países.',
    'uva', [
  lesson('ev_u17_l1', 'Quatro tintas âncora',
    'Você vai reconhecer o estilo de Cabernet Sauvignon, Merlot, Pinot Noir e Syrah.', [
    mp('ev_u17_l1_e1', 'Ligue cada tinta ao seu jeitão.', [
       ('Cabernet Sauvignon', 'Encorpado, tânico, cassis'), ('Merlot', 'Macio, ameixa, fácil de gostar'),
       ('Pinot Noir', 'Leve, cereja e morango, pouco tanino'), ('Syrah', 'Fruta escura e pimenta-do-reino')],
       'Quatro personalidades: o sério, o simpático, o delicado e o apimentado.', ['cabernet_sauvignon', 'merlot', 'pinot_noir', 'syrah']),
    aw('ev_u17_l1_e2', 'Na roda de aromas, escolha 3 aromas típicos de um Cabernet Sauvignon.', ['aroma_fruit', 'aroma_herbal', 'aroma_sweet_roast'],
       ['aroma_cassis', 'aroma_blackberry', 'aroma_bell_pepper', 'aroma_vanilla'], ['aroma_peach', 'aroma_citrus', 'aroma_passion_fruit'],
       'Cassis, amora, pimentão (quando a uva não está muito madura) e baunilha, se passou por barrica. Pêssego, cítricos e maracujá são de brancos.', ['cabernet_sauvignon', 'aroma_cassis', 'aroma_bell_pepper']),
    tf('ev_u17_l1_e3', 'o Pinot Noir tem casca fina e, por isso, costuma dar tintos mais claros e com menos tanino.', True,
       'Verdadeiro. Cor e tanino vêm da casca. É uma uva delicada, que gosta de clima mais frio.', ['pinot_noir'] + C('skin_vs_pulp', 'tannin')),
    mc('ev_u17_l1_e4', 'Na Austrália, a Syrah é conhecida por outro nome. Qual?',
       ['Shiraz', 'Malbec', 'Grenache', 'Zinfandel'],
       exp='É a mesma uva. Shiraz costuma indicar um estilo mais maduro e potente; Syrah, um estilo mais apimentado e fresco.', refs=['syrah']),
    mc('ev_u17_l1_e5', 'Qual tinta costuma ser a porta de entrada de quem diz "não gosto de vinho que amarra a boca"?',
       ['Merlot ou Pinot Noir', 'Cabernet Sauvignon jovem', 'Tannat jovem', 'Nenhuma'],
       exp='Merlot é macio e Pinot é leve, os dois com tanino suave. Cabernet e Tannat jovens são os campeões de tanino.', refs=['merlot', 'pinot_noir'] + C('tannin')),
    fb('ev_u17_l1_e6', 'A tinta famosa pelo aroma de pimenta-do-reino é a ___.', ['Syrah', 'syrah', 'Shiraz', 'shiraz'], ['Syrah', 'Merlot', 'Pinot Noir', 'Malbec'],
       'Pimenta, amora e às vezes violeta. No Brasil, é a estrela dos vinhos de inverno do Sudeste.', ['syrah', 'aroma_black_pepper']),
  ], 'Hoje eu apresento minhas primas mais famosas. Cada uma com um gênio diferente!', 'Quatro tintas na memória. Já dá para pedir com segurança.', host='uva'),
  lesson('ev_u17_l2', 'Duas brancas âncora (e as perfumadas)',
    'Você vai diferenciar Chardonnay e Sauvignon Blanc e conhecer as brancas aromáticas.', [
    mp('ev_u17_l2_e1', 'Ligue a uva branca ao estilo.', [
       ('Sauvignon Blanc', 'Cítrico, maracujá e grama cortada'), ('Chardonnay sem madeira', 'Maçã e limão, fresco'),
       ('Chardonnay com barrica', 'Cremoso, manteiga e baunilha'), ('Moscatel', 'Muito perfumado, floral e de uva')],
       'O Chardonnay muda muito com o clima e a adega; o Sauvignon Blanc tem assinatura forte em qualquer lugar.', ['sauvignon_blanc', 'chardonnay', 'moscato_giallo'] + C('oak_barrel')),
    aw('ev_u17_l2_e2', 'Na roda de aromas, escolha 3 aromas típicos de um Sauvignon Blanc.', ['aroma_fruit', 'aroma_herbal', 'aroma_floral'],
       ['aroma_citrus', 'aroma_passion_fruit', 'aroma_grass', 'aroma_green_apple'], ['aroma_plum', 'aroma_chocolate', 'aroma_leather'],
       'Cítricos, maracujá, grama e maçã verde. Ameixa, chocolate e couro são de tintos.', ['sauvignon_blanc', 'aroma_passion_fruit', 'aroma_grass']),
    tf('ev_u17_l2_e3', 'o Chardonnay é a uva branca mais usada nos espumantes de método tradicional.', True,
       'Verdadeiro. Junto com o Pinot Noir, é a base de Champagne e de muitos espumantes da Serra Gaúcha.', ['chardonnay', 'sparkling_traditional']),
    mc('ev_u17_l2_e4', 'De onde vem o aroma de "manteiga" de alguns Chardonnay?',
       ['Da fermentação malolática e da barrica', 'De manteiga adicionada', 'Da casca da uva', 'Da rolha'],
       exp='A malolática troca um ácido mais duro por um mais macio e libera um composto com cheiro de manteiga. A barrica completa com baunilha e tostado.', refs=['chardonnay'] + C('malolactic', 'oak_barrel')),
    mc('ev_u17_l2_e5', 'Torrontés, Moscatel e Gewürztraminer têm em comum...',
       ['São uvas aromáticas, de perfume floral intenso', 'São uvas tintas', 'Só dão vinho doce', 'Só existem na França'],
       exp='Uvas aromáticas lembram flores e frutas já no primeiro cheiro. O Torrontés é a branca símbolo da Argentina.', refs=['torrontes_riojano', 'moscato_giallo'] + C('primary_aromas')),
    fb('ev_u17_l2_e6', 'A uva branca que pode ser fresca e cítrica ou cremosa e amanteigada, conforme o lugar e a adega, é a ___.', ['Chardonnay', 'chardonnay'], ['Chardonnay', 'Sauvignon Blanc', 'Torrontés', 'Moscatel'],
       'Por isso o Chardonnay é chamado de uva camaleão.', ['chardonnay']),
  ], 'Agora as brancas! Tem a cítrica, a camaleoa e as perfumadas.', 'Brancas decifradas. Seu nariz agradece.', host='taca'),
  lesson('ev_u17_l3', 'A ponte para os países',
    'Você vai conhecer Malbec, Carménère e Tannat, as uvas que vão te acompanhar na Argentina, no Chile e no Brasil, e entender varietal e corte.', [
    mp('ev_u17_l3_e1', 'Ligue a uva ao país sul-americano onde ela virou símbolo.', [
       ('Malbec', 'Argentina'), ('Carménère', 'Chile'), ('Tannat', 'Uruguai (e a Campanha Gaúcha)')],
       'As três vieram da França e encontraram uma segunda casa na América do Sul. Você vai visitar cada uma nos países.', ['malbec', 'carmenere', 'tannat']),
    mc('ev_u17_l3_e2', 'Se você gosta de Merlot, qual destas uvas tem mais chance de agradar também?',
       ['Carménère, macia e frutada', 'Sauvignon Blanc', 'Moscatel espumante', 'Tannat jovem'],
       exp='A Carménère é tão parecida com a Merlot que, no Chile, as duas foram confundidas por mais de cem anos.', refs=['carmenere', 'merlot']),
    mc('ev_u17_l3_e3', 'O que é um vinho "varietal"?',
       ['Um vinho feito principalmente de uma só uva, que aparece no rótulo', 'Um vinho feito com muitas variedades misturadas', 'Um vinho de variedade desconhecida', 'Um vinho de mesa'],
       exp='Varietal destaca uma uva ("Malbec", "Chardonnay"). Cada país define a porcentagem mínima para usar o nome da uva.', refs=C('grape_variety', 'wine_label')),
    tf('ev_u17_l3_e4', 'um "corte" (ou blend) mistura duas ou mais uvas para equilibrar o vinho.', True,
       'Verdadeiro. O corte bordalês clássico junta Cabernet Sauvignon (estrutura) e Merlot (maciez), às vezes com outras uvas.', ['cabernet_sauvignon', 'merlot'] + C('grape_variety')),
    od('ev_u17_l3_e5', 'Ordene estas tintas da MENOS para a MAIS tânica, no estilo típico.',
       ['Pinot Noir', 'Merlot', 'Malbec', 'Tannat'],
       'O Tannat leva o nome justamente do tanino abundante. O Malbec fica no meio: encorpado, mas macio.', ['pinot_noir', 'merlot', 'malbec', 'tannat'] + C('tannin')),
    fb('ev_u17_l3_e6', 'A uva que leva o nome do tanino, símbolo do Uruguai e plantada na Campanha Gaúcha, é a ___.', ['Tannat', 'tannat'], ['Tannat', 'Malbec', 'Merlot', 'Pinot Noir'],
       'Tannat = tanino. Com carne gorda na brasa, ele vira manteiga.', ['tannat'] + C('tannin')),
  ], 'Última parada antes de viajar: as uvas que vão te esperar nos países!', 'Passaporte de uvas carimbado. Agora sim, você está pronto para viajar!', host='uva'),
])

NEW_CONCEPTS_C = []
UNITS_C = {'cats': u_cats, 'anchor': u_anchor}

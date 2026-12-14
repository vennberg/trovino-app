# Escola do Vinho v1.1, parte A: restaurante (vira a unidade 2), adivinhar antes de abrir, espumantes/doces/fortificados.
# Conteúdo escrito do zero para o Trovino. Fatos marcados em REVISAO.md pedem conferência de especialista.
from lib import mc, tf, mp, fb, od, pc, aw, lesson, unit, C

# =====================================================================
# Pedindo vinho sem medo (entra como unidade 2 da Escola)
# =====================================================================
u_rest = unit('ev_u10', 'Pedindo vinho sem medo',
    'Restaurante, carta de vinhos na mão e ninguém olhando torto. Vinho da casa ou garrafa, como pedir ajuda, o ritual da prova e a tal taxa de rolha.',
    'rolha', [
  lesson('ev_u10_l1', 'A carta de vinhos',
    'Você vai saber como uma carta de vinhos costuma ser organizada e quando vale pedir taça, garrafa ou o vinho da casa.', [
    mc('ev_u10_l1_e1', 'Na maioria das cartas de vinho, a primeira divisão é por...',
       ['Tipo de vinho: espumantes, brancos, rosés, tintos e de sobremesa', 'Ordem alfabética do nome do garçom', 'Ano de fundação do restaurante', 'Cor do rótulo'],
       exp='O jeito mais comum é separar por tipo e, dentro de cada tipo, por país, região ou uva. Algumas cartas organizam por estilo ("tintos leves", "tintos encorpados"), o que ajuda muito quem está começando.', refs=C('wine_list', 'wine_colors')),
    mp('ev_u10_l1_e2', 'Associe cada informação da carta ao que ela diz.', [
       ('Produtor', 'Quem fez o vinho (a vinícola)'), ('Safra', 'O ano em que a uva foi colhida'),
       ('Região', 'De onde vieram as uvas'), ('Uva', 'A casta usada, como Malbec ou Chardonnay')],
       'Uma linha de carta bem feita traz tudo isso. Se faltar a safra, vale perguntar: num branco fresco, quanto mais jovem, melhor.', C('wine_list', 'wine_label', 'vintage')),
    tf('ev_u10_l1_e3', 'uma garrafa de 750 ml serve, em média, umas 5 taças.', True,
       'Verdadeiro. Uma dose de restaurante fica perto de 150 ml, então a garrafa rende umas 5 taças. Para duas pessoas que vão tomar duas taças cada, a garrafa costuma sair mais em conta.', C('wine_list')),
    mc('ev_u10_l1_e4', 'O que costuma ser o "vinho da casa"?',
       ['Um vinho escolhido pelo restaurante, mais em conta, servido em taça ou jarra', 'Um vinho produzido no porão do restaurante', 'O vinho mais caro da carta', 'Um vinho que só os donos podem beber'],
       exp='É a aposta do restaurante para o dia a dia: preço amigo e pronto para beber. Em lugar bom, o vinho da casa é escolhido com cuidado e combina com a cozinha.', refs=C('wine_list')),
    tf('ev_u10_l1_e5', 'o vinho mais caro da carta é sempre a melhor escolha para o seu prato.', False,
       'Falso. Preço fala de raridade, fama e custo de produção, não de combinação. Um branco simples e fresco pode cair melhor com peixe do que um tinto famoso.', C('wine_list', 'pairing_rules')),
    fb('ev_u10_l1_e6', 'Vinho servido por taça, sem precisar pedir a garrafa inteira, aparece na carta como vinho em ___.', ['taça', 'taca'], ['taça', 'caixa', 'lata', 'barril'],
       'Pedir em taça é ótimo para provar coisas diferentes: um espumante para começar, um tinto para o prato principal.', C('wine_list')),
  ], 'Pssst! Carta de vinhos aberta e você fingindo que entende? Relaxa, eu te ajudo a ler.', 'Carta decifrada! Agora quem treme é o garçom.', host='rolha'),
  lesson('ev_u10_l2', 'Pedindo ajuda',
    'Você vai saber o que dizer ao garçom ou sommelier para receber uma boa sugestão, sem passar aperto com o preço.', [
    mc('ev_u10_l2_e1', 'Qual informação ajuda MAIS o garçom a sugerir um vinho para você?',
       ['O que você vai comer, o estilo de que gosta e quanto quer gastar', 'Seu signo', 'O nome do seu vinho favorito de novela', 'Nada: deixe ele adivinhar'],
       exp='Prato, gosto e orçamento: com esses três, qualquer profissional acerta muito mais. "Gosto de tinto macio, vou comer massa e quero algo nessa faixa" já resolve.', refs=C('wine_list', 'pairing_basics')),
    tf('ev_u10_l2_e2', 'apontar um preço na carta e dizer "algo nessa faixa" é um jeito elegante de falar do orçamento.', True,
       'Verdadeiro. É um truque clássico: você mostra o valor sem anunciar para a mesa toda. O sommelier entende na hora.', C('wine_list')),
    mp('ev_u10_l2_e3', 'Traduza o pedido para o tipo de vinho que ele indica.', [
       ('"Quero algo leve e refrescante"', 'Branco ou rosé jovem, sem madeira'), ('"Gosto de tinto macio, sem amarrar a boca"', 'Tinto com pouco tanino, como Pinot Noir ou Merlot'),
       ('"Algo para brindar"', 'Espumante'), ('"Um tinto potente para a carne"', 'Tinto encorpado, como Malbec, Cabernet ou Tannat')],
       '"Amarrar a boca" é o tanino. Saber descrever o que você gosta vale mais do que decorar nomes.', C('body', 'tannin', 'wine_colors')),
    mc('ev_u10_l2_e4', 'Você gostou muito de um vinho e quer achar parecido depois. O que anotar?',
       ['Produtor, uva, região e safra (ou uma foto do rótulo)', 'Só a cor da garrafa', 'O nome do garçom', 'O preço, e só'],
       exp='Com produtor, uva e região você encontra o vinho ou um primo dele. A foto do rótulo resolve tudo, e o scanner do Trovino lê para você.', refs=C('wine_label')),
    tf('ev_u10_l2_e5', 'pedir ajuda ao sommelier é coisa de quem não entende de vinho.', False,
       'Falso. Até quem trabalha com vinho pergunta: o sommelier conhece a carta, o que está bom agora e o que combina com a cozinha da casa. Perguntar é jogar a favor.', C('wine_list')),
    od('ev_u10_l2_e6', 'Monte o pedido perfeito, na ordem em que você fala.',
       ['Conte o que a mesa vai comer', 'Diga o estilo de que vocês gostam', 'Mostre a faixa de preço na carta', 'Peça uma ou duas sugestões e escolha'],
       'Comida primeiro, gosto depois, preço por último: assim a sugestão já chega certeira.', C('wine_list', 'pairing_basics')),
  ], 'Sommelier chegando! Respira. Ele está ali para ajudar, não para te dar prova.', 'Viu? Pedir ajuda é a jogada de mestre. Pop!', host='rolha'),
  lesson('ev_u10_l3', 'O ritual da garrafa',
    'Você vai entender por que o garçom mostra o rótulo e serve um pouquinho para você provar, e o que é a taxa de rolha.', [
    od('ev_u10_l3_e1', 'Coloque em ordem o ritual da garrafa no restaurante.',
       ['O garçom mostra o rótulo para você conferir', 'Abre a garrafa na mesa', 'Serve um pouquinho para quem pediu provar', 'Depois do seu "ok", serve a mesa'],
       'Mostrar o rótulo serve para conferir se é o vinho e a safra que você pediu. A prova vem depois, com a garrafa aberta na sua frente.', C('bottle_ritual')),
    mc('ev_u10_l3_e2', 'Para que serve o golinho que o garçom serve para você provar?',
       ['Para conferir se o vinho não tem defeito, como cheiro de rolha ou de vinho estragado', 'Para ver se você gosta do sabor e, se não gostar, trocar', 'Para medir o álcool', 'É só enfeite'],
       exp='A prova é para achar defeito. Se o vinho está bom mas não é o seu estilo, o costume é ficar com ele. Por isso vale pedir ajuda antes de escolher.', refs=C('bottle_ritual', 'cork_taint')),
    tf('ev_u10_l3_e3', 'se o vinho estiver com defeito (cheiro de papelão molhado, por exemplo), você pode pedir para trocar.', True,
       'Verdadeiro. Garrafa com defeito se troca, e restaurante sério faz isso sem discutir. Na dúvida, peça para o garçom cheirar junto.', C('bottle_ritual', 'cork_taint')),
    mc('ev_u10_l3_e4', 'O que é a "taxa de rolha"?',
       ['Um valor que o restaurante cobra para servir um vinho que você trouxe de casa', 'O preço da rolha de cortiça', 'Uma multa por derrubar a rolha', 'Um imposto sobre vinho importado'],
       exp='Você leva a garrafa e o restaurante cobra pelo serviço: taças, abertura, gelo, lavagem. O valor muda muito de casa para casa, e há lugares que não aceitam. Pergunte antes de ir.', refs=C('corkage')),
    tf('ev_u10_l3_e5', 'cheirar a rolha é o jeito mais seguro de saber se o vinho está bom.', False,
       'Falso. A rolha cheira a rolha. Quem conta a verdade é o vinho na taça: gire, cheire e prove. Olhar a rolha serve só para ver se ela está inteira e úmida.', C('bottle_ritual', 'cork_vs_screwcap')),
    fb('ev_u10_l3_e6', 'O valor cobrado para servir no restaurante um vinho trazido de casa chama-se taxa de ___.', ['rolha'], ['rolha', 'taça', 'serviço de mesa', 'couvert'],
       'Antes de levar seu vinho, ligue e pergunte se a casa aceita e quanto cobra. E evite levar um vinho que já está na carta deles: é falta de educação.', C('corkage')),
  ], 'Momento dramático: o garçom te serve um golinho e todo mundo olha. Bora treinar essa cena?', 'Ritual dominado! Agora você prova com pose de quem sabe.', host='rolha'),
])

# =====================================================================
# Adivinhe antes de abrir
# =====================================================================
u_guess = unit('ev_u11', 'Adivinhe antes de abrir',
    'Dá para prever se um vinho é leve ou encorpado, ácido ou macio, antes de abrir: pelo clima de onde veio, pela uva e pelo que está escrito no rótulo.',
    'garrafa', [
  lesson('ev_u11_l1', 'Clima quente × clima frio',
    'Você vai saber o que o clima de origem conta sobre o vinho: álcool, corpo, acidez e tipo de fruta.', [
    mc('ev_u11_l1_e1', 'Uma uva que amadureceu num lugar QUENTE tende a dar um vinho com...',
       ['Mais álcool, mais corpo e fruta mais madura', 'Mais acidez e menos álcool', 'Sabor de limão verde', 'Bolhas naturais'],
       exp='Calor = uva mais madura = mais açúcar. Mais açúcar vira mais álcool, e o vinho fica mais encorpado, com fruta de geleia. A acidez cai.', refs=C('climate', 'sun_and_heat', 'sugar_and_alcohol')),
    mc('ev_u11_l1_e2', 'E num lugar FRIO, o vinho tende a ter...',
       ['Mais acidez, menos álcool e fruta mais fresca', 'Mais álcool e fruta passa', 'Mais tanino e mais açúcar', 'Nenhuma diferença'],
       exp='No frio a uva amadurece devagar e guarda acidez. O vinho fica mais leve, vibrante, com fruta fresca (maçã verde, cereja, cítricos).', refs=C('climate', 'acidity')),
    mp('ev_u11_l1_e3', 'Ligue o clima à fruta que costuma aparecer no vinho.', [
       ('Frio', 'Maçã verde, limão, cereja azeda'), ('Moderado', 'Pêssego, morango, cereja'), ('Quente', 'Ameixa madura, figo, geleia de amora')],
       'É como a fruta da feira: mais sol, mais madura. O nariz denuncia o clima de onde o vinho veio.', C('climate', 'primary_aromas')),
    tf('ev_u11_l1_e4', 'altitude e brisa do mar também "esfriam" um lugar, mesmo que ele fique perto do Equador.', True,
       'Verdadeiro. A cada 100 m de subida a temperatura cai perto de 0,6 °C, e o vento frio do mar refresca a tarde. Por isso há vinhos frescos em Salta e na Serra Catarinense.', C('altitude', 'lapse_rate', 'continental_vs_maritime')),
    pc('ev_u11_l1_e5', 'Você quer um tinto bem encorpado para um churrasco. Qual origem é a aposta mais segura?', 'grilled_red_meat',
       ['Uma região quente e ensolarada', 'Uma região muito fria e chuvosa', 'Tanto faz, o clima não muda nada'], 'a',
       'Sol e calor dão tintos maduros e encorpados, que aguentam a gordura da carne. Regiões frias dão tintos mais leves, ótimos para outros pratos.', C('climate', 'body', 'pairing_rules')),
    fb('ev_u11_l1_e6', 'Quanto mais madura a uva, mais açúcar ela tem e mais ___ o vinho terá.', ['álcool', 'alcool'], ['álcool', 'acidez', 'água', 'gás'],
       'O açúcar é o combustível das leveduras: elas o transformam em álcool. Fruta madura, vinho mais alcoólico.', C('sugar_and_alcohol')),
  ], 'Hoje a gente brinca de vidente: adivinhar o vinho sem tirar a rolha!', 'Bola de cristal calibrada. Próxima garrafa, você chuta antes de abrir.', host='garrafa'),
  lesson('ev_u11_l2', 'A uva dá a pista',
    'Você vai conseguir colocar as uvas mais famosas numa escala do leve ao encorpado.', [
    od('ev_u11_l2_e1', 'Ordene estes tintos do mais LEVE ao mais ENCORPADO (estilo típico).',
       ['Pinot Noir', 'Merlot', 'Malbec', 'Tannat'],
       'É uma régua geral: o Pinot tem casca fina e pouco tanino; o Tannat tem casca grossa e muito tanino. Clima e produtor podem mexer nessa ordem.', ['pinot_noir', 'merlot', 'malbec', 'tannat'] + C('body')),
    mp('ev_u11_l2_e2', 'Ligue cada uva branca ao estilo que ela costuma ter.', [
       ('Sauvignon Blanc', 'Fresco, cítrico e herbáceo'), ('Chardonnay com barrica', 'Cremoso, com notas de baunilha e manteiga'),
       ('Torrontés', 'Muito perfumado, floral'), ('Moscatel espumante', 'Doce, leve e aromático')],
       'Algumas uvas têm "assinatura" forte (Sauvignon Blanc, Torrontés). O Chardonnay é um camaleão: sem madeira é fresco, com barrica fica cremoso.', ['sauvignon_blanc', 'chardonnay', 'torrontes_riojano', 'sparkling_moscatel']),
    tf('ev_u11_l2_e3', 'uva de casca grossa tende a dar vinho com mais cor e mais tanino.', True,
       'Verdadeiro. Cor e tanino moram na casca. Tannat e Cabernet Sauvignon têm casca grossa; Pinot Noir, fina.', C('skin_vs_pulp', 'tannin')),
    mc('ev_u11_l2_e4', 'A mesma uva pode dar vinhos diferentes. O que MAIS muda o estilo de um Chardonnay?',
       ['O clima de origem e o uso (ou não) de barrica', 'A cor da garrafa', 'O formato da rolha', 'O dia da semana em que foi engarrafado'],
       exp='Chardonnay de clima frio, sem madeira, lembra maçã verde e limão. De clima quente com barrica nova, lembra abacaxi, baunilha e manteiga.', refs=['chardonnay'] + C('oak_barrel', 'malolactic', 'climate')),
    pc('ev_u11_l2_e5', 'Qual vinho tem mais chance de agradar quem diz "não gosto de vinho que amarra a boca"?', 'pinot_noir',
       ['Um Pinot Noir', 'Um Tannat jovem', 'Um Cabernet Sauvignon jovem e potente'], 'a',
       'Pinot Noir tem pouco tanino, e o tanino é o que "amarra". Tannat e Cabernet jovens são os campeões de tanino.', ['pinot_noir', 'tannat', 'cabernet_sauvignon'] + C('tannin')),
    fb('ev_u11_l2_e6', 'A sensação de boca seca e "amarrada" num tinto vem do ___.', ['tanino'], ['tanino', 'açúcar', 'álcool', 'gás'],
       'É a mesma sensação do caqui verde ou do chá preto forte. Com comida gordurosa, o tanino fica mais macio.', C('tannin')),
  ], 'Cada uva tem personalidade. Tem uva tímida, tem uva que chega gritando. Vamos conhecer?', 'Régua de uvas na cabeça! Agora é só olhar a uva no rótulo.', host='uva'),
  lesson('ev_u11_l3', 'O rótulo entrega',
    'Você vai usar o teor alcoólico, a safra e alguns termos do rótulo para prever o estilo do vinho.', [
    mc('ev_u11_l3_e1', 'Dois tintos na prateleira: um com 12% de álcool, outro com 14,5%. Qual tende a ser mais encorpado?',
       ['O de 14,5%', 'O de 12%', 'Os dois são iguais', 'Não dá para saber nada pelo álcool'],
       exp='Álcool dá peso e calor na boca. Mais álcool costuma significar uva mais madura e vinho mais encorpado. É uma pista, não uma regra absoluta.', refs=C('sugar_and_alcohol', 'body')),
    tf('ev_u11_l3_e2', 'um branco simples e fresco costuma estar melhor quando é de uma safra recente.', True,
       'Verdadeiro. A maioria dos brancos e rosés do dia a dia foi feita para beber jovem, com a fruta viva. Alguns brancos especiais envelhecem bem, mas são exceção.', C('vintage', 'bottle_aging')),
    mc('ev_u11_l3_e3', 'O que a palavra "Reserva" garante num rótulo da América do Sul?',
       ['Depende do país e das regras locais: em alguns lugares quase não tem regra', 'Que o vinho tem exatamente 10 anos', 'Que é o melhor vinho da vinícola, sempre', 'Que o vinho é orgânico'],
       exp='"Reserva" tem regra rígida em lugares como Rioja, na Espanha, com tempo mínimo de envelhecimento. Em muitos países do Novo Mundo, o uso é bem mais solto e às vezes é só marketing. Leia o resto do rótulo.', refs=C('wine_label')),
    mp('ev_u11_l3_e4', 'Ligue o termo de Rioja (Espanha) ao que ele indica nos tintos.', [
       ('Crianza', 'Pelo menos 2 anos de envelhecimento, 1 deles em barrica'), ('Reserva', 'Pelo menos 3 anos, 1 deles em barrica'),
       ('Gran Reserva', 'Pelo menos 5 anos, 2 deles em barrica')],
       'Na Espanha os termos são lei e contam quanto tempo o vinho esperou antes de sair. Quanto mais tempo, mais notas de madeira e de evolução.', C('wine_label', 'oak_barrel', 'bottle_aging')),
    mc('ev_u11_l3_e5', 'Um rótulo diz: "Sauvignon Blanc · região costeira fria · 12,5%". O que esperar?',
       ['Branco leve, fresco, com acidez alta e aromas cítricos e herbáceos', 'Tinto encorpado e tânico', 'Vinho doce de sobremesa', 'Espumante rosé'],
       exp='Uva aromática e fresca + clima frio + álcool moderado = um branco vibrante. Você leu o vinho sem abrir a garrafa!', refs=['sauvignon_blanc'] + C('climate', 'wine_label')),
    fb('ev_u11_l3_e6', 'O ano que aparece no rótulo, quando a uva foi colhida, chama-se ___.', ['safra'], ['safra', 'crianza', 'casta', 'lote'],
       'A safra conta a idade do vinho e, para quem conhece a região, como foi o clima daquele ano.', C('vintage')),
  ], 'Eu sou uma garrafa e meu rótulo é meu RG. Bora ler minha ficha?', 'Rótulo lido, estilo previsto. Você virou detetive de prateleira!', host='garrafa'),
])

# =====================================================================
# Borbulhas, doces e fortificados
# =====================================================================
u_special = unit('ev_u12', 'Borbulhas, doces e fortificados',
    'Os vinhos "fora da curva": como as bolhas entram na garrafa, como nasce um vinho doce sem açúcar adicionado, o que é um fortificado e por que existe vinho laranja.',
    'barril', [
  lesson('ev_u12_l1', 'Como as bolhas entram',
    'Você vai diferenciar o método tradicional, o método de tanque e o ancestral (pét-nat), e entender as palavras de doçura do rótulo.', [
    mc('ev_u12_l1_e1', 'No método tradicional (o de Champagne), onde acontece a segunda fermentação, a que cria as bolhas?',
       ['Dentro de cada garrafa', 'Num tanque grande de inox', 'Num barril aberto', 'Não há segunda fermentação'],
       exp='Junta-se ao vinho base um pouco de levedura e açúcar, e tudo vai para a garrafa fechada. O gás fica preso e vira bolha. Depois o vinho descansa com as leveduras mortas, que dão notas de pão e brioche.', refs=['sparkling_traditional'] + C('fermentation', 'yeast')),
    mc('ev_u12_l1_e2', 'E no método de tanque (Charmat)?',
       ['A segunda fermentação acontece num tanque fechado, sob pressão, e o vinho é engarrafado depois', 'O gás é injetado com uma mangueira, como refrigerante', 'As bolhas vêm da rolha', 'O vinho fermenta enterrado'],
       exp='É mais rápido e preserva a fruta fresca. É o método de muito espumante brasileiro do dia a dia e do Prosecco italiano.', refs=['sparkling_charmat']),
    mp('ev_u12_l1_e3', 'Ligue cada método ao estilo que ele costuma dar.', [
       ('Tradicional', 'Bolha fina, notas de pão e brioche'), ('Tanque (Charmat)', 'Fruta fresca e leve, preço amigo'),
       ('Ancestral (pét-nat)', 'Uma só fermentação que termina na garrafa; pode ficar turvo'), ('Moscatel espumante', 'Doce, perfumado e com pouco álcool')],
       'No Brasil, a Serra Gaúcha faz espumantes pelos três caminhos, e Farroupilha é famosa pelo Moscatel.', ['sparkling_traditional', 'sparkling_charmat', 'sparkling_moscatel']),
    od('ev_u12_l1_e4', 'Ordene os termos de doçura do espumante, do MAIS SECO ao MAIS DOCE.',
       ['Nature', 'Extra brut', 'Brut', 'Demi-sec', 'Doce'],
       'Nature quase não tem açúcar; brut é o seco mais comum; demi-sec já é docinho. Na dúvida para brindar e comer, vá de brut.', ['sparkling_traditional']),
    tf('ev_u12_l1_e5', 'o Moscatel espumante costuma ter menos álcool que um espumante brut.', True,
       'Verdadeiro. A fermentação é interrompida cedo, sobra açúcar da uva e o álcool fica baixo, muitas vezes abaixo de 8%. Por isso é doce e leve.', ['sparkling_moscatel', 'moscato_giallo']),
    fb('ev_u12_l1_e6', 'No método tradicional, o vinho descansa em contato com as leveduras mortas, as ___, e ganha notas de pão.', ['borras'], ['borras', 'cascas', 'rolhas', 'sementes'],
       'Quanto mais tempo sobre as borras, mais cremosa a bolha e mais forte o aroma de padaria.', ['sparkling_traditional'] + C('yeast')),
  ], 'Pshhhh! Escutou? É o som da bolha escapando. Hoje eu conto como ela entra na garrafa.', 'Bolhas explicadas! Saúde, tim-tim e tudo mais.', host='barril'),
  lesson('ev_u12_l2', 'Vinhos doces de verdade',
    'Você vai saber as quatro formas clássicas de fazer vinho doce sem adicionar açúcar.', [
    mp('ev_u12_l2_e1', 'Ligue o jeito de fazer vinho doce ao que acontece com a uva.', [
       ('Colheita tardia', 'Fica mais tempo no pé e concentra açúcar'), ('Podridão nobre', 'Um fungo (Botrytis) fura a casca e a uva desidrata'),
       ('Vinho do gelo', 'Colhida congelada; a água fica no gelo e sai só o suco doce'), ('Passificação', 'Uvas secam depois de colhidas, como uva-passa')],
       'Em todos os casos o truque é o mesmo: tirar água da uva para concentrar o açúcar.', C('late_harvest') + ['ice_wine']),
    tf('ev_u12_l2_e2', 'um vinho doce bom é feito adicionando açúcar ao vinho pronto.', False,
       'Falso. O doce vem da própria uva, concentrada. O que segura o vinho doce para não ser enjoativo é a acidez.', C('late_harvest', 'acidity')),
    mc('ev_u12_l2_e3', 'Por que o fungo da "podridão nobre" é bem-vindo em alguns vinhedos?',
       ['Porque desidrata as uvas maduras e dá vinhos doces muito complexos', 'Porque deixa a uva mais ácida', 'Porque espanta os passarinhos', 'Porque aumenta a produção'],
       exp='Com neblina de manhã e sol à tarde, o Botrytis age sem estragar a uva. É assim que nascem os doces de Sauternes, na França, e de Tokaji, na Hungria.', refs=C('late_harvest')),
    mc('ev_u12_l2_e4', 'Qual destes países ficou famoso pelo vinho do gelo?',
       ['Canadá', 'Egito', 'Brasil (no Nordeste)', 'Tailândia'],
       exp='Canadá e Alemanha são as referências: precisa de um inverno que congele a uva ainda no pé, coisa rara e arriscada.', refs=['ice_wine']),
    pc('ev_u12_l2_e5', 'Qual sobremesa combina melhor com um vinho de colheita tardia?', 'concept_late_harvest',
       ['Torta de frutas com creme', 'Picanha', 'Salada verde com vinagrete'], 'a',
       'Regra de ouro: o vinho deve ser pelo menos tão doce quanto a sobremesa. Com frutas e creme, a acidez do vinho limpa a boca.', C('late_harvest', 'pairing_rules')),
    fb('ev_u12_l2_e6', 'O que impede um bom vinho doce de ficar enjoativo é a ___.', ['acidez'], ['acidez', 'madeira', 'cor', 'rolha'],
       'Doce sem acidez é xarope. Com acidez, é sobremesa elegante.', C('acidity', 'balance')),
  ], 'Doce sem açúcar? Parece mágica, mas é paciência. Eu explico.', 'Agora você sabe por que vinho doce bom custa caro. Dá trabalho!', host='uva'),
  lesson('ev_u12_l3', 'Fortificados e vinho laranja',
    'Você vai entender o que é um vinho fortificado (Porto, Jerez) e o que é o vinho laranja.', [
    mc('ev_u12_l3_e1', 'O que torna um vinho "fortificado"?',
       ['Recebe aguardente vínica, o que aumenta o teor alcoólico', 'Fica mais tempo na geladeira', 'É feito com uvas mais fortes', 'Tem vitamina adicionada'],
       exp='Adicionar destilado de vinho sobe o álcool para algo perto de 15% a 22%. Foi um jeito antigo de o vinho aguentar longas viagens de navio.', refs=C('fortified_wine')),
    tf('ev_u12_l3_e2', 'o vinho do Porto é doce porque a aguardente entra no meio da fermentação e as leveduras param de trabalhar.', True,
       'Verdadeiro. Com o álcool alto, as leveduras param, e o açúcar que ainda não tinha virado álcool fica no vinho. Doce e forte ao mesmo tempo.', C('fortified_wine', 'fermentation')),
    mp('ev_u12_l3_e3', 'Ligue o fortificado ao país de origem.', [('Porto', 'Portugal, no Vale do Douro'), ('Jerez', 'Espanha, na Andaluzia'), ('Madeira', 'Portugal, na Ilha da Madeira')],
       'O Jerez é fortificado depois da fermentação e por isso costuma ser seco; o Madeira passa por calor e fica quase eterno depois de aberto.', C('fortified_wine')),
    mc('ev_u12_l3_e4', 'O que é o vinho laranja?',
       ['Vinho de uvas brancas fermentado com as cascas, como se faz com os tintos', 'Vinho com suco de laranja', 'Vinho de laranjas fermentadas', 'Rosé que passou do ponto'],
       exp='A casca dá cor âmbar, tanino e aromas de chá e frutas secas. É uma tradição milenar da Geórgia, que fermenta em grandes ânforas de barro enterradas.', refs=C('orange_wine', 'maceration', 'amphora_clay')),
    tf('ev_u12_l3_e5', 'o vinho laranja pode ter tanino, mesmo sendo feito de uva branca.', True,
       'Verdadeiro. O tanino mora na casca. Branco comum não fica com a casca; o laranja fica, e por isso "amarra" um pouco a boca.', C('orange_wine', 'tannin')),
    fb('ev_u12_l3_e6', 'Vinho de uvas brancas que fermenta com as cascas e fica cor de âmbar é chamado de vinho ___.', ['laranja'], ['laranja', 'verde', 'rosé', 'do Porto'],
       'O nome vem da cor, não da fruta. Também é chamado de "âmbar" ou "branco com maceração".', C('orange_wine')),
  ], 'Aqui na adega tem vinho que fica forte, tem branco que vira laranja... Vem ver!', 'Fortificados e laranjas dominados. Você saiu do óbvio!', host='barril'),
])

NEW_CONCEPTS_A = [
  ('wine_list', 'ev_u10', 'Carta de vinhos', 'É o cardápio de vinhos do restaurante. Costuma vir organizada por tipo (espumante, branco, rosé, tinto, sobremesa) e mostra produtor, uva, região e safra.', 'Como o cardápio de pizza: primeiro o tipo, depois o sabor.', 'Saber ler a carta tira o medo e ajuda a escolher pelo estilo, não só pelo preço.', 'Achar que o vinho mais caro é sempre a melhor escolha para o seu prato.'),
  ('bottle_ritual', 'ev_u10', 'Ritual da garrafa', 'No restaurante, o garçom mostra o rótulo, abre a garrafa na mesa e serve um pouco para quem pediu provar antes de servir todos.', 'Como conferir o pedido do delivery antes de o entregador ir embora.', 'A prova serve para achar defeito, como cheiro de rolha. Garrafa com defeito se troca.', 'Achar que a prova é para devolver o vinho se você não gostou do estilo.'),
  ('corkage', 'ev_u10', 'Taxa de rolha', 'Valor que o restaurante cobra para servir um vinho que o cliente trouxe de casa. Cobre taças, abertura e serviço.', 'Como a taxa de serviço, só que para a sua própria garrafa.', 'Permite levar um vinho especial, mas o valor muda muito e há casas que não aceitam.', 'Chegar com a garrafa sem perguntar antes se a casa aceita.'),
  ('fortified_wine', 'ev_u12', 'Vinho fortificado', 'Vinho que recebe aguardente vínica durante ou depois da fermentação, ficando com mais álcool. Exemplos: Porto, Jerez e Madeira.', 'Como colocar uma dose de conhaque no café: muda a força e o sabor.', 'Se a aguardente entra durante a fermentação, sobra açúcar e o vinho fica doce, como o Porto.', 'Achar que todo fortificado é doce: muitos Jerez são secos.'),
  ('orange_wine', 'ev_u12', 'Vinho laranja', 'Vinho de uvas brancas fermentado em contato com as cascas, como um tinto. Fica cor de âmbar e ganha tanino.', 'É um branco que fez "estágio" de tinto.', 'Tem textura, um leve amargor e aromas de chá, casca de laranja e frutas secas.', 'Achar que é feito com laranja.'),
]
UNITS_A = {'rest': u_rest, 'guess': u_guess, 'special': u_special}

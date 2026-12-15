# Portugal (Premium, país piloto da expansão). Gera src/data/paises/pt.json.
# Uso: python3 scripts/paises/pt.py   (pode rodar de novo: sobrescreve só o pt.json)
# Regra de conteúdo: só fatos de fontes oficiais (IVV, IVDP, IVBAM, CVRVV, CVR Dão/Bairrada/Alentejo, UNESCO),
# reescritos na voz do Trovino. Pontos para o especialista conferir: docs/revisao-conteudo-pt.md
import json, sys, copy, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/v11'))
from lib import mc, tf, mp, fb, od, pc, aw, lesson, C

CTRY = 'pt'
MAP = 'pt'
# pontos das regiões no mapa ilustrado public/img/maps/pt.webp (em % da largura/altura)
SPOTS = {
    'pt_vinho_verde': ('Vinho Verde', 50, 21),
    'pt_douro': ('Douro', 73, 22),
    'pt_centro': ('Dão e Bairrada', 56, 38),
    'pt_alentejo': ('Alentejo', 60, 62),
    'pt_ilhas': ('Madeira e Açores', 15, 61),
}
PINS = {  # 3 pinos por unidade, dentro da região, para as 3 lições
    'pt_vinho_verde': [(44, 20), (54, 21), (49, 24.5)],
    'pt_douro': [(64, 23), (73, 21), (83, 22)],
    'pt_centro': [(62, 33.5), (47, 41.5), (57, 39)],
    'pt_alentejo': [(55, 56), (66, 62), (58, 70)],
    'pt_ilhas': [(15, 60.5), (15, 77), (9, 68)],
}
BANNER = {'x': 25, 'y': 88.5, 'w': 50, 'h': 6, 'position': 'bottom'}

def pins(r, kinds=('star', 'wine', 'lock')):
    return [{'type': k, 'x': x, 'y': y} for k, (x, y) in zip(kinds, PINS[r])]

def spot_opts(first):
    lst = [{'slug': s, 'name': n, 'x': x, 'y': y} for s, (n, x, y) in SPOTS.items()]
    a = [s for s in lst if s['slug'] == first]
    return a + [s for s in lst if s['slug'] != first][:3]

def map_choice(id, prompt, target, exp, refs):
    return {'id': id, 'type': 'map_tap', 'prompt': prompt, 'explanation': exp,
            'p': {'map': MAP, 'hasSpots': True, 'target': target, 'options': spot_opts(target), 'maxAttempts': 2}, 'refs': refs}

def unit(code, region, title, summary, host, lessons, pins_=None):
    return {'code': code, 'country': CTRY, 'region': region, 'title': title, 'summary': summary, 'map': MAP,
            'pins': pins_ if pins_ is not None else pins(region), 'banner': BANNER, 'host': host, 'lessons': lessons}

def label(id, prompt, wine, grape, producer, opts, ok='a', exp='', refs=()):
    return {'id': id, 'type': 'label_identify', 'prompt': prompt, 'explanation': exp,
            'p': {'label': {'render': 'generic_illustrated', 'wine_text': wine, 'grape_text': grape, 'producer_text': producer, 'uses_real_logo': False},
                  'options': [{'id': k, 'text': t} for k, t in zip('abc', opts)], 'correct_option_ids': [ok]}, 'refs': list(refs)}

# =====================================================================
# Regiões, uvas e conceitos
# =====================================================================
REGIONS = [
    # slug, parent, level, name, summary, grapes
    ('pt_vinho_verde', None, 'region', 'Vinho Verde', 'A maior região demarcada de Portugal, no noroeste, entre o rio Minho e o Douro. Clima atlântico, chuvoso, com solos de granito. Demarcada em 1908, tem nove sub-regiões e é conhecida pelos brancos leves e frescos.', ['alvarinho', 'loureiro', 'arinto']),
    ('ptvv_moncao_melgaco', 'pt_vinho_verde', 'subregion', 'Monção e Melgaço', 'Sub-região no extremo norte, na margem do rio Minho, protegida por serras e um pouco mais quente e seca que o resto do Vinho Verde. Terra do Alvarinho.', ['alvarinho']),
    ('ptvv_lima', 'pt_vinho_verde', 'subregion', 'Lima', 'Sub-região do vale do rio Lima, mais perto do mar, onde o Loureiro é a uva de destaque.', ['loureiro']),
    ('pt_douro', None, 'region', 'Douro', 'Vale do rio Douro, no norte do interior. Primeira região vinícola demarcada e regulamentada do mundo (1756). Encostas de xisto em socalcos, verão muito quente. Terra do Vinho do Porto e de grandes tintos secos.', ['touriga_nacional', 'touriga_franca', 'tinta_roriz']),
    ('ptdo_baixo_corgo', 'pt_douro', 'subregion', 'Baixo Corgo', 'A parte mais a oeste e mais chuvosa do Douro, perto da cidade de Peso da Régua.', ['touriga_franca', 'tinta_roriz']),
    ('ptdo_cima_corgo', 'pt_douro', 'subregion', 'Cima Corgo', 'O coração do Douro, em volta do Pinhão, com muitas das quintas mais famosas do Vinho do Porto.', ['touriga_nacional', 'touriga_franca']),
    ('ptdo_douro_superior', 'pt_douro', 'subregion', 'Douro Superior', 'A parte mais a leste, perto da Espanha: a mais quente e seca das três sub-regiões.', ['touriga_nacional']),
    ('pt_centro', None, 'region', 'Dão e Bairrada', 'Duas regiões vizinhas do centro-norte de Portugal: o Dão, num planalto de granito cercado de serras, e a Bairrada, mais perto do mar, com argila e calcário.', ['touriga_nacional', 'encruzado', 'baga']),
    ('pt_dao', 'pt_centro', 'subregion', 'Dão', 'Planalto de granito protegido por serras (Estrela, Caramulo, Buçaco). Tintos elegantes de Touriga Nacional e brancos de Encruzado.', ['touriga_nacional', 'encruzado']),
    ('pt_bairrada', 'pt_centro', 'subregion', 'Bairrada', 'Região de clima atlântico e solos de argila e calcário, entre o Dão e o mar. Terra da uva Baga e de espumantes.', ['baga']),
    ('pt_alentejo', None, 'region', 'Alentejo', 'Grande planície do sul de Portugal, quente e seca, de montado de sobreiros. Tintos maduros e macios, brancos de Antão Vaz e a tradição milenar do vinho de talha.', ['alicante_bouschet', 'tinta_roriz', 'antao_vaz']),
    ('ptal_reguengos', 'pt_alentejo', 'subregion', 'Reguengos', 'Sub-região do Alentejo perto de Évora, de verões muito quentes e solos de xisto e granito.', ['tinta_roriz', 'alicante_bouschet']),
    ('ptal_vidigueira', 'pt_alentejo', 'subregion', 'Vidigueira', 'Sub-região mais ao sul, terra do Antão Vaz e de muitas talhas.', ['antao_vaz']),
    ('pt_ilhas', None, 'region', 'Madeira e Açores', 'As ilhas do vinho português, no meio do Atlântico. A Madeira faz um vinho fortificado que quase não envelhece mal; o Pico, nos Açores, planta videiras entre muros de pedra vulcânica.', ['verdelho']),
    ('pt_madeira', 'pt_ilhas', 'subregion', 'Madeira', 'Ilha vulcânica a cerca de 1.000 km de Lisboa. Vinhedos em terraços íngremes e o Vinho da Madeira, fortificado e aquecido de propósito.', ['verdelho']),
    ('ptac_pico', 'pt_ilhas', 'subregion', 'Ilha do Pico (Açores)', 'Ilha vulcânica dos Açores. A paisagem dos currais, pequenos quadrados de muros de basalto que protegem as videiras do vento e do mar, é Patrimônio Mundial da UNESCO desde 2004.', ['verdelho']),
    ('pt_setubal', None, 'region', 'Península de Setúbal', 'Ao sul de Lisboa, famosa pelo Moscatel de Setúbal, um vinho licoroso doce.', ['moscatel_de_alejandria']),
]

GRAPES = [
    # slug, name, color, origin, summary, aromas, regions
    ('touriga_nacional', 'Touriga Nacional', 'red', 'Uva portuguesa, provavelmente nascida no Dão.', 'A tinta mais famosa de Portugal: casca grossa, cor intensa, aroma floral de violeta e fruta escura. Entra nos melhores Vinhos do Porto e em tintos secos do Douro e do Dão.', ['aroma_violet', 'aroma_blackberry', 'aroma_plum'], ['pt_douro', 'pt_dao']),
    ('touriga_franca', 'Touriga Franca', 'red', 'Uva portuguesa do Douro.', 'A tinta mais plantada do Douro. Dá cor, fruta vermelha e perfume floral, e costuma ser lotada com a Touriga Nacional.', ['aroma_red_berries', 'aroma_rose', 'aroma_cherry'], ['pt_douro']),
    ('tinta_roriz', 'Tinta Roriz (Aragonez)', 'red', 'É a mesma uva que a Tempranillo da Espanha; no Alentejo se chama Aragonez.', 'Tinta de fruta vermelha e especiarias, muito usada no Douro (como Tinta Roriz) e no Alentejo (como Aragonez).', ['aroma_cherry', 'aroma_strawberry', 'aroma_spice'], ['pt_douro', 'pt_alentejo']),
    ('alvarinho', 'Alvarinho', 'white', 'Uva do noroeste da Península Ibérica; em Portugal, a estrela de Monção e Melgaço.', 'Branca aromática, de pêssego, cítricos e flor de laranjeira, com acidez viva. Dá os Vinhos Verdes mais encorpados e que envelhecem melhor.', ['aroma_peach', 'aroma_citrus', 'aroma_orange_blossom'], ['ptvv_moncao_melgaco']),
    ('loureiro', 'Loureiro', 'white', 'Uva do Vinho Verde, sobretudo dos vales do Lima e do Cávado.', 'Branca muito perfumada, com aroma de flor (diz-se que lembra o louro, daí o nome), cítricos e maçã verde.', ['aroma_floral', 'aroma_citrus', 'aroma_green_apple'], ['ptvv_lima']),
    ('arinto', 'Arinto', 'white', 'Uva portuguesa antiga, plantada em quase todo o país (no Vinho Verde também se chama Pedernã).', 'Branca de acidez altíssima, limão e maçã verde. Dá frescor mesmo em regiões quentes, como o Alentejo e Lisboa.', ['aroma_citrus', 'aroma_green_apple', 'aroma_white_fruit'], ['pt_vinho_verde', 'pt_alentejo']),
    ('baga', 'Baga', 'red', 'Uva tinta típica da Bairrada.', 'Tinta de casca fina, muito ácida e tânica quando jovem, com cereja ácida. Dá tintos de guarda e é base dos espumantes da Bairrada.', ['aroma_sour_cherry', 'aroma_red_berries', 'aroma_earthy_aged'], ['pt_bairrada']),
    ('encruzado', 'Encruzado', 'white', 'Uva branca do Dão.', 'A grande branca do Dão: textura cremosa, fruta branca e cítricos, ótima com ou sem barrica.', ['aroma_white_fruit', 'aroma_citrus', 'aroma_honey'], ['pt_dao']),
    ('alicante_bouschet', 'Alicante Bouschet', 'red', 'Cruzamento criado na França no século XIX; virou um símbolo do Alentejo.', 'Uva tintureira: até a polpa é tinta. Dá vinhos escuros, encorpados e de fruta preta.', ['aroma_blackberry', 'aroma_plum', 'aroma_chocolate'], ['pt_alentejo']),
    ('antao_vaz', 'Antão Vaz', 'white', 'Uva branca do Alentejo, sobretudo da Vidigueira.', 'Branca de fruta tropical madura e corpo médio, que aguenta bem o calor alentejano. Costuma ganhar frescor em lote com Arinto.', ['aroma_tropical_fruit', 'aroma_peach', 'aroma_citrus'], ['ptal_vidigueira']),
    ('verdelho', 'Verdelho', 'white', 'Uva das ilhas portuguesas (Madeira e Açores).', 'Na Madeira, dá o estilo meio-seco do Vinho da Madeira; nos Açores, brancos salinos de vinha vulcânica.', ['aroma_citrus', 'aroma_honey', 'aroma_dried_fig'], ['pt_madeira', 'ptac_pico']),
]

UNIT_TC = 'pttc_unit_portugal_na_taca'
CONCEPTS = [
    ('demarcated_region', 'Região demarcada', 'Área com limites oficiais e regras próprias para fazer e rotular um vinho.', 'Como o "Queijo da Serra" ou a "Cachaça de Paraty": o nome vale só para o que vem daquele lugar e segue a regra.', 'Protege a fama do vinho e garante ao consumidor que o rótulo diz a verdade sobre a origem.', 'Achar que "região demarcada" quer dizer vinho caro: quer dizer origem e regras, não preço.'),
    ('native_grapes', 'Castas autóctones', '"Casta" é como os portugueses chamam a variedade de uva; "autóctone" é a que nasceu ali.', 'Como as receitas de família que só a sua avó sabe fazer.', 'Portugal tem mais de 250 castas próprias, e isso dá vinhos que não se encontram em outro lugar.', 'Achar que vinho bom só sai de uva francesa, como Cabernet ou Chardonnay.'),
    ('port_styles', 'Estilos de Vinho do Porto', 'Os Portos se dividem pela forma de envelhecer: os de estilo Ruby guardam a fruta e a cor; os Tawny envelhecem em madeira e ganham notas de nozes e caramelo.', 'Como fruta fresca versus fruta seca: a mesma uva, dois caminhos.', 'Ajuda a escolher: Ruby e LBV para chocolate e queijos fortes; Tawny com idade para doces de ovos e castanhas.', 'Achar que todo Porto é igual, ou que o "Vintage" é qualquer Porto com ano no rótulo.'),
]

# =====================================================================
# Unidade 1: Vinho Verde
# =====================================================================
VV = 'pt_vinho_verde'
u_vv = unit('ptvv_unit_vinho_verde', VV, 'Vinho Verde: o Minho atlântico',
    'Primeira parada em Portugal: o noroeste chuvoso e verde, onde nasce o Vinho Verde. Não, o nome não tem nada a ver com uva verde.',
    'uva', [
  lesson('ptvv_lesson_nome', 'Verde de quê?',
    'Você vai entender de onde vem o nome Vinho Verde e onde fica a região.', [
    mc('ptvv_ex_01', 'O "verde" de Vinho Verde se refere a quê?',
       ['À região, verde e chuvosa, e à tradição de beber o vinho jovem', 'À cor do vinho, que é esverdeada', 'A uvas colhidas ainda verdes', 'A um corante natural'],
       exp='O Minho é verde o ano todo por causa da chuva do Atlântico, e o vinho era tradicionalmente bebido novo. As uvas são colhidas maduras, como em qualquer lugar.', refs=[VV]),
    tf('ptvv_ex_02', 'existe Vinho Verde tinto e rosé, não só branco.', True,
       'Verdadeiro. Vinho Verde é o nome da região. No Brasil o branco é o mais conhecido, mas a região também faz tintos (de uva Vinhão, por exemplo), rosés e espumantes.', [VV] + C('wine_colors')),
    mc('ptvv_ex_03', 'Em que parte de Portugal fica a região do Vinho Verde?',
       ['No noroeste, entre o rio Minho e o rio Douro', 'No sul, perto do Algarve', 'Na ilha da Madeira', 'No centro, perto de Lisboa'],
       exp='É o Minho, no canto noroeste do país, colado na Galícia espanhola. Também é a maior região demarcada de Portugal.', refs=[VV]),
    fb('ptvv_ex_04', 'A região do Vinho Verde foi demarcada em ___.', ['1908'], ['1756', '1908', '1990', '2001'],
       'Em 1908. O Douro é bem mais antigo (1756), mas o Vinho Verde é o maior em área.', [VV] + C('demarcated_region')),
    mc('ptvv_ex_05', 'Como é o clima do Minho?',
       ['Atlântico: ameno e muito chuvoso', 'Desértico, quase sem chuva', 'Tropical, quente o ano todo', 'Continental, com neve todo inverno'],
       exp='Os ventos do Atlântico trazem muita chuva. Por isso a região é verde e os vinhos saem frescos e de álcool moderado.', refs=[VV] + C('continental_vs_maritime', 'rain_and_humidity')),
  ], 'Olá! Bora começar Portugal pelo canto mais verde do mapa.', 'Agora você sabe: verde é a paisagem, não a uva!'),
  lesson('ptvv_lesson_vinha', 'Videira nas alturas',
    'Você vai entender como a chuva e o granito moldam o vinhedo e o vinho do Minho.', [
    mc('ptvv_ex_06', 'Por que muitas videiras do Minho eram conduzidas bem altas, em latadas e até subindo em árvores?',
       ['Para afastar os cachos da umidade do chão e deixar o vento secar a uva', 'Para facilitar o trabalho das cabras', 'Porque a lei obrigava', 'Para a uva pegar menos sol'],
       exp='Com tanta chuva, uva perto do chão pega fungo. No alto, ventila melhor. E a terra de baixo ficava livre para milho e horta.', refs=[VV] + C('training_systems', 'rain_and_humidity')),
    mc('ptvv_ex_07', 'Qual é o solo mais comum na região do Vinho Verde?',
       ['Granito', 'Xisto', 'Calcário', 'Areia de deserto'],
       exp='Granito, que drena bem a água. O xisto é a marca do Douro, logo ao lado.', refs=[VV] + C('soil_types')),
    tf('ptvv_ex_08', 'o clima chuvoso ajuda o Vinho Verde a ter acidez alta e álcool moderado.', True,
       'Verdadeiro. Menos calor = menos açúcar na uva (logo, menos álcool) e mais acidez. É o que dá aquele frescor de "mata a sede".', [VV] + C('acidity', 'sugar_and_alcohol')),
    mp('ptvv_ex_09', 'Ligue a característica do Minho ao efeito no vinho.', [
       ('Muita chuva', 'Uvas com mais acidez'), ('Vento do Atlântico', 'Cachos secos e sãos'), ('Granito', 'Boa drenagem da água')],
       'Clima, vento e solo trabalham juntos: é o terroir do Minho.', [VV] + C('terroir')),
    mc('ptvv_ex_10', 'Muitos Vinhos Verdes têm uma leve "agulha" na boca. O que é isso?',
       ['Um pouco de gás carbônico, que dá sensação de pequenas bolhas', 'Um defeito de rolha', 'Pedacinhos de casca', 'Excesso de álcool'],
       exp='Antigamente vinha de uma fermentação que terminava na garrafa. Hoje, em muitos vinhos simples, o gás é adicionado para dar frescor. Não é um espumante.', refs=[VV]),
  ], 'Chuva, vento e granito: segura o guarda-chuva que a gente vai pra vinha!', 'Videira nas alturas, uva sequinha. Que engenhoso!'),
  lesson('ptvv_lesson_uvas', 'Alvarinho e Loureiro',
    'Você vai conhecer as uvas brancas do Vinho Verde e com o que elas combinam.', [
    mc('ptvv_ex_11', 'Qual sub-região do Vinho Verde é a terra do Alvarinho?',
       ['Monção e Melgaço', 'Lima', 'Baixo Corgo', 'Vidigueira'],
       exp='Monção e Melgaço, no extremo norte, na beira do rio Minho. Protegida por serras, é um pouco mais quente e seca, e o Alvarinho amadurece melhor.', refs=['ptvv_moncao_melgaco', 'alvarinho']),
    aw('ptvv_ex_12', 'Na roda de aromas, escolha 3 aromas típicos de um Alvarinho.', ['aroma_fruit', 'aroma_floral', 'aroma_herbal'],
       ['aroma_peach', 'aroma_citrus', 'aroma_orange_blossom'], ['aroma_black_cherry', 'aroma_mint', 'aroma_plum'],
       'Pêssego, cítricos e flor de laranjeira. Cereja preta e ameixa são frutas de tinto, e menta não é a marca do Alvarinho.', ['alvarinho', 'aroma_peach']),
    mp('ptvv_ex_13', 'Ligue a uva à sua característica.', [
       ('Alvarinho', 'Pêssego e corpo, o "rei" de Monção'), ('Loureiro', 'Muito floral, estrela do Lima'), ('Arinto', 'Acidez altíssima, também chamada Pedernã')],
       'Três brancas, três jeitos. Muitos Vinhos Verdes são lotes delas.', ['alvarinho', 'loureiro', 'arinto']),
    pc('ptvv_ex_14', 'Um Vinho Verde branco jovem vai melhor com...', 'alvarinho',
       [('Sardinha assada e frutos do mar', 'seafood'), 'Costela no bafo', 'Pudim de leite'], 'a',
       'Branco leve e ácido com peixe e marisco é casamento clássico do litoral português. No Brasil, vale para moqueca leve e casquinha de siri.', ['alvarinho', 'seafood'] + C('pairing_rules')),
    tf('ptvv_ex_15', 'o Alvarinho de Monção e Melgaço pode envelhecer bem por alguns anos.', True,
       'Verdadeiro. Apesar da fama de "vinho para beber jovem", os melhores Alvarinhos ganham complexidade com o tempo na garrafa.', ['alvarinho', 'ptvv_moncao_melgaco'] + C('bottle_aging')),
  ], 'Hora de provar! Hoje tem Alvarinho e Loureiro na taça.', 'Verde no passaporte! Primeiro visto de Portugal, ora pois.'),
])

# =====================================================================
# Unidade 2: Douro e Porto
# =====================================================================
DO = 'pt_douro'
u_do = unit('ptdo_unit_douro_porto', DO, 'Douro: o rio do Porto',
    'O vale mais famoso de Portugal: encostas de xisto em degraus, a primeira região demarcada do mundo e o Vinho do Porto.',
    'barril', [
  lesson('ptdo_lesson_vale', 'O vale de degraus',
    'Você vai entender a paisagem do Douro e por que ela é Patrimônio da Humanidade.', [
    mc('ptdo_ex_01', 'Qual é o solo típico das encostas do Douro?',
       ['Xisto, uma rocha em lâminas que racha e deixa a raiz descer', 'Areia de praia', 'Argila vermelha', 'Cinza vulcânica'],
       exp='O xisto se parte em lâminas. As raízes entram pelas fendas atrás de água, e a rocha guarda o calor do dia.', refs=[DO] + C('soil_types', 'vine_stress')),
    mc('ptdo_ex_02', 'Por que as vinhas do Douro são plantadas em socalcos (degraus)?',
       ['As encostas são tão íngremes que só dá para plantar fazendo degraus', 'Para enfeitar a paisagem', 'Por causa das enchentes do rio', 'Para colher com máquina'],
       exp='Ao longo de séculos, os durienses quebraram xisto e ergueram muros de pedra à mão. Muita colheita ainda é manual.', refs=[DO] + C('human_hand', 'hand_vs_machine')),
    tf('ptdo_ex_03', 'o Alto Douro Vinhateiro é Patrimônio Mundial da UNESCO.', True,
       'Verdadeiro, desde 2001: uma paisagem moldada pelo homem para fazer vinho durante quase dois mil anos.', [DO]),
    od('ptdo_ex_04', 'Ordene as três sub-regiões do Douro de OESTE (perto do mar) para LESTE (perto da Espanha).',
       ['Baixo Corgo', 'Cima Corgo', 'Douro Superior'],
       'Quanto mais para leste, mais longe do Atlântico: menos chuva e mais calor.', ['ptdo_baixo_corgo', 'ptdo_cima_corgo', 'ptdo_douro_superior']),
    mp('ptdo_ex_05', 'Ligue a sub-região à sua característica.', [
       ('Baixo Corgo', 'A mais chuvosa, perto da Régua'), ('Cima Corgo', 'O coração do Douro, em volta do Pinhão'), ('Douro Superior', 'A mais quente e seca')],
       'Três Douros num só vale.', ['ptdo_baixo_corgo', 'ptdo_cima_corgo', 'ptdo_douro_superior']),
  ], 'Segura no corrimão: o Douro é só ladeira!', 'Degrau por degrau, você subiu o vale inteiro.'),
  lesson('ptdo_lesson_porto', 'Como nasce o Porto',
    'Você vai entender o que é um vinho fortificado e como se faz o Vinho do Porto.', [
    mc('ptdo_ex_06', 'O que torna o Vinho do Porto doce e forte?',
       ['Aguardente vínica é adicionada no meio da fermentação, que para e deixa açúcar natural da uva', 'Açúcar é adicionado no fim', 'A uva é seca ao sol antes', 'Ele é destilado como cachaça'],
       exp='A aguardente (álcool de uva) mata as leveduras. O açúcar que elas ainda não comeram fica no vinho, e o álcool sobe para perto de 20%.', refs=[DO] + C('fortified_wine', 'fermentation', 'yeast')),
    od('ptdo_ex_07', 'Ordene os passos para fazer um Vinho do Porto.',
       ['Colher as uvas no Douro', 'Pisar e fermentar o mosto', 'Adicionar aguardente para parar a fermentação', 'Envelhecer em madeira ou garrafa'],
       'O segredo está no terceiro passo: o momento de parar a fermentação define quanto açúcar fica.', C('fortified_wine', 'harvest')),
    tf('ptdo_ex_08', 'em algumas quintas do Douro, as uvas ainda são pisadas a pé em lagares de pedra.', True,
       'Verdadeiro. A pisa a pé extrai cor e taninos de forma suave. Hoje também há "lagares robóticos" que imitam o pé.', [DO] + C('crush_and_destem', 'maceration')),
    mc('ptdo_ex_09', 'Onde o Vinho do Porto era tradicionalmente envelhecido e de onde era embarcado?',
       ['Nos armazéns de Vila Nova de Gaia, em frente à cidade do Porto', 'Em Lisboa', 'Na ilha da Madeira', 'Em Londres'],
       exp='O vinho descia o rio nos barcos rabelos até Gaia, na foz do Douro. Daí o nome: Vinho do Porto, a cidade de onde saía para o mundo.', refs=[DO]),
    mc('ptdo_ex_10', 'Quais uvas são as estrelas do Porto e dos tintos do Douro?',
       ['Touriga Nacional, Touriga Franca e Tinta Roriz', 'Cabernet, Merlot e Malbec', 'Alvarinho e Loureiro', 'Moscatel e Chardonnay'],
       exp='O Douro autoriza dezenas de castas, quase todas portuguesas. Essas três são as mais conhecidas e costumam ir juntas no lote.', refs=['touriga_nacional', 'touriga_franca', 'tinta_roriz'] + C('native_grapes')),
  ], 'Hoje a gente vai ver o vinho mais famoso de Portugal nascer. Arregaça a calça!', 'Porto feito! Pausa pra um calicezinho?'),
  lesson('ptdo_lesson_estilos', 'Ruby, Tawny e Vintage',
    'Você vai distinguir os estilos de Vinho do Porto e saber com o que servir cada um.', [
    mp('ptdo_ex_11', 'Ligue o estilo de Porto ao jeito dele.', [
       ('Ruby', 'Jovem, cor de rubi, fruta vermelha'), ('Tawny', 'Envelhecido em madeira, cor de âmbar, nozes e caramelo'), ('Vintage', 'De um ano excepcional, envelhece na garrafa por décadas'), ('Porto Branco', 'De uvas brancas; vai bem com água tônica')],
       'Ruby guarda a fruta; Tawny troca fruta por notas de madeira e tempo.', C('port_styles', 'oxidation')),
    mc('ptdo_ex_12', 'O que quer dizer "20 anos" no rótulo de um Porto Tawny?',
       ['A idade média dos vinhos do lote, que ficaram muito tempo em madeira', 'Que o vinho foi engarrafado há exatamente 20 anos', 'Que precisa esperar 20 anos para abrir', 'A idade da videira'],
       exp='É a idade média do estilo, aprovada por uma câmara de provadores. Existem 10, 20, 30 e 40 anos.', refs=C('port_styles', 'oak_barrel')),
    tf('ptdo_ex_13', 'todo Vinho do Porto com ano no rótulo é um Vintage.', False,
       'Falso. LBV (Late Bottled Vintage) e Colheita também têm ano. O Vintage é de um ano declarado excepcional, engarrafado jovem e feito para envelhecer na garrafa.', C('port_styles', 'vintage')),
    pc('ptdo_ex_14', 'Qual sobremesa combina melhor com um Porto Tawny 10 anos?', 'touriga_franca',
       ['Doce de ovos, como pastel de nata ou toucinho do céu', 'Salada verde', 'Sushi'], 'a',
       'As notas de caramelo e nozes do Tawny conversam com doces de ovos e amêndoas. Ruby e LBV preferem chocolate amargo.', C('port_styles', 'pairing_rules')),
    aw('ptdo_ex_15', 'Na roda de aromas, escolha 3 aromas de um Porto Tawny envelhecido.', ['aroma_sweet_roast', 'aroma_fruit', 'aroma_spice'],
       ['aroma_caramel', 'aroma_dried_fig', 'aroma_coffee'], ['aroma_green_apple', 'aroma_passion_fruit', 'aroma_strawberry'],
       'Caramelo, figo seco e café vêm do tempo em madeira. Maçã verde, maracujá e morango fresco são aromas de vinho jovem.', C('port_styles', 'oxidation')),
  ], 'Ruby, Tawny, Vintage... parece nome de cavalo de corrida, mas é Porto!', 'Agora você pede Porto sem gaguejar. Visto do Douro carimbado!'),
])

# =====================================================================
# Unidade 3: Dão e Bairrada
# =====================================================================
CE = 'pt_centro'
u_ce = unit('ptce_unit_dao_bairrada', CE, 'Dão e Bairrada: o centro elegante',
    'Duas vizinhas de personalidade forte: o Dão, de granito e serras, berço da Touriga Nacional; e a Bairrada, da uva Baga, dos espumantes e do leitão.',
    'taca', [
  lesson('ptce_lesson_dao', 'Dão, o planalto entre serras',
    'Você vai entender o terroir do Dão e suas uvas.', [
    mc('ptce_ex_01', 'O que protege os vinhedos do Dão?',
       ['Um anel de serras, como a da Estrela e a do Caramulo', 'Um grande lago', 'O mar logo ao lado', 'Nada: é uma planície aberta'],
       exp='As serras seguram parte da chuva do Atlântico e do calor do interior. O resultado são verões quentes de dia e noites frescas.', refs=['pt_dao'] + C('diurnal_range')),
    mc('ptce_ex_02', 'Qual é o solo dominante no Dão?',
       ['Granito', 'Xisto', 'Calcário', 'Basalto'],
       exp='Granito arenoso, pobre e que drena bem. Videira com pouca comida produz menos, mas uvas mais concentradas.', refs=['pt_dao'] + C('soil_types', 'vine_stress')),
    tf('ptce_ex_03', 'muitos especialistas consideram o Dão o berço da Touriga Nacional.', True,
       'Verdadeiro. Ali ela dá tintos perfumados, de violeta e fruta escura, com mais frescor que no Douro.', ['pt_dao', 'touriga_nacional']),
    mc('ptce_ex_04', 'Qual é a grande uva branca do Dão?',
       ['Encruzado', 'Alvarinho', 'Antão Vaz', 'Chardonnay'],
       exp='O Encruzado dá brancos de textura cremosa e boa acidez, que vão bem com ou sem barrica.', refs=['pt_dao', 'encruzado']),
    mc('ptce_ex_05', 'Como costuma ser um tinto do Dão?',
       ['Elegante, perfumado e de boa acidez', 'Doce e fortificado', 'Muito leve e com gás', 'Pesado, alcoólico e sem acidez'],
       exp='Granito, altitude e noites frescas dão tintos mais finos que potentes. Há quem compare o Dão à Borgonha portuguesa.', refs=['pt_dao', 'touriga_nacional'] + C('acidity', 'body')),
  ], 'Do Douro pro Dão: troca o xisto pelo granito e vem comigo!', 'Dão no papo. Elegância é com ele mesmo.'),
  lesson('ptce_lesson_bairrada', 'Bairrada, Baga e borbulhas',
    'Você vai conhecer a Bairrada, sua uva difícil e seus espumantes.', [
    mc('ptce_ex_06', 'Qual uva tinta é o símbolo da Bairrada?',
       ['Baga', 'Touriga Nacional', 'Merlot', 'Alicante Bouschet'],
       exp='A Baga tem casca fina, acidez alta e muito tanino. Jovem, pode ser dura; com tempo, fica elegante e complexa.', refs=['pt_bairrada', 'baga'] + C('tannin')),
    mc('ptce_ex_07', 'Como são os solos e o clima da Bairrada?',
       ['Argila e calcário, com clima atlântico e úmido', 'Xisto e clima desértico', 'Areia vulcânica e calor tropical', 'Granito de montanha e neve'],
       exp='Mais perto do mar que o Dão, a Bairrada é mais fresca e úmida. Solos de argila e calcário seguram a acidez.', refs=['pt_bairrada'] + C('soil_types', 'continental_vs_maritime')),
    tf('ptce_ex_08', 'a Bairrada é uma das regiões de espumante mais tradicionais de Portugal.', True,
       'Verdadeiro. Acidez alta é ótima base para espumante, e a região faz espumantes pelo método tradicional (segunda fermentação na garrafa).', ['pt_bairrada', 'sparkling_traditional']),
    pc('ptce_ex_09', 'O prato mais famoso da Bairrada é o leitão assado. Qual vinho os bairradinos costumam servir com ele?', 'baga',
       ['Espumante da Bairrada', 'Porto Tawny', 'Moscatel doce'], 'a',
       'A borbulha e a acidez "limpam" a gordura e a pele crocante. É a mesma lógica de espumante com feijoada.', ['pt_bairrada', 'sparkling_traditional'] + C('pairing_rules')),
    mp('ptce_ex_10', 'Ligue a vizinha à sua marca.', [
       ('Dão', 'Granito, serras, Touriga Nacional e Encruzado'), ('Bairrada', 'Argila e calcário, Baga e espumante')],
       'Vizinhas, mas bem diferentes: uma de montanha, outra perto do mar.', ['pt_dao', 'pt_bairrada']),
  ], 'Leitão, espumante e uma uva de gênio difícil. Bem-vindo à Bairrada!', 'Borbulhas e Baga dominadas. Saúde!'),
  lesson('ptce_lesson_rotulo', 'Lendo o rótulo português',
    'Você vai entender os termos DOC, Vinho Regional, Reserva e Garrafeira.', [
    mp('ptce_ex_11', 'Ligue o termo do rótulo ao que ele significa.', [
       ('DOC', 'Denominação de Origem: região demarcada com as regras mais rígidas'), ('Vinho Regional', 'Indicação Geográfica: área maior, regras mais flexíveis'), ('Vinho', 'Sem região indicada no rótulo')],
       'Hoje a Europa chama a DOC de DOP e o Vinho Regional de IGP. Os termos tradicionais continuam nos rótulos.', C('wine_label', 'demarcated_region')),
    mc('ptce_ex_12', 'Em Portugal, o que costuma indicar "Garrafeira" no rótulo?',
       ['Um vinho de qualidade que passou mais tempo envelhecendo antes de ser vendido', 'Um vinho vendido só em garrafeiras (lojas)', 'Um vinho de garrafão', 'Um vinho sem álcool'],
       exp='Garrafeira exige envelhecimento mais longo, em madeira e em garrafa, do que um Reserva. É um termo bem português.', refs=C('wine_label', 'bottle_aging')),
    label('ptce_ex_13', 'Leia o rótulo ilustrado. O que ele diz sobre o vinho?',
       'Dão DOC · Reserva · Tinto', 'Touriga Nacional', 'Quinta ilustrativa',
       ['Tinto do Dão, região demarcada, com mais estágio que o vinho básico', 'Branco doce da Bairrada', 'Vinho do Porto Tawny'], 'a',
       '"Dão DOC" diz a região; "Reserva", que tem qualidade e estágio acima do básico; Touriga Nacional, a uva principal.', ['pt_dao', 'touriga_nacional'] + C('wine_label')),
    tf('ptce_ex_14', 'em Portugal, "casta" é o mesmo que variedade de uva.', True,
       'Verdadeiro. Você vai ver "castas" em muitos rótulos e fichas portuguesas.', C('native_grapes', 'grape_variety')),
    mc('ptce_ex_15', 'Por que muitos vinhos portugueses são lotes (misturas) de várias castas?',
       ['É uma tradição antiga: cada casta acrescenta algo, como cor, aroma ou acidez', 'Porque é proibido fazer vinho de uma uva só', 'Para esconder defeitos', 'Porque as uvas são todas iguais'],
       exp='Vinhas antigas tinham várias castas misturadas no mesmo talhão. Hoje o lote é uma escolha de estilo, e também há ótimos varietais.', refs=C('native_grapes', 'grape_variety')),
  ], 'Pega o rótulo e lê comigo, que português de Portugal tem pegadinha!', 'Rótulo lido, palavra por palavra. Visto do centro garantido!'),
])

# =====================================================================
# Unidade 4: Alentejo
# =====================================================================
AL = 'pt_alentejo'
u_al = unit('ptal_unit_alentejo', AL, 'Alentejo: sol, cortiça e talha',
    'O sul de Portugal: planícies quentes, sobreiros a perder de vista, tintos macios e um jeito romano de fazer vinho que nunca parou.',
    'rolha', [
  lesson('ptal_lesson_planicie', 'A planície quente',
    'Você vai entender o clima do Alentejo e o estilo dos seus vinhos.', [
    mc('ptal_ex_01', 'Como é o clima do Alentejo?',
       ['Quente e seco no verão, com pouca chuva', 'Frio e chuvoso o ano todo', 'Tropical úmido', 'Com neve no verão'],
       exp='É o sul de Portugal, longe do frio atlântico do norte. O sol amadurece bem as uvas, e muitas vinhas precisam de irrigação.', refs=[AL] + C('sun_and_heat', 'irrigation')),
    mc('ptal_ex_02', 'Que estilo de tinto o calor do Alentejo costuma dar?',
       ['Tintos de fruta madura, macios e encorpados', 'Tintos muito leves e ácidos', 'Só vinhos doces', 'Tintos com gás'],
       exp='Uva bem madura = mais açúcar (logo, mais álcool) e fruta mais doce. São vinhos fáceis de gostar, o que explica a fama no Brasil.', refs=[AL] + C('ripeness', 'body')),
    mc('ptal_ex_03', 'Qual uva tinta, de polpa também tinta, virou um símbolo do Alentejo?',
       ['Alicante Bouschet', 'Pinot Noir', 'Baga', 'Touriga Franca'],
       exp='A Alicante Bouschet é "tintureira": até o suco é escuro. Dá vinhos de cor intensa e fruta preta.', refs=['alicante_bouschet'] + C('skin_vs_pulp')),
    tf('ptal_ex_04', 'Aragonez, no Alentejo, é a mesma uva que a Tinta Roriz do Douro e a Tempranillo da Espanha.', True,
       'Verdadeiro. Mesma uva, três nomes. Por isso vale ler a ficha: o nome muda de região para região.', ['tinta_roriz'] + C('grape_variety')),
    mc('ptal_ex_05', 'Qual uva branca é típica do Alentejo, sobretudo da Vidigueira?',
       ['Antão Vaz', 'Alvarinho', 'Encruzado', 'Loureiro'],
       exp='O Antão Vaz aguenta bem o calor e dá brancos de fruta tropical. Costuma ir em lote com Arinto, que traz acidez.', refs=['antao_vaz', 'arinto', 'ptal_vidigueira']),
  ], 'Chapéu e protetor solar: o Alentejo é quente, rapaz!', 'Planície explorada sem insolação. Boa!'),
  lesson('ptal_lesson_talha', 'O vinho de talha',
    'Você vai conhecer a tradição milenar do vinho fermentado em grandes potes de barro.', [
    mc('ptal_ex_06', 'O que é uma talha no Alentejo?',
       ['Um grande pote de barro onde o vinho fermenta, como uma ânfora', 'Um tipo de barril de carvalho', 'Uma garrafa de vidro grande', 'Um tanque de inox'],
       exp='As talhas podem ter mais de mil litros. A técnica vem do tempo dos romanos e nunca deixou de ser usada no Alentejo.', refs=[AL] + C('amphora_clay')),
    tf('ptal_ex_07', 'a tradição de fazer vinho em talha no Alentejo vem da época romana.', True,
       'Verdadeiro. Por cerca de dois mil anos, famílias e tabernas alentejanas fizeram vinho em talha para consumo próprio.', [AL] + C('amphora_clay')),
    mc('ptal_ex_08', 'Por que as talhas costumam ser revestidas por dentro com "pez" (uma resina)?',
       ['Para vedar o barro, que é poroso, e o vinho não vazar', 'Para adoçar o vinho', 'Para deixar o vinho azul', 'Para esquentar o vinho'],
       exp='O barro tem poros. A camada de pez, feita com resinas, impermeabiliza a talha e cada produtor tem sua receita.', refs=C('amphora_clay')),
    od('ptal_ex_09', 'Ordene o caminho do vinho de talha.',
       ['Uvas esmagadas vão para a talha', 'O vinho fermenta junto com cascas e engaços', 'As cascas descem e formam uma camada no fundo', 'O vinho é tirado por uma torneira no pé da talha'],
       'As cascas no fundo funcionam como um filtro natural na hora de tirar o vinho.', C('amphora_clay', 'maceration')),
    tf('ptal_ex_10', 'vinho de talha só pode ser tinto.', False,
       'Falso. Existem talhas de branco, tinto e "petroleiro" (mistura de uvas brancas e tintas). Branco de talha, fermentado com as cascas, fica parecido com um vinho laranja.', C('amphora_clay', 'orange_wine')),
  ], 'Um pote de barro do tamanho de um armário. Bora ver por dentro!', 'Talha desvendada. Os romanos aprovariam!'),
  lesson('ptal_lesson_cortica', 'Cortiça e mesa alentejana',
    'Você vai ligar o Alentejo à rolha de cortiça e aos pratos da região.', [
    mc('ptal_ex_11', 'O montado alentejano é cheio de sobreiros. O que se tira dessas árvores?',
       ['A cortiça, matéria-prima das rolhas', 'Uvas', 'Azeitonas', 'Castanhas'],
       exp='A casca do sobreiro é a cortiça. Ela é retirada sem cortar a árvore, que vive mais de cem anos. Portugal é o maior produtor de cortiça do mundo.', refs=[AL] + C('cork_vs_screwcap')),
    fb('ptal_ex_12', 'A cortiça é tirada do sobreiro a cada ___ anos, sem derrubar a árvore.', ['9', 'nove'], ['2', '9', '30', '100'],
       'A cada 9 anos, mais ou menos. É preciso esperar a casca crescer de novo.', [AL] + C('cork_vs_screwcap')),
    tf('ptal_ex_13', 'tirar a cortiça mata o sobreiro.', False,
       'Falso. Só a casca externa sai; a árvore continua viva e produzindo. Por isso a rolha de cortiça é um produto renovável.', C('cork_vs_screwcap')),
    pc('ptal_ex_14', 'Um tinto alentejano maduro e macio combina com...', 'alicante_bouschet',
       [('Carne de porco à alentejana ou um churrasco', 'grilled_red_meat'), 'Ostras frescas', 'Sorvete de limão'], 'a',
       'Tinto encorpado pede comida com gordura e sabor. Com o churrasco brasileiro, o Alentejo faz muito sucesso.', ['alicante_bouschet', 'grilled_red_meat'] + C('pairing_rules')),
    mp('ptal_ex_15', 'Ligue o símbolo ao Alentejo.', [
       ('Sobreiro', 'Cortiça das rolhas'), ('Talha', 'Vinho em pote de barro'), ('Antão Vaz', 'Branco de fruta tropical'), ('Alicante Bouschet', 'Tinto escuro e encorpado')],
       'Quatro marcas de uma região que tem muito mais que sol.', [AL, 'antao_vaz', 'alicante_bouschet'] + C('amphora_clay')),
  ], 'Rolha de onde? De árvore! Vem ver o sobreiro.', 'Do sobreiro à mesa: Alentejo carimbado no passaporte!'),
])

# =====================================================================
# Unidade 5: Ilhas
# =====================================================================
IL = 'pt_ilhas'
u_il = unit('ptil_unit_madeira_acores', IL, 'Madeira e Açores: vinho no meio do mar',
    'As ilhas portuguesas do Atlântico: o Vinho da Madeira, que é aquecido de propósito e dura séculos, e as vinhas entre muros de lava do Pico.',
    'garrafa', [
  lesson('ptil_lesson_madeira', 'O vinho que foi cozido',
    'Você vai entender por que o Vinho da Madeira é aquecido e quase não estraga.', [
    mc('ptil_ex_01', 'Como se descobriu que o calor melhorava o vinho da Madeira?',
       ['Barris que viajavam nos porões dos navios pelos trópicos voltavam melhores', 'Um incêndio na adega', 'Um vulcão aqueceu os barris', 'Por acaso, num forno de pão'],
       exp='A Madeira era parada de navios rumo às Índias e às Américas. O vinho que cruzava a linha do Equador no calor voltava mais rico. Depois, os produtores passaram a imitar essa viagem em terra.', refs=['pt_madeira'] + C('oxidation')),
    mc('ptil_ex_02', 'O que é a estufagem?',
       ['Aquecer o vinho por meses em cubas ou salas quentes, imitando a viagem pelos trópicos', 'Secar a uva numa estufa de plantas', 'Gelar o vinho para tirar o gás', 'Ferver o vinho até virar xarope'],
       exp='Na estufagem o vinho fica alguns meses aquecido. O outro método, o "canteiro", deixa os barris anos nos sótãos quentes das adegas, aquecendo devagar.', refs=['pt_madeira'] + C('fortified_wine', 'oxidation')),
    tf('ptil_ex_03', 'por já ter passado por calor e oxigênio, o Vinho da Madeira aguenta muito tempo aberto e pode durar mais de um século.', True,
       'Verdadeiro. O vinho já "levou o tranco" que estraga os outros. Existem Madeiras do século XIX ainda ótimos.', ['pt_madeira'] + C('oxidation', 'opened_bottle')),
    od('ptil_ex_04', 'Ordene as castas nobres do Vinho da Madeira do MAIS SECO ao MAIS DOCE.',
       ['Sercial', 'Verdelho', 'Boal', 'Malvasia'],
       'Sercial é seco, Verdelho meio-seco, Boal meio-doce e Malvasia doce. Decorar essa ordem resolve metade dos rótulos de Madeira.', ['pt_madeira', 'verdelho']),
    mc('ptil_ex_05', 'Assim como o Porto, o Vinho da Madeira é um vinho...',
       ['Fortificado, com aguardente adicionada', 'Espumante', 'Sem álcool', 'Feito de uva-passa'],
       exp='Também leva aguardente vínica. O que o diferencia do Porto é o aquecimento e a oxidação de propósito.', refs=['pt_madeira'] + C('fortified_wine')),
  ], 'Vinho cozido? Parece receita errada, mas é genial. Bora pra Madeira!', 'Madeira decifrada: o vinho que não tem medo de nada.'),
  lesson('ptil_lesson_acores', 'Pico: vinhas entre muros de lava',
    'Você vai conhecer a paisagem vinícola da ilha do Pico, nos Açores.', [
    mc('ptil_ex_06', 'O que são os "currais" da ilha do Pico?',
       ['Pequenos quadrados de muros de pedra vulcânica que protegem as videiras do vento e do sal do mar', 'Currais de gado', 'Barris de pedra', 'Cavernas para guardar vinho'],
       exp='São milhares de quilômetros de muros baixos de basalto. Eles cortam o vento, seguram o calor e protegem a planta da maresia.', refs=['ptac_pico'] + C('wind')),
    tf('ptil_ex_07', 'a Paisagem da Cultura da Vinha da Ilha do Pico é Patrimônio Mundial da UNESCO.', True,
       'Verdadeiro, desde 2004. É a segunda paisagem de vinho de Portugal na lista, depois do Alto Douro (2001).', ['ptac_pico', 'pt_douro']),
    mc('ptil_ex_08', 'Em que tipo de "solo" crescem as videiras do Pico?',
       ['Rocha vulcânica de basalto, quase sem terra', 'Areia de praia fina', 'Argila funda e fértil', 'Calcário branco'],
       exp='As raízes entram nas fendas da lava atrás de água. Pouca terra, muito trabalho e vinhos salinos e minerais.', refs=['ptac_pico'] + C('soil_types', 'vine_stress')),
    mc('ptil_ex_09', 'Como costumam ser os brancos do Pico?',
       ['Secos, salinos e de acidez viva', 'Doces e alcoólicos', 'Tintos escuros', 'Com aroma de baunilha forte'],
       exp='Vento do mar e rocha vulcânica dão brancos tensos, com aquela sensação salgada. Verdelho e Arinto dos Açores são castas de destaque.', refs=['ptac_pico', 'verdelho'] + C('acidity')),
    mp('ptil_ex_10', 'Ligue a ilha ao seu vinho.', [
       ('Madeira', 'Fortificado e aquecido, que dura séculos'), ('Pico (Açores)', 'Brancos salinos entre muros de basalto')],
       'Duas ilhas, dois vinhos únicos no mundo.', ['pt_madeira', 'ptac_pico']),
  ], 'Agora é no meio do Atlântico! Segura o chapéu que venta muito.', 'Muro de lava e vinho salgadinho. Que viagem!'),
  lesson('ptil_lesson_mesa', 'Ilhas na mesa',
    'Você vai saber servir e harmonizar o Vinho da Madeira.', [
    pc('ptil_ex_11', 'Um Madeira seco (Sercial), servido fresco, combina com...', 'verdelho',
       ['Aperitivos salgados, como amêndoas e azeitonas', 'Bolo de chocolate', 'Feijoada'], 'a',
       'O Sercial é seco e muito ácido: abre o apetite. Os estilos doces (Boal e Malvasia) é que vão com sobremesas.', ['pt_madeira'] + C('pairing_rules')),
    pc('ptil_ex_12', 'E um Madeira Malvasia, o mais doce, combina com...', 'verdelho',
       ['Sobremesas de chocolate, frutas secas ou queijos fortes', 'Ostras', 'Salada de folhas'], 'a',
       'Doce com doce: o vinho precisa ser pelo menos tão doce quanto a sobremesa. A acidez do Madeira evita que fique enjoativo.', ['pt_madeira'] + C('pairing_rules')),
    tf('ptil_ex_13', 'uma garrafa de Madeira aberta precisa ser bebida no mesmo dia.', False,
       'Falso. Ela aguenta semanas, até meses, aberta. Bem diferente de um tinto comum, que dura dois ou três dias.', ['pt_madeira'] + C('opened_bottle')),
    mc('ptil_ex_14', 'A casta mais plantada da Madeira não está entre as quatro "nobres". Qual é?',
       ['Tinta Negra', 'Touriga Nacional', 'Malbec', 'Chardonnay'],
       exp='A Tinta Negra é a uva de trabalho da ilha, versátil, e faz Madeiras do seco ao doce. Rótulos sem nome de casta costumam ser dela.', refs=['pt_madeira']),
    mc('ptil_ex_15', 'Em que temperatura servir um Vinho da Madeira?',
       ['Um pouco fresco, entre 12 e 16 °C, mais frio para os secos', 'Bem gelado, a 2 °C', 'Quente, a 40 °C', 'Com gelo e limão'],
       exp='Um pouco abaixo da temperatura ambiente realça a acidez e os aromas sem deixar o álcool aparecer demais.', refs=['pt_madeira'] + C('serving_temperature')),
  ], 'Madeira na taça: hoje você aprende a servir como um insular.', 'Ilhas no passaporte! Que travessia, marinheiro.'),
])

# =====================================================================
# Unidade 6: Portugal na taça + Desafio do Passaporte
# =====================================================================
u_tc = unit(UNIT_TC, CTRY, 'Portugal na taça',
    'Juntando tudo: castas que só Portugal tem, o mapa das regiões, Portugal na mesa brasileira e o Desafio do Passaporte de Portugal.',
    'garrafa', [], pins_=[{'type': 'star', 'x': x, 'y': y} for (_, x, y) in SPOTS.values()])
u_tc['region'] = None
u_tc['lessons'] = [
  lesson('pttc_lesson_mapa', 'Portugal no mapa',
    'Você vai localizar as regiões estudadas e lembrar a marca de cada uma.', [
    map_choice('pttc_ex_01', 'Toque na região das encostas de xisto em degraus, berço do Vinho do Porto.', 'pt_douro',
       'O Douro, no norte do interior: primeira região demarcada do mundo, em 1756.', ['pt_douro']),
    map_choice('pttc_ex_02', 'Toque na região do noroeste chuvoso, terra do Alvarinho.', 'pt_vinho_verde',
       'O Vinho Verde, no Minho, entre o rio Minho e o Douro.', ['pt_vinho_verde', 'alvarinho']),
    map_choice('pttc_ex_03', 'Toque na grande planície quente do sul, terra das talhas e da cortiça.', 'pt_alentejo',
       'O Alentejo, no sul: tintos maduros, vinho de talha e montado de sobreiros.', ['pt_alentejo']),
    od('pttc_ex_04', 'Ordene as regiões do NORTE para o SUL do continente.', ['Vinho Verde', 'Douro', 'Dão e Bairrada', 'Alentejo'],
       'Do Minho chuvoso ao Alentejo seco: quanto mais ao sul, mais quente.', ['pt_vinho_verde', 'pt_douro', 'pt_centro', 'pt_alentejo']),
    mp('ptt_ex_05', 'Ligue a região à sua uva-símbolo.', [
       ('Vinho Verde', 'Alvarinho'), ('Douro', 'Touriga Franca'), ('Bairrada', 'Baga'), ('Alentejo', 'Alicante Bouschet')],
       'Cada região com a sua casta. Portugal tem mais de 250 castas próprias!', ['pt_vinho_verde', 'pt_douro', 'pt_bairrada', 'pt_alentejo'] + C('native_grapes')),
  ], 'Mapa aberto! Bora ver se você já anda por Portugal sem GPS.', 'Portugal no mapa, de cima a baixo. Ora pois!'),
  lesson('pttc_lesson_mesa', 'Portugal na mesa brasileira',
    'Você vai harmonizar vinhos portugueses com pratos que o brasileiro conhece.', [
    pc('pttc_ex_06', 'Bacalhau à Gomes de Sá na Páscoa. Qual vinho escolher?', 'encruzado',
       ['Um branco com corpo, como Encruzado ou Alvarinho, ou um tinto leve', 'Um Porto Ruby', 'Um Moscatel doce'], 'a',
       'O bacalhau aceita os dois lados: branco encorpado ou tinto leve e fresco. Doce e fortificado ficam pesados.', ['encruzado', 'alvarinho'] + C('pairing_rules')),
    mc('pttc_ex_07', 'O que é o Moscatel de Setúbal?',
       ['Um vinho licoroso doce, feito ao sul de Lisboa com a uva Moscatel', 'Um espumante seco do Minho', 'Um tinto do Douro', 'Uma cerveja de uva'],
       exp='É fortificado como o Porto, e as cascas ficam meses em contato com o vinho, o que dá aromas intensos de laranja e mel.', refs=['pt_setubal', 'moscatel_de_alejandria'] + C('fortified_wine')),
    tf('pttc_ex_08', 'Portugal tem mais de 250 castas próprias.', True,
       'Verdadeiro. É um dos países com mais uvas nativas no mundo, o que explica tantos sabores diferentes num país pequeno.', C('native_grapes')),
    mp('pttc_ex_09', 'Ligue o vinho ao momento.', [
       ('Vinho Verde', 'Almoço de praia com peixe'), ('Tinto do Alentejo', 'Churrasco de domingo'), ('Espumante da Bairrada', 'Leitão ou feijoada'), ('Porto Tawny', 'Sobremesa de ovos')],
       'Portugal tem um vinho para cada ocasião da mesa brasileira.', ['pt_vinho_verde', 'pt_alentejo', 'pt_bairrada'] + C('port_styles')),
    mc('pttc_ex_10', 'Por que o vinho português é tão comum nas prateleiras do Brasil?',
       ['Pela história e língua em comum e pela tradição de famílias portuguesas no Brasil', 'Porque é o único vinho importado', 'Porque Portugal fica do lado do Brasil', 'Porque é feito no Brasil'],
       exp='Laços históricos, a mesma língua e muitas famílias de origem portuguesa ajudam: Portugal está entre os países que mais vendem vinho para o Brasil.', refs=C('wine_label')),
  ], 'Hora da janta: Portugal e Brasil na mesma mesa!', 'Mesa posta, vinho certo. Agora é o Desafio do Passaporte!'),
]
# id fora do padrão corrigido
for e in u_tc['lessons'][0]['exercises']:
    if e['id'] == 'ptt_ex_05': e['id'] = 'pttc_ex_05'

REGION_UNITS = [u_vv, u_do, u_ce, u_al, u_il]
ALL_UNITS = REGION_UNITS + [u_tc]

def passport():
    pool = []
    for u in ALL_UNITS:
        ex = [e for l in u['lessons'] if l['kind'] == 'core' for e in l['exercises'] if e['type'] != 'map_tap']
        k = max(1, len(ex) // 4)
        pool.append(ex[::k][:4])
    pick, i = [], 0
    while len(pick) < 20 and any(pool):
        p = pool[i % len(pool)]
        if p: pick.append(p.pop(0))
        i += 1
    out = []
    for n, e in enumerate(pick, 1):
        c = copy.deepcopy(e); c['id'] = f'pt_passport_ex_{n:02d}'; out.append(c)
    return {'id': 'pt_passport_challenge', 'kind': 'checkpoint', 'title': 'Desafio do Passaporte: Portugal',
            'objective': 'Prova de domínio do que você aprendeu de Portugal. Acerte 80% ou mais para carimbar o passaporte.',
            'minutes': 8, 'xp': 100, 'exercises': out,
            'lines': {'intro': 'Prova final de Portugal! Vinte perguntas, 80% para carimbar o passaporte. Força!', 'outro': 'Prova entregue! Confere o passaporte.'}}
u_tc['lessons'].append(passport())

# =====================================================================
# Fichas do Caderno (páginas), marcas, selos
# =====================================================================
PAGES = [
  # region, section, title, key, body, remember, secs
  (VV, 'overview', 'O vinho português em um minuto', 'Portugal é pequeno no mapa e enorme em castas: são mais de 250 variedades próprias.',
   'O país tem 14 grandes regiões de vinho no continente e nas ilhas. Do Minho chuvoso ao Alentejo quente, cabem estilos muito diferentes: brancos leves, tintos de guarda, espumantes e três fortificados famosos (Porto, Madeira e Moscatel de Setúbal).\n\nNos rótulos, DOC indica região demarcada com regras rígidas; Vinho Regional, uma área maior e regras mais flexíveis.',
   'Mais de 250 castas.\nDOC = regras rígidas; Regional = mais flexível.\nTrês fortificados: Porto, Madeira, Setúbal.', 80),
  (VV, 'terroir', 'Chuva, vento e granito', 'O Minho é a região mais chuvosa de Portugal, aberta aos ventos do Atlântico.',
   'Solos de granito drenam a água, e as vinhas eram conduzidas altas para escapar da umidade do chão. Muitas vezes subiam em árvores e muros, deixando a terra de baixo para o milho e a horta.\n\nO resultado: uvas com acidez alta e álcool moderado, perfeitas para brancos frescos. A região, demarcada em 1908, tem nove sub-regiões.',
   'Atlântico + granito = frescor.\nDemarcado em 1908, 9 sub-regiões.', 70),
  (VV, 'grapes', 'Alvarinho, Loureiro e Arinto', 'O Alvarinho é a estrela de Monção e Melgaço, a sub-região mais ao norte.',
   'O Alvarinho dá brancos de pêssego e flor de laranjeira, com mais corpo. O Loureiro é o mais floral, típico do vale do Lima. O Arinto (ou Pedernã) traz acidez.\n\nE "verde" é a paisagem, não a uva: as uvas são colhidas maduras, e a região também faz tintos e rosés.',
   'Alvarinho = Monção e Melgaço.\nLoureiro = floral, Lima.\nArinto = acidez.', 60),
  (DO, 'overview', 'Douro em um minuto', 'Em 1756, o Marquês de Pombal criou a primeira região vinícola demarcada e regulamentada do mundo: o Douro.',
   'Marcos de granito marcaram os limites das vinhas autorizadas a fazer o vinho de exportação. Em 2001, o Alto Douro Vinhateiro virou Patrimônio Mundial da UNESCO.\n\nA região se divide em Baixo Corgo, Cima Corgo e Douro Superior, cada vez mais quente e seca para leste.',
   '1756: primeira região demarcada.\nUNESCO em 2001.\nBaixo Corgo › Cima Corgo › Douro Superior.', 80),
  (DO, 'terroir', 'Xisto e socalcos', 'As vinhas do Douro crescem em encostas de xisto tão íngremes que precisaram de degraus.',
   'O xisto racha em lâminas, e a raiz desce pelas fendas atrás de água. O verão é muito quente e seco, e as serras a oeste seguram a chuva do Atlântico.\n\nOs socalcos, muros de pedra erguidos à mão ao longo de séculos, são a cara da paisagem. Em muitas encostas a colheita continua sendo manual.',
   'Xisto + encosta + calor.\nSocalcos feitos à mão.', 70),
  (DO, 'grapes', 'Porto: o vinho que parou no meio', 'O Vinho do Porto é fortificado: a fermentação é interrompida com aguardente vínica.',
   'O açúcar que sobra deixa o vinho doce; o álcool fica perto de 20%. Touriga Nacional, Touriga Franca e Tinta Roriz são as castas mais conhecidas.\n\nRuby guarda a fruta; Tawny envelhece em madeira e ganha caramelo e nozes; Vintage vem de um ano excepcional e envelhece na garrafa. O vinho descia o rio até Vila Nova de Gaia, em frente à cidade do Porto.',
   'Aguardente para a fermentação.\nRuby = fruta; Tawny = madeira; Vintage = garrafa.', 90),
  (CE, 'overview', 'Dão e Bairrada em um minuto', 'Vizinhas no centro-norte, mas opostas: o Dão é montanha e granito; a Bairrada, argila, calcário e mar.',
   'O Dão, cercado pelas serras da Estrela, do Caramulo e do Buçaco, é tido como berço da Touriga Nacional e faz tintos elegantes e brancos de Encruzado.\n\nA Bairrada é a terra da Baga, uva ácida e tânica, e de espumantes. O leitão assado com espumante é a dupla mais famosa da região.',
   'Dão = granito, serras, Touriga e Encruzado.\nBairrada = Baga, espumante e leitão.', 80),
  (CE, 'terroir', 'Termos do rótulo português', 'DOC (DOP) é a região demarcada; Vinho Regional (IGP), uma área maior com regras flexíveis.',
   '"Reserva" indica um vinho de qualidade acima do básico; "Garrafeira" exige envelhecimento ainda mais longo antes da venda.\n\n"Casta" é a palavra portuguesa para variedade de uva. Muitos vinhos são lotes de várias castas, uma tradição que vem das vinhas antigas plantadas misturadas.',
   'DOC > Regional > Vinho.\nGarrafeira = mais tempo de estágio.', 70),
  (AL, 'overview', 'Alentejo em um minuto', 'O Alentejo é a grande planície do sul de Portugal, de verões quentes e secos.',
   'Dá tintos maduros e macios (Aragonez, Trincadeira, Alicante Bouschet) e brancos de Antão Vaz com Arinto. É uma das regiões portuguesas mais conhecidas no Brasil.\n\nO montado de sobreiros é a origem da cortiça: Portugal é o maior produtor mundial, e a casca é retirada a cada nove anos sem derrubar a árvore.',
   'Calor = fruta madura.\nAragonez = Tinta Roriz = Tempranillo.\nSobreiro = cortiça.', 80),
  (AL, 'terroir', 'O vinho de talha', 'A talha é um grande pote de barro onde o vinho fermenta com as cascas, uma técnica do tempo dos romanos.',
   'O interior é revestido com pez, uma resina que veda o barro. As cascas descem e formam um filtro no fundo, e o vinho sai por uma torneira na base.\n\nHá talhas de branco, tinto e "petroleiro" (mistura). A DOC Alentejo reconhece o "Vinho de Talha" com regras próprias.',
   'Talha = ânfora alentejana.\nPez veda o barro.\nTradição de dois mil anos.', 70),
  (IL, 'overview', 'Madeira em um minuto', 'O Vinho da Madeira é fortificado e aquecido de propósito, imitando as viagens dos navios pelos trópicos.',
   'Na estufagem o vinho fica meses aquecido; no canteiro, anos nos sótãos quentes. Calor e oxigênio fazem dele um vinho quase indestrutível, que aguenta meses aberto.\n\nAs castas nobres vão do seco ao doce: Sercial, Verdelho, Boal e Malvasia. A Tinta Negra é a mais plantada.',
   'Sercial › Verdelho › Boal › Malvasia.\nEstufagem ou canteiro.', 80),
  (IL, 'terroir', 'Pico: vinhas de lava', 'Na ilha do Pico, nos Açores, as videiras crescem entre muros de basalto chamados currais.',
   'Os muros protegem as plantas do vento e do sal do mar e guardam o calor do dia. As raízes buscam água nas fendas da lava.\n\nA paisagem é Patrimônio Mundial da UNESCO desde 2004. Os brancos, de Verdelho e Arinto dos Açores, são secos e salinos.',
   'Currais de basalto.\nUNESCO em 2004.\nBrancos salinos.', 60),
]

def build():
    names = {}
    regions = []
    for slug, parent, level, name, summ, grapes in REGIONS:
        regions.append({'slug': slug, 'country': CTRY, 'parent': parent, 'level': level, 'name': name, 'summary': summ,
                        'altMin': None, 'altMax': None, 'grapes': grapes, 'map': MAP if parent is None else None})
        names[slug] = name
    grapes = []
    for slug, name, color, origin, summ, aromas, regs in GRAPES:
        grapes.append({'slug': slug, 'name': name, 'color': color, 'origin': origin, 'summary': summ, 'aromas': aromas, 'pairings': [], 'regions': regs})
        names[slug] = name
    concepts, pages = [], []
    for slug, name, d_, an, ef, mi in CONCEPTS:
        concepts.append({'slug': 'concept_' + slug, 'unit': UNIT_TC, 'name': name, 'def': d_, 'analogy': an, 'effect': ef, 'mistake': mi, 'related': []})
        pages.append({'id': 'entry_concept_' + slug, 'region': None, 'concept': 'concept_' + slug, 'unit': UNIT_TC, 'section': 'entry', 'title': name,
                      'key': d_, 'body': f'{an}\n\n{ef}', 'remember': f'Erro comum: {mi}', 'secs': 50})
        names['concept_' + slug] = name
    for n, (reg, sec, title, key, body, rem, secs) in enumerate(PAGES):
        pages.append({'id': f'pt_guide_{reg}_{sec}', 'region': reg, 'concept': None, 'unit': None, 'section': sec, 'title': title,
                      'key': key, 'body': body, 'remember': rem, 'secs': secs})
    VISA = {VV: 'Visto do Vinho Verde', DO: 'Visto do Douro', CE: 'Visto do Dão e Bairrada', AL: 'Visto do Alentejo', IL: 'Visto das Ilhas'}
    marks = [{'id': 'stamp_pt', 'kind': 'stamp', 'country': CTRY, 'region': None, 'name': 'Carimbo de Portugal', 'unit': None}]
    for u in REGION_UNITS:
        marks.append({'id': f"{u['code'].split('_')[0]}_visa_{u['region']}", 'kind': 'visa', 'country': CTRY, 'region': u['region'], 'name': VISA[u['region']], 'unit': u['code']})
    badges = [
        {'id': 'badge_country_pt_stamp', 'cat': 'country', 'rarity': 'rare', 'name': 'Carimbo Lusitano', 'desc': 'Ganhe o carimbo de Portugal no passaporte.',
         'rule': {'op': '>=', 'value': 1, 'filter': {'slug': 'stamp_pt'}, 'metric': 'passport_mark_earned'}, 'xp': 30, 'hidden': False, 'target': CTRY},
        {'id': 'badge_country_pt_explorer', 'cat': 'country', 'rarity': 'rare', 'name': 'Explorador de Portugal', 'desc': 'Complete todas as lições de Portugal.',
         'rule': {'op': '>=', 'scope': {'country': CTRY}, 'value': 100, 'metric': 'lesson_completion_pct'}, 'xp': 40, 'hidden': False, 'target': CTRY},
        {'id': 'badge_country_pt_master', 'cat': 'country', 'rarity': 'epic', 'name': 'Mestre de Portugal', 'desc': 'Domine 80% dos temas de Portugal (força ≥ 0,8).',
         'rule': {'op': '>=', 'scope': {'country': CTRY}, 'value': 80, 'metric': 'entities_mastered_pct', 'threshold': 0.8}, 'xp': 120, 'hidden': False, 'target': CTRY},
        {'id': 'badge_country_pt_complete', 'cat': 'country', 'rarity': 'epic', 'name': 'Portugal completo', 'desc': 'Ganhe os 5 vistos portugueses: Vinho Verde, Douro, Dão e Bairrada, Alentejo e Ilhas.',
         'rule': {'all': [{'op': '>=', 'value': 1, 'filter': {'region': r, 'country': CTRY}, 'metric': 'visas_earned'} for r in VISA]}, 'xp': 60, 'hidden': False, 'target': CTRY},
    ]
    for u in REGION_UNITS:
        r = u['region']; nm = names[r]; p = u['code'].split('_')[0]
        badges += [
            {'id': f'{p}_badge_region_explorer', 'cat': 'region', 'rarity': 'common', 'name': f'Explorador: {nm}', 'desc': f'Complete todas as lições de {nm}.',
             'rule': {'op': '>=', 'scope': {'region': r, 'include_descendants': True}, 'value': 100, 'metric': 'lesson_completion_pct'}, 'xp': 20, 'hidden': False, 'target': r},
            {'id': f'{p}_badge_region_master', 'cat': 'region', 'rarity': 'epic', 'name': f'Mestre: {nm}', 'desc': f'Domine 80% dos temas de {nm} (força ≥ 0,8).',
             'rule': {'op': '>=', 'scope': {'region': r, 'include_descendants': True}, 'value': 80, 'metric': 'entities_mastered_pct', 'threshold': 0.8}, 'xp': 100, 'hidden': False, 'target': r},
            {'id': f'{p}_badge_skill_perfect_unit', 'cat': 'skill', 'rarity': 'epic', 'name': f'Sem tropeço: {nm}', 'desc': f'Termine as 3 lições da unidade {nm} sem errar.',
             'rule': {'op': '>=', 'scope': {'unit': u['code']}, 'value': 3, 'metric': 'perfect_lessons'}, 'xp': 30, 'hidden': True, 'target': u['code']},
        ]
    country = {'slug': CTRY, 'name': 'Portugal',
               'summary': 'Pequeno no mapa e enorme em castas: Portugal tem mais de 250 uvas próprias, a primeira região demarcada do mundo (o Douro, em 1756) e três fortificados famosos, Porto, Madeira e Moscatel de Setúbal.',
               'map': MAP, 'challenge': {'lesson': 'pt_passport_challenge', 'passThreshold': 80},
               'spots': [{'name': n, 'slug': s, 'x': x, 'y': y} for s, (n, x, y) in SPOTS.items()], 'banner': BANNER,
               'article': 'de', 'flag': '🇵🇹', 'world': {'x': 44.5, 'y': 35.5}}
    return {'countries': [country], 'units': ALL_UNITS, 'regions': regions, 'grapes': grapes, 'concepts': concepts,
            'pages': pages, 'marks': marks, 'badges': badges, 'names': names}

if __name__ == '__main__':
    data = build()
    out = ROOT / 'src/data/paises/pt.json'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
    n_l = sum(len(u['lessons']) for u in data['units']); n_e = sum(len(l['exercises']) for u in data['units'] for l in u['lessons'])
    print(f"pt.json: {len(data['units'])} unidades, {n_l} lições, {n_e} exercícios, {len(data['pages'])} fichas, {len(data['grapes'])} uvas")

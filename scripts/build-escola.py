# Monta a "Escola do Vinho" (trilha básica sem país) em src/data/game.json.
# Uso único: python3 scripts/build-escola.py  (sai sem mudar nada se a escola já existir)
# - move as unidades de fundamentos ar_u01, ar_u02, ar_u08, ar_u09, ar_u10 para a trilha 'escola'
#   (ids de lições e exercícios preservados: o progresso de quem já jogou continua valendo)
# - exercícios muito "argentinos" saem da escola e formam a unidade ar_u11 (Argentina na taça),
#   que também recebe o Desafio do Passaporte
# - cria as unidades novas ev_u03 (vinhedo), ev_u04 (terroir), ev_u05 (colheita), ev_u09 (harmonização
#   e serviço) e a prova ev_diploma, com conceitos e fichas do Caderno
# - ganchos dos personagens: unit.host, lesson.host e lesson.lines {intro, outro}
import json, sys, pathlib

P = pathlib.Path(__file__).resolve().parent.parent / 'src/data/game.json'
G = json.loads(P.read_text())
if G.get('school'):
    sys.exit('escola já existe; nada a fazer')

# ---------------- construtores de exercício ----------------
def mc(id, prompt, opts, ok='a', exp='', refs=()):
    return {'id': id, 'type': 'multiple_choice', 'prompt': prompt, 'explanation': exp,
            'p': {'options': [{'id': k, 'text': t} for k, t in zip('abcd', opts)], 'shuffle': True, 'correct_option_ids': [ok]}, 'refs': list(refs)}
def tf(id, prompt, ans, exp='', refs=()):
    return {'id': id, 'type': 'true_false', 'prompt': 'Verdadeiro ou falso: ' + prompt, 'explanation': exp, 'p': {'answer': ans}, 'refs': list(refs)}
def mp(id, prompt, pairs, exp='', refs=()):
    return {'id': id, 'type': 'match_pairs', 'prompt': prompt, 'explanation': exp,
            'p': {'pairs': [{'left': {'text': l}, 'right': {'text': r}} for l, r in pairs]}, 'refs': list(refs)}
def fb(id, text, accept, bank, exp='', refs=()):
    return {'id': id, 'type': 'fill_blank', 'prompt': 'Complete a frase.', 'explanation': exp,
            'p': {'text': text, 'blanks': [{'accept': accept, 'word_bank': bank, 'case_sensitive': False}]}, 'refs': list(refs)}
def od(id, prompt, items, exp='', refs=()):
    its = [{'id': f'i{k}', 'text': t} for k, t in enumerate(items)]
    return {'id': id, 'type': 'ordering', 'prompt': prompt, 'explanation': exp,
            'p': {'items': its, 'correct_order': [i['id'] for i in its]}, 'refs': list(refs)}
def pc(id, prompt, subject, opts, ok='a', exp='', refs=()):
    o = []
    for k, t in zip('abc', opts):
        x = {'id': k, 'text': t[0] if isinstance(t, tuple) else t}
        if isinstance(t, tuple): x['entity_slug'] = t[1]
        o.append(x)
    return {'id': id, 'type': 'pairing_choice', 'prompt': prompt, 'explanation': exp,
            'p': {'options': o, 'subject_slug': subject, 'correct_option_ids': [ok]}, 'refs': list(refs)}
def aw(id, prompt, roots, targets, distract, exp='', refs=(), pick=3):
    return {'id': id, 'type': 'aroma_wheel', 'prompt': prompt, 'explanation': exp,
            'p': {'pick': pick, 'min_correct': 2, 'wheel_root_slugs': roots, 'target_aroma_slugs': targets, 'distractor_aroma_slugs': distract}, 'refs': list(refs)}
def lesson(id, title, objective, exercises, intro, outro, kind='core', xp=10, minutes=4, host=None):
    l = {'id': id, 'kind': kind, 'title': title, 'objective': objective, 'minutes': minutes, 'xp': xp, 'exercises': exercises,
         'lines': {'intro': intro, 'outro': outro}}
    if host: l['host'] = host
    return l

# mapa neutro da escola (mapa-múndi ilustrado, sem nomes pintados): pinos sobre o oceano
WORLD_PINS = [{'type': 'star', 'x': 52, 'y': 30}, {'type': 'wine', 'x': 40, 'y': 50}, {'type': 'lock', 'x': 60, 'y': 66}, {'type': 'lock', 'x': 48, 'y': 80}]
WORLD_BANNER = {'x': 25, 'y': 92, 'w': 50, 'h': 6, 'position': 'bottom'}
def unit(code, title, summary, host, lessons):
    return {'code': code, 'country': 'escola', 'region': None, 'title': title, 'summary': summary, 'map': 'world',
            'pins': WORLD_PINS, 'banner': WORLD_BANNER, 'host': host, 'lessons': lessons}

C = lambda *s: ['concept_' + x for x in s]

# =====================================================================
# Unidade 3 — A videira e o vinhedo
# =====================================================================
u03 = unit('ev_u03', 'A videira e o vinhedo',
    'O ano da videira, do inverno à colheita. Como se planta um vinhedo (muda enxertada, espaldeira, latada) e por que menos uva costuma dar mais sabor.',
    'uva', [
  lesson('ev_u03_l1', 'O ano da videira',
    'Você vai saber as fases da videira ao longo do ano e em que época cada uma acontece no Hemisfério Sul.', [
    od('ev_u03_l1_e1', 'Coloque em ordem o ano da videira, começando no inverno.',
       ['Dormência: sem folhas, a planta descansa', 'Brotação: as gemas soltam ramos e folhas', 'Floração: florzinhas que viram bagos', 'Pintor: as uvas mudam de cor e amolecem', 'Maturação e colheita'],
       'No Hemisfério Sul: dormência de junho a agosto, brotação em setembro e outubro, floração por volta de novembro, pintor no começo do ano e colheita de fevereiro a abril. A data exata muda com a uva e o lugar.', C('vine_cycle')),
    mc('ev_u03_l1_e2', 'O que é o "pintor" (em francês, véraison)?',
       ['O momento em que as uvas mudam de cor, amolecem e começam a acumular açúcar', 'Uma doença que mancha as folhas', 'O funcionário que pinta os barris', 'A poda feita no inverno'],
       exp='No pintor, a uva verde e dura vira roxa (nas tintas) ou translúcida (nas brancas). A partir daí o açúcar sobe e a acidez cai, até o dia da colheita.', refs=C('vine_cycle')),
    tf('ev_u03_l1_e3', 'no inverno a videira perde as folhas e "dorme".', True,
       'Verdadeiro. É a dormência: a planta guarda reservas no tronco e nas raízes. É também a época da poda.', C('vine_cycle')),
    mp('ev_u03_l1_e4', 'Associe cada fase ao que acontece na planta.', [
       ('Brotação', 'As gemas incham e soltam os primeiros ramos'), ('Floração', 'Flores minúsculas que, polinizadas, viram bagos'),
       ('Pintor', 'Os bagos mudam de cor e amolecem'), ('Maturação', 'O açúcar sobe e a acidez cai')],
       'Cada fase depende do clima: frio demais na brotação ou chuva na floração derrubam a safra.', C('vine_cycle')),
    fb('ev_u03_l1_e5', 'Durante a maturação, o açúcar da uva sobe e a ___ cai.', ['acidez'], ['acidez', 'cor', 'casca', 'água'],
       'É a gangorra da uva: o açúcar vira álcool no vinho e a acidez dá o frescor. Colher é escolher o ponto dessa gangorra.', C('vine_cycle', 'acidity')),
    mc('ev_u03_l1_e6', 'Por que uma geada forte logo depois da brotação é tão temida?',
       ['Ela queima os brotos novos e pode levar boa parte da safra', 'Deixa as uvas mais doces', 'Não faz diferença nenhuma', 'Deixa o vinho mais alcoólico'],
       exp='Os brotos recém-nascidos são frágeis. Por isso há vinhedos com hélices, aspersores e até fogueiras nas noites de geada.', refs=C('vine_cycle')),
  ], 'Oi! Eu sou a Uva e esta é a minha biografia: um ano inteiro de vida até virar vinho. Bora?', 'Agora você sabe meu ano inteiro. Quase um biógrafo oficial!'),
  lesson('ev_u03_l2', 'Plantar um vinhedo',
    'Você vai entender por que quase toda videira do mundo é enxertada e como as plantas são conduzidas no vinhedo.', [
    mc('ev_u03_l2_e1', 'Por que a maioria das videiras de vinho é plantada sobre uma raiz de videira americana (o porta-enxerto)?',
       ['A raiz americana resiste à filoxera, inseto que arrasou os vinhedos europeus no século XIX', 'Porque deixa a uva mais doce', 'Porque faz a planta crescer no inverno', 'Porque é exigência do rótulo'],
       exp='A filoxera ataca as raízes da videira europeia (Vitis vinifera). A solução, desde o fim do século XIX, foi enxertar a vinífera sobre raízes americanas resistentes. Lugares sem filoxera, como partes do Chile, ainda plantam em pé-franco.', refs=C('grafting', 'phylloxera')),
    tf('ev_u03_l2_e2', 'a variedade da uva (Cabernet, Chardonnay...) é decidida pela parte de cima da planta enxertada, não pela raiz.', True,
       'Verdadeiro. A copa (o enxerto) define a uva. O porta-enxerto cuida da raiz: resistência a pragas, vigor e adaptação ao solo.', C('grafting')),
    mp('ev_u03_l2_e3', 'Associe cada jeito de conduzir a videira à sua aparência.', [
       ('Espaldeira', 'Fileiras com os ramos presos em arames na vertical, como uma cerca'),
       ('Latada (pérgola)', 'Um teto de folhas no alto, com os cachos pendurados por baixo'),
       ('Vaso', 'Planta solta, sem arame, como um arbusto baixo')],
       'A espaldeira facilita o sol nos cachos e a mecanização; a latada, comum na Serra Gaúcha, protege do sol e produz mais; o vaso é antigo e resiste bem à seca.', C('training_systems')),
    fb('ev_u03_l2_e4', 'A parte de baixo da muda enxertada, que forma a raiz, chama-se ___.', ['porta-enxerto', 'porta enxerto', 'portaenxerto'], ['porta-enxerto', 'cacho', 'gema', 'sarmento'],
       'Porta-enxerto: o "pé" que porta (carrega) o enxerto. Há dezenas de tipos, escolhidos conforme o solo e as pragas do lugar.', C('grafting')),
    mc('ev_u03_l2_e5', 'Antes de plantar, qual é a escolha mais importante do viticultor?',
       ['A uva certa para o clima e o solo daquele lugar', 'A cor do rótulo', 'O formato da garrafa', 'O nome do vinho'],
       exp='Uva de clima frio num lugar quente amadurece rápido demais e perde frescor; o contrário nunca amadurece. A videira vive décadas: errar custa caro.', refs=C('grape_variety', 'terroir')),
    tf('ev_u03_l2_e6', 'uma videira recém-plantada já dá uvas boas para vinho no primeiro ano.', False,
       'Falso. Em geral leva uns três anos até a primeira colheita aproveitável. Vinhas velhas produzem menos, e muitos produtores dizem que dão uvas mais concentradas.', C('grafting')),
  ], 'Hoje a gente vai plantar um vinhedo. Calma, não precisa de enxada!', 'Vinhedo plantado! Daqui a uns três anos eu te chamo pra colheita.'),
  lesson('ev_u03_l3', 'Cuidar da vinha',
    'Você vai saber por que se poda a videira e por que, no vinho, menos uva costuma dar mais sabor.', [
    mc('ev_u03_l3_e1', 'Para que serve a poda de inverno?',
       ['Escolher quantas gemas ficam e, assim, quantos cachos a planta vai ter', 'Deixar a planta bonita', 'Matar insetos', 'Adiantar a colheita para o inverno'],
       exp='Cada gema deixada na poda vira um ramo com cachos. Poda curta = menos cachos e mais concentração; poda longa = mais volume.', refs=C('pruning_yield')),
    tf('ev_u03_l3_e2', 'quanto mais uva uma videira produz, mais concentrado fica o vinho.', False,
       'Falso. A planta divide açúcar e sabor entre todos os cachos. Carga alta costuma dar uvas diluídas; rendimento baixo concentra.', C('pruning_yield', 'vine_stress')),
    mc('ev_u03_l3_e3', 'Por que alguns produtores cortam cachos ainda verdes (o desbaste)?',
       ['Para a planta concentrar energia nos cachos que ficam', 'Para vender uva verde', 'Para a planta descansar o ano todo', 'Para proteger os cachos do sol'],
       exp='O desbaste, ou "colheita verde", sacrifica quantidade por qualidade. É comum em vinhos de topo.', refs=C('pruning_yield')),
    mp('ev_u03_l3_e4', 'Associe cada trabalho no vinhedo ao seu objetivo.', [
       ('Poda', 'Corte dos ramos no inverno'), ('Desfolha', 'Tirar folhas em volta dos cachos para entrar sol e ar'),
       ('Desbaste', 'Cortar cachos para concentrar a produção'), ('Tratamento', 'Proteger a planta de fungos como o míldio')],
       'O vinho começa no vinhedo: cada um desses trabalhos muda a uva que chega à adega.', C('pruning_yield', 'human_hand')),
    fb('ev_u03_l3_e5', 'Tirar folhas em volta dos cachos deixa entrar sol e ___, o que ajuda a evitar fungos.', ['ar', 'vento'], ['ar', 'chuva', 'sombra', 'geada'],
       'Com ar circulando, os cachos secam rápido depois da chuva e os fungos têm menos chance.', C('pruning_yield', 'rain_and_humidity')),
    mc('ev_u03_l3_e6', 'Em regiões úmidas, qual é o grande inimigo do viticultor?',
       ['Fungos, como o míldio e a podridão dos cachos', 'Excesso de sol', 'Falta de chuva', 'Frio no verão'],
       exp='Umidade e calor juntos são o paraíso dos fungos. Por isso vinhedos de regiões chuvosas exigem tratamentos e boa ventilação.', refs=C('rain_and_humidity')),
  ], 'Tesoura na mão! Hoje é dia de cuidar de mim. Com carinho, tá?', 'Podado, desfolhado e feliz. Obrigada pelo trato!'),
])

# =====================================================================
# Unidade 4 — Terroir: o que o lugar precisa ter
# =====================================================================
u04 = unit('ev_u04', 'Terroir: o que o lugar precisa ter',
    'Sol e calor na medida, solo que drena, noites frias, altitude e a mão de quem cuida. Por que a mesma uva muda de gosto de um lugar para outro.',
    'garrafa', [
  lesson('ev_u04_l1', 'Sol, calor e a faixa do vinho',
    'Você vai saber em que faixa do planeta a videira se dá bem e como o calor muda o vinho.', [
    mc('ev_u04_l1_e1', 'Entre quais latitudes fica a maior parte dos vinhedos do mundo?',
       ['Entre 30° e 50°, nos dois hemisférios', 'Na linha do Equador', 'Perto dos polos', 'Em qualquer latitude, tanto faz'],
       exp='Nessa faixa temperada há inverno para a videira descansar e verão para a uva amadurecer. Há exceções, como o vinho tropical do Vale do São Francisco, a 9° de latitude, com irrigação e duas safras por ano.', refs=C('wine_belt', 'climate')),
    tf('ev_u04_l1_e2', 'na maioria das regiões de vinho, o inverno frio é quando a videira descansa.', True,
       'Verdadeiro. Sem inverno, a planta não para. No trópico, o produtor imita o descanso com poda e corte de água.', C('wine_belt', 'vine_cycle')),
    mp('ev_u04_l1_e3', 'Associe o clima ao estilo de vinho que ele tende a dar.', [
       ('Clima quente', 'Uva madura: mais açúcar, mais álcool, fruta madura'), ('Clima frio', 'Uva mais ácida: vinho leve e fresco'),
       ('Chuva na colheita', 'Uva diluída e risco de podridão')],
       'Calor acelera a maturação; frio a segura. Por isso o mesmo Chardonnay pode ser cremoso e tropical ou cítrico e afiado.', C('sun_and_heat', 'climate')),
    mc('ev_u04_l1_e4', 'Um vinho com fruta bem madura, 14,5% de álcool e pouca acidez provavelmente veio de...',
       ['Um lugar quente e ensolarado', 'Um lugar frio e nublado', 'Um vinhedo sem sol', 'Tanto faz: só o barril decide isso'],
       exp='Mais sol e calor = mais açúcar na uva = mais álcool no vinho. A acidez, ao contrário, cai com o calor.', refs=C('sun_and_heat', 'sugar_and_alcohol')),
    fb('ev_u04_l1_e5', 'Clima é o padrão de muitos anos; o que acontece num dia qualquer é o ___.', ['tempo'], ['tempo', 'terroir', 'solo', 'clima'],
       'Clima é a média de décadas; tempo é o dia a dia. Uma região de clima seco pode ter um dia de tempo chuvoso.', C('climate')),
    tf('ev_u04_l1_e6', 'em lugares frios, uvas brancas e tintas de casca fina, como a Pinot Noir, costumam se dar bem.', True,
       'Verdadeiro. Elas amadurecem cedo e guardam acidez. Uvas de ciclo longo, como a Cabernet Sauvignon, precisam de mais calor.', C('climate', 'grape_variety')),
  ], 'Pega o protetor solar! A gente vai dar uma volta pela faixa do vinho no mapa-múndi.', 'Volta ao mundo concluída. Nem precisou de passaporte… ainda!'),
  lesson('ev_u04_l2', 'Solo que drena',
    'Você vai saber o que um solo precisa ter para dar bom vinho e por que terra fértil demais atrapalha.', [
    mc('ev_u04_l2_e1', 'O que um bom solo de vinhedo mais precisa ter?',
       ['Boa drenagem: a água escoa e não encharca a raiz', 'Muito adubo', 'Ser preto e muito fértil', 'Ficar alagado'],
       exp='Raiz encharcada apodrece e a planta fica preguiçosa. Solo que drena obriga a raiz a ir fundo atrás de água.', refs=C('drainage', 'soil')),
    tf('ev_u04_l2_e2', 'solo muito fértil costuma ser o melhor para vinhos de qualidade.', False,
       'Falso. Com fartura, a videira faz folha demais e uva diluída. Solos pobres dão menos uva, e mais concentrada.', C('soil', 'vine_stress')),
    mp('ev_u04_l2_e3', 'Associe cada tipo de solo à sua característica.', [
       ('Cascalho e pedras', 'Drena rápido e guarda o calor do dia'), ('Argila', 'Segura água; costuma dar vinhos mais encorpados'),
       ('Areia', 'Drena muito, é pobre e a filoxera não gosta dela'), ('Calcário', 'Solo claro e famoso em Champagne e na Borgonha')],
       'Nenhum solo é "o melhor": cada um combina com certas uvas e climas.', C('soil_types', 'drainage')),
    mc('ev_u04_l2_e4', 'Por que se diz que a videira "precisa sofrer um pouco"?',
       ['Com pouca água e nutriente, ela gasta menos em folhas e põe energia em uvas pequenas e concentradas', 'Para morrer cedo e dar lugar a outra', 'Porque sofrimento vira álcool', 'É só um ditado sem sentido'],
       exp='Um estresse moderado, sem exagero, faz a planta priorizar a semente (a uva). Estresse demais trava a maturação.', refs=C('vine_stress')),
    fb('ev_u04_l2_e5', 'Quando a água da chuva escoa bem pelo solo, dizemos que ele tem boa ___.', ['drenagem'], ['drenagem', 'acidez', 'fermentação', 'safra'],
       'Drenagem é a "pia" do solo. Pedras e areia drenam rápido; argila, devagar.', C('drainage')),
    tf('ev_u04_l2_e6', 'dá para sentir o gosto da pedra do solo no vinho porque a raiz suga os minerais e os leva para a uva.', False,
       'Falso. Os minerais chegam ao vinho em quantidades ínfimas, longe do que a língua percebe. A tal "mineralidade" é uma impressão de prova, ligada mais à acidez e a certos aromas.', C('minerality_myth', 'soil')),
  ], 'Hoje a gente põe a mão na terra. Literalmente. Lava a mão depois, hein?', 'Mão suja de terra e cabeça cheia de solo. Lição limpinha!'),
  lesson('ev_u04_l3', 'Frio da noite, altitude e mão humana',
    'Você vai entender amplitude térmica, por que a altitude refresca o vinho e o que mais forma o terroir.', [
    mc('ev_u04_l3_e1', 'O que é amplitude térmica?',
       ['A diferença entre a temperatura do dia e a da noite', 'A diferença entre verão e inverno', 'A altitude do vinhedo', 'O tamanho do vinhedo'],
       exp='Dia quente amadurece a uva; noite fria segura a acidez e os aromas. Desertos de altitude têm amplitudes enormes.', refs=C('diurnal_range')),
    tf('ev_u04_l3_e2', 'noites frias depois de dias quentes ajudam a uva a guardar acidez e aroma.', True,
       'Verdadeiro. À noite a planta "respira" menos e gasta menos ácido. O vinho sai maduro e fresco ao mesmo tempo.', C('diurnal_range')),
    mc('ev_u04_l3_e3', 'Subindo uma montanha, o ar esfria em média quanto a cada 1.000 metros?',
       ['Cerca de 6 °C', 'Cerca de 1 °C', 'Cerca de 20 °C', 'Não muda nada'],
       exp='Em média, uns 6,5 °C a cada 1.000 m. É por isso que dá para fazer vinho fresco perto do trópico: basta subir.', refs=C('altitude', 'lapse_rate')),
    mp('ev_u04_l3_e4', 'Associe cada peça do terroir ao que ela decide.', [
       ('Solo', 'Como a água chega (ou não) até a raiz'), ('Clima', 'Quanto sol, calor e chuva o ano tem'),
       ('Relevo e altitude', 'Frescor e quanto sol a encosta recebe'), ('Mão humana', 'Que uva plantar, como podar e quando colher')],
       'Terroir é o pacote inteiro. Nenhuma peça sozinha explica o vinho.', C('terroir', 'human_hand')),
    fb('ev_u04_l3_e5', 'A soma de solo, clima, relevo e mão humana tem um nome francês: ___.', ['terroir'], ['terroir', 'safra', 'assemblage', 'sommelier'],
       'Terroir (diz-se "terruá") é a identidade do lugar que o vinho carrega.', C('terroir')),
    mc('ev_u04_l3_e6', 'Em regiões frias, as encostas viradas para o sol têm vantagem porque...',
       ['Recebem mais luz e calor e ajudam a uva a amadurecer', 'Deixam o vinho gelado', 'Ali nunca chove', 'Afastam os pássaros'],
       exp='No Hemisfério Sul, a encosta boa olha para o norte; no Norte, para o sul. Num lugar quente, a lógica se inverte: busca-se sombra.', refs=C('terroir', 'sun_and_heat')),
  ], 'Agasalho, por favor! Vamos subir a montanha e passar a noite no vinhedo.', 'Terroir decifrado. Agora você fala francês de vinho!'),
])

# =====================================================================
# Unidade 5 — A colheita
# =====================================================================
u05 = unit('ev_u05', 'A colheita',
    'Quando colher (açúcar × acidez), na mão ou na máquina, de dia ou de noite, e por que a safra, o ano da colheita, muda o vinho.',
    'uva', [
  lesson('ev_u05_l1', 'Quando colher',
    'Você vai saber como o produtor escolhe o dia da colheita e o que muda se ele colher cedo ou tarde.', [
    mc('ev_u05_l1_e1', 'Como o produtor decide o dia da colheita?',
       ['Mede o açúcar e a acidez e prova as uvas, as cascas e as sementes', 'Colhe sempre no mesmo dia do calendário', 'Espera as folhas caírem', 'Faz um sorteio'],
       exp='Números e paladar juntos: o refratômetro mede o açúcar, o laboratório mede a acidez e a boca avalia o sabor e o tanino.', refs=C('ripeness', 'harvest')),
    tf('ev_u05_l1_e2', 'colher cedo demais dá um vinho mais ácido e com aromas verdes.', True,
       'Verdadeiro. Uva verde tem pouco açúcar, acidez alta e aromas de vegetal. Colher tarde demais dá o contrário: vinho pesado e sem frescor.', C('ripeness')),
    mp('ev_u05_l1_e3', 'Associe o momento da colheita ao resultado.', [
       ('Colheita precoce', 'Mais acidez e menos açúcar: ótimo para espumante'), ('No ponto', 'Equilíbrio entre açúcar, acidez e aromas'),
       ('Colheita tardia', 'Uva mais doce e concentrada: vinhos de sobremesa')],
       'Não existe um ponto único: depende do vinho que se quer fazer.', C('ripeness', 'late_harvest')),
    fb('ev_u05_l1_e4', 'O aparelhinho que mede o açúcar da uva no próprio vinhedo é o ___.', ['refratômetro', 'refratometro'], ['refratômetro', 'termômetro', 'barômetro', 'saca-rolhas'],
       'Uma gota de suco no refratômetro e pronto: ele mostra o açúcar em graus Brix (ou Babo).', C('ripeness')),
    mc('ev_u05_l1_e5', 'Por que as uvas para espumante costumam ser colhidas antes das outras?',
       ['O vinho-base precisa de acidez alta e álcool moderado', 'Porque bolha só nasce de uva verde', 'Porque são sempre brancas', 'Porque espumante não fermenta'],
       exp='O espumante fermenta duas vezes e ganha álcool na segunda. Começar com uva fresca garante a acidez que faz a bolha parecer viva.', refs=C('ripeness')),
    tf('ev_u05_l1_e6', 'semente marrom e crocante é um sinal de que o tanino da uva amadureceu.', True,
       'Verdadeiro. Semente verde dá tanino amargo e áspero. Muitos produtores mastigam sementes no vinhedo antes de decidir.', C('ripeness', 'tannin')),
  ], 'Tô quase no ponto! Me prova e me diz: já dá pra colher?', 'Ponto certinho! Pode me levar pra adega.'),
  lesson('ev_u05_l2', 'Na mão ou na máquina',
    'Você vai conhecer as duas formas de colher, por que há colheita de madrugada e o caminho da uva até a adega.', [
    mc('ev_u05_l2_e1', 'Qual é a principal vantagem da colheita manual?',
       ['Escolher cacho a cacho, deixar os ruins no pé e manter as uvas inteiras', 'É mais rápida', 'É mais barata', 'Funciona melhor à noite'],
       exp='A mão humana escolhe e é delicada. Em encostas íngremes, é a única opção.', refs=C('hand_vs_machine')),
    tf('ev_u05_l2_e2', 'as colheitadeiras mecânicas sacodem a planta e os bagos caem soltos, sem o cacho.', True,
       'Verdadeiro. A máquina vibra a fileira e recolhe os bagos. É rápida e barata, mas não escolhe nem funciona em encosta íngreme.', C('hand_vs_machine')),
    mc('ev_u05_l2_e3', 'Por que algumas vinícolas colhem de madrugada?',
       ['A uva chega fresca, preserva aromas e não começa a fermentar antes da hora', 'Para ninguém ver', 'Porque a uva só amadurece à noite', 'Por exigência da lei'],
       exp='Uva quente oxida e pode fermentar no caminho. Em regiões quentes, colher no frescor da noite (às vezes com lanternas na cabeça) protege a fruta.', refs=C('hand_vs_machine', 'harvest')),
    mp('ev_u05_l2_e4', 'Associe cada detalhe da colheita ao seu porquê.', [
       ('Colheita manual', 'Seleção cacho a cacho, ideal para encostas e espumantes'), ('Colheita mecânica', 'Rápida e barata em terreno plano'),
       ('Caixas pequenas', 'Os cachos não se esmagam no caminho'), ('Mesa de seleção', 'Tira folhas, bagos ruins e insetos')],
       'Quanto mais inteira e limpa a uva chega, menos o enólogo precisa corrigir depois.', C('hand_vs_machine')),
    fb('ev_u05_l2_e5', 'No espumante de método tradicional, o cacho vai inteiro para a prensa; por isso a colheita costuma ser ___.', ['manual'], ['manual', 'mecânica', 'tardia', 'noturna'],
       'Cacho inteiro e intacto dá um suco limpo, sem tirar cor nem amargor da casca. Em Champagne, a colheita manual é obrigatória.', C('hand_vs_machine')),
    od('ev_u05_l2_e6', 'Coloque em ordem o caminho da uva colhida à mão.',
       ['Cortar o cacho com tesoura', 'Colocar em caixas pequenas', 'Passar pela mesa de seleção', 'Entrar no tanque ou na prensa'],
       'Do pé à adega, quanto mais rápido e mais fresco, melhor.', C('harvest', 'hand_vs_machine')),
  ], 'Tesoura, caixinha e chapéu! Hoje tem colheita e você tá escalado.', 'Colheita feita! Cansou? Eu fiquei moída… ou melhor, prensada!'),
  lesson('ev_u05_l3', 'Safra: por que o ano importa',
    'Você vai saber o que é a safra no rótulo, por que ela muda o vinho e como nascem os vinhos de colheita tardia.', [
    mc('ev_u05_l3_e1', 'O que significa a safra (por exemplo, 2022) no rótulo?',
       ['O ano em que as uvas foram colhidas', 'O ano em que o vinho foi engarrafado', 'O ano de fundação da vinícola', 'A data de validade'],
       exp='Safra é o "ano de nascimento" do vinho. Um tinto pode ser colhido em 2022 e engarrafado só em 2024.', refs=C('vintage')),
    tf('ev_u05_l3_e2', 'um ano com muita chuva na colheita pode deixar o vinho mais diluído.', True,
       'Verdadeiro. A uva absorve água, o açúcar se dilui e os fungos aparecem. Por isso há safras lembradas como ótimas e outras como difíceis.', C('vintage', 'rain_and_humidity')),
    mc('ev_u05_l3_e3', 'Por que o mesmo vinho, do mesmo produtor, muda de um ano para o outro?',
       ['Porque o clima de cada ano (sol, chuva, frio) muda a uva', 'Porque a receita muda sempre', 'Porque as videiras são trocadas todo ano', 'Ele nunca muda'],
       exp='Mesmo vinhedo, mesmo produtor, anos diferentes: o tempo do ano deixa sua marca. É a graça de comparar safras.', refs=C('vintage', 'climate')),
    mp('ev_u05_l3_e4', 'Associe cada termo ao seu significado.', [
       ('Colheita tardia', 'Uva deixada no pé por mais tempo para concentrar açúcar'), ('Podridão nobre', 'Fungo (Botrytis) que desidrata a uva e dá vinhos doces famosos, como o Sauternes'),
       ('Vinho do gelo', 'Uva colhida congelada no inverno'), ('Safra', 'O ano da colheita')],
       'Os grandes vinhos doces nascem de uvas concentradas: pelo tempo no pé, pelo fungo do bem ou pelo gelo.', C('late_harvest', 'vintage')),
    fb('ev_u05_l3_e5', 'No Hemisfério Norte, a colheita acontece em geral entre agosto e ___.', ['outubro'], ['outubro', 'fevereiro', 'abril', 'junho'],
       'As estações são invertidas: enquanto a Europa colhe no outono deles (agosto a outubro), a América do Sul colhe de fevereiro a abril.', C('harvest', 'vintage')),
    tf('ev_u05_l3_e6', 'muitos espumantes não têm safra no rótulo porque misturam vinhos de anos diferentes para manter o estilo.', True,
       'Verdadeiro. São os "sem safra" (NV, non vintage). A mistura de anos garante que o vinho tenha o mesmo jeito sempre.', C('vintage')),
  ], 'Cada ano eu nasço diferente. Quer saber por quê? Vem comigo!', 'Safra 100%! Essa vai pro rótulo com orgulho.'),
])

# =====================================================================
# Unidade 8 (nova lição) — Aromas: da uva, da adega e do tempo
# =====================================================================
ev_u08_l3 = lesson('ev_u08_l3', 'Da uva, da adega e do tempo',
    'Você vai separar os aromas que vêm da uva, da fermentação e do barril e do tempo de guarda, e reconhecer um defeito clássico.', [
    mp('ev_u08_l3_e1', 'Associe cada família de aromas à sua origem.', [
       ('Primários', 'Vêm da uva: frutas, flores, ervas'), ('Secundários', 'Vêm da fermentação e do barril: pão, manteiga, baunilha'),
       ('Terciários', 'Vêm do tempo de guarda: couro, cogumelo, frutas secas')],
       'Pense numa linha do tempo: uva (primários), adega (secundários) e anos de garrafa (terciários).', C('aroma_families', 'primary_aromas')),
    aw('ev_u08_l3_e2', 'Na roda, escolha 3 aromas que um barril de carvalho costuma dar ao vinho.',
       ['aroma_sweet_roast', 'aroma_fruit', 'aroma_herbal'], ['aroma_vanilla', 'aroma_coconut', 'aroma_smoke', 'aroma_coffee'], ['aroma_strawberry', 'aroma_citrus', 'aroma_grass'],
       'Baunilha e coco (mais típico do carvalho americano), tosta, fumaça e café vêm da madeira queimada por dentro. Morango, cítricos e grama são da uva.', C('aroma_families', 'oak_barrel')),
    tf('ev_u08_l3_e3', 'o aroma de manteiga em alguns Chardonnays costuma vir da fermentação malolática.', True,
       'Verdadeiro. Na malolática, bactérias transformam o ácido málico (de maçã verde) em lático e produzem diacetil, o mesmo aroma da manteiga.', C('aroma_families', 'malolactic')),
    mc('ev_u08_l3_e4', 'Couro, terra molhada e frutas secas num tinto indicam...',
       ['Um vinho que envelheceu e ganhou aromas terciários', 'Que o vinho estragou, sempre', 'Uva colhida verde', 'Um vinho engarrafado na semana passada'],
       exp='Com os anos, a fruta fresca vira fruta seca e surgem notas de couro, cogumelo e terra. É a evolução, não defeito.', refs=C('aroma_families', 'bottle_aging')),
    aw('ev_u08_l3_e5', 'Um Sauvignon Blanc jovem: escolha 3 aromas típicos.',
       ['aroma_fruit', 'aroma_herbal', 'aroma_sweet_roast', 'aroma_earthy_aged'], ['aroma_grass', 'aroma_citrus', 'aroma_passion_fruit', 'aroma_green_apple'], ['aroma_chocolate', 'aroma_leather', 'aroma_vanilla'],
       'Grama cortada, cítricos, maracujá e maçã verde: o Sauvignon Blanc é uma uva aromática de clima fresco. Chocolate, couro e baunilha vêm de barril e de tempo.', C('primary_aromas', 'aroma_wheel')),
    tf('ev_u08_l3_e6', 'cheiro de mofo ou papelão molhado é um defeito do vinho, não um aroma da uva.', True,
       'Verdadeiro. É o "bouchonné", causado por uma substância (TCA) que às vezes contamina a rolha. Num restaurante, pode pedir outra garrafa.', C('aroma_families', 'cork_vs_screwcap')),
  ], 'Nariz pronto? Hoje a gente separa o que é da uva, o que é da adega e o que é do tempo.', 'Que nariz! Já pode trabalhar de detetive de aromas.', host='taca')

# Reposições para exercícios que foram para a Argentina (ficam nas lições da escola)
repl = {
  'ar_u01_l2': [mc('ev_r_u01_l2', 'Como se faz a maioria dos vinhos rosés?',
       ['Com uva tinta que fica pouco tempo em contato com as cascas', 'Misturando sempre vinho branco com tinto', 'Com uma uva cor-de-rosa especial', 'Com corante natural'],
       exp='A cor está na casca. Um contato curto, de horas, dá o tom rosado. Misturar branco com tinto só é permitido em poucos casos, como no Champagne rosé.', refs=C('wine_colors', 'maceration'))],
  'ar_u01_l3': [mc('ev_r_u01_l3a', 'No rótulo, "Reserva" e "Gran Reserva" geralmente indicam...',
       ['Mais tempo de envelhecimento antes de chegar à loja (as regras mudam de país para país)', 'Que o vinho é doce', 'Que o vinho é sem álcool', 'A cor do vinho'],
       exp='São termos ligados ao tempo de guarda. Em alguns países a lei define os prazos; em outros, o termo é livre. Leia sempre com o país em mente.', refs=C('wine_label')),
     tf('ev_r_u01_l3b', 'o teor alcoólico (por exemplo, 13%) é informação obrigatória no rótulo.', True,
       'Verdadeiro. Junto com o volume e o produtor ou importador, é das poucas informações que todo rótulo precisa ter.', C('wine_label')),
     mc('ev_r_u01_l3c', 'O que é um vinho "varietal"?',
       ['Um vinho que leva o nome de uma uva e é feito principalmente com ela', 'Um vinho que mistura dez uvas', 'Um vinho feito com várias safras', 'Um vinho de mesa barato, sempre'],
       exp='Varietal destaca uma uva no rótulo (Merlot, Chardonnay...). O contrário é o corte, ou assemblage, que mistura uvas. A porcentagem mínima da uva citada muda conforme o país.', refs=C('wine_label', 'grape_variety'))],
  'ar_u02_l1': [tf('ev_r_u02_l1', 'quase todo vinho do mundo vem de uma única espécie de videira, a Vitis vinifera.', True,
       'Verdadeiro. Cabernet, Chardonnay, Merlot e milhares de outras são variedades da mesma espécie, assim como raças de cachorro são todas cães.', C('vitis_vinifera', 'grape_variety'))],
  'ar_u02_l2': [mc('ev_r_u02_l2a', 'Por que um vinho branco faz a boca salivar?',
       ['Por causa da acidez, que vem da polpa da uva', 'Por causa do tanino da casca', 'Por causa do álcool', 'Por causa da cor'],
       exp='A acidez faz a boca encher de saliva, como um limão. O tanino faz o contrário: seca a boca.', refs=C('acidity', 'skin_vs_pulp')),
     tf('ev_r_u02_l2b', 'uvas de casca grossa, como a Cabernet Sauvignon, tendem a dar vinhos com mais tanino do que uvas de casca fina, como a Pinot Noir.', True,
       'Verdadeiro. O tanino mora na casca e nas sementes. Mais casca, mais tanino, mais cor.', C('tannin', 'skin_vs_pulp'))],
  'ar_u08_l3': [tf('ev_r_u08_l3a', 'dá para fazer vinho branco com uva tinta.', True,
       'Verdadeiro. A polpa da maioria das uvas tintas é clara. Prensando rápido, sem deixar o suco com a casca, sai um branco, como os "blanc de noirs" de Champagne feitos com Pinot Noir.', C('red_vs_white_vinification', 'skin_vs_pulp')),
     mc('ev_r_u08_l3b', 'Por que o vinho branco costuma fermentar mais frio que o tinto?',
       ['Para preservar os aromas delicados de fruta e flor', 'Para tirar mais cor da casca', 'Para ganhar mais tanino', 'Porque o branco não tem levedura'],
       exp='Brancos fermentam em geral entre uns 12 e 18 °C para guardar o frescor; tintos, mais quentes, para extrair cor e tanino da casca.', refs=C('red_vs_white_vinification'))],
  'ar9_lesson_inox_oak': [mc('ev_r_u09a', 'Um branco jovem, fresco e com muito aroma de fruta: onde ele provavelmente descansou?',
       ['Num tanque de inox', 'Dois anos em barril novo', 'Dez anos numa ânfora enterrada', 'Numa garrafa aberta'],
       exp='O inox é neutro e fechado: não dá sabor nem deixa entrar ar. Perfeito para guardar fruta e frescor.', refs=C('stainless_steel'))],
  'ar9_lesson_oak_choices': [mc('ev_r_u09b', 'Barril novo ou barril usado de terceiro uso: qual dá mais sabor de madeira?',
       ['O barril novo', 'O barril usado', 'Dão exatamente o mesmo', 'Nenhum dos dois dá sabor'],
       exp='A cada uso, a madeira entrega menos baunilha e tosta. Barris usados servem quando se quer só o oxigênio lento, sem gosto de madeira.', refs=C('new_vs_used_oak', 'oak_barrel'))],
  'ar9_lesson_concrete_clay_bottle': [tf('ev_r_u09c', 'o ovo de concreto deixa o vinho com gosto de cimento.', False,
       'Falso. O concreto é neutro no sabor. Ele respira um pouco, como a madeira, mas sem dar aroma, e o formato de ovo faz o vinho circular sozinho.', C('concrete_vessel'))],
  'ar10_lesson_structure': [od('ev_r_u10a', 'Do mais leve ao mais encorpado: coloque em ordem.',
       ['Branco leve e fresco', 'Rosé', 'Tinto leve, como um Pinot Noir', 'Tinto encorpado, como um Cabernet Sauvignon'],
       'Corpo é o "peso" do vinho na boca, como leite desnatado × integral. Álcool, extrato e tanino somam peso.', C('body')),
     mc('ev_r_u10b', 'Um vinho é "equilibrado" quando...',
       ['Nenhuma sensação (acidez, álcool, tanino, doçura) se destaca demais', 'Tem muito álcool', 'É bem ácido', 'É bem doce'],
       exp='Equilíbrio é harmonia: o álcool não queima, a acidez não agride, o tanino não amarra. Uma coisa compensa a outra.', refs=C('balance'))],
  'ar10_lesson_pairing_temp': [mc('ev_r_u10c', 'Para um prato bem apimentado, qual vinho tende a ir melhor?',
       ['Um branco aromático e fresco, com pouco álcool (ou um toque de doçura)', 'Um tinto tânico com 15% de álcool', 'Um tinto de guarda bem amadeirado', 'Qualquer um: pimenta não muda nada'],
       exp='Álcool e tanino aumentam o ardor da pimenta. Frescor e um leve dulçor acalmam a boca.', refs=C('pairing_basics'))],
}

# =====================================================================
# Unidade 9 — Harmonização e serviço
# =====================================================================
ev_u09_l1 = lesson('ev_u09_l1', 'Regras de ouro da harmonização',
    'Você vai aprender os quatro princípios que resolvem quase toda dúvida de vinho com comida.', [
    mp('ev_u09_l1_e1', 'Associe cada regra de ouro ao que ela quer dizer.', [
       ('Peso com peso', 'Prato leve, vinho leve; prato forte, vinho encorpado'), ('Acidez com gordura', 'A acidez do vinho "limpa" a boca de frituras e queijos'),
       ('Tanino com proteína', 'Carne e gordura amaciam o tanino'), ('Doce com doce', 'Sobremesa pede vinho pelo menos tão doce quanto ela')],
       'Com essas quatro regras você acerta a maioria das combinações. O resto é gosto pessoal.', C('pairing_basics', 'pairing_rules')),
    pc('ev_u09_l1_e2', 'Um branco de acidez bem viva. Qual petisco combina melhor?', 'sauvignon_blanc',
       ['Pastel e bolinho fritos', 'Torta de chocolate', 'Costela gorda no bafo'],
       exp='A acidez corta a gordura da fritura e deixa a boca pronta para a próxima mordida. Com chocolate, o vinho fica azedo; a costela pede um tinto.', refs=C('pairing_rules', 'acidity')),
    tf('ev_u09_l1_e3', 'com uma sobremesa muito doce, um vinho seco parece mais azedo e amargo.', True,
       'Verdadeiro. O açúcar da comida "apaga" a fruta do vinho e realça a acidez. Por isso sobremesa pede vinho doce.', C('pairing_rules')),
    mc('ev_u09_l1_e4', 'Comida apimentada com um tinto alcoólico e tânico: o que acontece?',
       ['A pimenta arde ainda mais', 'A pimenta some', 'O vinho fica mais doce', 'Nada muda'],
       exp='Álcool e tanino reforçam o calor da pimenta. Prefira brancos aromáticos, frescos e com pouco álcool.', refs=C('pairing_rules', 'tannin')),
    pc('ev_u09_l1_e5', 'Um tinto encorpado e tânico. Qual prato é a melhor dupla?', 'cabernet_sauvignon',
       [('Carne vermelha grelhada', 'grilled_red_meat'), 'Ceviche de peixe', 'Salada de frutas'],
       exp='Proteína e gordura amaciam o tanino, e o corpo do vinho acompanha o peso da carne. Com peixe cru, o tanino pode deixar gosto metálico.', refs=C('pairing_rules', 'tannin')),
    mc('ev_u09_l1_e6', 'Na dúvida total, qual é um atalho clássico para harmonizar?',
       ['Comida e vinho da mesma região costumam combinar', 'Sempre tinto com tudo', 'Sempre o vinho mais caro', 'Nunca beber vinho com comida'],
       exp='Pratos e vinhos que cresceram juntos foram se ajustando por séculos: massa ao sugo com tinto italiano, frutos do mar com branco do litoral.', refs=C('pairing_rules')),
  ], 'POP! Cheguei! Hoje a gente vai juntar vinho e comida. Já tô com fome!', 'Você agora harmoniza melhor que muito garçom. Pop pop!')

ev_u09_l3 = lesson('ev_u09_l3', 'Taça, abrir e guardar',
    'Você vai saber escolher e segurar a taça, abrir um espumante sem susto e guardar a garrafa aberta.', [
    mc('ev_u09_l3_e1', 'Por que a taça de vinho é mais larga embaixo e mais fechada em cima?',
       ['O vinho gira, solta aromas, e a boca mais estreita concentra esses aromas no nariz', 'Só por elegância', 'Para caber mais vinho', 'Para o vinho esfriar mais rápido'],
       exp='Girar a taça areja o vinho e libera aromas. A borda mais fechada funciona como um funil para o nariz.', refs=C('glassware')),
    tf('ev_u09_l3_e2', 'segurar a taça pela haste evita esquentar o vinho com a mão.', True,
       'Verdadeiro. E ainda deixa o bojo limpo para você ver a cor.', C('glassware', 'serving_temperature')),
    od('ev_u09_l3_e3', 'Coloque em ordem como abrir um espumante com segurança.',
       ['Soltar a gaiola segurando a rolha com o polegar', 'Inclinar a garrafa a uns 45 graus', 'Girar a garrafa, não a rolha, bem devagar', 'Deixar o gás sair num suspiro, sem estouro'],
       'A pressão dentro da garrafa é alta, maior que a de um pneu de carro. Nunca aponte a rolha para ninguém.', C('glassware')),
    mc('ev_u09_l3_e4', 'Sobrou vinho tinto na garrafa. Qual o melhor jeito de guardar?',
       ['Tampar bem e pôr na geladeira: dura cerca de 3 a 5 dias', 'Deixar aberta no sol', 'Deixar aberta na mesa por um mês', 'Jogar fora na hora: vinho aberto estraga em uma hora'],
       exp='O oxigênio é o vilão do vinho aberto e o frio desacelera o estrago. Tire o tinto da geladeira uns minutos antes de servir.', refs=C('opened_bottle', 'oxygen_in_aging')),
    tf('ev_u09_l3_e5', 'garrafas com rolha de cortiça devem ser guardadas deitadas por longos períodos.', True,
       'Verdadeiro. Deitada, a rolha fica úmida e vedando bem. Em pé, por meses, ela pode ressecar e deixar entrar ar. Tampa de rosca não tem esse problema.', C('cork_vs_screwcap')),
    mp('ev_u09_l3_e6', 'Associe cada termo do serviço ao seu significado.', [
       ('Decantar', 'Passar o vinho para uma jarra para respirar ou separar a borra'), ('Borra', 'Depósito natural no fundo de tintos mais velhos'),
       ('Bouchonné', 'Defeito de rolha, com cheiro de mofo'), ('Dose de serviço', 'Cerca de um terço da taça, para sobrar espaço aos aromas')],
       'Servir bem é metade do prazer. Taça cheia demais não deixa o vinho respirar.', C('glassware', 'opened_bottle')),
  ], 'Eu sou a Rolha, especialista em abrir… e em fechar também! Bora servir direito?', 'Serviço nota 10! Pode abrir um restaurante. Quer dizer, uma garrafa.')

# =====================================================================
# Diploma da Escola do Vinho (prova final)
# =====================================================================
diploma = lesson('ev_diploma', 'Diploma da Escola do Vinho',
    'Prova final com 15 perguntas de toda a Escola do Vinho. Acerte 80% ou mais para ganhar o diploma.', [
    mc('evd_01', 'O que as leveduras fazem no mosto (o suco da uva)?', ['Transformam o açúcar em álcool e gás carbônico', 'Dão cor ao vinho', 'Adicionam álcool de cana', 'Tiram a acidez'], exp='É a fermentação: entra açúcar, sai álcool e gás.', refs=C('fermentation', 'yeast')),
    tf('evd_02', 'a cor do vinho tinto vem da casca da uva.', True, 'Verdadeiro. A polpa é quase sempre clara; a cor está na casca.', C('wine_colors', 'skin_vs_pulp')),
    mc('evd_03', 'De onde vem a maior parte do tanino do vinho?', ['Da casca e das sementes', 'Da polpa', 'Do açúcar', 'Da água'], exp='Tanino mora na casca, nas sementes e no engaço (e um pouco no barril).', refs=C('tannin')),
    od('evd_04', 'Coloque em ordem as fases da videira.', ['Dormência', 'Brotação', 'Floração', 'Pintor', 'Colheita'], 'Do inverno ao fim do verão: descanso, broto, flor, cor e colheita.', C('vine_cycle')),
    mc('evd_05', 'Por que se enxerta a videira europeia sobre raiz americana?', ['Para resistir à filoxera', 'Para mudar a cor da uva', 'Para colher duas vezes', 'Para ter mais álcool'], exp='A filoxera ataca as raízes da vinífera; a raiz americana resiste.', refs=C('grafting', 'phylloxera')),
    tf('evd_06', 'menos uva por planta costuma dar um vinho mais concentrado.', True, 'Verdadeiro. A planta concentra açúcar e sabor em menos cachos.', C('pruning_yield')),
    mc('evd_07', 'Em que faixa de latitude fica a maioria dos vinhedos?', ['Entre 30° e 50°', 'Entre 0° e 10°', 'Acima de 60°', 'Em qualquer uma'], exp='A faixa temperada dá inverno para descansar e verão para amadurecer.', refs=C('wine_belt')),
    tf('evd_08', 'solo encharcado é o ideal para a videira.', False, 'Falso. A videira gosta de solo que drena; raiz encharcada apodrece.', C('drainage')),
    mc('evd_09', 'O que é amplitude térmica?', ['Diferença de temperatura entre dia e noite', 'Diferença entre verão e inverno', 'Altura do vinhedo', 'Quantidade de chuva'], exp='Noites frias seguram acidez e aroma.', refs=C('diurnal_range')),
    mc('evd_10', 'Como se decide o dia da colheita?', ['Medindo açúcar e acidez e provando as uvas', 'Pelo calendário fixo', 'Quando as folhas caem', 'No sorteio'], exp='Números e paladar juntos decidem o ponto.', refs=C('ripeness')),
    mp('evd_11', 'Associe cada recipiente ao que ele faz com o vinho.', [('Inox', 'Guarda fruta e frescor, sem dar sabor'), ('Carvalho', 'Dá baunilha e tosta e deixa entrar oxigênio devagar'), ('Ânfora de barro', 'O recipiente mais antigo: neutro e poroso')], 'Cada recipiente é uma escolha de estilo.', C('stainless_steel', 'oak_barrel', 'amphora_clay')),
    fb('evd_12', 'Aromas que vêm do tempo de guarda, como couro e cogumelo, são chamados ___.', ['terciários', 'terciarios'], ['terciários', 'primários', 'secundários', 'florais'], 'Primários vêm da uva, secundários da adega e terciários do tempo.', C('aroma_families')),
    mc('evd_13', 'O tanino de um tinto fica mais macio com...', ['Carne e gordura', 'Sorvete de frutas', 'Salada com limão', 'Água com gás'], exp='Proteína e gordura "abraçam" o tanino.', refs=C('pairing_rules', 'tannin')),
    mc('evd_14', 'Qual destes vinhos se serve mais gelado?', ['Espumante', 'Tinto encorpado', 'Tinto leve', 'Vinho do Porto'], exp='Espumante vai bem gelado (6 a 8 °C); tinto encorpado, entre 16 e 18 °C.', refs=C('serving_temperature')),
    tf('evd_15', 'um vinho aberto dura semanas fora da geladeira sem mudar.', False, 'Falso. O oxigênio age rápido: tampe, leve à geladeira e beba em poucos dias.', C('opened_bottle')),
  ], 'É dia de prova! Relaxa: eu tô aqui torcendo, com o rótulo e tudo.', 'Diplomado! Esse diploma vai direto pro meu rótulo.', kind='checkpoint', xp=40, minutes=8, host='garrafa')

# =====================================================================
# Conceitos novos (Caderno: Fundamentos)
# =====================================================================
NEW_CONCEPTS = [
  ('vine_cycle', 'ev_u03', 'Ciclo da videira', 'A videira vive um ciclo por ano: dorme no inverno, brota na primavera, floresce, as uvas mudam de cor (pintor) e amadurecem até a colheita.', 'É como uma árvore frutífera do quintal: descansa sem folhas no frio e dá fruta no calor.', 'O clima de cada fase marca a safra: geada na brotação ou chuva na floração derrubam a produção; calor na maturação sobe o açúcar.', 'Achar que a uva amadurece o ano todo. Na maior parte do mundo, há uma colheita por ano.'),
  ('grafting', 'ev_u03', 'Enxerto e porta-enxerto', 'Quase toda videira de vinho é uma muda enxertada: a parte de cima é a uva vinífera (Cabernet, Chardonnay...) e a de baixo, a raiz de uma videira americana resistente à filoxera.', 'Como um pé de laranja enxertado em limoeiro: a fruta é de um, a raiz é do outro.', 'O porta-enxerto não muda o sabor da uva diretamente, mas controla o vigor da planta e a adaptação ao solo.', 'Pensar que o porta-enxerto define a uva. Quem define é a copa, o enxerto.'),
  ('training_systems', 'ev_u03', 'Condução da videira', 'É o jeito de organizar a planta no vinhedo: espaldeira (fileiras com arames), latada ou pérgola (teto de folhas) e vaso (arbusto solto).', 'Como trançar o cabelo: o mesmo fio pode ser preso de jeitos diferentes, e cada um tem uma função.', 'Muda quanto sol bate nos cachos, quanto a planta produz e se dá para mecanizar.', 'Achar que existe um sistema certo. Cada clima pede o seu.'),
  ('pruning_yield', 'ev_u03', 'Poda e rendimento', 'Podar é cortar ramos no inverno para escolher quantos cachos a planta terá. Rendimento é quanta uva sai por planta ou por hectare.', 'Como dividir uma pizza: com menos fatias, cada uma vem mais recheada.', 'Rendimento baixo costuma dar uvas mais concentradas; rendimento alto, vinho mais leve e diluído.', 'Achar que mais produção é sempre melhor.'),
  ('wine_belt', 'ev_u04', 'Faixa do vinho', 'A maior parte dos vinhedos do mundo fica entre as latitudes 30° e 50°, ao norte e ao sul do Equador.', 'É a faixa de "clima de suéter": nem tropical demais, nem polar.', 'Nessa faixa a videira tem inverno para descansar e verão para amadurecer a uva.', 'Achar que é impossível fazer vinho fora dela: há vinho tropical, com técnicas próprias.'),
  ('ripeness', 'ev_u05', 'Ponto de colheita', 'É o momento em que açúcar, acidez, aromas e tanino da uva estão no equilíbrio que o produtor quer.', 'Como a banana: verde demais trava a boca, madura demais vira papa.', 'Colher cedo dá vinho mais ácido e leve; colher tarde dá vinho mais alcoólico e maduro.', 'Achar que existe um dia certo no calendário. O ponto muda com o ano e com o vinho que se quer fazer.'),
  ('hand_vs_machine', 'ev_u05', 'Colheita manual × mecânica', 'Na colheita manual, pessoas cortam cacho a cacho; na mecânica, uma máquina sacode a planta e recolhe os bagos.', 'Como colher morangos à mão ou com um aspirador: um escolhe, o outro é rápido.', 'A manual permite selecionar e manter o cacho inteiro; a mecânica é rápida e barata em terreno plano.', 'Achar que máquina sempre dá vinho pior. Bem usada, à noite e com uva sã, dá bons vinhos.'),
  ('late_harvest', 'ev_u05', 'Colheita tardia e vinhos doces', 'Vinhos doces nascem de uvas concentradas: deixadas mais tempo no pé, atacadas pela podridão nobre (Botrytis) ou colhidas congeladas.', 'Como a uva-passa: perde água e o doce fica concentrado.', 'Dão vinhos doces, mas com acidez para não ficarem enjoativos.', 'Achar que vinho doce é feito com açúcar adicionado.'),
  ('aroma_families', 'ar_u10', 'Famílias de aromas', 'Aromas primários vêm da uva; secundários, da fermentação e do barril; terciários, do tempo de guarda.', 'Como uma foto de família: a uva é o avô, a adega o pai e o tempo o neto.', 'Saber de onde vem cada aroma ajuda a entender como o vinho foi feito e quanto tempo tem.', 'Achar que aroma de baunilha ou couro vem da uva.'),
  ('pairing_rules', 'ev_u09', 'Regras de ouro da harmonização', 'Peso com peso, acidez com gordura, tanino com proteína, doce com doce, e cuidado com pimenta e álcool.', 'Como montar um look: cores e peças que conversam entre si.', 'Com essas regras, vinho e comida se valorizam em vez de brigar.', 'Achar que existe só uma combinação certa para cada prato.'),
  ('glassware', 'ev_u09', 'Taça e serviço', 'A taça boa tem bojo largo e boca mais fechada; segura-se pela haste e serve-se cerca de um terço.', 'Como uma xícara de café: o formato muda como você sente o aroma.', 'Girar e cheirar numa taça adequada revela muito mais aromas.', 'Encher a taça até a borda.'),
  ('opened_bottle', 'ev_u09', 'Garrafa aberta', 'Depois de aberto, o vinho entra em contato com o oxigênio e começa a mudar. Tampado e na geladeira, dura alguns dias.', 'Como uma fruta cortada: escurece se fica exposta.', 'O vinho perde fruta e frescor e, com o tempo, pode avinagrar.', 'Achar que vinho aberto dura semanas na mesa.'),
]
for slug, u, name, d_, an, ef, mi in NEW_CONCEPTS:
    G['concepts'].append({'slug': 'concept_' + slug, 'unit': u, 'name': name, 'def': d_, 'analogy': an, 'effect': ef, 'mistake': mi, 'related': []})
    G['pages'].append({'id': 'entry_concept_' + slug, 'region': None, 'concept': 'concept_' + slug, 'unit': u, 'section': 'entry', 'title': name,
                       'key': d_, 'body': f'{an}\n\n{ef}', 'remember': f'Erro comum: {mi}', 'secs': 50})
    G['names']['concept_' + slug] = name
# conceitos de solo/clima ficam na Argentina; a escola os usa como referência (refs) sem mudar de unidade

# =====================================================================
# Montagem
# =====================================================================
U = {u['code']: u for u in G['units']}
def L(code): return {l['id']: l for l in U[code]['lessons']}

# exercícios que saem da escola e formam "Argentina na taça"
to_ar = {
  'ar_u01_l2': ['ar_u01_l2_e5'], 'ar_u01_l3': ['ar_u01_l3_e3', 'ar_u01_l3_e4', 'ar_u01_l3_e5', 'ar_u01_l3_e6'],
  'ar_u02_l1': ['ar_u02_l1_e4'], 'ar_u02_l2': ['ar_u02_l2_e5', 'ar_u02_l2_e6'],
  'ar_u08_l3': ['ex_ar_u08_17', 'ex_ar_u08_18'], 'ar9_lesson_inox_oak': ['ar9_ex_05'], 'ar9_lesson_oak_choices': ['ar9_ex_12'],
  'ar9_lesson_concrete_clay_bottle': ['ar9_ex_15'], 'ar10_lesson_structure': ['ar10_ex_08', 'ar10_ex_11'], 'ar10_lesson_pairing_temp': ['ar10_ex_14'],
}
moved = {}
for code in ['ar_u01', 'ar_u02', 'ar_u08', 'ar_u09', 'ar_u10']:
    for l in U[code]['lessons']:
        out = set(to_ar.get(l['id'], []))
        keep = []
        for e in l['exercises']:
            (moved.setdefault(e['id'], e) if e['id'] in out else keep.append(e))
        l['exercises'] = keep + repl.get(l['id'], [])

# textos: tira a Argentina do que fica na escola (mantém uvas como exemplo)
def ex(id):
    for u in G['units']:
        for l in u['lessons']:
            for e in l['exercises']:
                if e['id'] == id: return e
def sub(e, *pairs):
    s = json.dumps(e, ensure_ascii=False)
    for a, b in pairs:
        assert a in s, (e['id'], a)
        s = s.replace(a, b)
    e.clear(); e.update(json.loads(s))
sub(ex('ar_u01_l1_e6'), ('Imagine um Malbec de Mendoza, nosso vinho-guia, com 14% de álcool no rótulo.', 'Imagine um tinto com 14% de álcool no rótulo.'),
    ('; o sol de Mendoza ajuda a uva a amadurecer bem.', '; lugares ensolarados ajudam a uva a amadurecer bem.'), ('Da água dos Andes usada para irrigar', 'Da água usada para irrigar o vinhedo'))
sub(ex('ar_u01_l3_e1'), ('Região (ex.: Mendoza)', 'Região (ex.: Bordeaux)'))
sub(ex('ar_u02_l1_e1'), ('Ela nasceu na França (Cahors) e hoje é a casta mais plantada da Argentina: quase 47 mil hectares em 2023, 22,9% dos vinhedos do país.', 'Ela nasceu na França (Cahors) e ficou famosa na Argentina.'),
    ('Uma marca de vinho argentina', 'Uma marca de vinho'), ('Uma região de Mendoza', 'Uma região da França'))
sub(ex('ar_u02_l2_e4'), ('é a razão de Malbec e carne na brasa serem o casal mais famoso da Argentina', 'é a razão de tinto e carne na brasa serem um casal tão famoso'))
sub(ex('ar_u02_l3_e1'), ('O Malbec de Mendoza é seco e, mesmo assim, cheio de fruta.', 'Um tinto pode ser seco e, mesmo assim, cheio de fruta.'))
sub(ex('ar_u02_l3_e5'), ('o grande branco da Argentina', 'uma uva branca muito perfumada'))
sub(ex('ex_ar_u08_02'), ('Em Mendoza, os brancos como o Torrontés saem antes; o Malbec, mais tarde.', 'Em geral, as uvas brancas saem antes; as tintas de ciclo longo, mais tarde.'))
sub(ex('ex_ar_u08_11'), (' Um Malbec de Mendoza fermenta junto com as cascas, por isso é tinto.', ''))
sub(ex('ar9_ex_16'), ('Mendoza: Malbec de altitude, textura sem madeira', 'Moda moderna em vinícolas do mundo todo'), ('Em Itata, no país 3, você vai provar as tinajas de perto.', 'Em Itata, no Chile, dá para ver as tinajas de perto.'))
sub(ex('ar10_ex_04'), ('Você cheira um Malbec jovem de Mendoza.', 'Você cheira um Malbec jovem.'))
sub(ex('ar10_ex_13'), ('Você abriu um Malbec de Mendoza:', 'Você abriu um Malbec:'))
sub(ex('ar10_ex_15'), ('Um Pinot Noir da Patagônia:', 'Um Pinot Noir:'))

# títulos, resumos e objetivos das unidades reaproveitadas
U['ar_u01']['summary'] = 'Uva vira suco, suco fermenta, nasce o vinho. Tinto, branco, rosé e espumante, e o que o rótulo diz.'
for l in U['ar_u01']['lessons']:
    if l['id'] == 'ar_u01_l3': l['objective'] = 'Você vai conseguir pegar qualquer garrafa e dizer, só pelo rótulo, quem fez, de onde vem, de que uva, de que ano e quanto álcool tem.'
U['ar_u02']['summary'] = 'O que a casta define: cor, tanino, acidez, açúcar e aromas. Casca × polpa e a espécie Vitis vinifera.'
for l in U['ar_u02']['lessons']:
    if l['id'] == 'ar_u02_l3': l['objective'] = 'Você vai saber o que "vinho seco" quer dizer de verdade e reconhecer, pelo cheiro, a assinatura de algumas uvas.'
U['ar_u08']['summary'] = 'Esmagamento e desengace, leveduras, maceração (cor e tanino), prensa e fermentação malolática. Como se faz um tinto, um branco e um rosé.'
for l in U['ar_u08']['lessons']:
    if l['id'] == 'ar_u08_l3':
        l['title'] = 'Prensa, malolática e o branco sem casca'
        l['objective'] = 'Ao final, você vai distinguir prensar de esmagar, explicar por que o tinto fica mais macio depois da malolática e por que o branco fermenta sem as cascas.'
U['ar_u09']['summary'] = 'Inox, carvalho francês × americano, novo × usado, tosta, concreto, ânfora e tempo em garrafa. Rolha × rosca e o papel do oxigênio.'
for l in U['ar_u09']['lessons']:
    if l['id'] == 'ar9_lesson_oak_choices': l['objective'] = 'Diferenciar carvalho francês e americano, barril novo e usado e os níveis de tosta.'
    if l['id'] == 'ar9_lesson_concrete_clay_bottle': l['objective'] = 'Conhecer o ovo de concreto, a ânfora de barro, o tempo em garrafa e a diferença entre rolha e rosca: tudo gira em torno da dose de oxigênio.'
U['ar_u10']['title'] = 'Cheiros e sabores'
U['ar_u10']['summary'] = 'Ver, cheirar, provar. Roda de aromas, corpo, equilíbrio e de onde vem cada aroma: da uva, da adega ou do tempo.'
for l in U['ar_u10']['lessons']:
    if l['id'] == 'ar10_lesson_structure': l['objective'] = 'Sentir na boca o que é corpo, acidez e tanino, e julgar se um vinho está equilibrado.'
    if l['id'] == 'ar10_lesson_pairing_temp': l['objective'] = 'Aplicar as regras de harmonização a casos reais e servir cada vinho na temperatura certa, mesmo num dia de calor.'

passport = next(l for l in U['ar_u10']['lessons'] if l['id'] == 'ar_passport_challenge')
pairing_temp = next(l for l in U['ar_u10']['lessons'] if l['id'] == 'ar10_lesson_pairing_temp')
U['ar_u10']['lessons'] = [l for l in U['ar_u10']['lessons'] if l['id'] not in ('ar_passport_challenge', 'ar10_lesson_pairing_temp')] + [ev_u08_l3]
passport['objective'] = 'Prova de domínio do que você aprendeu na Argentina e na Escola do Vinho. Acerte 80% ou mais para carimbar o passaporte.'

u09 = unit('ev_u09', 'Harmonização e serviço',
    'As regras de ouro para juntar vinho e comida, a temperatura certa, a taça, como abrir um espumante e como guardar a garrafa aberta.',
    'rolha', [ev_u09_l1, pairing_temp, ev_u09_l3, diploma])

# falas de abertura e fechamento das lições reaproveitadas + anfitrião de cada unidade
HOSTS = {'ar_u01': 'taca', 'ar_u02': 'uva', 'ar_u08': 'barril', 'ar_u09': 'barril', 'ar_u10': 'taca'}
LINES = {
  'ar_u01_l1': ('Oi, eu sou a Taça! Antes de me encher, deixa eu te contar como o vinho nasce.', 'Pronto: você já sabe mais de vinho que meu primo, o copo americano.'),
  'ar_u01_l2': ('Tinto, branco, rosé ou com bolhinha? Hoje a gente prova todas as cores!', 'Arco-íris de vinho completo!'),
  'ar_u01_l3': ('Pega uma garrafa aí! Vamos ler o rótulo como quem lê um mapa do tesouro.', 'Rótulo decifrado. Nenhuma garrafa te engana mais!'),
  'ar_u02_l1': ('Eu sou a Uva, a estrela do show! Hoje o assunto sou eu, claro.', 'Agora você sabe que Malbec não é marca. É família!'),
  'ar_u02_l2': ('Casca ou polpa? Hoje eu te mostro o que tem dentro de mim.', 'Desvendou meus segredos. Estou até corada!'),
  'ar_u02_l3': ('Açúcar, álcool e cheirinho bom. Bora?', 'Seco não é bravo, e você agora sabe disso!'),
  'ar_u08_l1': ('Toc toc! Sou o Barril. Hoje a uva chega na adega. Prepara o avental!', 'Uva esmagada com sucesso. Ninguém se machucou!'),
  'ar_u08_l2': ('As leveduras chegaram com fome de açúcar. Vamos ver a mágica?', 'Fermentou! Tá borbulhando de conhecimento aí!'),
  'ar_u08_l3': ('Prensa, malolática e um branco sem casca. Parece trava-língua, mas é fácil!', 'Agora você faz tinto, branco e rosé. Na teoria, tá?'),
  'ar9_lesson_inox_oak': ('Lar, doce lar! Hoje eu te mostro onde o vinho descansa.', 'Inox ou madeira? Você já sabe escolher!'),
  'ar9_lesson_oak_choices': ('Francês ou americano? Novo ou usado? Eu entendo de barril… eu SOU um!', 'Sommelier de barril, oficialmente!'),
  'ar9_lesson_concrete_clay_bottle': ('Ovo de concreto, ânfora de barro… a família dos recipientes é grande!', 'Conheceu todos os meus primos. Que reunião!'),
  'ar10_lesson_see_smell_taste': ('Olha, cheira, prova! Pode me girar, eu não fico tonta.', 'Que nariz treinado! Tô impressionada.'),
  'ar10_lesson_structure': ('Hoje a gente sente o vinho na boca: corpo, acidez e tanino.', 'Equilíbrio perfeito, igual a mim em cima da mesa!'),
  'ar10_lesson_pairing_temp': ('Garfo, faca e taça! Hora de levar o vinho para a mesa.', 'Mesa posta, vinho na temperatura certa. Perfeito!'),
}
for code, h in HOSTS.items():
    U[code]['country'] = 'escola'; U[code]['region'] = None; U[code]['host'] = h
    U[code]['map'] = 'world'; U[code]['pins'] = WORLD_PINS; U[code]['banner'] = WORLD_BANNER
    for l in U[code]['lessons']:
        if l['id'] in LINES: l['lines'] = {'intro': LINES[l['id']][0], 'outro': LINES[l['id']][1]}

# Argentina na taça: o que saiu da escola + Desafio do Passaporte
ar = next(c for c in G['countries'] if c['slug'] == 'ar')
m = moved
ar11 = {'code': 'ar_u11', 'country': 'ar', 'region': None, 'title': 'Argentina na taça',
        'summary': 'Os rótulos, as uvas e os lugares da Argentina: Malbec de Mendoza, Torrontés de Salta, Pinot da Patagônia, Catena, Zuccardi e o mapa do país.',
        'map': 'ar', 'pins': [{'type': 'star', 'x': s['x'], 'y': s['y']} for s in ar['spots'] if s['slug'] in ('salta', 'mendoza', 'patagonia')],
        'banner': ar['banner'], 'host': 'garrafa', 'lessons': [
  lesson('ar_u11_l1', 'Rótulos argentinos', 'Ler rótulos reais da Argentina: Malbec de Mendoza, Torrontés de Salta e as denominações de origem.',
         [m[i] for i in ['ar_u01_l3_e3', 'ar_u01_l3_e5', 'ar_u01_l2_e5', 'ar_u02_l1_e4', 'ar9_ex_12', 'ex_ar_u08_18']],
         'Garrafas argentinas na mesa! Vamos ler cada rótulo juntos?', 'Rótulos lidos. Já pode fazer compras em Buenos Aires!'),
  lesson('ar_u11_l2', 'Uvas e lugares no mapa', 'Localizar no mapa as regiões argentinas e a uva que cada uma faz melhor.',
         [m[i] for i in ['ar_u01_l3_e4', 'ar_u02_l2_e5', 'ar_u01_l3_e6', 'ar_u02_l2_e6', 'ar9_ex_15']],
         'Mapa aberto! Do norte de Salta ao frio da Patagônia.', 'Você atravessou a Argentina sem sair do sofá!'),
  lesson('ar_u11_l3', 'Na taça e na mesa', 'Provar a Argentina: Torrontés de Cafayate, Malbec de altitude e a comida do norte.',
         [m[i] for i in ['ex_ar_u08_17', 'ar9_ex_05', 'ar10_ex_08', 'ar10_ex_11', 'ar10_ex_14']],
         'Empanada numa mão, taça na outra. Bora provar a Argentina!', '¡Salud! Missão argentina cumprida.'),
  passport]}
assert len(moved) == 16, len(moved)

# visto da Patagônia passava pela antiga unidade 9 (agora na escola)
for mk in G['marks']:
    if mk['id'] == 'pat_visa_patagonia': mk['unit'] = 'ar_u11'
G['marks'].append({'id': 'diploma_escola', 'kind': 'stamp', 'country': 'escola', 'region': None, 'name': 'Diploma da Escola do Vinho', 'unit': None, 'art': None, 'artInk': None})

school_units = [U['ar_u01'], U['ar_u02'], u03, u04, u05, U['ar_u08'], U['ar_u09'], U['ar_u10'], u09]
others = [u for u in G['units'] if u['code'] not in {x['code'] for x in school_units}]
ar_units = [u for u in others if u['country'] == 'ar'] + [ar11]
G['units'] = school_units + ar_units + [u for u in others if u['country'] != 'ar']

G['school'] = {'slug': 'escola', 'name': 'Escola do Vinho',
               'summary': 'O básico do vinho, do zero: a uva, o vinhedo, o terroir, a colheita, como se faz, onde descansa, os aromas e a mesa. Termine a primeira unidade para abrir os países.',
               'map': 'world', 'challenge': {'lesson': 'ev_diploma', 'passThreshold': 80}, 'spots': [], 'banner': WORLD_BANNER}

# checagens
ids = [e['id'] for u in G['units'] for l in u['lessons'] for e in l['exercises']]
assert len(ids) == len(set(ids)), 'id de exercício repetido'
lids = [l['id'] for u in G['units'] for l in u['lessons']]
assert len(lids) == len(set(lids)), 'id de lição repetido'
known = set(G['names']) | {c['slug'] for c in G['concepts']} | {a['slug'] for a in G['aromas']}
for u in school_units:
    for l in u['lessons']:
        for e in l['exercises']:
            for r in e['refs']:
                if r.startswith('concept_') and r not in known: sys.exit(f'conceito desconhecido {r} em {e["id"]}')
P.write_text(json.dumps(G, ensure_ascii=False, separators=(',', ':')))
for u in school_units: print(u['code'], u['title'], [len(l['exercises']) for l in u['lessons']])
print('ar:', [(u['code'], len(u['lessons'])) for u in ar_units])

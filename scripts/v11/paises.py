# Países v1.1 (Premium): Brasil ganha "Vinhos de inverno" e "Brasil na taça"; Chile ganha "Chile na taça".
# As unidades de San Juan, Salta e Patagônia vêm dos seeds pesquisados (knowledge/data), ver build-v11.py.
from lib import mc, tf, mp, fb, od, pc, aw, lesson, C

def country_unit(code, country, title, summary, host, map_, pins, banner, lessons, region=None):
    return {'code': code, 'country': country, 'region': region, 'title': title, 'summary': summary, 'map': map_,
            'pins': pins, 'banner': banner, 'host': host, 'lessons': lessons}

def map_choice(id, prompt, map_, target, options, exp, refs):
    return {'id': id, 'type': 'map_tap', 'prompt': prompt, 'explanation': exp,
            'p': {'map': map_, 'hasSpots': True, 'target': target, 'options': options, 'maxAttempts': 2}, 'refs': refs}

BR_SPOTS = [{'slug': 'br_serra_gaucha', 'name': 'Serra Gaúcha', 'x': 38, 'y': 66.5}, {'slug': 'br_campanha', 'name': 'Campanha Gaúcha', 'x': 27, 'y': 77},
            {'slug': 'br_serra_catarinense', 'name': 'Serra Catarinense', 'x': 51.5, 'y': 56}, {'slug': 'br_vale_sao_francisco', 'name': 'Vale do São Francisco', 'x': 68, 'y': 23}]
CL_SPOTS = [{'slug': 'cl_casablanca', 'name': 'Valle de Casablanca', 'x': 44, 'y': 15.5}, {'slug': 'cl_maipo', 'name': 'Vale do Maipo', 'x': 55, 'y': 36},
            {'slug': 'cl_colchagua', 'name': 'Vale de Colchagua', 'x': 53, 'y': 53}, {'slug': 'cl_itata', 'name': 'Vale do Itata', 'x': 42, 'y': 73.5}]
def spots(lst, first):
    a = [s for s in lst if s['slug'] == first]; return a + [s for s in lst if s['slug'] != first]

def build(G):
    br = next(c for c in G['countries'] if c['slug'] == 'br')
    cl = next(c for c in G['countries'] if c['slug'] == 'cl')

    # =================================================================
    # Brasil: Vinhos de inverno (Sudeste e Brasil Central)
    # =================================================================
    inverno = country_unit('brsd_unit_vinhos_de_inverno', 'br', 'Vinhos de inverno: o Sudeste',
        'A técnica da dupla poda mudou a colheita do verão chuvoso para o inverno seco. Assim nasceram os Syrah do Sul de Minas, do interior de São Paulo e de outras áreas altas do Brasil.',
        'uva', 'br', [{'type': 'star', 'x': 58, 'y': 44}], br['banner'], [
      lesson('brsd_lesson_problem', 'Verão de chuva, uva triste',
        'Você vai entender por que o verão do Sudeste atrapalha a uva de vinho e como o inverno seco virou a solução.', [
        mc('brsd_ex_01', 'Por que é difícil fazer vinho fino no Sudeste com a colheita no verão, como no Sul?',
           ['O verão é a estação das chuvas: a uva amadurece molhada, dilui e pega fungo', 'Faz frio demais no verão', 'Não existe uva vinífera no Sudeste', 'O verão é seco demais'],
           exp='No Sudeste chove muito justamente de dezembro a março, quando a uva estaria madurando. Água demais dilui o açúcar e abre a porta para doenças.', refs=C('rain_and_humidity', 'ripeness')),
        mc('brsd_ex_02', 'E como é o inverno em áreas altas do Sul de Minas e do interior paulista?',
           ['Seco, com dias de sol e noites frias', 'Chuvoso e abafado', 'Com neve todos os dias', 'Igual ao verão'],
           exp='Dia ensolarado amadurece a uva; noite fria segura a acidez e os aromas. É uma receita parecida com a de regiões de vinho clássicas.', refs=C('diurnal_range', 'climate')),
        tf('brsd_ex_03', 'a amplitude térmica (diferença entre o calor do dia e o frio da noite) ajuda a uva a guardar acidez e aroma.', True,
           'Verdadeiro. À noite a planta "respira" menos e gasta menos ácido. Por isso os vinhos de inverno costumam ser frescos.', C('diurnal_range', 'acidity')),
        mp('brsd_ex_04', 'Ligue a estação do Sudeste ao que ela faz com a uva.', [
           ('Verão chuvoso', 'Uva diluída e risco de fungo'), ('Inverno seco', 'Uva sã, madurando devagar'), ('Noite fria de inverno', 'Acidez e aromas preservados')],
           'A ideia é simples: trocar a estação da colheita para fugir da chuva.', C('rain_and_humidity', 'diurnal_range')),
        fb('brsd_ex_05', 'No Sudeste, a estação das chuvas é o ___, justamente quando a uva amadureceria.', ['verão', 'verao'], ['verão', 'inverno', 'outono', 'carnaval'],
           'Por isso a colheita foi "empurrada" para o inverno.', C('rain_and_humidity')),
      ], 'Ô trem bom! Hoje a gente vai pras Minas Gerais ver uva colhida no frio.', 'Entendeu o problema? Agora vem a solução mineira.'),
      lesson('brsd_lesson_double_pruning', 'A dupla poda',
        'Você vai entender como duas podas mudam o calendário da videira e levam a colheita para o inverno.', [
        mc('brsd_ex_06', 'O que é a técnica da dupla poda?',
           ['Podar a videira duas vezes: a segunda poda, no verão, faz a planta produzir para colher no inverno', 'Plantar duas videiras na mesma cova', 'Colher a mesma uva duas vezes', 'Cortar metade dos cachos'],
           exp='A primeira poda forma a planta; os cachos desse ciclo são descartados. A segunda poda, por volta de janeiro, recomeça o ciclo, e a colheita cai entre junho e agosto, na seca.', refs=C('double_pruning', 'pruning_yield', 'vine_cycle')),
        od('brsd_ex_07', 'Ordene o ano de um vinhedo de dupla poda.',
           ['Primeira poda, no fim do inverno', 'Ramos crescem; os cachos desse ciclo são descartados', 'Segunda poda, no verão', 'Uva amadurece no outono e é colhida no inverno seco'],
           'É como "enganar" o relógio da planta para ela frutificar na época boa.', C('double_pruning', 'vine_cycle')),
        mc('brsd_ex_08', 'Qual uva tinta virou a estrela dos vinhos de inverno?',
           ['Syrah', 'Tannat', 'Pinot Noir', 'Carménère'],
           exp='A Syrah se adaptou muito bem e deu tintos de fruta escura, pimenta e boa acidez. Sauvignon Blanc e outras uvas também são cultivadas.', refs=['syrah'] + C('double_pruning')),
        aw('brsd_ex_09', 'Na roda de aromas, escolha 3 aromas típicos de um Syrah.', ['aroma_fruit', 'aroma_spice', 'aroma_floral'],
           ['aroma_black_pepper', 'aroma_blackberry', 'aroma_plum', 'aroma_violet'], ['aroma_green_apple', 'aroma_citrus', 'aroma_passion_fruit'],
           'Pimenta-do-reino, amora, ameixa e violeta. Maçã verde, cítricos e maracujá são aromas de branco.', ['syrah', 'aroma_black_pepper', 'aroma_blackberry']),
        tf('brsd_ex_10', 'a técnica foi adaptada por pesquisadores brasileiros, em Minas Gerais, no começo dos anos 2000.', True,
           'Verdadeiro. A pesquisa pública mineira (Epamig) adaptou o manejo e ajudou os primeiros produtores. Hoje há vinhos de inverno em vários estados.', C('double_pruning')),
      ], 'Duas podas, uma colheita no frio. Parece truque de mágica, mas é agronomia!', 'Calendário da videira hackeado. Mineiro é engenhoso demais!'),
      lesson('brsd_lesson_map_taste', 'Onde nasce e como é',
        'Você vai saber onde se faz vinho de inverno no Brasil e como ele costuma ser na taça.', [
        mc('brsd_ex_11', 'Onde se concentram os vinhos de inverno no Brasil?',
           ['Sul de Minas, interior de São Paulo e outras áreas altas do Brasil Central', 'Só no litoral do Nordeste', 'Na Serra Gaúcha', 'Na Amazônia'],
           exp='A técnica precisa de inverno seco e noites frias, comuns em áreas de altitude do Sudeste e do Centro-Oeste. Há projetos também em Goiás, no Distrito Federal e na Bahia.', refs=C('double_pruning', 'altitude')),
        mp('brsd_ex_12', 'Ligue cada região brasileira ao seu "truque" para fazer vinho.', [
           ('Sul de Minas', 'Dupla poda e colheita no inverno'), ('Vale do São Francisco', 'Irrigação e até duas safras por ano'),
           ('Serra Catarinense', 'Altitude e frio, colheita mais tardia'), ('Serra Gaúcha', 'Clima úmido e foco em espumantes')],
           'O Brasil é grande demais para uma regra só: cada região achou seu jeito.', ['br_vale_sao_francisco', 'br_serra_catarinense', 'br_serra_gaucha'] + C('double_pruning')),
        mc('brsd_ex_13', 'Como costuma ser um Syrah de inverno do Sudeste?',
           ['Tinto de fruta escura, toque de pimenta e acidez viva', 'Branco leve e cítrico', 'Espumante doce', 'Fortificado de sobremesa'],
           exp='A noite fria segura a acidez e o sol do inverno amadurece a fruta. Dá tintos com frescor, bons para a comida mineira.', refs=['syrah'] + C('acidity')),
        pc('brsd_ex_14', 'Qual prato mineiro combina com um Syrah de inverno?', 'syrah',
           ['Costelinha de porco com tutu', 'Salada de frutas', 'Sorvete de creme'], 'a',
           'Prato com gordura e sabor pede tinto com fruta e acidez. A pimenta do Syrah conversa com o tempero da roça.', ['syrah'] + C('pairing_rules')),
        tf('brsd_ex_15', 'no vinho de inverno, a colheita acontece por volta de junho a agosto.', True,
           'Verdadeiro. No resto do Hemisfério Sul a colheita é de fevereiro a abril; aqui ela é no meio do ano, na seca.', C('double_pruning', 'harvest')),
      ], 'Bora fechar a viagem: onde tem vinho de inverno e como ele é na taça.', 'Vinho de inverno no passaporte! Uai, que beleza.'),
    ])

    # =================================================================
    # Brasil na taça + Desafio do Passaporte
    # =================================================================
    br_taca = country_unit('brtc_unit_brasil_na_taca', 'br', 'Brasil na taça',
        'Juntando tudo: o que o rótulo brasileiro diz (vinho fino, de mesa, IG e DO), o mapa das regiões e o Desafio do Passaporte do Brasil.',
        'garrafa', 'br', [{'type': 'star', 'x': s['x'], 'y': s['y']} for s in br['spots']], br['banner'], [
      lesson('brtc_lesson_labels', 'Rótulos brasileiros',
        'Você vai entender os termos do rótulo brasileiro: vinho fino, vinho de mesa, IP e DO.', [
        mc('brtc_ex_01', 'No Brasil, o que indica "vinho fino" no rótulo?',
           ['Vinho feito de uvas Vitis vinifera, como Merlot, Chardonnay e Cabernet', 'Vinho com pouco álcool', 'Vinho caro', 'Vinho filtrado duas vezes'],
           exp='É um termo da lei brasileira. Já boa parte do "vinho de mesa" vem de uvas americanas, como Isabel e Bordô, as do garrafão de festa.', refs=C('vitis_vinifera', 'wine_label')),
        tf('brtc_ex_02', 'as uvas Isabel e Bordô, muito usadas em vinho de mesa e suco, são uvas americanas, e não viníferas.', True,
           'Verdadeiro. São uvas resistentes e muito produtivas, com aroma "foxado", de uva de mesa. Fazem o suco de uva brasileiro, que é um sucesso.', C('vitis_vinifera')),
        mc('brtc_ex_03', 'Qual foi a primeira Indicação Geográfica de vinho do Brasil?',
           ['Vale dos Vinhedos, na Serra Gaúcha', 'Vale do São Francisco', 'Campanha Gaúcha', 'Serra Catarinense'],
           exp='O Vale dos Vinhedos virou Indicação de Procedência em 2002 e, em 2012, a primeira Denominação de Origem de vinho do país.', refs=['brsg_vale_dos_vinhedos', 'br_serra_gaucha']),
        mp('brtc_ex_04', 'Ligue o termo ao que ele significa.', [
           ('IP (Indicação de Procedência)', 'Lugar reconhecido pela fama de produzir aquele vinho'), ('DO (Denominação de Origem)', 'Lugar cujas características naturais e humanas definem o vinho, com regras mais rígidas'),
           ('Vinho fino', 'Feito de uvas viníferas'), ('Vinho de mesa', 'Em geral de uvas americanas ou híbridas')],
           'IP e DO são os dois tipos de Indicação Geográfica no Brasil. A DO tem regras de uva, rendimento e elaboração.', C('wine_label', 'terroir')),
        {'id': 'brtc_ex_05', 'type': 'label_identify', 'prompt': 'Leia o rótulo ilustrado. Que tipo de espumante é este?',
           'explanation': '"Método tradicional" quer dizer segunda fermentação na garrafa; "Nature" é o mais seco de todos. A Serra Gaúcha é a capital brasileira das borbulhas.',
           'p': {'label': {'render': 'generic_illustrated', 'wine_text': 'Espumante Nature · Método Tradicional', 'grape_text': 'Chardonnay · Pinot Noir', 'producer_text': 'Serra Gaúcha', 'uses_real_logo': False},
                 'options': [{'id': 'a', 'text': 'Seco, com segunda fermentação na garrafa'}, {'id': 'b', 'text': 'Doce, feito em tanque'}, {'id': 'c', 'text': 'Tinto tranquilo de colheita tardia'}],
                 'correct_option_ids': ['a']}, 'refs': ['sparkling_traditional', 'br_serra_gaucha', 'chardonnay', 'pinot_noir']},
      ], 'Rótulo brasileiro na mão! Bora ler com orgulho verde e amarelo.', 'Rótulos do Brasil lidos. Agora é só escolher na prateleira!'),
      lesson('brtc_lesson_map', 'O Brasil no mapa',
        'Você vai localizar no mapa as quatro grandes regiões do vinho fino brasileiro e o estilo de cada uma.', [
        map_choice('brtc_ex_06', 'Toque na região onde a colheita pode acontecer duas vezes por ano.', 'br', 'br_vale_sao_francisco', spots(BR_SPOTS, 'br_vale_sao_francisco'),
           'No sertão do Vale do São Francisco, com sol o ano todo e irrigação, o produtor programa as podas e colhe em épocas diferentes.', ['br_vale_sao_francisco']),
        map_choice('brtc_ex_07', 'Toque na região dos vinhedos de altitude com geada e até neve.', 'br', 'br_serra_catarinense', spots(BR_SPOTS, 'br_serra_catarinense'),
           'A Serra Catarinense tem vinhedos acima de 900 m. O frio atrasa a colheita e dá vinhos de acidez marcante.', ['br_serra_catarinense']),
        map_choice('brtc_ex_08', 'Toque na região do Pampa, na fronteira com o Uruguai.', 'br', 'br_campanha', spots(BR_SPOTS, 'br_campanha'),
           'A Campanha Gaúcha tem planícies, sol e solos arenosos, bons para tintos como Tannat e Cabernet.', ['br_campanha']),
        mp('brtc_ex_09', 'Ligue a região ao estilo que a fez famosa.', [
           ('Serra Gaúcha', 'Espumantes e Merlot'), ('Campanha Gaúcha', 'Tintos de sol, como Tannat'), ('Serra Catarinense', 'Brancos de altitude, como Sauvignon Blanc'), ('Vale do São Francisco', 'Vinho tropical, com duas safras por ano')],
           'Quatro Brasis do vinho, cada um com seu clima.', ['br_serra_gaucha', 'br_campanha', 'br_serra_catarinense', 'br_vale_sao_francisco']),
        od('brtc_ex_10', 'Ordene as regiões do NORTE para o SUL.', ['Vale do São Francisco', 'Serra Catarinense', 'Serra Gaúcha', 'Campanha Gaúcha'],
           'Do sertão nordestino ao Pampa gaúcho: o vinho brasileiro atravessa o país.', ['br_vale_sao_francisco', 'br_serra_catarinense', 'br_serra_gaucha', 'br_campanha']),
      ], 'Mapa do Brasil aberto! Do sertão ao Pampa, sem pegar avião.', 'Você atravessou o Brasil do vinho. Bom demais da conta!'),
    ])

    # =================================================================
    # Chile na taça + Desafio do Passaporte
    # =================================================================
    cl_taca = country_unit('cltc_unit_chile_na_taca', 'cl', 'Chile na taça',
        'Juntando tudo: o que faz o Chile único (sem filoxera, entre a cordilheira e o mar), como ler um rótulo chileno e o Desafio do Passaporte do Chile.',
        'garrafa', 'cl', [{'type': 'star', 'x': s['x'], 'y': s['y']} for s in cl['spots']], cl['banner'], [
      lesson('cltc_lesson_island', 'Uma ilha de vinho',
        'Você vai entender as barreiras naturais do Chile e o que elas fazem pelos vinhedos.', [
        mp('cltc_ex_01', 'Ligue cada barreira natural do Chile à sua posição.', [
           ('Cordilheira dos Andes', 'A leste'), ('Oceano Pacífico', 'A oeste'), ('Deserto do Atacama', 'Ao norte'), ('Gelos da Patagônia', 'Ao sul')],
           'Cercado assim, o Chile é quase uma ilha para pragas. Foi isso que o protegeu da filoxera.', C('phylloxera', 'grafting')),
        tf('cltc_ex_02', 'o Chile é um dos raros países do vinho que não foram atingidos pela filoxera.', True,
           'Verdadeiro. Por isso muitas videiras chilenas crescem em pé-franco, com a própria raiz, sem enxerto.', C('phylloxera', 'grafting')),
        mc('cltc_ex_03', 'O que a corrente fria de Humboldt, no Pacífico, faz pelos vales costeiros do Chile?',
           ['Esfria o litoral e traz neblina, bom para brancos frescos e Pinot Noir', 'Esquenta a costa e acelera a colheita', 'Traz chuva o ano inteiro', 'Não tem efeito nenhum'],
           exp='É por isso que Casablanca, perto de Santiago, faz Sauvignon Blanc de clima frio mesmo estando numa latitude quente.', refs=['cl_casablanca'] + C('continental_vs_maritime')),
        mc('cltc_ex_04', 'Até 1994, a Carménère era confundida no Chile com qual uva?',
           ['Merlot', 'Malbec', 'Syrah', 'País'],
           exp='Em 1994 um ampelógrafo francês identificou que boa parte do "Merlot" chileno era Carménère, uva de Bordeaux que tinha sumido na Europa depois da filoxera.', refs=['carmenere', 'merlot', 'cl_colchagua']),
        mp('cltc_ex_05', 'Ligue os termos de zona que aparecem nos rótulos chilenos.', [
           ('Costa', 'Vinhedos perto do mar, mais frios'), ('Entre Cordilleras', 'O vale central, entre as duas serras'), ('Andes', 'Vinhedos no pé da cordilheira')],
           'Desde 2011 o rótulo chileno pode trazer essas zonas, que dizem mais sobre o clima do que a latitude.', C('wine_label', 'continental_vs_maritime', 'altitude')),
      ], '¡Hola! O Chile é tão protegido que parece ilha. Vem descobrir por quê.', 'Ilha do vinho explorada. ¡Salud!'),
      lesson('cltc_lesson_map_table', 'O Chile no mapa e na mesa',
        'Você vai localizar os quatro vales estudados e harmonizar vinhos chilenos com comida.', [
        map_choice('cltc_ex_06', 'Toque no vale das vinhas velhas de País e Moscatel, no sul.', 'cl', 'cl_itata', spots(CL_SPOTS, 'cl_itata'),
           'O Itata guarda vinhas antigas de secano, sem irrigação, plantadas desde a época colonial.', ['cl_itata', 'pais']),
        map_choice('cltc_ex_07', 'Toque no vale do Cabernet Sauvignon ao pé dos Andes, ao lado de Santiago.', 'cl', 'cl_maipo', spots(CL_SPOTS, 'cl_maipo'),
           'O Maipo é o berço das viñas históricas e do Cabernet chileno.', ['cl_maipo', 'cabernet_sauvignon']),
        od('cltc_ex_08', 'Ordene os vales do NORTE para o SUL.', ['Valle de Casablanca', 'Vale do Maipo', 'Vale de Colchagua', 'Vale do Itata'],
           'Casablanca fica entre Santiago e o mar; o Maipo, junto de Santiago; Colchagua, mais ao sul; o Itata, bem ao sul.', ['cl_casablanca', 'cl_maipo', 'cl_colchagua', 'cl_itata']),
        pc('cltc_ex_09', 'Um Sauvignon Blanc de Casablanca vai melhor com...', 'sauvignon_blanc',
           ['Mariscos e ceviche', 'Costela no bafo', 'Bolo de chocolate'], 'a',
           'Branco de clima frio, ácido e cítrico, com frutos do mar: o par que o Chile tem de sobra na costa.', ['sauvignon_blanc', 'seafood', 'cl_casablanca']),
        pc('cltc_ex_10', 'E um Carménère de Colchagua, com fruta madura e notas de pimentão, combina com...', 'carmenere',
           ['Empanada de carne ou pastel de choclo', 'Sushi', 'Salada de frutas'], 'a',
           'Tinto macio e especiado com os assados e empanadas chilenas. O pimentão do vinho conversa com o tempero.', ['carmenere', 'grilled_red_meat']),
      ], 'Mapa do Chile na mesa: comprido, fininho e cheio de vinho!', 'Vales no mapa e vinho na mesa. Chile completo!'),
    ])
    return inverno, br_taca, cl_taca

def passport(code, country_name, de, units, prefix):
    """20 questões tiradas das unidades do país (cópias com ids novos)."""
    pool = []
    for u in units:
        ex = [e for l in u['lessons'] if l['kind'] == 'core' for e in l['exercises']]
        k = max(1, len(ex) // 5)
        pool.append(ex[::k][:5])
    pick = []
    i = 0
    while len(pick) < 20 and any(pool):
        p = pool[i % len(pool)]
        if p: pick.append(p.pop(0))
        i += 1
    out = []
    for n, e in enumerate(pick, 1):
        c = __import__('copy').deepcopy(e); c['id'] = f'{prefix}_ex_{n:02d}'; out.append(c)
    return {'id': code, 'kind': 'checkpoint', 'title': f'Desafio do Passaporte: {country_name}',
            'objective': f'Prova de domínio do que você aprendeu {de}. Acerte 80% ou mais para carimbar o passaporte.',
            'minutes': 8, 'xp': 100, 'exercises': out,
            'lines': {'intro': f'Prova final {de}! Vinte perguntas, 80% para carimbar o passaporte. Você consegue!', 'outro': 'Prova entregue! Confere o passaporte.'}}

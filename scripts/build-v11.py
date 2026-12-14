# Conteúdo da versão 1.1 em src/data/game.json. Uso único: python3 scripts/build-v11.py
# (sai sem mudar nada se o conteúdo já existir).
# - Escola do Vinho (grátis) em duas partes:
#   1) O básico (8 unidades, do prático ao técnico) + Prova do básico (ev_basico), que abre os países:
#      Pedindo vinho sem medo, As seis categorias, O que é vinho, A uva manda, Uvas que abrem portas,
#      Cheiros e sabores, Adivinhe antes de abrir, Borbulhas, mesa e serviço.
#   2) Do vinhedo à mesa (segue grátis, em paralelo aos países): videira, terroir, colheita, adega,
#      doces e fortificados, defeitos, mitos, harmonização à brasileira e o Diploma no fim.
# - Argentina (Premium): unidades de San Juan, Salta e Patagônia, portadas dos seeds pesquisados
#   (knowledge/data/seed_*.sql, com fontes), antes de "Argentina na taça". Os vistos passam a usar essas unidades.
# - Brasil (Premium): "Vinhos de inverno: o Sudeste" e "Brasil na taça" com Desafio do Passaporte.
# - Chile (Premium): "Chile na taça" com Desafio do Passaporte.
# Pontos que pedem revisão de especialista: docs/revisao-conteudo-v11.md
import json, sys, re, copy, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts/v11'))
from escola_a import UNITS_A, NEW_CONCEPTS_A
from escola_b import UNITS_B, NEW_CONCEPTS_B
from escola_c import UNITS_C
import paises

P = ROOT / 'src/data/game.json'
G = json.loads(P.read_text())
if any(u['code'] == 'ev_u10' for u in G['units']):
    sys.exit('conteúdo v1.1 já existe; nada a fazer')
SEEDS = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/knowledge/data')

# ---------------- conceitos novos (e fichas do Caderno) ----------------
NEW_CONCEPTS = NEW_CONCEPTS_A + NEW_CONCEPTS_B + [
  ('double_pruning', 'brsd_unit_vinhos_de_inverno', 'Dupla poda', 'Técnica que poda a videira duas vezes para mudar o calendário: a colheita sai do verão chuvoso e vai para o inverno seco.', 'Como trocar a data de uma festa para fugir da época de chuva.', 'Permite vinho fino em áreas do Sudeste e do Brasil Central, com uvas sãs e noites frias.', 'Achar que a videira dá duas safras boas por ano com essa técnica: a primeira produção é descartada.'),
]
for slug, u, name, d_, an, ef, mi in NEW_CONCEPTS:
    G['concepts'].append({'slug': 'concept_' + slug, 'unit': u, 'name': name, 'def': d_, 'analogy': an, 'effect': ef, 'mistake': mi, 'related': []})
    G['pages'].append({'id': 'entry_concept_' + slug, 'region': None, 'concept': 'concept_' + slug, 'unit': u, 'section': 'entry', 'title': name,
                       'key': d_, 'body': f'{an}\n\n{ef}', 'remember': f'Erro comum: {mi}', 'secs': 50})
    G['names']['concept_' + slug] = name

# pairing_choice mostra "Na taça: <assunto>"; onde o assunto é o prato, a pergunta vira escolha simples
AS_CHOICE = {'ev_u11_l1_e5', 'ev_u11_l2_e5', 'ev_u15_l1_e1', 'ev_u15_l2_e1', 'ev_u15_l3_e1', 'ev_u15_l3_e4'}
def fix_choice(units):
    for u in units:
        for l in u['lessons']:
            for e in l['exercises']:
                if e['id'] in AS_CHOICE:
                    e['type'] = 'multiple_choice'
                    e['p'] = {'options': [{'id': o['id'], 'text': o['text']} for o in e['p']['options']], 'shuffle': True, 'correct_option_ids': e['p']['correct_option_ids']}
school_new = list(UNITS_A.values()) + list(UNITS_B.values()) + list(UNITS_C.values())

# ---------------- Escola ----------------
units = G['units']
U = {u['code']: u for u in units}
A, B, Cc = UNITS_A, UNITS_B, UNITS_C
# espumantes entram no módulo de serviço do básico; a unidade 12 fica só com doces, fortificados e laranja
bolhas = A['special']['lessons'].pop(0)
A['special']['title'] = 'Doces, fortificados e laranja'
A['special']['summary'] = 'Os vinhos "fora da curva": como nasce um vinho doce sem açúcar adicionado, o que é um fortificado (Porto, Jerez, Madeira) e por que existe vinho laranja.'
u09 = U['ev_u09']
diploma = next(l for l in u09['lessons'] if l['id'] == 'ev_diploma')
u09['lessons'] = [bolhas] + [l for l in u09['lessons'] if l['id'] != 'ev_diploma']
u09['title'] = 'Borbulhas, mesa e serviço'
u09['summary'] = 'Como as bolhas entram na garrafa, as regras de ouro da harmonização, a temperatura certa, a taça e o que fazer com a garrafa aberta. Termina com a Prova do básico, que abre os países.'
basic = [A['rest'], Cc['cats'], U['ar_u01'], U['ar_u02'], Cc['anchor'], U['ar_u10'], A['guess'], u09]
deep = [U['ev_u03'], U['ev_u04'], U['ev_u05'], U['ar_u08'], U['ar_u09'], A['special'], B['faults'], B['myths'], B['brpair']]
fix_choice(basic + deep)
# Prova do básico: 2 questões de cada unidade do básico (cópias com ids novos), 16 no total
pick = []
for u in basic:
    ex = [e for l in u['lessons'] if l['kind'] == 'core' for e in l['exercises'] if e['type'] != 'ordering']
    pick += [ex[1], ex[-2]]
prova = {'id': 'ev_basico', 'kind': 'checkpoint', 'title': 'Prova do básico',
         'objective': 'Prova com 16 perguntas do básico do vinho. Acerte 80% ou mais para abrir os países.',
         'minutes': 7, 'xp': 80, 'exercises': [dict(copy.deepcopy(e), id=f'ev_basico_e{n:02d}') for n, e in enumerate(pick, 1)],
         'lines': {'intro': 'Prova do básico! Passou, ganha o passaporte para os países. Bora?', 'outro': 'Prova entregue! Se passou, o mundo do vinho está aberto.'}, 'host': 'garrafa'}
u09['lessons'].append(prova)
B['brpair']['lessons'].append(diploma)
diploma['objective'] = 'Prova final com 15 perguntas de toda a Escola do Vinho. Acerte 80% ou mais para ganhar o diploma.'
school = basic + deep
G['school']['gate'] = {'lesson': 'ev_basico', 'passThreshold': 80}
G['school']['summary'] = ('Primeiro o básico, do restaurante à taça: categorias, uvas, como provar e servir. '
                          'Passe na Prova do básico para abrir os países. Depois, a Escola continua com vinhedo, adega, defeitos, mitos e o Diploma.')

# ---------------- Argentina: seeds de San Juan, Salta e Patagônia ----------------
sys.path.insert(0, str(ROOT / 'scripts/v11'))
from seedparse import parse_exercises, parse_unit
known = set(G['names']) | {c['slug'] for c in G['concepts']} | {a['slug'] for a in G['aromas']} | {r['slug'] for r in G['regions']}
def plain(v):
    if isinstance(v, dict):
        if set(v) <= {'pt-BR', 'en', 'es'} and 'pt-BR' in v: return v['pt-BR']
        return {k: plain(x) for k, x in v.items()}
    if isinstance(v, list): return [plain(x) for x in v]
    return v
ar = next(c for c in G['countries'] if c['slug'] == 'ar')
SEED_UNITS = [  # arquivo, mapa, host, falas por lição (intro, outro)
  ('seed_san_juan.sql', 'ar-san-juan', 'garrafa', 'San Juan: sol, vento e Syrah',
   'Os vales de San Juan, a Syrah e a Cereza, o vento Zonda e as bodegas de Tulum e Pedernal.',
   [('Chegamos a San Juan! Segura o chapéu, que aqui venta.', 'Vales no mapa. Agora vamos às uvas!'),
    ('Syrah e Cereza na mesa. Uma é estrela, a outra é coadjuvante de luxo.', 'Uvas de San Juan na ponta da língua!'),
    ('Sol, vento Zonda e bodegas. Bora fechar San Juan!', 'San Juan no passaporte. ¡Vamos!')]),
  ('seed_salta.sql', 'ar-salta', 'uva', 'Salta: Torrontés nas nuvens',
   'Os Valles Calchaquíes, o Torrontés Riojano e os vinhedos de altitude extrema, acima de 3.000 metros.',
   [('Sobe, sobe! Salta tem vinhedo quase encostando nas nuvens.', 'Valles Calchaquíes no mapa. Que vista!'),
    ('Torrontés e Tannat: uma perfumada, a outra cheia de tanino.', 'Duas uvas, dois temperamentos. Anotado!'),
    ('Deserto de altitude e bodegas centenárias. Bora?', 'Salta conquistada. Que ar rarefeito, hein?')]),
  ('seed_patagonia.sql', 'ar-patagonia', 'barril', 'Patagônia: vento, frio e Pinot Noir',
   'Descendo para o sul: Neuquén, Río Negro e Chubut, um terroir de latitude (e não de altitude) e o Pinot Noir do Alto Valle.',
   [('Agasalho na mala! A Patagônia é o fim do mapa do vinho argentino.', 'Três províncias no mapa. Brrr!'),
    ('Frio de latitude, vento forte e uva de casca grossa. Vamos entender.', 'Terroir patagônico decifrado!'),
    ('Pinot Noir e bodegas pioneiras. Última parada no sul!', 'Patagônia no passaporte. Que viagem!')]),
]
ar_new = []
for fname, map_, host, title, summary, lines in SEED_UNITS:
    src = (SEEDS / fname).read_text()
    meta = parse_unit(src)
    exs = parse_exercises(src)
    lessons = []
    for (lid, ltitle, obj, mins, xp), (intro, outro) in zip(meta['lessons'], lines):
        out = []
        for e in sorted([x for x in exs if x['lesson'] == lid], key=lambda x: x['order']):
            p = plain(e['payload'])
            if e['type'] == 'map_tap':
                opts = p['target_slugs'] + p.get('distractor_slugs', [])
                p = {'map': map_, 'hasSpots': False, 'target': p['target_slugs'][0],
                     'options': [{'slug': s, 'name': G['names'].get(s, s), 'x': None, 'y': None} for s in opts], 'maxAttempts': p.get('max_attempts', 2)}
            out.append({'id': e['id'], 'type': e['type'], 'prompt': e['prompt'], 'explanation': e['expl'], 'p': p, 'refs': [r for r in e['refs'] if r in known]})
        lessons.append({'id': lid, 'kind': 'core', 'title': ltitle, 'objective': obj, 'minutes': mins, 'xp': xp, 'exercises': out, 'lines': {'intro': intro, 'outro': outro}})
    ar_new.append({'code': meta['code'], 'country': 'ar', 'region': meta['region'], 'title': title, 'summary': summary, 'map': map_,
                   'pins': [{'type': 'star', 'x': 50, 'y': 30}, {'type': 'wine', 'x': 45, 'y': 55}], 'banner': ar['banner'], 'host': host, 'lessons': lessons})
VISA = {'sla_visa_salta': 'sla_unit_salta_torrontes_altitude', 'visa_sj_san_juan': 'sj_unit_san_juan_syrah', 'pat_visa_patagonia': 'pat_unit_patagonia_pinot'}
for mk in G['marks']:
    if mk['id'] in VISA: mk['unit'] = VISA[mk['id']]
ar_units = [u for u in units if u['country'] == 'ar']
i11 = next(i for i, u in enumerate(ar_units) if u['code'] == 'ar_u11')
ar_units = ar_units[:i11] + ar_new + ar_units[i11:]

# ---------------- Brasil e Chile ----------------
inverno, br_taca, cl_taca = paises.build(G)
fix_choice([inverno, br_taca, cl_taca])
br_units = [u for u in units if u['country'] == 'br'] + [inverno, br_taca]
cl_units = [u for u in units if u['country'] == 'cl'] + [cl_taca]
br_taca['lessons'].append(paises.passport('br_passport_challenge', 'Brasil', 'no Brasil', br_units[:-1], 'brpp'))
cl_taca['lessons'].append(paises.passport('cl_passport_challenge', 'Chile', 'no Chile', cl_units[:-1], 'clpp'))
for c in G['countries']:
    if c['slug'] in ('br', 'cl'): c['challenge'] = {'lesson': f"{c['slug']}_passport_challenge", 'passThreshold': 80}

others = [u for u in units if u['country'] not in ('escola', 'ar', 'br', 'cl')]
G['units'] = school + ar_units + br_units + cl_units + others

# ---------------- checagens ----------------
ids = [e['id'] for u in G['units'] for l in u['lessons'] for e in l['exercises']]
dup = {x for x in ids if ids.count(x) > 1}
assert not dup, f'id de exercício repetido: {dup}'
lids = [l['id'] for u in G['units'] for l in u['lessons']]
assert len(lids) == len(set(lids)), 'id de lição repetido'
known = set(G['names']) | {c['slug'] for c in G['concepts']} | {a['slug'] for a in G['aromas']} | {r['slug'] for r in G['regions']}
new_units = school_new + ar_new + [inverno, br_taca, cl_taca]
for u in new_units:
    assert u['host'] in ('uva', 'barril', 'taca', 'rolha', 'garrafa'), u['code']
    for l in u['lessons']:
        assert l.get('host') in (None, 'uva', 'barril', 'taca', 'rolha', 'garrafa'), l['id']
        for e in l['exercises']:
            for r in e['refs']:
                assert r in known or e['id'][:5] in ('brpp_', 'clpp_'), f'ref desconhecida {r} em {e["id"]}'
            if e['type'] == 'aroma_wheel':
                for a in e['p']['target_aroma_slugs'] + e['p']['distractor_aroma_slugs'] + e['p']['wheel_root_slugs']:
                    assert a in known, f'aroma {a} em {e["id"]}'
            if e['type'] == 'pairing_choice':
                assert e['p']['subject_slug'] in known, e['id']
            if e['type'] in ('multiple_choice', 'label_identify', 'pairing_choice'):
                oids = {o['id'] for o in e['p']['options']}
                assert set(e['p']['correct_option_ids']) <= oids, e['id']
P.write_text(json.dumps(G, ensure_ascii=False, separators=(',', ':')))
for u in new_units: print(u['country'], u['code'], u['title'], [len(l['exercises']) for l in u['lessons']])
print('escola:', [u['code'] for u in school])
print('ar:', [u['code'] for u in ar_units])

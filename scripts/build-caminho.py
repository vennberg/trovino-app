# Caminho da Escola do Vinho em 6 etapas + países como Desafios, em src/data/game.json.
# Uso: python3 scripts/build-caminho.py   (pode rodar de novo: sempre refaz as mesmas partes)
# - As lições da Escola são reescritas a partir de scripts/caminho/etapa*.py. Os ids das unidades e lições
#   continuam os mesmos (o progresso de quem já joga vale); os ids das perguntas são novos (cx_<lição>_<n>).
# - As provas (ev_basico, ev_diploma) só repetem perguntas que já apareceram nas lições.
# - Países: ordem do mais leve ao mais técnico, nível (1 a 3) e um selo por desafio.
# Revisão de especialista: docs/revisao-conteudo-caminho.md (gerado aqui).
import copy, json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts/caminho'))
sys.dont_write_bytecode = True
import etapa1, etapa2, etapa4, etapa5, etapa6

P = ROOT / 'src/data/game.json'
G = json.loads(P.read_text())
old = {u['code']: u for u in G['units']}

ETAPAS = [
  ('Escolher e pedir', 'Restaurante, ocasião e comida', ['ev_u10', 'ev_u16', 'ev_u09'], 'Pede sem medo', 'Conclua a etapa 1 da Escola: escolher, pedir e servir.', 'common'),
  ('Sentir o vinho', 'Olhar, cheirar e provar', ['ar_u10', 'ar_u02'], 'Paladar acordado', 'Conclua a etapa 2 da Escola: acidez, tanino, corpo e aromas.', 'common'),
  ('Reconhecer as uvas', 'As uvas famosas e as pistas do rótulo', ['ev_u17', 'ev_u11'], 'Detetive de uvas', 'Conclua a etapa 3 da Escola: uvas, clima e rótulo.', 'common'),
  ('Como nasce o vinho', 'Da uva à garrafa', ['ar_u01', 'ar_u08', 'ev_u12', 'ar_u09'], 'Amigo da vinícola', 'Conclua a etapa 4 da Escola: como o vinho é feito.', 'rare'),
  ('O vinhedo', 'A planta, a colheita, o solo e o clima', ['ev_u03', 'ev_u05', 'ev_u04'], 'Pé na terra', 'Conclua a etapa 5 da Escola: para que servem o solo, o clima e a altura.', 'rare'),
  ('Sommelier da turma', 'Defeitos, mitos e combinações difíceis', ['ev_u13', 'ev_u14', 'ev_u15'], 'Conselheiro da mesa', 'Conclua a etapa 6 da Escola, com o Diploma.', 'epic'),
]
NIVEL = {  # 1 leve, 2 médio, 3 expert
  'ar_u07': 1, 'sj_unit_san_juan_syrah': 2, 'sla_unit_salta_torrontes_altitude': 2, 'pat_unit_patagonia_pinot': 2,
  'ar_u04': 3, 'ar_u03': 3, 'ar_u05': 3, 'ar_u06': 3, 'ar_u11': 3,
  'brsg_unit_serra_gaucha': 1, 'brsf_unit_vinho_tropical': 1, 'brcg_unit_campanha_pampa': 2, 'brsc_unit_serra_catarinense_altitude': 2,
  'brsd_unit_vinhos_de_inverno': 2, 'brtc_unit_brasil_na_taca': 3,
  'clcg_unit_colchagua_carmenere': 1, 'clmp_unit_maipo': 2, 'clcb_unit_casablanca_costa_fria': 2, 'clit_unit_itata_vinhas_velhas': 3, 'cltc_unit_chile_na_taca': 3,
}
TITULOS = {'ar_u03': 'Solos de Mendoza', 'ar_u04': 'O clima argentino', 'ar_u05': 'Altitude: a escada dos Andes', 'ar_u06': 'Terroir argentino'}
SELO_NOVO = {  # desafios que ainda não tinham selo próprio
  'ar_u07': 'Fã do Malbec', 'ar_u03': 'Geólogo de Mendoza', 'ar_u04': 'Meteorologista dos Andes', 'ar_u05': 'Escalador dos Andes', 'ar_u06': 'Mestre do terroir', 'ar_u11': 'Argentina na taça',
  'brsd_unit_vinhos_de_inverno': 'Colheita de inverno', 'brtc_unit_brasil_na_taca': 'Brasil na taça', 'cltc_unit_chile_na_taca': 'Chile na taça',
}
# provas: (lição, nº da pergunta)
BASICO = [('ev_u10_l1', 1), ('ev_u10_l2', 2), ('ev_u10_l3', 3), ('ev_u16_l1', 4), ('ev_u16_l2', 1), ('ev_u16_l3', 2), ('ev_u09_l1', 2), ('ev_u09_l1', 5), ('ar10_lesson_pairing_temp', 2), ('ev_u09_l3', 3)]
DIPLOMA = [('ev_u16_l3', 6), ('ev_u09_l1', 4), ('ar10_lesson_structure', 4), ('ar_u02_l3', 2), ('ev_u17_l1', 6), ('ev_u11_l1', 4), ('ar_u01_l2', 2), ('ar_u08_l3', 1), ('ev_u12_l2', 2),
           ('ar9_lesson_inox_oak', 2), ('ev_u05_l1', 3), ('ev_u04_l1', 5), ('ev_u04_l2', 2), ('ev_u13_l1', 1), ('ev_u15_l2', 3)]

# ---------- Escola ----------
novas = {u['code']: u for m in (etapa1, etapa2, etapa4, etapa5, etapa6) for u in m.UNIDADES}
for u in novas.values():
    for l in u['lessons']:
        for n, q in enumerate(l['exercises'], 1):
            l['exercises'][n - 1] = {'id': f'cx_{l["id"]}_{n}', **{k: q[k] for k in ('type', 'prompt', 'explanation', 'p', 'refs')}}
            q['refs'][:] = list(dict.fromkeys(q['refs']))
ex = {q['id']: q for u in novas.values() for l in u['lessons'] for q in l['exercises']}
def prova(id, titulo, objetivo, minutos, xp, linhas, itens):
    qs = []
    for n, (l, k) in enumerate(itens, 1):
        q = copy.deepcopy(ex[f'cx_{l}_{k}']); q['id'] = f'cx_{id}_{n}'; qs.append(q)
    return {'id': id, 'kind': 'checkpoint', 'title': titulo, 'objective': objetivo, 'minutes': minutos, 'xp': xp, 'exercises': qs, 'lines': linhas, 'host': 'garrafa'}
novas['ev_u09']['lessons'].append(prova('ev_basico', 'Prova do básico', 'Dez perguntas do que você já viu até aqui. Acerte 80% ou mais para abrir os Desafios pelo mundo.', 5, 80,
    {'intro': 'Dez perguntinhas, só do que você já viu. Passou, os Desafios se abrem!', 'outro': 'Prova entregue! Se passou, o mundo do vinho está aberto.'}, BASICO))
novas['ev_u15']['lessons'].append(prova('ev_diploma', 'Diploma da Escola do Vinho', 'Quinze perguntas de toda a Escola do Vinho. Acerte 80% ou mais para ganhar o diploma.', 7, 40,
    {'intro': 'É dia de prova! Relaxa: eu tô aqui torcendo, com o rótulo e tudo.', 'outro': 'Diplomado! Esse diploma vai direto pro meu rótulo.'}, DIPLOMA))
escola = []
for _, _, codes, *_ in ETAPAS:
    for c in codes:
        u = {**{k: old[c][k] for k in old[c] if k not in ('title', 'summary', 'host', 'lessons')}, **novas[c]}
        for l in u['lessons']: l.setdefault('host', u['host'])
        escola.append(u)
assert {u['code'] for u in escola} == {u['code'] for u in G['units'] if u['country'] == 'escola'}, 'unidades da Escola mudaram'

# ---------- Desafios ----------
paises = []
for c in [c['slug'] for c in G['countries']]:
    us = [u for u in G['units'] if u['country'] == c]
    ordem = list(NIVEL)
    us.sort(key=lambda u: ordem.index(u['code']))
    for u in us:
        u['level'] = NIVEL[u['code']]
        u['title'] = TITULOS.get(u['code'], u['title'])
    paises += us

G['badges'] = [b for b in G['badges'] if not b['id'].startswith(('badge_stage_', 'badge_challenge_')) and b['id'] != 'badge_country_ar_explorer']
completo = lambda code: {'op': '>=', 'scope': {'unit': code}, 'value': 100, 'metric': 'lesson_completion_pct'}
selo = lambda id, cat, rar, nome, desc, rule, xp, alvo: {'id': id, 'cat': cat, 'rarity': rar, 'name': nome, 'desc': desc, 'rule': rule, 'xp': xp, 'hidden': False, 'target': alvo}
XP_SELO = {'common': 20, 'rare': 40, 'epic': 80}
stages = []
for n, (t, sub, codes, nome, desc, rar) in enumerate(ETAPAS, 1):
    G['badges'].append(selo(f'badge_stage_{n}', 'skill', rar, nome, desc, {'all': [completo(c) for c in codes]}, XP_SELO[rar], 'escola'))
    stages.append({'n': n, 'title': t, 'sub': sub, 'units': codes, 'seal': f'badge_stage_{n}'})
G['badges'].append(selo('badge_country_ar_explorer', 'country', 'rare', 'Explorador da Argentina', 'Complete todas as lições da Argentina.', {'op': '>=', 'scope': {'country': 'ar'}, 'value': 100, 'metric': 'lesson_completion_pct'}, 40, 'ar'))
regiao = {b['rule']['scope']['region']: b['id'] for b in G['badges'] if b['rule'].get('metric') == 'lesson_completion_pct' and b['rule'].get('scope', {}).get('region')}
for u in paises:
    if u['code'] in SELO_NOVO:
        rar = {1: 'common', 2: 'common', 3: 'rare'}[u['level']]
        G['badges'].append(selo('badge_challenge_' + u['code'], 'terroir', rar, SELO_NOVO[u['code']], f'Complete o desafio "{u["title"]}".', completo(u['code']), XP_SELO[rar], u['code']))
        u['seal'] = 'badge_challenge_' + u['code']
    else: u['seal'] = regiao[u['region']]
G['units'] = escola + paises
G['school'].update(stages=stages, summary='Do restaurante ao solo, um passo de cada vez. Você joga e aprende: não precisa ler nada antes. A Prova do básico, no fim da etapa 1, abre os Desafios pelo mundo.')

# ---------- conferência ----------
erros = []
refs_ok = set(G['names']) | {c['slug'] for c in G['concepts']}
vistos = set(); longas = total = 0; conta = {}
for u in G['units']:
    for l in u['lessons']:
        for q in l['exercises']:
            if q['id'] in vistos: erros.append(f'id repetido {q["id"]}')
            vistos.add(q['id'])
            if u['country'] != 'escola': continue
            for r in q['refs']:
                if r not in refs_ok: erros.append(f'{q["id"]}: ref desconhecida {r}')
                conta[r] = conta.get(r, 0) + (l['kind'] == 'core')
            p = q['p']
            if q['type'] in ('multiple_choice', 'pairing_choice'):
                ts = [len(o['text']) for o in p['options']]
                if len({o['text'] for o in p['options']}) != len(ts): erros.append(f'{q["id"]}: opções iguais')
                total += 1; longas += ts[0] > max(ts[1:]) + 3
            if q['type'] == 'match_pairs' and not any(all(len(x[s]['text'].split()) <= 4 for x in p['pairs']) for s in ('left', 'right')): erros.append(f'{q["id"]}: nenhum lado curto')
            if q['type'] == 'aroma_wheel':
                for r in p['distractor_aroma_slugs']:
                    if r not in refs_ok: erros.append(f'{q["id"]}: aroma {r}')
escola_codes = {u['code'] for u in escola}
for c in G['concepts']:
    if c['unit'] in escola_codes and conta.get(c['slug'], 0) < 2: erros.append(f'conceito com menos de 2 perguntas: {c["slug"]}')
print(f'{len(vistos)} perguntas; resposta certa é a mais longa em {longas}/{total} ({100 * longas // total}%)')
if erros: sys.exit('\n'.join(erros))

# ---------- lista para o especialista ----------
def resposta(q):
    p = q['p']
    if q['type'] == 'true_false': return 'Verdadeiro' if p['answer'] else 'Falso'
    if q['type'] == 'fill_blank': return p['text'].replace('___', f'**{p["blanks"][0]["accept"][0]}**')
    if q['type'] == 'match_pairs': return '; '.join(f'{a["left"]["text"]} = {a["right"]["text"]}' for a in p['pairs'])
    if q['type'] == 'ordering': return ' > '.join(i['text'] for i in p['items'])
    if q['type'] == 'aroma_wheel': return ', '.join(G['names'][a] for a in p['target_aroma_slugs'])
    return p['options'][0]['text']
md = ['# Revisão de especialista: caminho novo da Escola do Vinho', '', 'Gerado por `scripts/build-caminho.py`. Cada linha traz a pergunta, a resposta certa e a explicação que o jogador lê.',
      'As frases são simplificadas de propósito ("tende a", "costuma"). O que interessa marcar é o que está **errado**, não o que está incompleto.', '',
      '## Olhar com mais atenção', '',
      '- Temperaturas e prazos: branco e espumante gelados, tinto uns 20 minutos na geladeira, vinho aberto de 3 a 5 dias.', '- Queda de cerca de 6 graus a cada mil metros de altura.',
      '- Fortificados entre 15% e 22% de álcool.', '- "Suave" como doce no rótulo brasileiro e "brut" como seco.', '- Saúde: sulfitos, asma e dor de cabeça (Etapa 6, "E a dor de cabeça?").',
      '- Harmonizações brasileiras: feijoada, moqueca, pão de queijo, brigadeiro.', '- Bonarda e Syrah como próximas do Malbec; Carménère como próxima da Merlot.', '']
porcod = {u['code']: u for u in escola}
for st in stages:
    md += [f'## Etapa {st["n"]}: {st["title"]}', '']
    for c in st['units']:
        for l in porcod[c]['lessons']:
            if l['kind'] != 'core': continue
            md += [f'### {porcod[c]["title"]} · {l["title"]}', '']
            for n, q in enumerate(l['exercises'], 1): md.append(f'{n}. {q["prompt"]} **R:** {resposta(q)}. _{q["explanation"]}_')
            md.append('')
(ROOT / 'docs/revisao-conteudo-caminho.md').write_text('\n'.join(md))
P.write_text(json.dumps(G, ensure_ascii=False, separators=(',', ':')))

"""Formas curtas de escrever perguntas do caminho. A resposta certa vem sempre primeiro; o app embaralha."""
def M(prompt, certo, errados, porque, refs=''):
    ops = [certo] + errados
    return {'type': 'multiple_choice', 'prompt': prompt, 'explanation': porque, 'refs': refs.split(),
            'p': {'options': [{'id': 'abcd'[i], 'text': t} for i, t in enumerate(ops)], 'shuffle': True, 'correct_option_ids': ['a']}}
def V(frase, resposta, porque, refs=''):
    return {'type': 'true_false', 'prompt': 'Verdadeiro ou falso: ' + (frase if frase.startswith('Chardonnay') else frase[0].lower() + frase[1:]), 'explanation': porque, 'refs': refs.split(), 'p': {'answer': resposta}}
def F(texto, certo, errados, porque, refs=''):
    return {'type': 'fill_blank', 'prompt': 'Complete a frase.', 'explanation': porque, 'refs': refs.split(),
            'p': {'text': texto, 'blanks': [{'accept': [certo], 'word_bank': [certo] + errados, 'case_sensitive': False}]}}
def L(prompt, pares, porque, refs=''):
    return {'type': 'match_pairs', 'prompt': prompt, 'explanation': porque, 'refs': refs.split(),
            'p': {'pairs': [{'left': {'text': a}, 'right': {'text': b}} for a, b in pares]}}
def O(prompt, itens, porque, refs=''):
    ids = [f'i{n}' for n in range(len(itens))]
    return {'type': 'ordering', 'prompt': prompt, 'explanation': porque, 'refs': refs.split(),
            'p': {'items': [{'id': i, 'text': t} for i, t in zip(ids, itens)], 'correct_order': ids}}
def H(prompt, assunto, certo, errados, porque, refs='', prato=None):
    ops = [{'id': 'a', 'text': certo, **({'entity_slug': prato} if prato else {})}] + [{'id': 'bcd'[i], 'text': t} for i, t in enumerate(errados)]
    return {'type': 'pairing_choice', 'prompt': prompt, 'explanation': porque, 'refs': refs.split() + ([prato] if prato else []),
            'p': {'options': ops, 'subject_slug': assunto, 'correct_option_ids': ['a']}}
def A(prompt, certos, errados, porque, refs=''):
    pre = lambda xs: ['aroma_' + x for x in xs.split()]
    return {'type': 'aroma_wheel', 'prompt': prompt, 'explanation': porque, 'refs': refs.split() + pre(certos),
            'p': {'pick': 3, 'min_correct': 2, 'wheel_root_slugs': [], 'target_aroma_slugs': pre(certos), 'distractor_aroma_slugs': pre(errados)}}
def licao(id, titulo, objetivo, intro, outro, refs, perguntas):
    for q in perguntas: q['refs'] = q['refs'] or refs.split()
    return {'id': id, 'kind': 'core', 'title': titulo, 'objective': objetivo, 'minutes': 3, 'xp': 10, 'exercises': perguntas, 'lines': {'intro': intro, 'outro': outro}}
def unidade(code, titulo, resumo, host, licoes): return {'code': code, 'title': titulo, 'summary': resumo, 'host': host, 'lessons': licoes}

# ---------- Desafios (países) ----------
# Pontos dos mapas, em % da imagem. Lugar sem ponto: a pergunta vira escolha com o mapa em cima.
PONTOS = {
    'ar': {'mendoza': (42, 35.5), 'salta': (47, 11.5), 'sj_san_juan': (43, 25), 'pat_patagonia': (43, 56)},
    'ar-mendoza': {'valle_de_uco': (52, 52), 'lujan_de_cuyo': (44, 32), 'maipu': (73, 39)},
    'br': {'br_vale_sao_francisco': (68, 23), 'br_serra_gaucha': (38, 66.5), 'br_campanha': (27, 77), 'br_serra_catarinense': (51.5, 56)},
    'br-campanha': {'brcg_candiota': (76, 66), 'brcg_santana_do_livramento': (32, 25), 'brcg_bage': (35, 54), 'brcg_dom_pedrito': (67, 41)},
    'cl': {'cl_casablanca': (44, 15.5), 'cl_maipo': (55, 36), 'cl_colchagua': (53, 53), 'cl_itata': (42, 73.5)},
}
def T(mapa, prompt, alvo, outros, porque, refs=''):
    """Tocar no mapa. Os nomes dos lugares entram no build, a partir de G['names']."""
    slugs = [alvo] + outros.split(); pontos = PONTOS.get(mapa, {})
    tem = all(s in pontos for s in slugs)
    return {'type': 'map_tap', 'prompt': prompt, 'explanation': porque, 'refs': [alvo] + refs.split(),
            'p': {'map': mapa, 'hasSpots': tem, 'target': alvo, 'maxAttempts': 2,
                  'options': [{'slug': s, 'name': None, 'x': pontos[s][0] if tem else None, 'y': pontos[s][1] if tem else None} for s in slugs]}}
def R(prompt, rotulo, certo, errados, porque, refs=''):
    """Ler o rótulo. rotulo = 'produtor | vinho | uva | região | contrarrótulo' (os dois últimos são opcionais)."""
    campos = ['producer_text', 'wine_text', 'grape_text', 'region_text', 'back_label_text']
    q = M(prompt, certo, errados, porque, refs)
    return {**q, 'type': 'label_identify', 'p': {'label': {'render': 'generic_illustrated', 'uses_real_logo': False, **{c: v.strip() for c, v in zip(campos, rotulo.split('|')) if v.strip()}},
            'options': q['p']['options'], 'correct_option_ids': ['a']}}

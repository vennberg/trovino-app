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

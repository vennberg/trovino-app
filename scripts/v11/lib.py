import json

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


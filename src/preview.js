// Prévia da ficha para aprovação (VITE_PREVIEW=1 VITE_DEMO=ficha). Não entra no app: sem a variável, este arquivo não faz nada.
// ?tela=ficha (padrão) | duvida | jantar | jantar-vinho | inicio | barrica
import vinhos from './preview-vinhos.json';

if (import.meta.env.VITE_DEMO === 'ficha') {
  // a prévia divide o endereço com outras versões do Trovino: guarda tudo com nome próprio, para não mexer nelas
  const P = 'ficha:', { getItem, setItem, removeItem } = Storage.prototype;
  Storage.prototype.getItem = function (k) { return getItem.call(this, P + k); };
  Storage.prototype.setItem = function (k, v) { return setItem.call(this, P + k, v); };
  Storage.prototype.removeItem = function (k) { return removeItem.call(this, P + k); };

  const by = t => vinhos.find(w => w.name === t);
  const now = Date.now(), day = 864e5;
  const scan = (n, rating, d) => ({ ...by(n), scan: null, rating, at: now - d * day, vintage: null });
  localStorage.setItem('trovino3-age', 'ok');
  localStorage.setItem('trovino3-guest', '1');
  const base = JSON.parse(localStorage.getItem('trovino3') || 'null');
  if (!base) {
    const garrafa = (n, vintage, qty) => { const w = by(n); return { ...w, key: `${w.id}@${vintage}`, wineKey: w.id, vintage, qty, from: 2024, to: 2029, addedAt: now - 9 * day, opened: [] }; };
    localStorage.setItem('trovino3', JSON.stringify({
      v: 3, profile: { name: 'Prévia', level: 'novo' }, xp: 240,
      scans: [scan('Bico Amarelo', 5, 2), scan('Nature Rosé', 4, 6), scan('U Red Blend', 2, 9), scan('Vinho Verde', 4, 12)],
      cellar: Object.fromEntries([garrafa('Cabernet-Malbec', 2021, 2), garrafa('Parte 2 Chardonnay', 2023, 1), garrafa('Porca de Murça', 2022, 1)].map(b => [b.key, b]))
    }));
  }
  window.__trovinoCatalog = vinhos;
  window.__trovinoProduct = Object.fromEntries(vinhos.map(w => [w.id, w.photo]));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  window.__trovinoBarrica = async b => {
    await wait(1400);
    if (b.action === 'dish') return { found: true, dish: b.image ? 'Prato de exemplo: moqueca' : b.text, fams: ['branco', 'rose', 'espumante'], body: 4, tannin: 1, acidity: 3, reason: 'O leite de coco e o dendê são ricos. Um branco com corpo acompanha sem brigar com o peixe.', tip: 'Na prévia a resposta é sempre esta. No app, a IA olha o seu prato.' };
    const q = b.question.toLowerCase();
    if (!b.wine) return { answer: `${/guardar/.test(q) ? 'Poucos. Guarde tintos encorpados, com bastante tanino e acidez, como um bom Cabernet Sauvignon. Tanino é o que deixa a boca seca. A maioria dos brancos e rosés é melhor jovem.'
      : /seco/.test(q) ? 'Vinho seco é o que quase não tem açúcar. Não tem a ver com a sensação de boca seca, que vem do tanino da casca da uva.'
      : 'Comece por um vinho leve e fresco, como um Sauvignon Blanc ou um Pinot Noir. Leve quer dizer que ele não pesa na boca.'} (resposta de exemplo da prévia)` };
    const a = /decant/.test(q) ? 'Não precisa. Decantar é deixar o vinho respirar numa jarra, e isso ajuda mais os tintos encorpados. Espumante perderia as bolhas.'
      : /tempo|dura|aberto/.test(q) ? 'De 1 a 3 dias na geladeira, com uma tampa própria para espumante. Sem ela, as bolhas vão embora de um dia para o outro.'
      : /ta[çc]a/.test(q) ? 'Uma taça de vinho branco funciona muito bem: guarda as bolhas e deixa sentir o cheiro. A taça comprida é bonita, mas esconde os aromas.'
      : 'Aqui eu responderia a sua pergunta sobre este vinho.';
    return { answer: `${a} (resposta de exemplo da prévia)` };
  };
  window.__trovinoScan = async b => { await wait(700); return { ok: true, wine: b.action === 'fix' ? { ...by('Bico Amarelo'), id: 'corrigido', producer: b.producer, name: b.name } : undefined }; };

  const tela = new URLSearchParams(location.search).get('tela') || 'ficha';
  const rio = { ...by('Rio Sol Rosé Brut'), wine_id: by('Rio Sol Rosé Brut').id };
  const bico = by('Bico Amarelo');
  window.__trovinoStart = {
    ficha: { name: 'scan', params: { open: rio } },
    duvida: { name: 'scan', params: { open: { ...bico, wine_id: bico.id, scan: 'previa', doubt: true, read: { producer: null, name: 'Pico Amarillo' } } } },
    barrica: { name: 'barrica', params: {} },
    jantar: { name: 'jantar', params: {} },
    'jantar-vinho': { name: 'jantar', params: { wine: rio } }
  }[tela];
}

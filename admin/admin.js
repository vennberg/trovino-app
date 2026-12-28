// trovino.io/admin/ · cadastro dos vinhos e dos links de afiliado (Amazon / Mercado Livre) que o app mostra.
// Usa a mesma conta do app (Supabase Auth). Quem pode mexer é decidido no banco: só quem está em
// public.app_admins passa pelas regras (RLS) de wine_offers (ver supabase/offers-admin.sql).
// Não há senha nem chave secreta aqui: a chave abaixo é a pública do app.
import { createClient } from '@supabase/supabase-js';
import { AMAZON_TAG, amazonSearchUrl, anyWineRow, isAnyWine, isPlainAmazonUrl, mercadoLivreSearchUrl, norm, offerMatches, PLAIN_AMAZON_MSG } from '../src/game/affiliate.js';

const SB_URL = 'https://yhdrhezjhuvpgdxettyv.supabase.co';
const SB_KEY = 'sb_publishable_utQOrmbL57vNag92NTDiNg_wBBb33Cm';
const DOMAIN = 'usuarios.trovino.app';
const BUCKET = 'wine-photos';
const STORE = { amazon: 'Amazon', mercadolivre: 'Mercado Livre' };

const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'trovino-admin' } });

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const brl = v => (v != null ? Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'sem preço');
const parsePrice = t => {
  const s = String(t || '').replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};
const photoUrl = path => (path ? sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null);
const storeOf = url => (/amzn\.|amazon[./]/i.test(url) ? 'amazon' : /mercadoli[bv]re|meli\.|mlb/i.test(url) ? 'mercadolivre' : null);

let toastT;
const toast = (msg, bad) => {
  const t = $('#toast');
  t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : '');
  clearTimeout(toastT); toastT = setTimeout(() => (t.className = 'toast'), 3200);
};

/* ---------------- entrar / sair ---------------- */
async function enter(session) {
  const { data: admin, error } = await sb.rpc('trovino_is_admin');
  if (error || !admin) {
    await sb.auth.signOut();
    showLogin(error ? 'Não consegui conferir se a conta é de administrador: ' + error.message : `A conta ${session.user.email} entrou, mas não é de administrador.`);
    return;
  }
  $('#who').textContent = (session.user.email || '').replace('@' + DOMAIN, '');
  $('#login').hidden = true; $('#app').hidden = false;
  load();
}
function showLogin(err = '') {
  $('#app').hidden = true; $('#login').hidden = false;
  $('#login-err').textContent = err;
}
$('#login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const u = String(fd.get('user')).trim().toLowerCase();
  const email = u.includes('@') ? u : `${u}@${DOMAIN}`;
  const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'Entrando…';
  $('#login-err').textContent = '';
  let data, error;
  try { ({ data, error } = await sb.auth.signInWithPassword({ email, password: String(fd.get('pass')) })); }
  catch (x) { error = x; }
  btn.disabled = false; btn.textContent = 'Entrar';
  if (error) { $('#login-err').textContent = /invalid/i.test(error.message) ? `Usuário ou senha incorretos (conta ${email}).` : 'Não foi possível entrar: ' + error.message; return; }
  e.target.reset();
  enter(data.session);
});
$('#logout').addEventListener('click', async () => { await sb.auth.signOut(); rows = []; showLogin(); });

/* ---------------- lista ---------------- */
let rows = [];
let anyWine = null;     // linha "*": busca na Amazon para quem não tem link (ver affiliate.js)
let scanned = [];       // vinhos do catálogo, dos mais escaneados para os menos
let scannedErr = false;
let view = 'links';     // 'links' | 'todo'
let catalogPhotos = {}; // label_wines.id -> url da foto
const keyOf = o => (o.wine_id ? 'w:' + o.wine_id : 'n:' + norm(`${o.producer || ''}|${o.name}`));

async function load() {
  const { data, error } = await sb.from('wine_offers').select('*').order('created_at', { ascending: false }).limit(5000);
  if (error) { $('#summary').textContent = 'Não consegui carregar os links.'; toast(error.message, true); return; }
  anyWine = (data || []).find(isAnyWine) || null;
  rows = (data || []).filter(o => !isAnyWine(o));
  const ids = [...new Set(rows.map(o => o.wine_id).filter(id => id && !/^n:/.test(id)))];
  if (ids.length) {
    const { data: w } = await sb.from('label_wines').select('id, photo_path, product_photo_path').in('id', ids);
    catalogPhotos = Object.fromEntries((w || []).map(x => [String(x.id), photoUrl(x.product_photo_path || x.photo_path)]));
  }
  const s = await sb.from('label_wines').select('id, producer, name, country, photo_path, product_photo_path, scans_count')
    .order('scans_count', { ascending: false }).order('id').limit(500);
  scannedErr = !!s.error;
  scanned = (s.data || []).map(w => ({ ...w, photo: photoUrl(w.product_photo_path || w.photo_path) }));
  render();
}

/* vinhos escaneados sem link ativo na loja do filtro (ou em nenhuma, sem filtro) */
function todo() {
  const on = rows.filter(o => o.active), st = $('#f-store').value, q = norm($('#q').value);
  return scanned
    .map(w => { const has = new Set(on.filter(o => offerMatches(o, w)).map(o => o.store)); return { ...w, missing: Object.keys(STORE).filter(s => !has.has(s)) }; })
    .filter(w => (st ? w.missing.includes(st) : w.missing.length === Object.keys(STORE).length) && (!q || norm(`${w.producer || ''} ${w.name}`).includes(q)));
}
const SEARCH = { amazon: amazonSearchUrl, mercadolivre: mercadoLivreSearchUrl };
function renderTodo() {
  const list = todo();
  $('#list').innerHTML = scannedErr ? '<p class="err">Não consegui carregar os vinhos escaneados. Recarregue a página.</p>'
    : !list.length ? '<p class="muted">Nenhum vinho sem link com esses filtros.</p>'
    : list.map(w => `<article class="card wine">
      <div class="wine-img">${w.photo ? `<img src="${esc(w.photo)}" alt="" loading="lazy" />` : '<span>sem foto</span>'}</div>
      <div class="wine-main">
        <div class="wine-title">
          <div><small class="muted">${esc([w.producer || 'Produtor não informado', w.country].filter(Boolean).join(' · '))}</small><h3>${esc(w.name)}</h3></div>
          <span class="tag scans">${Number(w.scans_count) === 1 ? '1 leitura' : `${Number(w.scans_count) || 0} leituras`}</span>
        </div>
        ${w.missing.map(s => `<div class="todo-store">
          <span class="store ${s}">${STORE[s]}</span>
          <a class="btn ghost sm" href="${esc(SEARCH[s](w))}" target="_blank" rel="noopener noreferrer">Procurar ↗</a>
          <button class="btn sm" type="button" data-new="${esc(w.id)}" data-store="${s}">Colar link</button>
        </div>`).join('')}
      </div>
    </article>`).join('');
}

function groups() {
  const q = norm($('#q').value), st = $('#f-store').value, ss = $('#f-status').value;
  const map = new Map();
  for (const o of rows) {
    const k = keyOf(o);
    if (!map.has(k)) map.set(k, { key: k, producer: o.producer, name: o.name, wine_id: o.wine_id, offers: [] });
    map.get(k).offers.push(o);
  }
  return [...map.values()]
    .map(g => ({ ...g, shown: g.offers.filter(o => (!st || o.store === st) && (!ss || (ss === 'on') === !!o.active)) }))
    .filter(g => g.shown.length && (!q || norm(`${g.producer || ''} ${g.name}`).includes(q)))
    .sort((a, b) => norm(a.name).localeCompare(norm(b.name)));
}

function render() {
  $('#any-wine').checked = !!anyWine?.active;
  $('#n-todo').textContent = scannedErr ? '' : `(${todo().length})`;
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-selected', b.dataset.view === view));
  $('#f-status').hidden = view === 'todo'; $('#todo-hint').hidden = view !== 'todo';
  const gs = groups();
  const total = new Set(rows.map(keyOf)).size;
  const on = rows.filter(o => o.active).length;
  $('#summary').textContent = `${total} ${total === 1 ? 'vinho' : 'vinhos'} · ${rows.length} ${rows.length === 1 ? 'link' : 'links'} (${on} ativos)`;
  if (view === 'todo') return renderTodo();
  if (!rows.length) { $('#list').innerHTML = '<div class="empty card"><b>Nenhum vinho ainda.</b><p class="muted">Clique em “+ Novo vinho” para cadastrar o primeiro link de afiliado.</p></div>'; return; }
  if (!gs.length) { $('#list').innerHTML = '<p class="muted">Nada encontrado com esses filtros.</p>'; return; }
  $('#list').innerHTML = gs.map(g => {
    const img = g.offers.find(o => o.image_url)?.image_url || (g.wine_id && catalogPhotos[String(g.wine_id)]);
    const missing = Object.keys(STORE).filter(s => !g.offers.some(o => o.store === s));
    return `<article class="card wine">
      <div class="wine-img">${img ? `<img src="${esc(img)}" alt="" loading="lazy" />` : '<span>sem foto</span>'}</div>
      <div class="wine-main">
        <div class="wine-title">
          <div><small class="muted">${esc(g.producer || 'Produtor não informado')}</small><h3>${esc(g.name)}</h3></div>
          ${g.wine_id ? '<span class="tag ok">no catálogo</span>' : ''}
        </div>
        <ul class="offers">${g.shown.map(o => `
          <li class="${o.active ? '' : 'off'}">
            <span class="store ${o.store}">${STORE[o.store] || o.store}</span>
            <span class="price">${o.store === 'amazon' ? '' : brl(o.price)}</span>
            <a class="url muted" href="${esc(o.url)}" target="_blank" rel="noopener noreferrer" title="${esc(o.url)}">${esc(o.url.replace(/^https:\/\//, ''))}</a>
            <label class="switch" title="${o.active ? 'Ativo: aparece no app' : 'Pausado: não aparece no app'}"><input type="checkbox" data-toggle="${o.id}" ${o.active ? 'checked' : ''} /><i></i></label>
            <button class="btn ghost sm" type="button" data-edit="${o.id}">Editar</button>
          </li>`).join('')}
        </ul>
        ${missing.length ? `<div class="add-more">${missing.map(s => `<button class="btn ghost sm" type="button" data-add="${esc(g.key)}" data-store="${s}">+ Link ${STORE[s]}</button>`).join('')}</div>` : ''}
      </div>
    </article>`;
  }).join('');
}
['#q', '#f-store', '#f-status'].forEach(s => $(s).addEventListener('input', render));

$('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) { view = b.dataset.view; render(); } });
$('#any-wine').addEventListener('change', async e => {
  const t = e.target, on = t.checked;
  t.disabled = true;
  const { data, error } = await (anyWine ? sb.from('wine_offers').update({ active: on }).eq('id', anyWine.id) : sb.from('wine_offers').insert(anyWineRow(on))).select().single();
  t.disabled = false;
  if (error) { t.checked = !on; return toast('Não consegui mudar: ' + error.message, true); }
  anyWine = data;
  toast(on ? 'Busca na Amazon ligada no app.' : 'Busca na Amazon desligada no app.');
});

$('#list').addEventListener('click', e => {
  const nw = e.target.closest('[data-new]');
  if (nw) {
    const w = scanned.find(x => String(x.id) === nw.dataset.new);
    return openForm({ producer: w.producer, name: w.name, wine_id: w.id, store: nw.dataset.store, active: true, _photo: w.photo });
  }
  const ed = e.target.closest('[data-edit]');
  if (ed) return openForm(rows.find(o => String(o.id) === ed.dataset.edit));
  const add = e.target.closest('[data-add]');
  if (add) {
    const base = rows.find(o => keyOf(o) === add.dataset.add);
    return openForm({ producer: base.producer, name: base.name, wine_id: base.wine_id, image_url: base.image_url, store: add.dataset.store, active: true, _photo: catalogPhotos[String(base.wine_id)] });
  }
});
$('#list').addEventListener('change', async e => {
  const t = e.target.closest('[data-toggle]');
  if (!t) return;
  const o = rows.find(x => String(x.id) === t.dataset.toggle);
  const { error } = await sb.from('wine_offers').update({ active: t.checked }).eq('id', o.id);
  if (error) { t.checked = !t.checked; return toast('Não consegui mudar: ' + error.message, true); }
  o.active = t.checked; render();
  toast(t.checked ? 'Link ativo: aparece no app.' : 'Link pausado: some do app.');
});

/* ---------------- formulário ---------------- */
const dlg = $('#dlg'), form = $('#form');
let editing = null;   // oferta em edição (ou null para nova)
let picked = null;    // vinho do catálogo { id, producer, name, photo }

function setPicked(w) {
  picked = w;
  $('#picked').hidden = !w; $('#catalog').hidden = !!w;
  $('#manual').hidden = !!w; $('#manual-hint').hidden = !!w;
  if (w) {
    $('#picked-img').src = w.photo || '../img/logo-mark.svg';
    $('#picked-prod').textContent = w.producer || 'Produtor não informado';
    $('#picked-name').textContent = w.name;
    form.producer.value = w.producer || ''; form.name.value = w.name;
  }
  $('#hits').innerHTML = ''; $('#cat-q').value = '';
}
function setPreview() {
  const u = form.image_url.value.trim();
  $('#photo-prev').innerHTML = /^https:\/\//.test(u) ? `<img src="${esc(u)}" alt="" />` : 'sem foto';
}

function openForm(o = null) {
  editing = o?.id ? o : null;
  form.reset();
  $('#form-err').textContent = '';
  $('#dlg-title').textContent = editing ? 'Editar link' : o ? 'Novo link para este vinho' : 'Novo vinho';
  $('#del').hidden = !editing;
  form.producer.value = o?.producer || '';
  form.name.value = o?.name || '';
  form.store.value = o?.store || 'amazon';
  form.url.value = o?.url || '';
  form.price.value = o?.price != null ? String(o.price).replace('.', ',') : '';
  form.active.checked = o ? !!o.active : true;
  form.image_url.value = o?.image_url || '';
  setPicked(o?.wine_id ? { id: o.wine_id, producer: o.producer, name: o.name, photo: o._photo || catalogPhotos[String(o.wine_id)] } : null);
  setPreview(); syncStore();
  dlg.showModal();
  (o?.name ? form.url : $('#cat-q')).focus();
}
$('#new').addEventListener('click', () => openForm());
dlg.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === dlg) dlg.close(); });
$('#unpick').addEventListener('click', () => { setPicked(null); form.producer.focus(); });
form.image_url.addEventListener('input', setPreview);
$('#clear-img').addEventListener('click', () => { form.image_url.value = ''; setPreview(); });
// Amazon: sem preço digitado (regra dela)
function syncStore() {
  const amazon = form.store.value === 'amazon';
  $('#price-field').hidden = amazon; $('#amazon-hint').hidden = !amazon;
  form.url.placeholder = amazon ? 'https://amzn.to/…' : 'https://mercadolivre.com/sec/…';
}
form.addEventListener('change', syncStore);
form.url.addEventListener('input', () => { const s = storeOf(form.url.value); if (s) form.store.value = s; syncStore(); });
form.url.addEventListener('input', () => { $('#form-err').textContent = isPlainAmazonUrl(form.url.value) ? PLAIN_AMAZON_MSG : ''; });

// busca no catálogo de vinhos escaneados (label_wines)
let catT;
$('#cat-q').addEventListener('input', () => {
  clearTimeout(catT);
  const t = $('#cat-q').value.trim().replace(/[%,()]/g, ' ');
  if (t.length < 2) { $('#hits').innerHTML = ''; return; }
  catT = setTimeout(async () => {
    const { data } = await sb.from('label_wines').select('id, producer, name, country, photo_path, product_photo_path, scans_count')
      .or(`name.ilike.%${t}%,producer.ilike.%${t}%`).order('scans_count', { ascending: false }).limit(8);
    const list = (data || []).map(w => ({ ...w, photo: photoUrl(w.product_photo_path || w.photo_path) }));
    $('#hits').innerHTML = list.length
      ? list.map((w, i) => `<button type="button" class="hit" data-i="${i}">${w.photo ? `<img src="${esc(w.photo)}" alt="" />` : '<span class="ph"></span>'}<span><b>${esc(w.name)}</b><small class="muted">${esc([w.producer, w.country].filter(Boolean).join(' · '))}</small></span></button>`).join('')
      : '<p class="muted small">Nenhum vinho escaneado com esse nome. Preencha produtor e nome abaixo.</p>';
    $('#hits').onclick = e => { const b = e.target.closest('[data-i]'); if (b) setPicked(list[+b.dataset.i]); };
  }, 280);
});

// envio de foto: vai para wine-photos/<seu id>/products/
$('#upload-btn').addEventListener('click', () => $('#file').click());
$('#file').addEventListener('change', async e => {
  const file = e.target.files?.[0]; e.target.value = '';
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) return toast('A foto passa de 2 MB.', true);
  const btn = $('#upload-btn'); btn.disabled = true; btn.textContent = 'Enviando…';
  try {
    const { data: u } = await sb.auth.getUser();
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${u.user.id}/products/${Date.now()}.${ext}`;
    const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'image/jpeg', upsert: false });
    if (error) throw error;
    form.image_url.value = photoUrl(path); setPreview();
  } catch (err) { toast('Foto não enviada: ' + err.message, true); }
  btn.disabled = false; btn.textContent = 'Enviar arquivo';
});

form.addEventListener('submit', async e => {
  e.preventDefault();
  const err = m => ($('#form-err').textContent = m);
  const name = form.name.value.trim(), url = form.url.value.trim(), img = form.image_url.value.trim();
  if (name.length < 2) return err('Escreva o nome do vinho.');
  if (!/^https:\/\/\S+$/.test(url)) return err('O link de afiliado precisa começar com https://');
  if (isPlainAmazonUrl(url)) return err(PLAIN_AMAZON_MSG);
  if (img && !/^https:\/\/\S+$/.test(img)) return err('O link da foto precisa começar com https://');
  const row = {
    producer: form.producer.value.trim() || null, name, store: form.store.value, url,
    price: form.store.value === 'amazon' ? null : parsePrice(form.price.value), wine_id: picked?.id ? String(picked.id) : null,
    active: form.active.checked, image_url: img || null
  };
  const btn = $('#save'); btn.disabled = true; btn.textContent = 'Salvando…';
  const { error } = editing ? await sb.from('wine_offers').update(row).eq('id', editing.id) : await sb.from('wine_offers').insert(row);
  btn.disabled = false; btn.textContent = 'Salvar';
  if (error) return err(/row-level|permission/i.test(error.message) ? 'Sua conta não tem permissão de administrador.' : 'Não salvou: ' + error.message);
  dlg.close();
  toast(editing ? 'Link atualizado.' : 'Link salvo. Já aparece na ficha desse vinho no app.');
  load();
});

$('#del').addEventListener('click', async () => {
  if (!editing || !confirm(`Apagar o link da ${STORE[editing.store]} de ${editing.name}?`)) return;
  const { error } = await sb.from('wine_offers').delete().eq('id', editing.id);
  if (error) return ($('#form-err').textContent = 'Não consegui apagar: ' + error.message);
  dlg.close(); toast('Link apagado.'); load();
});

$('#tag').textContent = AMAZON_TAG;

/* ---------------- início ---------------- */
sb.auth.getSession().then(({ data }) => (data?.session ? enter(data.session) : showLogin()));

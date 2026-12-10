/* trovino.io · menu, mascotes falantes e formulário de contato. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const all = (s, el = document) => [...el.querySelectorAll(s)];

  /* menu do celular */
  const btn = $('.menu-btn'), menu = $('#menu');
  const setMenu = open => {
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  btn.addEventListener('click', () => setMenu(menu.hidden));
  all('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* mascotes do topo: sobem da borda, depois balançam; tocar faz falar */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bubble = $('.bubble');
  let hideT;
  all('.m').forEach(m => {
    const img = $('img', m);
    const up = () => m.classList.add('up');
    if (reduce) up(); else img.addEventListener('animationend', e => { if (e.animationName === 'rise') up(); });
    setTimeout(up, 2500); // garantia, se a animação não rodar
    m.addEventListener('click', () => {
      m.classList.remove('jump'); void m.offsetWidth; m.classList.add('jump');
      bubble.textContent = m.dataset.line;
      const r = m.getBoundingClientRect(), p = m.parentElement.getBoundingClientRect();
      const x = Math.min(Math.max(r.left + r.width / 2 - p.left, 180), p.width - 180);
      bubble.style.left = (innerWidth < 640 ? p.width / 2 : x) + 'px';
      bubble.classList.add('on');
      clearTimeout(hideT); hideT = setTimeout(() => bubble.classList.remove('on'), 2800);
    });
    img.addEventListener('animationend', e => { if (e.animationName === 'hop') m.classList.remove('jump'); });
  });

  /* cartões dos mascotes */
  all('.pal').forEach(p => {
    const say = document.createElement('span');
    say.className = 'say'; say.setAttribute('aria-live', 'polite'); say.textContent = p.dataset.say;
    p.appendChild(say);
    let t;
    p.addEventListener('click', () => {
      all('.pal .say.on').forEach(s => s !== say && s.classList.remove('on'));
      p.classList.remove('jump'); void p.offsetWidth; p.classList.add('jump');
      say.classList.add('on'); clearTimeout(t); t = setTimeout(() => say.classList.remove('on'), 2600);
    });
  });

  /* links que já escolhem o assunto do formulário */
  const form = $('#form'), assunto = $('#f-assunto'), wEmpresa = $('#w-empresa');
  const msgLabel = $('label[for=f-msg]');
  const syncEmpresa = () => {
    wEmpresa.hidden = !['Parceria', 'Imprensa'].includes(assunto.value);
    msgLabel.innerHTML = assunto.value === 'Lançamento' ? 'Mensagem <span class="opt">(opcional)</span>' : 'Mensagem';
  };
  assunto.addEventListener('change', syncEmpresa); syncEmpresa();
  all('[data-assunto]').forEach(a => a.addEventListener('click', () => {
    assunto.value = a.dataset.assunto; syncEmpresa();
    setTimeout(() => $('#f-nome').focus({ preventScroll: true }), 700);
  }));

  /* envio: grava na tabela site_contatos do Supabase (só inserção, ver supabase/site-contatos.sql).
     Se não der, oferece o e-mail já preenchido. */
  const SB = 'https://yhdrhezjhuvpgdxettyv.supabase.co';
  const KEY = 'sb_publishable_utQOrmbL57vNag92NTDiNg_wBBb33Cm';
  const MAIL = 'vennberg+trovino@gmail.com';
  const status = $('.form-status', form);
  const rules = [
    ['#f-nome', '#e-nome', v => v.trim().length >= 2 || 'Diga como podemos te chamar.'],
    ['#f-email', '#e-email', v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Confira o e-mail: falta alguma parte.'],
    ['#f-msg', '#e-msg', v => assunto.value === 'Lançamento' || v.trim().length >= 10 || 'Conte um pouco mais (10 letras ou mais).']
  ];
  const check = (focus = true) => {
    let first = null;
    for (const [inp, err, rule] of rules) {
      const el = $(inp), res = rule(el.value), ok = res === true;
      $(err).textContent = ok ? '' : res;
      el.closest('.field').classList.toggle('bad', !ok);
      el.setAttribute('aria-invalid', String(!ok));
      if (ok) el.removeAttribute('aria-describedby'); else el.setAttribute('aria-describedby', err.slice(1));
      if (!ok && !first) first = el;
    }
    if (first && focus) first.focus();
    return !first;
  };
  rules.forEach(([inp]) => $(inp).addEventListener('input', e => { if (e.target.closest('.field').classList.contains('bad')) check(false); }));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    status.className = 'form-status'; status.textContent = '';
    if (form.site.value) return; // armadilha para robôs
    if (!check()) return;
    const data = {
      assunto: assunto.value, nome: form.nome.value.trim(), email: form.email.value.trim(),
      empresa: wEmpresa.hidden ? null : (form.empresa.value.trim() || null),
      mensagem: form.mensagem.value.trim() || (assunto.value === 'Lançamento' ? 'Quero ser avisado quando o app chegar à App Store.' : ''), pagina: location.href.slice(0, 300)
    };
    const send = form.querySelector('button[type=submit]');
    send.disabled = true; send.textContent = 'Enviando…';
    try {
      const r = await fetch(SB + '/rest/v1/site_contatos', {
        method: 'POST',
        headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify(data)
      });
      if (!r.ok) throw new Error(String(r.status));
      form.reset(); syncEmpresa();
      status.className = 'form-status ok';
      status.textContent = 'Recebemos! A resposta chega no seu e-mail.';
    } catch {
      const body = `${data.mensagem}\n\n${data.nome}${data.empresa ? ' · ' + data.empresa : ''}\n${data.email}`;
      const href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('[Trovino] ' + data.assunto) + '&body=' + encodeURIComponent(body);
      status.className = 'form-status no';
      status.textContent = 'Não conseguimos enviar por aqui. ';
      const a = document.createElement('a'); a.href = href; a.textContent = 'Mandar por e-mail com o texto pronto';
      status.append(a, '.');
    } finally { send.disabled = false; send.textContent = 'Enviar mensagem'; }
  });
})();

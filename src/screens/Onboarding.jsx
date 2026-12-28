import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { game } from '../game/content.js';
import { GOALS } from '../game/rules.js';
import { isNative, notifyRequest } from '../game/native.js';
import { setReminder } from '../game/compliance.js';
import { actions } from '../game/store.js';
import { isOffensive } from '../game/comments.js';
import Editor from '../avatar/Editor.jsx';
import { padraoDe } from '../avatar/catalogo.js';
import { Corpo, Face } from '../avatar/persona.jsx';
import { I } from '../ui/icons.jsx';
import { EASE, sfx, usePour } from '../ui/kit.jsx';

const LEVELS = [
  { id: 'novo', b: 'Nunca estudei vinho', s: 'Sei que tem tinto e branco, e só.', bars: 1 },
  { id: 'basico', b: 'Sei o básico', s: 'Conheço algumas uvas e o que é tanino.', bars: 2 },
  { id: 'bom', b: 'Entendo bem', s: 'Leio rótulos, conheço regiões e harmonizo.', bars: 3 }
];
const LAST = 4;

const step = {
  initial: d => ({ opacity: 0, x: d * 8, filter: 'blur(3px)' }),
  animate: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { duration: 0.25, ease: EASE } },
  exit: d => ({ opacity: 0, x: d * -8, filter: 'blur(3px)', transition: { duration: 0.2, ease: EASE } })
};

/* cartão do passaporte: usado aqui e na aba Passaporte */
export function PassportCard({ name, who, stage = 1, title = 'Viajante', children, serial = 'TRV-BR-2026' }) {
  return (
    <div className="card wine pcard">
      <span className="pcard-ring" />
      <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
        <span className="token gold"><I.seal size={22} /></span>
        <div className="grow"><span className="label" style={{ color: 'var(--gold-soft)' }}>República dos Terroirs</span><b className="pcard-title">Passaporte Consular</b></div>
        <span className="pcard-class">Classe<b>{'I'.repeat(Math.min(stage, 3)) || 'I'}{stage === 4 ? 'V' : ''}</b></span>
      </div>
      <div className="row" style={{ marginTop: 18, gap: 14 }}>
        <span className="pcard-photo"><Face who={who} stage={stage} /></span>
        <div className="grow">
          <span className="label" style={{ color: 'var(--gold-soft)' }}>Titular registrado</span>
          <b className="pcard-name">{name || 'Viajante'}</b>
          <span className="small row" style={{ gap: 4, opacity: 0.85, marginTop: 2 }}><I.pin size={16} /> {title}</span>
        </div>
      </div>
      {children}
      <div className="pcard-foot"><span>Série: {serial}</span><span>• • •</span></div>
    </div>
  );
}

export default function Onboarding({ who }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [g, setG] = useState(null);
  const [avatar, setAvatar] = useState(null);
  const [monta, setMonta] = useState(false); // editor de avatar aberto por cima da etapa 1
  const [level, setLevel] = useState(null);
  const [goal, setGoal] = useState(5);
  const [remind, setRemind] = useState(true);
  const [start, setStart] = useState('zero'); // zero | prova
  const [name, setName] = useState(who?.user ? who.user.replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).slice(0, 18) : '');
  const pour = usePour();
  const go = n => { setDir(n > i ? 1 : -1); setI(n); sfx('tap'); };
  const gate = game.school?.gate?.lesson;
  const finish = () => {
    // quem já entende pode fazer a prova de nivelamento: passar nela abre os países direto
    if (start === 'prova' && gate) window.__trovinoStart = { name: 'lesson', params: { lessonId: gate } };
    pour(() => actions.setProfile({ name: name.trim() || 'Viajante', g, gala: g, avatar, level, goal }));
  };
  // o lembrete é pedido no momento do compromisso com a meta
  const commit = async () => {
    go(LAST);
    if (!remind || !isNative()) return;
    const ok = await notifyRequest();
    if (ok) setReminder({ on: true, hour: 19, minute: 0 });
  };
  const bad = isOffensive(name);
  const can = i === 0 ? !!g : i === 1 ? !!name.trim() && !bad : i === 2 ? !!level : true;

  return (
    <div className="screen onb">
      <div className="paper rose" />
      <div className="appbar clear">
        {i > 0 ? <button className="iconbtn" onClick={() => go(i - 1)} aria-label="Voltar"><I.back /></button> : <span style={{ width: 44 }} />}
        <div className="grow center" style={{ gap: 6 }}>
          <div className="steps">{[0, 1, 2, 3, 4].map(n => <b key={n} className={n <= i ? 'on' : ''} />)}</div>
          <span className="eyebrow">Etapa {i + 1} de {LAST + 1}</span>
        </div>
        <span className="token wine" style={{ width: 40, height: 40 }}><I.person size={20} /></span>
      </div>

      <div className="scroll gut">
        <AnimatePresence mode="wait" custom={dir}>
          {i === 0 && (
            <motion.div key="a" className="onb-body" custom={dir} variants={step} initial="initial" animate="animate" exit="exit">
              <div className="card flat welcome t-reveal">
                <span className="eyebrow row" style={{ gap: 6 }}><i className="dotmark gold" /> Registro do explorador</span>
                <h1 className="h1">Bem-vindo à Sociedade Trovino</h1>
                <p className="body">Toda grande jornada pelo mundo dos vinhos começa com um passaporte e o seu nome nele.</p>
              </div>
              <div className="sechead"><span className="label row" style={{ gap: 6 }}><I.compass size={18} style={{ color: 'var(--gold)' }} /> Personagem inicial</span><span className="chip gold">Nível 1: Viajante</span></div>
              <div className="chars">
                {['m', 'f'].map((k, n) => (
                  <motion.button key={k} className={'charpick card white' + (g === k ? ' on' : '') + (g && g !== k ? ' off' : '')} onClick={() => { if (g !== k) setAvatar(padraoDe(k)); setG(k); sfx('ok'); }} aria-pressed={g === k}
                    initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 + n * 0.08, ease: EASE }} whileTap={{ scale: 0.98 }}>
                    <span className="charframe"><Corpo who={{ g: k, avatar: g === k && avatar ? avatar : padraoDe(k) }} />{g === k && <span className="pickmark t-pop"><I.check size={18} /></span>}</span>
                    <b className="h2">{k === 'm' ? 'O Explorador' : 'A Exploradora'}</b>
                    <span className="small muted">Você muda tudo no próximo passo</span>
                  </motion.button>
                ))}
              </div>
              <p className="note"><I.medal size={20} /> <span>Aprendendo, você libera roupas especiais, até o traje de gala do título <b>Grand Cru</b>.</span></p>
            </motion.div>
          )}

          {i === 1 && (
            <motion.div key="b" className="onb-body" custom={dir} variants={step} initial="initial" animate="animate" exit="exit">
              <div className="t-reveal" style={{ display: 'grid', gap: 8 }}>
                <span className="eyebrow">Nome do titular</span>
                <h1 className="h1">Como vai no <em>passaporte</em>?</h1>
                <p className="body">É o nome que aparece nos seus carimbos e vistos.</p>
              </div>
              <label className="field" style={{ marginTop: 22 }}>
                <span className="row" style={{ gap: 6 }}><I.edit size={16} /> Nome do titular</span>
                <div className="input big"><input value={name} onChange={e => setName(e.target.value.slice(0, 18))} placeholder="Seu nome" autoFocus enterKeyHint="next" onKeyDown={e => { if (e.key === 'Enter' && name.trim() && !bad) go(2); }} /></div>
                {bad && <p className="auth-err show" role="alert" style={{ marginTop: 8 }}>Esse nome aparece para outras pessoas no ranking. Escolha outro, sem palavrões.</p>}
              </label>
            </motion.div>
          )}

          {i === 2 && (
            <motion.div key="lv" className="onb-body" custom={dir} variants={step} initial="initial" animate="animate" exit="exit">
              <div className="t-reveal" style={{ display: 'grid', gap: 8 }}>
                <span className="eyebrow">Ponto de partida</span>
                <h1 className="h1">Quanto você já <em>sabe de vinho</em>?</h1>
                <p className="body">Assim a gente começa no lugar certo, sem aula repetida.</p>
              </div>
              <div className="onb-opts">
                {LEVELS.map((l, n) => (
                  <motion.button key={l.id} className={'onb-opt' + (level === l.id ? ' on' : '')} aria-pressed={level === l.id} onClick={() => { setLevel(l.id); setStart(l.id === 'bom' ? 'prova' : 'zero'); sfx('ok'); }}
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.05 + n * 0.06, ease: EASE }} whileTap={{ scale: 0.98 }}>
                    <span className="onb-bars" aria-hidden="true">{[1, 2, 3].map(k => <i key={k} className={k <= l.bars ? 'on' : ''} />)}</span>
                    <span className="grow"><b>{l.b}</b><small>{l.s}</small></span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {i === 3 && (
            <motion.div key="goal" className="onb-body" custom={dir} variants={step} initial="initial" animate="animate" exit="exit">
              <div className="t-reveal" style={{ display: 'grid', gap: 8 }}>
                <span className="eyebrow">Meta diária</span>
                <h1 className="h1">Quanto tempo por dia <em>para o vinho</em>?</h1>
                <p className="body">Dá para mudar depois. O importante é voltar todo dia e manter a taça cheia.</p>
              </div>
              <div className="onb-opts">
                {GOALS.map((o, n) => (
                  <motion.button key={o.min} className={'onb-opt row' + (goal === o.min ? ' on' : '')} aria-pressed={goal === o.min} onClick={() => { setGoal(o.min); sfx('ok'); }}
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.05 + n * 0.06, ease: EASE }} whileTap={{ scale: 0.98 }}>
                    <b className="grow">{o.min} min por dia</b><small>{o.label}</small>
                  </motion.button>
                ))}
              </div>
              <button className={'onb-remind' + (remind ? ' on' : '')} onClick={() => { setRemind(!remind); sfx('tap'); }} aria-pressed={remind}>
                <I.bell size={20} /><span className="grow"><b>Me lembre às 19h</b><small>Um aviso por dia, só se você ainda não jogou.</small></span><span className={'switch' + (remind ? ' on' : '')}><i /></span>
              </button>
            </motion.div>
          )}

          {i === 4 && (
            <motion.div key="c" className="onb-body" custom={dir} variants={step} initial="initial" animate="animate" exit="exit">
              <div className="t-reveal" style={{ display: 'grid', gap: 8 }}>
                <div className="sechead" style={{ margin: 0 }}><span className="label">Prévia do documento oficial</span><span className="label" style={{ color: 'var(--outline)' }}>Trovino Nº 0001</span></div>
                <h1 className="h1">Passaporte <em>pronto para emissão</em></h1>
              </div>
              <motion.div style={{ marginTop: 18, perspective: 900 }} initial={{ opacity: 0, rotateX: 40, y: 30 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ duration: 0.8, delay: 0.15, ease: EASE }}>
                <PassportCard name={name.trim()} who={{ g, avatar }} title="Rumo a Mendoza">
                  <span className="pcard-visa"><I.passport size={22} />Visto Nº 01<b>Mendoza</b></span>
                </PassportCard>
              </motion.div>
              {level === 'novo' && <p className="note"><I.school size={20} /> <span>Primeira parada: a <b>Escola do Vinho</b>. Você já começa escolhendo um vinho no restaurante, sem precisar estudar antes.</span></p>}
              {level && level !== 'novo' && gate && (
                <div className="onb-opts" style={{ marginTop: 14 }}>
                  <button className={'onb-opt' + (start === 'zero' ? ' on' : '')} onClick={() => { setStart('zero'); sfx('tap'); }} aria-pressed={start === 'zero'}><I.book size={22} /><span className="grow"><b>Começar do zero</b><small>A Escola do Vinho, lição por lição.</small></span></button>
                  <button className={'onb-opt' + (start === 'prova' ? ' on' : '')} onClick={() => { setStart('prova'); sfx('tap'); }} aria-pressed={start === 'prova'}><I.target size={22} /><span className="grow"><b>Fazer a prova de nivelamento</b><small>Passou com 80%? Os Desafios dos países abrem na hora. A Escola segue do começo.</small></span></button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <div style={{ height: 20 }} />
      </div>

      <div className="footbar gut">
        {i < 3
          ? <button className="btn" disabled={!can} onClick={() => (i === 0 ? (setMonta(true), sfx('tap')) : go(i + 1))}>{i === 0 ? 'Montar meu avatar' : 'Continuar'} <I.arrow /></button>
          : i === 3
            ? <button className="btn" onClick={commit}>Combinado: {goal} min por dia <I.arrow /></button>
            : <button className="btn" onClick={finish}><I.premium /> {start === 'prova' && level !== 'novo' ? 'Emitir e fazer a prova' : 'Emitir meu passaporte'} <I.arrow /></button>}
        <p className="moderation" style={{ padding: '10px 0 0' }}>Aprecie com moderação · Conteúdo exclusivo para +18 anos</p>
      </div>

      <AnimatePresence>
        {monta && (
          <motion.div key="editor" className="screen" style={{ zIndex: 20 }} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ duration: 0.35, ease: EASE }}>
            <Editor novo inicial={avatar} jogador={{ xp: 0 }} salvar="Continuar" onSair={() => setMonta(false)}
              onSalvar={c => { setAvatar(c); setG(c.sexo); setMonta(false); go(1); }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

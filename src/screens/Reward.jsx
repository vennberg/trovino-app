import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import CountUp from '../bits/CountUp.jsx';
import WineGlass from '../brim/WineGlass.jsx';
import { RARITY_PT, SCHOOL, game, img, lessonIndex, unitsOf } from '../game/content.js';
import { BOTTLES, PASS, TITLES, bottleOf, levelProgress, nextInUnit, titleOf, totals, weekDays } from '../game/rules.js';
import { askReview, share } from '../game/native.js';
import { actions, useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { certo, pecaDoTitulo, valida } from '../avatar/catalogo.js';
import { Face, usePersona } from '../avatar/persona.jsx';
import { BOUNCE, Confetti, EASE, Img, PopNumber, Tube, buzz, sfx } from '../ui/kit.jsx';
import Bonbon from '../components/bonbon/Bonbon.jsx';
import { EDITION, badgeCard, markCard } from '../ui/packs.jsx';
import { Mark as BrandMark } from '../ui/brand.jsx';
import { CRATE } from '../ui/Crate.jsx';
import { MONTH_GOAL, leftText, nextChest, rollQuests } from '../game/missions.js';
import { MonthCard, QuestRow } from './Missions.jsx';

const stepV = {
  initial: { opacity: 0, x: 8, filter: 'blur(3px)' },
  animate: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { duration: 0.3, ease: EASE } },
  exit: { opacity: 0, x: -8, filter: 'blur(3px)', transition: { duration: 0.2, ease: EASE } }
};
const Head = ({ chip, title, sub }) => (
  <div className="t-reveal rw-head">
    <span className="chip amber">{chip}</span>
    <h1 className="display">{title}</h1>
    {sub && <p className="body">{sub}</p>}
  </div>
);

function Score({ sum, profile }) {
  const lv = levelProgress(sum.after.xp), t = titleOf(sum.after.xp), g = profile.g;
  const leveled = sum.after.level > sum.before.level;
  const failed = !sum.passed;
  const info = lessonIndex[sum.lessonId];
  const stars = failed ? 0 : sum.pct === 100 ? 3 : sum.pct >= 80 ? 2 : 1;
  useEffect(() => {
    const ts = [];
    for (let i = 0; i < 14; i++) ts.push(setTimeout(() => sfx('tick', i), 420 + i * 70));
    for (let i = 0; i < stars; i++) ts.push(setTimeout(() => { sfx('star', i); buzz(18); }, 1500 + i * 380));
    if (leveled) ts.push(setTimeout(() => sfx('levelup'), 1500 + stars * 380 + 300));
    return () => ts.forEach(clearTimeout);
  }, []);
  const grade = failed ? 'Quase lá' : sum.perfect ? 'Gravação nobre' : sum.pct >= 80 ? 'Boa safra' : 'Safra jovem';
  return (
    <motion.div className="rw-step" variants={stepV} initial="initial" animate="animate" exit="exit">
      <Head chip={<><I.compass /> {sum.review ? 'Revisão do caderno' : info ? `Unidade ${unitsOf(info.unit.country).indexOf(info.unit) + 1} · ${info.unit.title}` : 'Lição'}</>}
        title={failed ? <>Faltou <em>pouco</em></> : sum.review ? 'Revisão concluída!' : 'Lição concluída!'}
        sub={failed ? `Você precisa de ${PASS}% para passar${info?.unit.country === SCHOOL ? '' : ' e carimbar o passaporte'}. Pode tentar quantas vezes quiser.` : 'Notas de campo registradas no seu diário de expedição.'} />

      <motion.div className={'glasscard' + (failed ? ' bad' : '')} initial={{ scale: 0.8, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: BOUNCE }}>
        <WineGlass pct={Math.max(0.06, sum.pct / 100)} kind={failed ? 'rose' : sum.perfect ? 'tinto' : sum.pct >= 80 ? 'tinto' : 'rose'} width={220} height={240} bg="#ffffff" delay={450} />
        <div className="glasscard-txt">
          <small>{grade}</small>
          <b className="num"><CountUp to={sum.pct} duration={1.3} delay={0.45} trigger="load" />%</b>
          <small>Precisão</small>
          <span className="chip amber"><I.seal /> {t.title[g]}</span>
        </div>
      </motion.div>

      <div className="rw-stars" aria-label={`${stars} de 3 estrelas`}>
        {[0, 1, 2].map(i => (
          <span key={i} className={'rw-star' + (i === 1 ? ' mid' : '')}>
            <I.star size={i === 1 ? 58 : 46} />
            {i < stars && <motion.span className="on" initial={{ scale: 3.2, opacity: 0, rotate: -90 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ delay: 1.5 + i * 0.38, type: 'spring', stiffness: 520, damping: 15 }}><I.star size={i === 1 ? 58 : 46} fill /></motion.span>}
          </span>
        ))}
      </div>

      <div className="rw-stats">
        <div className="card flat rw-stat"><span className="token"><I.cellar size={22} /></span><b className="num">+<CountUp to={sum.gained} duration={1.2} delay={0.4} trigger="load" /> XP</b><small>Expedição</small></div>
        <div className="card flat rw-stat"><span className="token"><I.target size={22} /></span><b className="num">{sum.pct}%</b><small>{sum.correct} de {sum.total} certas</small></div>
        <div className="card flat rw-stat"><span className="token"><I.timer size={22} /></span><b className="num">{clock(sum.ms)}</b><small>Tempo</small></div>
      </div>

      <div className="card flat rw-lines">
        {sum.lines.map((l, i) => (
          <motion.div key={i} className={'rw-line' + (l.kind === 'bonus' ? ' bonus' : '')} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.1, duration: 0.35, ease: EASE }}>
            <span>{l.label}</span><b className="num">+{l.xp}</b>
          </motion.div>
        ))}
      </div>

      <div className="card flat rw-evo">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div><span className="eyebrow">Evolução do explorador</span><b className="h1" style={{ display: 'block' }}>Nível <PopNumber key={lv.level} value={lv.level} /> · {t.title[g]}</b></div>
          <span className="avatar" style={{ width: 52, height: 52 }}><Face who={profile} stage={t.stage} /></span>
        </div>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}><span className="label num" style={{ color: 'var(--ink-2)' }}>{sum.after.xp.toLocaleString('pt-BR')} XP</span>{leveled ? <span className="chip amber t-pop"><I.sparkle /> Subiu de nível</span> : t.next && <span className="label num" style={{ color: 'var(--gold-ink)' }}>Meta: {t.next.xp.toLocaleString('pt-BR')} XP</span>}</div>
        <Tube pct={t.pct} style={{ marginTop: 8 }} />
        {t.next && <p className="note" style={{ marginTop: 12 }}><I.styler size={20} /><span>Faltam <b>{(t.next.xp - sum.after.xp).toLocaleString('pt-BR')} XP</b> para o título <b>{t.next[g]}</b>{!profile.avatar ? ' e um figurino novo' : pecaDoTitulo(t.stage + 1) ? ' e uma roupa nova para o avatar' : ''}.</span></p>}
      </div>

      {sum.fixed > 0 && <p className="note" style={{ marginTop: 12 }}><I.history size={20} /><span>{sum.fixed === 1 ? 'Um erro antigo foi corrigido' : `${sum.fixed} erros antigos foram corrigidos`} e saiu do seu caderno.</span></p>}
    </motion.div>
  );
}

const clock = ms => { const t = Math.max(1, Math.round((ms || 0) / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

/* Taça cheia: a sequência de dias vira um momento próprio, com a meta da próxima garrafa */
function StreakStep({ sum }) {
  const s = useGame();
  const n = sum.streak, b = bottleOf(n), days = weekDays(s);
  useEffect(() => {
    const ts = [setTimeout(() => { sfx(b.hit ? 'levelup' : 'clink'); buzz(b.hit ? [20, 40, 80] : 18); }, 700)];
    return () => ts.forEach(clearTimeout);
  }, []);
  const title = b.hit ? <>Você encheu {b.cur.name === 'Taça' ? 'a primeira' : 'uma'} <em>{b.cur.name}</em>!</> : n === 1 ? <>A taça de hoje <em>está cheia</em></> : <>{n} dias de <em>taça cheia</em></>;
  const sub = b.hit ? b.cur.line : n === 1 ? 'Jogue amanhã para começar a encher a garrafa.' : `Amanhã são ${n + 1}. Não deixe a taça esvaziar.`;
  return (
    <motion.div className="rw-step" variants={stepV} initial="initial" animate="animate" exit="exit">
      <Head chip={<><I.wine /> Taça cheia</>} title={title} sub={sub} />
      <motion.div className="tc-glass" initial={{ scale: 0.8, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: BOUNCE }}>
        <WineGlass pct={Math.max(0.12, b.pct)} kind="tinto" width={170} height={190} bg="#ffffff" delay={350} />
        <div className="tc-count"><b className="num"><CountUp from={Math.max(0, n - 1)} to={n} duration={0.8} delay={0.5} trigger="load" /></b><small>{n === 1 ? 'dia seguido' : 'dias seguidos'}</small></div>
      </motion.div>
      <div className="tc-week" aria-label="Dias desta semana com lição">
        {days.map((d, k) => (
          <span key={k} className={(d.done ? 'on' : '') + (d.today ? ' now' : '') + (d.future ? ' fut' : '')}>
            <small>{d.day}</small>
            <motion.i initial={d.today ? { scale: 0 } : false} animate={{ scale: 1 }} transition={{ delay: 0.9, type: 'spring', stiffness: 500, damping: 14 }}>{d.done ? <I.wine size={16} fill /> : null}</motion.i>
          </span>
        ))}
      </div>
      {b.next && (
        <div className="card flat tc-goal">
          <div className="row" style={{ justifyContent: 'space-between' }}><b>Próxima meta: {b.next.name}</b><span className="chip gold">{b.next.d} dias</span></div>
          <Tube pct={b.pct} style={{ marginTop: 10 }} />
          <p className="small muted" style={{ marginTop: 8 }}>{b.left === 1 ? 'Falta 1 dia.' : `Faltam ${b.left} dias.`} {BOTTLES.filter(x => x.d <= n).length ? `Garrafas cheias: ${BOTTLES.filter(x => x.d <= n).map(x => x.name).join(', ')}.` : 'Cada meta é um tamanho de garrafa: Taça, Garrafa, Magnum, Jeroboão...'}</p>
        </div>
      )}
    </motion.div>
  );
}

function Mark({ mark }) {
  const [hit, setHit] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => { setHit(true); sfx('stamp'); buzz([20, 30, 60]); }, 650);
    return () => clearTimeout(t);
  }, []);
  return (
    <motion.div className="rw-step" variants={stepV} initial="initial" animate="animate" exit="exit">
      <Head chip={<><I.passport /> Passaporte enológico</>} title={mark.kind === 'stamp' ? <>País <em>carimbado</em></> : <>Novo <em>visto</em></>} sub={`${mark.name} registrado no seu passaporte.`} />
      <motion.div className={'ppage big' + (hit ? ' thud' : '')} initial={{ rotateX: 50, y: 50, opacity: 0 }} animate={{ rotateX: 0, y: 0, opacity: 1 }} transition={{ duration: 0.7, ease: EASE }}>
        <div className="ppage-guil" />
        <span className="ppage-h">{mark.kind === 'stamp' ? 'Entradas' : 'Vistos'}</span>
        <div className={'slam' + (mark.kind === 'stamp' ? ' round' : '')}>
          {mark.artInk ? <img src={mark.artInk} alt={mark.name} /> : <FallbackVisa name={mark.name} />}
        </div>
        {hit && <span className="ink-ring" />}
        <span className="hand ppage-note">{mark.name}!</span>
      </motion.div>
    </motion.div>
  );
}

export const FallbackVisa = ({ name }) => (
  <svg className="fvisa" viewBox="0 0 300 190" role="img" aria-label={name}>
    <rect x="6" y="6" width="288" height="178" rx="14" fill="none" stroke="currentColor" strokeWidth="5" />
    <rect x="16" y="16" width="268" height="158" rx="8" fill="none" stroke="currentColor" strokeWidth="2" />
    <text x="150" y="52" textAnchor="middle" fontSize="20" fontWeight="800" letterSpacing="5" fill="currentColor">VISTO</text>
    <path d="M60 120l40-46 26 30 22-20 40 36 30-24 22 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
    <text x="150" y="158" textAnchor="middle" fontSize="19" fontWeight="800" letterSpacing="3" fill="currentColor">{name.replace(/^Visto\s*(de|da|do)?\s*/i, '').toUpperCase()}</text>
  </svg>
);

function Badges({ badges }) {
  return (
    <motion.div className="rw-step" variants={stepV} initial="initial" animate="animate" exit="exit">
      <Head chip={<><I.medal /> Folha de selos</>} title={badges.length === 1 ? <>Selo <em>novo</em></> : <>{badges.length} selos <em>novos</em></>} />
      <div className="rw-seals">
        {badges.slice(0, 6).map((b, i) => (
          <motion.div key={b.id} className={`card white rw-seal rar-${b.rarity}`} initial={{ opacity: 0, scale: 0.5, rotate: -12 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 0.25 + i * 0.12, duration: 0.5, ease: BOUNCE }}>
            <Img src={img.seal(b.cat, b.rarity)} alt="" />
            <b>{b.name}</b>
            <span className="chip rarchip">{RARITY_PT[b.rarity]} · +{b.xp} XP</span>
          </motion.div>
        ))}
      </div>
      {badges.length > 6 && <p className="small muted" style={{ textAlign: 'center' }}>e mais {badges.length - 6} na Gestão de Adega.</p>}
    </motion.div>
  );
}

function TitleUp({ sum, profile }) {
  const [flip, setFlip] = useState(false);
  const from = sum.before.title + 1, to = sum.after.title + 1;
  const g = profile.g;
  // com avatar montado, o título novo veste a peça especial dele (colete, sommelier, gala); os outros títulos só celebram
  const meu = valida(profile.avatar), peca = meu && pecaDoTitulo(to);
  const novo = useMemo(() => (peca ? certo({ ...meu, [peca.k]: peca.v }) : profile.avatar), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [vestiu, setVestiu] = useState(false);
  const [de] = useState(profile); // o de antes não muda quando a pessoa veste a peça
  const antes = usePersona(de, from, 'inteiro'), depois = usePersona({ ...profile, avatar: novo }, to, 'inteiro');
  useEffect(() => {
    const t = setTimeout(() => { setFlip(true); sfx('chest'); buzz([20, 40, 80]); }, 1100);
    return () => clearTimeout(t);
  }, []);
  return (
    <motion.div className="rw-step" variants={stepV} initial="initial" animate="animate" exit="exit">
      <Head chip={<><I.styler /> Guarda-roupa da expedição</>} title={<>Agora você é <em>{TITLES[to - 1][g]}</em></>} sub={TITLES[to - 1].line} />
      <div className="card white evo" style={peca ? { height: '37dvh' } : null}>
        <span className="evo-rays" />
        <span className={'evo-flash' + (flip ? ' on' : '')} />
        <AnimatePresence mode="wait">
          <motion.img key={flip ? 'b' : 'a'} src={flip ? depois : antes} alt="" className="evo-char"
            initial={{ opacity: 0, scale: 0.85, filter: 'brightness(2.5) blur(8px)' }} animate={{ opacity: 1, scale: 1, filter: 'brightness(1) blur(0px)' }} exit={{ opacity: 0, scale: 1.08, filter: 'brightness(3) blur(10px)' }} transition={{ duration: 0.5, ease: EASE }} />
        </AnimatePresence>
        {meu ? flip && peca && <span className="chip amber figtag">{peca.l} no guarda-roupa</span> : <span className="chip line figtag">Figurino {['I', 'II', 'III', 'IV', 'V', 'VI'][(flip ? to : from) - 1]}</span>}
      </div>
      {peca && <button className="btn tonal" style={{ marginTop: 14 }} disabled={vestiu} onClick={() => { actions.setAvatar(novo); setVestiu(true); sfx('ok'); }}>{vestiu ? 'Já está no seu avatar' : `Vestir ${peca.l.toLowerCase()}`}</button>}
    </motion.div>
  );
}

function ChestStep({ count }) {
  return (
    <motion.div className="rw-step" variants={stepV} initial="initial" animate="animate" exit="exit">
      <Head chip={<><I.premium /> Recompensa de expedição</>} title={count > 1 ? <>{count} baús <em>da adega</em></> : <>Um baú <em>da adega</em></>} sub="Dentro há uma carta de vinho para a sua coleção." />
      <motion.div className="rw-chest" initial={{ y: -180, opacity: 0, rotate: -10 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 13, delay: 0.2 }}>
        <span className="chest-rays" />
        <Img src={img.chest('rare')} alt="Baú de madeira com ferragens" />
      </motion.div>
    </motion.div>
  );
}

/* depois de cada lição: quanto andou cada missão e quanto falta para o próximo baú */
function Quests({ sum, state }) {
  const { q } = rollQuests(state);
  const moves = sum.quests?.moves || [];
  const open = moves.filter(x => x.to < x.goal).sort((a, b) => (b.to / b.goal) - (a.to / a.goal))[0];
  const done = sum.quests?.done || 0;
  useEffect(() => {
    const t = setTimeout(() => { if (done) { sfx('star', 2); buzz([20, 30, 60]); } else sfx('tick', 3); }, 900);
    return () => clearTimeout(t);
  }, []);
  const m = sum.quests?.month || { from: q.mpts, to: q.mpts };
  return (
    <motion.div className="rw-step" variants={stepV} initial="initial" animate="animate" exit="exit">
      <div className="qwin t-reveal">
        <span className="chip amber"><I.chest /> Missões do dia</span>
        <h1 className="display qwin-t">{done ? <>{done} {done === 1 ? 'ponto' : 'pontos'} de <em>missão!</em></> : open ? <>{leftText(open, open.to)} pro <em>baú {CRATE[open.tier].name.toLowerCase()}</em></> : <>Missões <em>completas!</em></>}</h1>
        {done > 0 && <p className="body">{done === 1 ? 'Um baú foi liberado.' : `${done} baús foram liberados.`} {open ? <>Próximo: <b>{leftText(open, open.to).toLowerCase()}</b> pro baú {CRATE[open.tier].name.toLowerCase()}.</> : 'Abra agora ou guarde para depois.'}</p>}
      </div>
      <div className="qcard">
        {(moves.length ? moves : q.list.map(x => ({ ...x, from: q.prog[x.id] || 0, to: q.prog[x.id] || 0 }))).map((x, i) => (
          <QuestRow key={x.id} x={x} from={x.from} to={x.to} ready={x.to >= x.goal && !q.claimed[x.id]} claimed={!!q.claimed[x.id]} delay={0.25 + i * 0.15} />
        ))}
      </div>
      <MonthCard from={m.from} to={m.to} ready={m.to >= MONTH_GOAL && !q.mclaimed} claimed={q.mclaimed} delay={0.8} />
    </motion.div>
  );
}

function Pack({ sum, onDone }) {
  const items = useMemo(() => [...sum.marks.map(m => markCard(m, FallbackVisa)), ...sum.badges.map(badgeCard)].slice(0, 6), [sum]);
  const n = sum.marks.length + sum.badges.length;
  return (
    <motion.div className="rw-step rw-pack" variants={stepV} initial="initial" animate="animate" exit="exit">
      <Bonbon items={items} edition={EDITION.reward} kind="Conquistas" count={`${n} ${n === 1 ? 'prêmio' : 'prêmios'}`}
        logo={<BrandMark size={96} light />} onTear={() => { sfx('chest'); buzz([20, 40, 80]); }} />
    </motion.div>
  );
}

export default function Reward({ nav, summary: sum }) {
  const s = useGame();
  const steps = useMemo(() => {
    const out = [{ k: 'score' }];
    if (sum.streakUp && sum.streak > 0) out.push({ k: 'streak' });
    // selos, carimbos e vistos chegam num pacote para rasgar (Bonbon)
    if (sum.marks.length || sum.badges.length) out.push({ k: 'pack' });
    if (sum.after.title > sum.before.title) out.push({ k: 'title' });
    // sempre: quanto falta para o próximo baú (o baú da unidade entra na fila de baús)
    out.push({ k: 'quests' });
    return out;
  }, [sum]);
  const [i, setI] = useState(0);
  const [boom, setBoom] = useState(0);
  const step = steps[i];
  const last = i === steps.length - 1;

  useEffect(() => {
    if (step.k === 'score' && !sum.passed) return;
    const t = setTimeout(() => setBoom(n => n + 1), step.k === 'score' ? 350 : step.k === 'mark' ? 900 : step.k === 'title' ? 1150 : 500);
    return () => clearTimeout(t);
  }, [i]);

  const info = lessonIndex[sum.lessonId];
  const nx = info ? nextInUnit(s, info.unit) : null;
  const sameUnitNext = !sum.review && sum.passed && !sum.unitCompleted && !!nx;
  // pedido de avaliação da loja: só depois de uma lição muito boa, poucas vezes (o iOS também limita)
  const maybeReview = () => {
    try {
      const done = totals(s).lessons, k = 'trovino3-review', lastAsk = +localStorage.getItem(k) || 0;
      if (sum.passed && !sum.review && sum.pct >= 90 && [3, 8, 20, 50].includes(done) && Date.now() - lastAsk > 60 * 864e5) { localStorage.setItem(k, String(Date.now())); setTimeout(askReview, 900); }
    } catch {}
  };
  const brag = () => {
    sfx('tap');
    const what = sum.review ? 'na revisão' : info ? `na lição "${info.lesson.title}"` : 'numa lição';
    share({ text: `Fiz ${sum.pct}% ${what} do Trovino, o app que ensina vinho jogando.${sum.streak > 1 ? ` ${sum.streak} dias de taça cheia!` : ''}`, url: 'https://apps.apple.com/br/app/trovino-aprenda-vinho/id6845225919' });
  };
  const finish = () => {
    maybeReview();
    if (sum.review) return nav.home('caderno');
    if (!sum.passed) return nav.replace('lesson', { lessonId: sum.lessonId }, { kind: 'pour' });
    if (sum.unitCompleted) return nav.popTo('main', {}, { name: 'country', params: { slug: sum.unitCompleted.country } });
    if (sameUnitNext) return nav.replace('lesson', { lessonId: nx.lesson.id }, { kind: 'pour' });
    nav.pop();
  };
  const waiting = step.k === 'quests' ? nextChest(s) : null;
  const label = !last ? (step.k === 'streak' ? 'Tô dentro' : steps[i + 1]?.k === 'streak' ? 'Ver minha taça' : i === 0 && steps.length > 2 ? 'Resgatar recompensas' : 'Continuar') : waiting ? 'Abrir baú' : sum.review ? 'Voltar ao caderno' : !sum.passed ? 'Tentar de novo' : sameUnitNext ? 'Próxima lição' : 'Continuar a jornada';

  return (
    <div className="screen reward">
      <div className="paper rose" />
      <Confetti fire={boom} />
      <header className="appbar centered">
        <button className="iconbtn" onClick={() => nav.pop()} aria-label="Fechar"><I.close /></button>
        <div className="ttl"><small>Jornada Trovino</small><b>Celebração e conclusão</b></div>
        <span className="avatar"><Face who={s.profile} xp={s.xp} /></span>
      </header>
      <div className="scroll gut">
        <AnimatePresence mode="wait">
          {step.k === 'score' && <Score key="score" sum={sum} profile={s.profile} />}
          {step.k === 'streak' && <StreakStep key="streak" sum={sum} />}
          {step.k === 'mark' && <Mark key={step.mark.id} mark={step.mark} />}
          {step.k === 'badges' && <Badges key="badges" badges={sum.badges} />}
          {step.k === 'pack' && <Pack key="pack" sum={sum} onDone={() => setI(i + 1 < steps.length ? i + 1 : i)} />}
          {step.k === 'title' && <TitleUp key="title" sum={sum} profile={s.profile} />}
          {step.k === 'chest' && <ChestStep key="chest" count={s.chests} />}
          {step.k === 'quests' && <Quests key="quests" sum={sum} state={s} />}
        </AnimatePresence>
      </div>
      <div className="footbar gut">
        {steps.length > 1 && <div className="rw-dots">{steps.map((_, n) => <i key={n} className={n === i ? 'on' : ''} />)}</div>}
        <div className="row rw-cta" style={{ gap: 10 }}>
        {step.k === 'score' && sum.passed && <button className="btn tonal rw-share" onClick={brag} aria-label="Compartilhar resultado"><I.share size={22} /></button>}
        <button className="btn grow" onClick={e => {
          sfx('tap');
          if (!last) return setI(i + 1);
          if (waiting) return nav.replace('chest', { src: waiting }, { kind: 'iris', event: e });
          finish();
        }}>{label} {waiting ? <I.chest size={18} /> : <I.arrow size={18} />}</button>
        </div>
        {last && waiting && <button className="btn tonal" style={{ marginTop: 10 }} onClick={finish}>Guardar para depois</button>}
        {last && sameUnitNext && !waiting && <button className="btn tonal" style={{ marginTop: 10 }} onClick={() => nav.pop()}><I.map /> Voltar ao mapa</button>}
        {last && !sum.passed && <button className="btn tonal" style={{ marginTop: 10 }} onClick={() => nav.pop()}><I.map /> Tentar mais tarde</button>}
      </div>
    </div>
  );
}

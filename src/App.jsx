import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PREVIEW, pendingLink, restore, signOut } from './game/auth.js';
import { flushRemote, useGame } from './game/store.js';
import { Defs } from './ui/icons.jsx';
import { EASE, PourHost, ToastHost, sfx, usePour } from './ui/kit.jsx';
import Auth from './screens/Auth.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Shell from './screens/Shell.jsx';
import Country from './screens/Country.jsx';
import Unit from './screens/Unit.jsx';
import Lesson from './screens/Lesson.jsx';
import Reward from './screens/Reward.jsx';
import Reader from './screens/Reader.jsx';
import Guide from './screens/Guide.jsx';
import Chest from './screens/Chest.jsx';
import Missions from './screens/Missions.jsx';
import Scan from './screens/Scan.jsx';
import Dinner from './screens/Dinner.jsx';
import Barrica from './screens/Barrica.jsx';
import Splash from './screens/Splash.jsx';
import HeroPanel from './screens/HeroPanel.jsx';
import Notebook from './screens/Notebook.jsx';
import Passport from './screens/Passport.jsx';
import Cellar from './screens/Cellar.jsx';
import Profile from './screens/Profile.jsx';
import Progress from './screens/Progress.jsx';
import Ranking from './screens/Ranking.jsx';
import Offers from './screens/Offers.jsx';
import Premium from './screens/Premium.jsx';
import Avatar from './screens/Avatar.jsx';
import { lessonNeedsPremium } from './game/premium.js';
import Buddy from './mascots/Buddy.jsx';
import AgeGate from './screens/AgeGate.jsx';
import { LegalHost } from './screens/Legal.jsx';
import { ageStatus, syncReminder } from './game/compliance.js';
import { syncCellarAlerts } from './game/cellar.js';
import { consumePendingRoute, syncWidgets } from './game/widgets.js';
import './styles/compliance.css';
import './styles/duo.css';
import { syncLeague } from './game/ranking.js';

/* seções fora da barra de abas: abrem por cima, com botão de voltar */
const sub = C => function Sub({ nav, ...p }) { return <><div className="paper pz-bg" /><C nav={{ ...nav, sub: true }} {...p} /></>; };
const SUB = { caderno: sub(Notebook), passaporte: sub(Passport), progresso: sub(Progress), ranking: sub(Ranking) };

const SCREENS = { main: Shell, country: Country, unit: Unit, lesson: Lesson, reward: Reward, reader: Reader, guia: Guide, chest: Chest, missoes: Missions, scan: Scan, jantar: Dinner, barrica: Barrica, offers: Offers, premium: Premium, avatar: Avatar, ...SUB, adega: sub(Cellar), perfil: sub(Profile) };

/* Variantes de transição entre telas.
   push/pop: profundidade (escala + desfoque), como se a câmera entrasse na cena.
   iris: a tela nova abre em círculo a partir do ponto tocado no mapa. */
const variants = {
  enter: ({ kind, origin }) => {
    if (kind === 'iris') return { clipPath: `circle(0% at ${origin.x}px ${origin.y}px)`, opacity: 1, scale: 1.08, filter: 'blur(0px)' };
    if (kind === 'pop') return { opacity: 0, scale: 1.05, filter: 'blur(6px)' };
    if (kind === 'none') return { opacity: 1 };
    if (kind === 'fade') return { opacity: 0 };
    return { opacity: 0, scale: 0.94, y: 26, filter: 'blur(8px)' };
  },
  center: ({ kind, origin }) => ({
    opacity: 1, scale: 1, y: 0, filter: 'blur(0px)',
    ...(kind === 'iris' ? { clipPath: `circle(150% at ${origin.x}px ${origin.y}px)` } : {}),
    transition: kind === 'iris' ? { duration: 0.75, ease: [0.65, 0, 0.35, 1] } : kind === 'none' ? { duration: 0 } : { duration: 0.42, ease: EASE }
  }),
  exit: ({ kind }) => {
    if (kind === 'iris') return { opacity: 0.99, scale: 1.12, filter: 'blur(4px)', transition: { duration: 0.75, ease: [0.65, 0, 0.35, 1] } };
    if (kind === 'pop') return { opacity: 0, scale: 0.94, y: 26, filter: 'blur(8px)', transition: { duration: 0.3, ease: EASE } };
    if (kind === 'none') return { opacity: 1, transition: { duration: 0 } };
    if (kind === 'fade') return { opacity: 0, transition: { duration: 0.25 } };
    return { opacity: 0, scale: 1.05, filter: 'blur(6px)', transition: { duration: 0.3, ease: EASE } };
  }
};

function Navigator() {
  const { profile } = useGame();
  // a prova de nivelamento do começo abre direto, por cima da tela principal
  const [stack, setStack] = useState(() => {
    const first = window.__trovinoStart; window.__trovinoStart = null;
    return [{ name: 'main', params: {}, key: 'main' }, ...(first ? [{ ...first, key: 'start' }] : [])];
  });
  const [tab, setTab] = useState('jornada');
  const [trans, setTrans] = useState({ kind: 'push', origin: { x: 200, y: 400 } });
  const appRef = useRef(null);
  const pour = usePour();
  const seq = useRef(0);

  const originOf = e => {
    const r = appRef.current?.getBoundingClientRect();
    if (!e || !r) return { x: (r?.width || 400) / 2, y: (r?.height || 800) / 2 };
    const p = e.touches?.[0] || e.changedTouches?.[0] || e;
    if (p.clientX == null) return { x: r.width / 2, y: r.height / 2 };
    return { x: p.clientX - r.left, y: p.clientY - r.top };
  };

  const nav = useMemo(() => {
    // lição de país sem Premium (só no app do iPhone) vira a tela da assinatura
    const entry = (name, params) => {
      if (name === 'lesson' && params?.lessonId && lessonNeedsPremium(params.lessonId)) { name = 'premium'; params = { reason: 'country', lessonId: params.lessonId }; }
      return { name, params: params || {}, key: `${name}-${++seq.current}` };
    };
    const apply = (fn, opts = {}) => {
      const kind = opts.kind || 'push';
      if (kind === 'pour') return pour(() => { setTrans({ kind: 'none', origin: { x: 0, y: 0 } }); setStack(fn); }, opts.tint);
      if (!opts.silent) sfx(kind === 'iris' ? 'iris' : kind === 'pop' ? 'back' : kind === 'push' ? 'whoosh' : 'swish');
      setTrans({ kind, origin: originOf(opts.event) });
      setStack(fn);
    };
    return {
      push: (name, params, opts) => apply(s => [...s, entry(name, params)], opts),
      replace: (name, params, opts) => apply(s => [...s.slice(0, -1), entry(name, params)], opts),
      pop: opts => apply(s => (s.length > 1 ? s.slice(0, -1) : s), { kind: 'pop', ...opts }),
      /** volta até a tela `name` (ou a base) e, se pedido, empilha outra */
      popTo: (name, opts, then) => apply(s => {
        const i = s.map(x => x.name).lastIndexOf(name);
        const base = s.slice(0, i < 0 ? 1 : i + 1);
        return then ? [...base, entry(then.name, then.params)] : base;
      }, { kind: 'pop', ...opts }),
      home: (t, opts) => {
        if (t && SUB[t]) return apply(s => [s[0], entry(t)], { kind: 'pop', ...opts });
        if (t) setTab(t);
        apply(s => s.slice(0, 1), { kind: 'pop', ...opts });
      },
      setTab
    };
  }, [pour]);

  useEffect(() => { window.__trovinoNav = nav; consumePendingRoute(); }, [nav]);
  // virada da semana da liga: sobe ou desce de divisão (silencioso se o SQL da liga não estiver no Supabase)
  useEffect(() => { syncLeague(); }, []);
  // voltou do Google/Apple depois de vincular a conta (web): reabre o Perfil para mostrar o resultado
  useEffect(() => { if (pendingLink()) nav.home('perfil', { silent: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // ao sair da conta o progresso local é zerado enquanto o jogo ainda está em cena (animação de saída):
  // sem perfil, nenhuma tela do jogo é desenhada, para não quebrar o app e deixar a tela vazia
  if (!profile) return <div className="screen" ref={appRef} />;
  const top = stack[stack.length - 1];
  const Screen = SCREENS[top.name];
  return (
    <div className="screen" ref={appRef}>
      <AnimatePresence custom={trans} initial={false}>
        <motion.div key={top.key} className="screen" custom={trans} variants={variants} initial="enter" animate="center" exit="exit" style={{ zIndex: trans.kind === 'iris' ? 2 : 1, willChange: 'transform, opacity, filter' }}>
          <Screen nav={nav} tab={tab} {...top.params} />
        </motion.div>
      </AnimatePresence>
      {/* na Jornada os mascotes já estão nas cenas das portas (Home.jsx): sem mascote flutuante por cima */}
      {top.name !== 'premium' && top.name !== 'avatar' && top.name !== 'jantar' && top.name !== 'barrica' && top.name !== 'guia' && !(top.name === 'main' && tab === 'jornada') && <Buddy screen={top.name} tab={tab} params={top.params} />}
    </div>
  );
}

export default function App() {
  const game = useGame();
  const [boot, setBoot] = useState('loading'); // loading | auth | ready
  const [who, setWho] = useState(null);
  const [age, setAgeOk] = useState(ageStatus); // 'ok' | 'minor' | null

  // lembrete diário da sequência: reagenda a cada mudança da taça cheia
  // avisos da adega: reagenda ao abrir o app e quando a adega muda (o iOS só guarda os próximos)
  const cellarSig = JSON.stringify(Object.values(game.cellar || {}).map(b => [b.key, b.qty, b.from, b.to, b.notify]));
  useEffect(() => { if (game.profile) syncCellarAlerts(game.cellar); }, [game.profile, cellarSig]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (game.profile) syncReminder(game.streak); }, [game.profile, game.streak?.count, game.streak?.last]); // eslint-disable-line react-hooks/exhaustive-deps
  // widgets do iPhone: manda o progresso a cada mudança e, ao voltar ao app, busca o XP da Pergunta do dia
  useEffect(() => { if (game.profile) syncWidgets(); }, [game]);
  useEffect(() => {
    const back = () => { if (document.visibilityState === 'visible') syncWidgets(true); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, []);

  useEffect(() => {
    let live = true;
    const t0 = Date.now();
    restore().then(r => {
      const wait = Math.max(0, 1500 - (Date.now() - t0));
      setTimeout(() => { if (live) { setWho(r); setBoot(r ? 'ready' : 'auth'); } }, wait);
    });
    return () => { live = false; };
  }, []);

  const onAuthed = useCallback(r => { setWho(r); setBoot('ready'); }, []);
  useEffect(() => {
    window.__trovinoLogout = async () => { try { await flushRemote(); } catch {} await signOut(); setWho(PREVIEW ? { user: null, guest: true } : null); setBoot(PREVIEW ? 'ready' : 'auth'); };
  }, []);

  let view, key;
  if (boot === 'loading') { view = <Splash />; key = 'splash'; }
  else if (age !== 'ok') { view = <AgeGate blocked={age === 'minor'} onDone={() => setAgeOk('ok')} />; key = 'age'; }
  else if (boot === 'auth') { view = <Auth onDone={onAuthed} />; key = 'auth'; }
  else if (!game.profile) { view = <Onboarding who={who} />; key = 'onb'; }
  else { view = <Navigator />; key = 'game'; }

  return (
   <div className="root">
    <HeroPanel />
    <div className="app">
     <ToastHost>
      <LegalHost>
      <PourHost>
        <Defs />
        <AnimatePresence mode="wait">
          <motion.div key={key} className="screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, filter: 'blur(8px)', scale: 1.02 }} transition={{ duration: 0.4, ease: EASE }}>
            {view}
          </motion.div>
        </AnimatePresence>
      </PourHost>
      </LegalHost>
     </ToastHost>
    </div>
   </div>
  );
}

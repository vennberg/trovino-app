// Tela da assinatura Trovino Premium (App Store). Abre quando a pessoa toca em algo Premium
// (lição de país, leitura de rótulo além do limite) ou pelo Perfil.
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { FREE_SCANS, PRODUCTS, TERMS_APPLE, buy, loadProducts, manageSubscription, restore, usePremium } from '../game/premium.js';
import { openExternal } from '../game/native.js';
import { useLegal } from './Legal.jsx';
import { I } from '../ui/icons.jsx';
import { BOUNCE, Confetti, EASE, buzz, sfx, useToast } from '../ui/kit.jsx';
import '../styles/premium.css';

const REASONS = {
  country: { kicker: 'Viagem Premium', title: 'Os países são do Premium', text: 'Você já domina o básico. Agora é hora de viajar: Argentina, Chile, Brasil e os próximos destinos.' },
  scan: { kicker: 'Leitor de rótulos', title: `Você usou as ${FREE_SCANS} leituras grátis`, text: 'Com o Premium você lê quantos rótulos quiser, quando quiser.' },
};
const PERKS = [
  ['globe', 'Todas as viagens por país', 'Argentina, Chile, Brasil e os próximos'],
  ['camera', 'Leituras de rótulo ilimitadas', `No plano grátis são ${FREE_SCANS} para experimentar`],
  ['premium', 'Selo dourado Grand Cru', 'Brilhando no seu perfil'],
  ['school', 'A Escola do Vinho continua grátis', 'Para sempre, com ou sem assinatura'],
];
// preços de reserva, caso a App Store ainda não tenha respondido
const FALLBACK = [
  { id: PRODUCTS.anual, plan: 'anual', price: 'R$ 79,90', period: 'ano', intro: true },
  { id: PRODUCTS.mensal, plan: 'mensal', price: 'R$ 9,90', period: 'mês', intro: true },
];

export default function Premium({ nav, reason }) {
  const st = usePremium();
  const toast = useToast();
  const legal = useLegal();
  const [items, setItems] = useState(FALLBACK);
  const [loaded, setLoaded] = useState(false);
  const [sel, setSel] = useState(PRODUCTS.anual);
  const [busy, setBusy] = useState(false);
  const [boom, setBoom] = useState(0);
  useEffect(() => { let on = true; loadProducts().then(p => { if (!on) return; if (p?.length) setItems([...p].sort((a, b) => (a.plan === 'anual' ? -1 : b.plan === 'anual' ? 1 : 0))); setLoaded(true); }); return () => { on = false; }; }, []);
  const r = REASONS[reason];
  const chosen = items.find(x => x.id === sel) || items[0];

  const subscribe = async () => {
    if (busy) return;
    setBusy(true); sfx('tap');
    const res = await buy(chosen.id);
    setBusy(false);
    if (res === 'purchased') { sfx('win'); buzz([15, 30, 40]); setBoom(b => b + 1); toast({ kicker: 'Trovino Premium', text: 'Bem-vindo(a) ao Premium! Boa viagem.' }); setTimeout(() => nav.pop(), 1400); }
    else if (res === 'pending') toast({ kicker: 'Trovino Premium', text: 'Compra aguardando aprovação (Compra Solicitada). Avisamos quando liberar.' });
    else if (res === 'error') { sfx('no'); toast({ kicker: 'Trovino Premium', text: 'Não consegui falar com a App Store agora. Tente de novo em instantes.' }); }
  };
  const doRestore = async () => {
    setBusy(true); sfx('tap');
    const s = await restore();
    setBusy(false);
    toast({ kicker: 'Restaurar compras', text: s.active ? 'Assinatura encontrada e ativada.' : 'Nenhuma assinatura ativa nesta conta Apple.' });
    if (s.active) setTimeout(() => nav.pop(), 900);
  };

  if (st.admin && !st.active) {
    return (
      <div className="screen premium">
        <div className="paper" />
        <header className="appbar centered">
          <button className="iconbtn" onClick={() => nav.pop()} aria-label="Fechar"><I.close /></button>
          <div className="ttl"><small>Trovino</small><b>Premium</b></div><span style={{ width: 44 }} />
        </header>
        <div className="scroll gut pm-body">
          <div className="pm-hero on"><I.premium size={46} /><b className="h1">Premium liberado</b>
            <p className="muted">Conta de administrador: todos os países e o leitor de rótulos sem limite, sem assinatura. Para testar a compra, use uma conta de teste (Sandbox) no TestFlight.</p></div>
        </div>
      </div>
    );
  }

  if (st.active) {
    const until = st.expires ? new Date(st.expires).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
    return (
      <div className="screen premium">
        <div className="paper" />
        <header className="appbar centered">
          <button className="iconbtn" onClick={() => nav.pop()} aria-label="Fechar"><I.close /></button>
          <div className="ttl"><small>Trovino</small><b>Premium</b></div><span style={{ width: 44 }} />
        </header>
        <div className="scroll gut pm-body">
          <div className="pm-hero on"><I.premium size={46} /><b className="h1">Você é Premium</b>
            <p className="muted">{st.trial ? 'Período de teste grátis ativo. ' : ''}{until ? (st.willRenew ? `Renova em ${until}.` : `Acesso até ${until}.`) : ''}</p></div>
          <button className="btn tonal" onClick={() => { sfx('tap'); manageSubscription(); }}><I.tune /> Gerenciar ou cancelar assinatura</button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen premium">
      <div className="paper" />
      <Confetti fire={boom} />
      <header className="appbar centered">
        <button className="iconbtn" onClick={() => nav.pop()} aria-label="Fechar"><I.close /></button>
        <div className="ttl"><small>Trovino</small><b>Premium</b></div>
        <button className="pm-restore" onClick={doRestore} disabled={busy}>Restaurar</button>
      </header>
      <div className="scroll gut pm-body">
        <motion.div className="pm-hero" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
          <span className="pm-badge"><I.premium size={34} /></span>
          {r && <span className="eyebrow">{r.kicker}</span>}
          <b className="h1">{r ? r.title : 'Trovino Premium'}</b>
          <p className="muted">{r ? r.text : 'Do viajante curioso ao Grand Cru: viaje por todos os países do vinho.'}</p>
        </motion.div>

        <ul className="pm-perks">
          {PERKS.map(([ic, t, d], i) => { const Ic = I[ic]; return (
            <motion.li key={t} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * i + 0.15, ease: EASE }}>
              <span className="pm-ic"><Ic size={22} /></span><span><b>{t}</b><small className="muted">{d}</small></span>
            </motion.li>); })}
        </ul>

        <div className="pm-plans" role="radiogroup" aria-label="Plano">
          {items.map(p => {
            const on = p.id === sel, annual = p.plan === 'anual';
            const perMonth = annual && p.monthly ? p.monthly : null;
            return (
              <motion.button key={p.id} type="button" role="radio" aria-checked={on} className={'pm-plan' + (on ? ' on' : '')} whileTap={{ scale: 0.97 }} transition={{ ease: BOUNCE }}
                onClick={() => { setSel(p.id); sfx('tap'); buzz(6); }}>
                {annual && <span className="pm-save">Mais vantajoso</span>}
                <b>{annual ? 'Anual' : 'Mensal'}</b>
                <span className="pm-price">{p.price}<small>/{p.period}</small></span>
                {perMonth && <small className="muted">equivale a {perMonth}/mês</small>}
              </motion.button>
            );
          })}
        </div>

        <button className="btn pm-cta" onClick={subscribe} disabled={busy}>
          {busy ? 'Falando com a App Store…' : chosen?.intro ? 'Começar 7 dias grátis' : 'Assinar agora'}
        </button>
        <p className="pm-fine">
          {chosen?.intro ? `7 dias grátis, depois ${chosen.price} por ${chosen.period}. ` : `${chosen?.price} por ${chosen?.period}. `}
          A assinatura é renovada automaticamente pelo mesmo valor e período, a menos que seja cancelada pelo menos 24 horas antes do fim do período atual. A cobrança é feita na sua conta Apple. Gerencie ou cancele em Ajustes &gt; seu nome &gt; Assinaturas.
          {!loaded && ' Carregando preços da App Store…'}
        </p>
        <p className="legal-links pm-links">
          <button type="button" onClick={() => legal('termos')}>Termos de uso</button> · <button type="button" onClick={() => openExternal(TERMS_APPLE)}>EULA da Apple</button> · <button type="button" onClick={() => legal('privacidade')}>Privacidade</button>
        </p>
      </div>
    </div>
  );
}

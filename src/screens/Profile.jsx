import { motion } from 'motion/react';
import Slide from '../components/Slide';
import { useEffect, useMemo, useState } from 'react';
import { isAdmin } from '../game/wine.js';
import Counter from '../bits/Counter.jsx';
import { PREVIEW, currentUser, isGuest, linkWith, linkedProviders, providerLabel, takeAuthError, takeLinking, unlinkProvider } from '../game/auth.js';
import { ProviderLogo } from '../ui/providers.jsx';
import { ESPECIAIS, certo, padraoDe, presa, valida } from '../avatar/catalogo.js';
import { Corpo, Face } from '../avatar/persona.jsx';
import { game } from '../game/content.js';
import { TITLES, levelProgress, markEarned, titleOf, totals } from '../game/rules.js';
import { useGame } from '../game/store.js';
import { I } from '../ui/icons.jsx';
import { storeAvailable, usePremium } from '../game/premium.js';
import { EASE, Sheet, Tube, isMuted, setMuted, sfx, useToast } from '../ui/kit.jsx';
import { TabBar } from './Home.jsx';
import { useLegal } from './Legal.jsx';
import { CONTACT_EMAIL, aiConsent, barricaConsent, deleteAccount, forgetLocal, mailto, reminder, setAiConsent, setBarricaConsent, setReminder, syncReminder } from '../game/compliance.js';
import { isNative, notifyRequest, openExternal } from '../game/native.js';

const HOURS = [[9, 'Manhã · 9h'], [12, 'Almoço · 12h'], [19, 'Noite · 19h'], [21, 'Antes de dormir · 21h']];

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export default function Profile({ nav }) {
  const s = useGame();
  const prem = usePremium();
  const g = s.profile.g, t = titleOf(s.xp), lv = levelProgress(s.xp), tot = totals(s);
  const [mute, setMute] = useState(isMuted());
  const [out, setOut] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [ai, setAi] = useState(aiConsent());
  const [barrica, setBarrica] = useState(barricaConsent());
  const [rem, setRem] = useState(reminder());
  const [del, setDel] = useState(false);
  const [prov, setProv] = useState(null); // formas de entrar ligadas à conta
  const [linking, setLinking] = useState(null);
  const legal = useLegal();
  const toast = useToast();
  const native = isNative();
  const toggleReminder = async () => {
    if (rem?.on) { const r = { ...rem, on: false }; setReminder(r); setRem(r); syncReminder(s.streak); sfx('tap'); return; }
    const ok = await notifyRequest();
    if (!ok) { toast({ kicker: 'Lembrete diário', text: 'As notificações estão desligadas para o Trovino. Ative em Ajustes > Notificações > Trovino.' }); return; }
    const r = { on: true, hour: rem?.hour ?? 19, minute: 0 }; setReminder(r); setRem(r); syncReminder(s.streak); sfx('ok');
  };
  const pickHour = h => { const r = { on: true, hour: h, minute: 0 }; setReminder(r); setRem(r); syncReminder(s.streak); sfx('tap'); };
  const eraseAccount = async () => {
    try { await deleteAccount(); forgetLocal(); await window.__trovinoLogout(); }
    catch (e) { setDel(false); toast({ kicker: 'Apagar conta', text: e.message }); sfx('no'); }
  };
  useEffect(() => { isAdmin().then(setAdmin); }, []);
  // formas de entrar + resultado de um vínculo que voltou do Google/Apple (web)
  useEffect(() => {
    if (PREVIEW || isGuest() || !currentUser()) return;
    const back = takeLinking(), err = takeAuthError();
    linkedProviders().then(list => {
      setProv(list);
      if (err) toast({ kicker: 'Vincular conta', text: err });
      else if (back && list.includes(back)) toast({ kicker: 'Conta vinculada', text: `Agora você também entra com ${providerLabel(back)}. O progresso é o mesmo.` });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const link = async p => {
    if (linking) return;
    setLinking(p); sfx('tap');
    try { const list = await linkWith(p); setProv(list); sfx('ok'); toast({ kicker: 'Conta vinculada', text: `Agora você também entra com ${providerLabel(p)}. O progresso é o mesmo.` }); }
    catch (e) { if (e.message !== 'Login cancelado.') { toast({ kicker: 'Vincular conta', text: e.message }); sfx('no'); } }
    setLinking(null);
  };
  const unlink = async p => {
    if (linking || !window.confirm(`Desligar o ${providerLabel(p)} desta conta? Você continua entrando pelas outras formas.`)) return;
    setLinking(p);
    try { setProv(await unlinkProvider(p)); sfx('tap'); }
    catch (e) { toast({ kicker: 'Desvincular', text: e.message }); sfx('no'); }
    setLinking(null);
  };
  const meu = useMemo(() => valida(s.profile.avatar), [s.profile.avatar]);
  const abreAvatar = (event, provar) => { sfx('tap'); nav.push('avatar', { provar }, { kind: 'iris', event }); };
  const acc = s.stats.total ? Math.round((100 * s.stats.correct) / s.stats.total) : 0;
  const user = currentUser();
  const visas = game.marks.filter(m => markEarned(s, m)).length;

  return (
    <>
      <div className="paper" />
      <TabBar nav={nav} kicker="Expedição Trovino" title="Perfil" />
      <div className="scroll pad-dock">
        <section className="gut" style={{ paddingTop: 14 }}>
          <motion.div className="card flat pf-head" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
            <span className="pf-diamond" />
            <div className="row" style={{ gap: 14 }}>
              <span className="pf-avatar"><Face who={s.profile} xp={s.xp} /><i>Nív. <Counter value={lv.level} fontSize={11} fontWeight={700} /></i></span>
              <div className="grow">
                <span className="eyebrow row" style={{ gap: 4 }}><I.seal size={15} /> {t.title[g]} · Grau {ROMAN[t.index]}</span>
                <b className="h1" style={{ display: 'block' }}>{s.profile.name}</b>
                {(prem.active || prem.admin) && storeAvailable() && <span className="chip gold-premium" style={{ marginTop: 4 }}><I.premium size={14} /> {prem.admin && !prem.active ? 'Premium · administrador' : 'Grand Cru Premium'}</span>}
                <span className="small muted">{t.title.line}</span>
              </div>
            </div>
            <div className="card deboss pf-xp">
              <div className="row" style={{ justifyContent: 'space-between' }}><span className="label num" style={{ color: 'var(--ink)' }}>{s.xp.toLocaleString('pt-BR')} XP</span>{t.next && <span className="label num" style={{ color: 'var(--gold-ink)' }}>Meta: {t.next.xp.toLocaleString('pt-BR')} XP</span>}</div>
              <Tube pct={t.pct} style={{ marginTop: 8 }} />
              <span className="small muted row" style={{ gap: 6, marginTop: 8 }}><I.hourglass size={16} /> {t.next ? <span>Faltam <b>{(t.next.xp - s.xp).toLocaleString('pt-BR')} XP</b> para o grau <i>{t.next[g]}</i></span> : 'Topo da adega: Grand Cru.'}</span>
            </div>
          </motion.div>
          <div className="pz-grid2" style={{ marginTop: 12 }}>
            <button type="button" className="pz-stat lilac pz-link" onClick={e => nav.push('progresso', {}, { kind: 'iris', event: e })}><span className="pz-ico violet"><I.layers size={18} /></span><small>Progresso <I.chevron size={16} /></small><b className="num">{tot.lessons}<em> lições</em></b></button>
            <button type="button" className="pz-stat mint pz-link" onClick={e => nav.push('ranking', {}, { kind: 'iris', event: e })}><span className="pz-ico teal"><I.medal size={18} /></span><small>Ranking <I.chevron size={16} /></small><b className="num">Liga</b></button>
          </div>
        </section>

        <section style={{ marginTop: 24 }}>
          <div className="gut">
            <div className="av-card">
              <Corpo who={{ g, avatar: meu || padraoDe(g) }} />
              <div>
                <h3>{meu ? 'Seu avatar' : 'Monte seu avatar'}</h3>
                <p>{meu ? 'É assim que você aparece no app e na liga.' : 'Escolha rosto, corpo, cabelo e roupas do seu jeito.'}</p>
                <button className="btn" onClick={e => abreAvatar(e)}>{meu ? 'Editar' : 'Montar'}</button>
              </div>
            </div>
          </div>
          <div className="gut sechead" style={{ marginTop: 22 }}><h2 className="h2">Peças especiais</h2><span className="chip gold">{ESPECIAIS.filter(o => !presa(o, s)).length} de {ESPECIAIS.length}</span></div>
          <div className="rail">
            {ESPECIAIS.map(o => {
              const cad = presa(o, s);
              return (
                <button key={o.v} className={'av-esp' + (cad ? ' presa' : '')} onClick={e => abreAvatar(e, { k: o.k, v: o.v })}>
                  <span className="foto"><Corpo who={{ g, avatar: certo({ ...(meu || padraoDe(g)), [o.k]: o.v }) }} modo={o.k === 'chapeu' ? 'rosto' : 'busto'} />{cad && <i className="av-cad"><I.lock size={17} /></i>}</span>
                  <b>{o.l}</b>
                  <small>{!cad ? 'No seu guarda-roupa' : o.trava.titulo ? `${TITLES[o.trava.titulo - 1].xp.toLocaleString('pt-BR')} XP · ${TITLES[o.trava.titulo - 1][g]}` : `Baú ${o.trava.bau === 'rare' ? 'raro' : 'épico'} das missões`}</small>
                </button>
              );
            })}
          </div>
        </section>

        <section className="gut" style={{ marginTop: 26 }}>
          <div className="sechead"><span className="row" style={{ gap: 8 }}><I.book size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Diário de campo</h2></span><span className="label" style={{ color: 'var(--outline)' }}>Temporada {new Date().getFullYear()}</span></div>
          <div className="stats">
            <div className="card flat stat"><span className="token"><I.wine size={22} /></span><b className="num">{s.streak.best || 0} {s.streak.best === 1 ? 'dia' : 'dias'}</b><span className="label">Melhor taça cheia</span><span className="small muted">Dias seguidos sem pausa</span></div>
            <div className="card flat stat"><span className="token"><I.target size={22} /></span><b className="num">{acc}%</b><span className="label">Precisão média</span><span className="small muted">Em {s.stats.total} respostas</span></div>
            <div className="card flat stat"><span className="token"><I.cellar size={22} /></span><b className="num">{tot.lessons}</b><span className="label">Lições concluídas</span><span className="small muted">De {tot.lessonTotal} na expedição</span></div>
            <div className="card flat stat"><span className="token"><I.globe size={22} /></span><b className="num">{visas} / {game.marks.length}</b><span className="label">Vistos e carimbos</span><span className="small muted">{Object.keys(s.badges).length} selos na adega</span></div>
          </div>
        </section>

        <section className="gut" style={{ marginTop: 26 }}>
          <div className="sechead"><span className="row" style={{ gap: 8 }}><I.tune size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Preferências da expedição</h2></span></div>
          <div className="card flat prefs">
            <button className="pref" onClick={() => { const m = !mute; setMuted(m); setMute(m); if (!m) sfx('ok'); }} role="switch" aria-checked={!mute}>
              <I.sound size={22} /><span className="grow"><b>Efeitos sonoros</b><span className="small muted">Rolha, carimbo e brinde ao acertar</span></span><span className={'switch' + (mute ? '' : ' on')}><i /></span>
            </button>
            {native && (
              <>
                <button className="pref" onClick={toggleReminder} role="switch" aria-checked={!!rem?.on}>
                  <I.clock size={22} /><span className="grow"><b>Lembrete diário</b><span className="small muted">Um aviso para não deixar a taça esvaziar</span></span><span className={'switch' + (rem?.on ? ' on' : '')}><i /></span>
                </button>
                {rem?.on && <div className="timechips" style={{ padding: '0 4px 8px' }}>{HOURS.map(([h, l]) => <button key={h} className={'chip ' + (rem.hour === h ? 'wine' : 'line')} onClick={() => pickHour(h)}>{l}</button>)}</div>}
              </>
            )}
            <button className="pref" onClick={() => { const v = !ai; setAiConsent(v); setAi(v); sfx('tap'); }} role="switch" aria-checked={ai}>
              <I.scan size={22} /><span className="grow"><b>Leitura de rótulos por IA</b><span className="small muted">{ai ? 'Autorizada: a foto do rótulo vai para a Anthropic ler o texto' : 'Desligada: o app pede autorização antes de ler um rótulo'}</span></span><span className={'switch' + (ai ? ' on' : '')}><i /></span>
            </button>
            <button className="pref" onClick={() => { const v = !barrica; setBarricaConsent(v); setBarrica(v); sfx('tap'); }} role="switch" aria-checked={barrica}>
              <I.sparkle size={22} /><span className="grow"><b>Conversar com o Barrica</b><span className="small muted">{barrica ? 'Autorizado: a foto do prato e as suas perguntas vão para a Anthropic responder' : 'Desligado: o app pede autorização antes da primeira pergunta'}</span></span><span className={'switch' + (barrica ? ' on' : '')}><i /></span>
            </button>
            {storeAvailable() && (
              <button className="pref linkish" onClick={e => { sfx('tap'); nav.push('premium', {}, { kind: 'iris', event: e }); }}>
                <I.premium size={22} style={{ color: 'var(--gold)' }} /><span className="grow"><b>Trovino Premium</b><span className="small muted">{prem.admin && !prem.active ? 'Liberado para administrador' : prem.active ? (prem.trial ? 'Teste grátis ativo · gerenciar assinatura' : 'Assinatura ativa · gerenciar') : 'Países, rótulos ilimitados e selo Grand Cru'}</span></span>{prem.active ? <span className="chip gold-premium"><I.check /> Ativo</span> : <I.chevron size={20} />}
              </button>
            )}
            <div className="pref"><I.shield size={22} /><span className="grow"><b>Maior de 18 anos</b><span className="small muted">Declarado ao abrir o app</span></span><span className="chip line"><I.check /> Sim</span></div>
            <div className="pref"><I.person size={22} /><span className="grow"><b>Conta</b><span className="small muted">{PREVIEW ? 'Prévia sem login: o progresso fica neste navegador' : isGuest() ? 'Convidado: o progresso fica neste aparelho' : prov?.includes('email') ? `Usuário: ${user}` : user}</span></span></div>
            {prov && ['apple', 'google'].map(p => {
              const on = prov.includes(p), only = on && prov.length < 2;
              return (
                <div key={p} className="pref">
                  <span className="plogo"><ProviderLogo p={p} size={20} /></span>
                  <span className="grow"><b>{providerLabel(p)}</b><span className="small muted">{on ? 'Conectado: você entra com ele também' : 'Vincule para entrar sem senha, com o mesmo progresso'}</span></span>
                  {linking === p ? <span className="dots"><i /><i /><i /></span>
                    : on ? (only ? <span className="chip line"><I.check /> Ativo</span> : <button className="chip line" onClick={() => unlink(p)}>Desligar</button>)
                    : <button className="chip wine" onClick={() => link(p)}>Vincular</button>}
                </div>
              );
            })}
          </div>
        </section>

        <section className="gut" style={{ marginTop: 26 }}>
          <div className="sechead"><span className="row" style={{ gap: 8 }}><I.verifiedUser size={20} style={{ color: 'var(--gold)' }} /><h2 className="h2">Privacidade e ajuda</h2></span></div>
          <div className="card flat prefs">
            <button className="pref linkish" onClick={() => legal('privacidade')}><I.shield size={22} /><span className="grow"><b>Política de privacidade</b><span className="small muted">O que coletamos e por quê</span></span><I.chevron size={20} /></button>
            <button className="pref linkish" onClick={() => legal('termos')}><I.scroll size={22} /><span className="grow"><b>Termos de uso</b><span className="small muted">Regras da expedição</span></span><I.chevron size={20} /></button>
            <button className="pref linkish" onClick={() => openExternal(mailto('Ajuda com o Trovino'))}><I.mood size={22} /><span className="grow"><b>Fale com a gente</b><span className="small muted">{CONTACT_EMAIL}</span></span><I.open size={20} /></button>
          </div>
          {admin && <button className="btn tonal" style={{ marginTop: 14 }} onClick={e => { sfx('tap'); nav.push('offers', {}, { kind: 'iris', event: e }); }}><I.cart /> Links de compra (administração)</button>}
          <button className="btn tonal" style={{ marginTop: 14 }} onClick={() => setOut(true)}><I.logout /> {PREVIEW ? 'Recomeçar do zero' : 'Encerrar sessão de expedição'}</button>
          {user && !PREVIEW && <button className="btn tonal danger" style={{ marginTop: 10 }} onClick={() => { setDel(true); sfx('tap'); }}><I.close /> Apagar minha conta</button>}
        </section>
        <p className="moderation"><I.shield size={14} style={{ verticalAlign: -2 }} /> Consumo consciente<br />Aprecie com moderação. Conteúdo educacional exclusivo para maiores de 18 anos.</p>
      </div>

      <Sheet open={del} onClose={() => setDel(false)}>
        <div className="t-reveal">
          <h2 className="h1">Apagar a conta?</h2>
          <p className="body" style={{ marginTop: 8 }}>Isto apaga de vez a conta <b>{user}</b> e tudo ligado a ela: progresso, XP, selos, rótulos lidos, notas, fotos enviadas e comentários. Não dá para desfazer.</p>
          <p className="small muted" style={{ marginTop: 8 }}>Os vinhos que você ajudou a cadastrar continuam no catálogo, sem nenhum vínculo com você.</p>
          <Slide exit style={{ marginTop: 20 }} icon="trash" label="Deslize para apagar tudo" busy="Apagando" done="Conta apagada" go={eraseAccount} />
          <button className="btn tonal" style={{ marginTop: 12 }} onClick={() => setDel(false)}>Manter minha conta</button>
        </div>
      </Sheet>

      <Sheet open={out} onClose={() => setOut(false)}>
        <div className="t-reveal">
          <h2 className="h1">{PREVIEW ? 'Recomeçar?' : 'Encerrar a sessão?'}</h2>
          <p className="body" style={{ marginTop: 8 }}>{isGuest() ? 'O progresso deste aparelho será apagado.' : 'Seu progresso fica salvo na conta. É só entrar de novo.'}</p>
          <Slide exit style={{ marginTop: 20 }} icon={isGuest() || PREVIEW ? 'trash' : 'chevrons'} label={PREVIEW ? 'Deslize para recomeçar' : isGuest() ? 'Deslize para apagar e sair' : 'Deslize para sair'} busy="Saindo" done="Até logo" go={() => window.__trovinoLogout()} />
          <button className="btn tonal" style={{ marginTop: 12 }} onClick={() => setOut(false)}>Ficar</button>
        </div>
      </Sheet>
    </>
  );
}

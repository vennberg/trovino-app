import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import RotatingText from '../bits/RotatingText.jsx';
import { enterAsGuest, signIn, signInWith, signUp, takeAuthError, validUser } from '../game/auth.js';
import { ProviderButtons } from '../ui/providers.jsx';
import { img } from '../game/content.js';
import { I } from '../ui/icons.jsx';
import { EASE, Img, sfx } from '../ui/kit.jsx';
import { LogoV, Mark } from '../ui/brand.jsx';
import { LegalLinks } from './Legal.jsx';

export default function Auth({ onDone }) {
  const [mode, setMode] = useState('in');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [shake, setShake] = useState(0);
  const [oauth, setOauth] = useState(null); // 'apple' | 'google' enquanto abre

  // erro na volta do Google/Apple (web)
  useEffect(() => { const e = takeAuthError(); if (e) { setErr(e); setShake(n => n + 1); } }, []);

  const fail = msg => { setErr(msg); setShake(n => n + 1); sfx('no'); setBusy(false); };
  const withProvider = async p => {
    if (busy || oauth) return;
    sfx('tap');
    setOauth(p);
    setErr('');
    try {
      const r = await signInWith(p);
      sfx('ok');
      onDone(r);
    } catch (ex) {
      setOauth(null);
      if (ex.message === 'Login cancelado.') return;
      fail(ex.message);
    }
  };
  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    if (!validUser(user)) return fail('Usuário: de 3 a 20 letras minúsculas, números, ponto ou _.');
    if (mode === 'up' && pass.length < 8) return fail('A senha precisa de pelo menos 8 caracteres.');
    if (!pass) return fail('Digite a senha.');
    if (mode === 'up' && !adult) return fail('Confirme que tem 18 anos ou mais e que aceita os termos.');
    setBusy(true);
    setErr('');
    try {
      const r = mode === 'in' ? await signIn(user, pass) : await signUp(user, pass);
      sfx('ok');
      onDone(r);
    } catch (ex) {
      fail(ex.message === 'timeout' ? 'Sem conexão. Tente de novo em instantes.' : ex.message);
    }
  };

  return (
    <div className="screen auth">
      <div className="paper rose" />
      <div className="scroll">
        <div className="auth-top gut">
          <span className="label row" style={{ gap: 6, color: 'var(--ink-2)' }}><Mark size={20} /> Trovino Atlas</span>
          <span className="label row" style={{ gap: 6, color: 'var(--outline)' }}><i className="dotmark" /> Grand Cru</span>
        </div>
        <div className="auth-hero gut">
          <h1 className="auth-logo"><LogoV width={168} animate /><span className="age18">+18</span></h1>
          <span className="tagpill">A jornada do conhecedor de vinhos</span>
          <p className="auth-quote">“Do viajante curioso ao <b>Grand Cru</b>.”</p>
          <p className="body" style={{ textAlign: 'center' }}>
            Aprenda vinho <RotatingText texts={['jogando', 'viajando', 'brindando', 'do zero']} rotationInterval={2400} staggerDuration={0.02} splitBy="characters" mainClassName="auth-rot" />, 5 minutos ao dia.
          </p>
        </div>

        <motion.form className="auth-card card" onSubmit={submit} initial={{ y: 40, opacity: 0, filter: 'blur(4px)' }} animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.5, delay: 0.2, ease: EASE }}>
          <div className="seg" role="tablist">
            <span className="seg-pill" style={{ transform: `translateX(${mode === 'in' ? 0 : 100}%)` }} />
            <button type="button" role="tab" aria-selected={mode === 'in'} onClick={() => { setMode('in'); setErr(''); sfx('tap'); }}>Entrar</button>
            <button type="button" role="tab" aria-selected={mode === 'up'} onClick={() => { setMode('up'); setErr(''); sfx('tap'); }}>Criar caderno</button>
          </div>

          <div key={shake} className={shake ? 't-shake' : ''} style={{ display: 'grid', gap: 14 }}>
            <label className="field">
              <span>Nome de usuário</span>
              <div className="input"><I.person size={22} /><input value={user} onChange={e => setUser(e.target.value)} autoCapitalize="none" autoCorrect="off" autoComplete="username" spellCheck={false} placeholder="seu_nome" /></div>
            </label>
            <label className="field">
              <span>Chave secreta</span>
              <div className="input"><I.key size={22} /><input type={show ? 'text' : 'password'} value={pass} onChange={e => setPass(e.target.value)} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} placeholder="••••••••" />
                <button type="button" className="eye" onClick={() => setShow(v => !v)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}><I.eye size={22} fill={show} /></button></div>
            </label>
          </div>

          <div className="auth-extra" style={{ gridTemplateRows: mode === 'up' ? '1fr' : '0fr' }}>
            <div style={{ overflow: 'hidden' }}>
              <button type="button" className={'agecheck' + (adult ? ' on' : '')} onClick={() => { setAdult(a => !a); sfx('tap'); }} aria-pressed={adult}>
                <i>{adult && <I.check size={18} />}</i>
                <span>Declaro ter <b>18 anos de idade ou mais</b> e aceito os <b>Termos de uso</b> e a <b>Política de privacidade</b> (links abaixo).</span>
              </button>
            </div>
          </div>

          <p className={'auth-err' + (err ? ' show' : '')} role="alert">{err || ' '}</p>

          <button className="btn" disabled={busy || !!oauth}>{busy ? <span className="dots"><i /><i /><i /></span> : <>{mode === 'in' ? 'Começar expedição' : 'Emitir meu caderno'} <I.arrow /></>}</button>
          <div className="or"><span>ou</span></div>
          <ProviderButtons onPick={withProvider} busy={oauth} />
          <p className="oauth-note">Ao continuar com Apple ou Google você declara ter <b>18 anos ou mais</b> e aceita os Termos e a Política de privacidade. Já tem conta com usuário e senha? Entre com ela e vincule a Apple ou o Google em <b>Perfil</b>, para manter o progresso.</p>
          <button type="button" className="btn ghost" onClick={() => { sfx('tap'); onDone(enterAsGuest()); }}><I.compass /> Explorar como convidado</button>
        </motion.form>

        <div className="gut">
          <div className="card flat firststop">
            <span className="firststop-img"><Img src={img.map('ar-mendoza', true)} alt="" /></span>
            <span className="grow"><span className="eyebrow row" style={{ gap: 4 }}><I.flag size={15} /> Primeira parada</span><b className="h2">Mendoza, Argentina</b><span className="small muted" style={{ display: 'block' }}>Unidade 1 · O que é vinho</span></span>
          </div>
        </div>
        <p className="moderation">Aprecie com moderação. Conteúdo educacional destinado a maiores de 18 anos.</p>
        <LegalLinks style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }} />
      </div>
    </div>
  );
}

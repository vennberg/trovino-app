// Editor de avatar: palco em cima, peças embaixo. Usado no cadastro e no Perfil.
import { useEffect, useMemo, useRef, useState } from 'react';
import { I } from '../ui/icons.jsx';
import { Sheet, sfx } from '../ui/kit.jsx';
import Palco from './Palco.jsx';
import { ABAS, CAMERA, certo, comoAbre, naoTem, presa, some, sorteia } from './catalogo.js';
import { monta } from './motor.js';

const MINI = { corpo: [92, 132], pernas: [92, 120], pes: [92, 70] };
const Traco = ({ children }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;

/* miniaturas: montadas em poucas filas para não travar o toque; as que saíram da tela são puladas */
const filas = [Promise.resolve(), Promise.resolve()];
let vez = 0;
function Mini({ cfg, modo }) {
  const ref = useRef(null);
  const chave = JSON.stringify(cfg);
  useEffect(() => {
    let vivo = true;
    const n = vez++ % filas.length;
    filas[n] = filas[n].then(async () => {
      if (!vivo) return;
      const [w, h] = MINI[modo] || [92, 92], p = Math.min(devicePixelRatio, 2), r = [...CAMERA[modo]];
      if (r[2] / r[3] > w / h) { const a = (r[2] * h) / w; r[1] -= (a - r[3]) / 2; r[3] = a; } else { const l = (r[3] * w) / h; r[0] -= (l - r[2]) / 2; r[2] = l; }
      const tela = await monta(cfg, r, Math.round(w * p), Math.round(h * p));
      if (vivo && ref.current) { ref.current.replaceChildren(tela); ref.current.classList.add('ok'); }
      await new Promise(ok => setTimeout(ok));
    }).catch(() => {});
    return () => { vivo = false; };
  }, [chave, modo]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span className="av-mini" ref={ref} />;
}

/** o avatar que a miniatura mostra: o atual com a peça trocada, sem o que esconderia a peça */
const comPeca = (c, x, v) => certo({ ...c, ...(x.k.startsWith('cab_') ? { chapeu: 'nada' } : {}), ...(x.k === 'top' ? { cab_f: 'coque', cab_m: 'curto' } : {}), [x.k]: v });

/**
 * inicial: avatar de partida; jogador: { xp, closet } para saber o que já abriu
 * provar: { k, v } já veste essa peça ao abrir; salvar: texto do botão
 */
export default function Editor({ inicial, jogador, provar, salvar = 'Pronto', titulo = 'Seu avatar', novo, onSalvar, onSair }) {
  const de = provar && ABAS.find(a => a.g.some(x => x.k === provar.k));
  const op = de && de.g.find(x => x.k === provar.k).op.find(o => o.v === provar.v);
  const livre = op && !presa(op, jogador);
  const [cfg, setCfg] = useState(() => (livre ? certo({ ...inicial, [provar.k]: provar.v }) : inicial));
  const [prova, setProva] = useState(() => (op && !livre ? { k: provar.k, o: op } : null)); // peça presa que está só no provador
  const [aba, setAba] = useState(de?.id || 'corpo');
  const [cam, setCam] = useState(de?.cam || 'corpo');
  const [pulo, setPulo] = useState(0);
  const [antes, setAntes] = useState([]); // para desfazer
  const [saindo, setSaindo] = useState(false);
  const [erro, setErro] = useState(false);
  const painel = useRef(null);
  const veste = useMemo(() => certo(prova ? { ...cfg, [prova.k]: prova.o.v } : cfg), [cfg, prova]);
  const A = ABAS.find(a => a.id === aba);
  const mudou = JSON.stringify(cfg) !== JSON.stringify(inicial);

  const muda = c => { setAntes(l => [...l.slice(-59), cfg]); setCfg(c); setProva(null); setErro(false); };
  const escolhe = (x, o) => {
    setCam(x.cam); sfx('tap');
    if (presa(o, jogador)) { setProva({ k: x.k, o }); setPulo(n => n + 1); return; }
    if (cfg[x.k] === o.v) { setProva(null); return; }
    muda(certo({ ...cfg, [x.k]: o.v }));
    if (x.t === 'peca') setPulo(n => n + 1);
  };
  const abre = a => { setAba(a.id); setCam(a.cam); setProva(null); painel.current?.scrollTo(0, 0); sfx('tap'); };
  const setas = e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const a = ABAS[(ABAS.indexOf(A) + d + ABAS.length) % ABAS.length];
    abre(a); document.getElementById('av-aba-' + a.id)?.focus();
  };
  const sair = () => (mudou && !novo ? setSaindo(true) : onSair());

  return (
    <div className="av-ed">
      <div className="av-cena" style={{ background: cfg.fundo }}>
        <Palco cfg={veste} cam={cam} pulo={pulo} onErro={() => setErro(true)} />
        <header className="av-barra">
          <button className="iconbtn" onClick={sair} aria-label={novo ? 'Voltar' : 'Fechar o editor'}>{novo ? <I.back /> : <I.close />}</button>
          <h1>{titulo}</h1>
          <button className="iconbtn" disabled={!antes.length} aria-label="Desfazer" onClick={() => { setCfg(antes[antes.length - 1]); setAntes(l => l.slice(0, -1)); setProva(null); sfx('tap'); }}><Traco><path d="M9 14 4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></Traco></button>
          <button className="iconbtn" aria-label="Sortear um avatar" onClick={() => { muda(sorteia(jogador, { fundo: cfg.fundo })); setCam('corpo'); setPulo(n => n + 1); sfx('swish'); }}><Traco><rect x="4" y="4" width="16" height="16" rx="4.5" /><g fill="currentColor" stroke="none"><circle cx="9" cy="9" r="1.6" /><circle cx="15" cy="15" r="1.6" /><circle cx="15" cy="9" r="1.6" /><circle cx="9" cy="15" r="1.6" /></g></Traco></button>
        </header>
        <div role="status">
          {prova && <div className="av-aviso"><span><b>{prova.o.l}</b> {comoAbre(prova.o)}.</span><button onClick={() => { setProva(null); sfx('tap'); }}>Tirar</button></div>}
          {erro && !prova && <div className="av-aviso"><span>Uma peça não carregou. Toque nela de novo.</span></div>}
        </div>
      </div>

      <div className="av-ficha">
        <div className="av-abas" role="tablist" aria-label="Partes do avatar" onKeyDown={setas}>
          {ABAS.map(a => <button key={a.id} id={'av-aba-' + a.id} role="tab" aria-selected={a.id === aba} aria-controls="av-painel" tabIndex={a.id === aba ? 0 : -1} onClick={() => abre(a)}>{a.l}</button>)}
        </div>
        <div className="av-painel" id="av-painel" role="tabpanel" aria-labelledby={'av-aba-' + aba} ref={painel}>
          {A.g.filter(x => !some(x, veste)).map(x => (
            <section key={x.k}>
              <h2>{x.nome}</h2>
              <div className={x.t === 'cor' ? 'av-cores' : 'av-pecas ' + x.mini} role="group" aria-label={x.nome}>
                {x.op.filter(o => !naoTem(x, o, veste)).map(o => {
                  const on = cfg[x.k] === o.v, cad = presa(o, jogador), prov = prova?.k === x.k && prova.o.v === o.v;
                  return x.t === 'cor'
                    ? <button key={o.v} className="av-cor" style={{ '--c': o.v }} aria-pressed={on} aria-label={o.l} onClick={() => escolhe(x, o)} />
                    : (
                      <button key={o.v} className={'av-peca' + (cad ? ' presa' : '') + (prov ? ' prova' : '')} aria-pressed={on} aria-label={o.l + (cad ? ', ' + comoAbre(o) : '')} onClick={() => escolhe(x, o)}>
                        <Mini cfg={comPeca(veste, x, o.v)} modo={x.mini} />
                        <b>{o.l}</b>
                        {cad && <i className="av-cad"><I.lock size={17} /></i>}
                      </button>
                    );
                })}
              </div>
            </section>
          ))}
        </div>
        <div className="footbar gut"><button className="btn" onClick={() => { sfx('ok'); onSalvar(cfg); }}>{salvar}</button></div>
      </div>

      <Sheet open={saindo} onClose={() => setSaindo(false)}>
        <h2 className="h1">Sair sem salvar?</h2>
        <p className="body" style={{ marginTop: 6 }}>As mudanças no avatar vão se perder.</p>
        <button className="btn" style={{ marginTop: 20 }} onClick={() => onSalvar(cfg)}>Salvar e sair</button>
        <button className="btn tonal" style={{ marginTop: 10 }} onClick={onSair}>Sair sem salvar</button>
      </Sheet>
    </div>
  );
}

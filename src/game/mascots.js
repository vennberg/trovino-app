// Personagens do Trovino: quem apresenta cada lição e o que diz em cada momento.
// Contrato com o componente animado (overlay global): a lição dispara
//   window.dispatchEvent(new CustomEvent('trovino:mascot', { detail: { moment, host, line, combo } }))
// com moment = 'intro' | 'ok' | 'miss' | 'combo' | 'end'. Quem desenha os personagens só ouve esse evento.
// Falas próprias de uma lição ficam em game.json (lesson.lines.intro / outro; ok/miss opcionais);
// o resto sai das falas de cada personagem abaixo.

export const HOSTS = ['uva', 'barril', 'taca', 'rolha', 'garrafa'];

export const MASCOTS = {
  uva: {
    name: 'Uva',
    intro: ['Oi! Bora aprender? Prometo não te deixar em passa!', 'Cachos de perguntas te esperando. Vamos nessa!'],
    ok: ['Isso! Fiquei até mais doce de alegria!', 'Acertou em cacho!', 'Tô pulando feito bago na prensa!', 'Que orgulho! Vou contar pra videira toda!'],
    miss: ['Ai, murchei um pouquinho… bora de novo!', 'Essa me deixou passa. A próxima a gente pega!', 'Calma, até uva demora pra amadurecer.'],
    combo: ['Cacho de acertos!', 'Você tá madurinho no ponto!'],
    end: ['Lição colhida com sucesso!', 'Mandou muito bem. Vou fermentar de felicidade!']
  },
  barril: {
    name: 'Barril',
    intro: ['Toc toc! Abre a adega que a aula vai começar.', 'Chega mais, que aqui o conhecimento envelhece bem!'],
    ok: ['Resposta envelhecida com perfeição!', 'Isso merece um brinde de carvalho!', 'Rolei de alegria!', 'Tosta média, acerto alto!'],
    miss: ['Rolei pro lado errado… levanta e vamos!', 'Calma, até barril leva tempo pra ficar bom.', 'Essa ainda tá verde. Próxima!'],
    combo: ['Em chamas! Igual tosta forte!', 'Tá envelhecendo rápido, hein? No bom sentido!'],
    end: ['Lição guardadinha na adega!', 'Ficou no ponto. Pode engarrafar!']
  },
  taca: {
    name: 'Taça',
    intro: ['Tim-tim! Hora de encher a cabeça de vinho. De conhecimento, digo!', 'Me gira, me cheira e vamos aprender!'],
    ok: ['Tim-tim! Acertou na mosca!', 'Transbordei de orgulho!', 'Brindando aqui com você!', 'Que nariz, que cabeça!'],
    miss: ['Derramei um pouco… mas a taça ainda tá meio cheia!', 'Quase! Gira, cheira e tenta de novo.', 'Ops, essa foi de lado. Bora!'],
    combo: ['Taça cheia de acertos!', 'Tá jorrando resposta certa!'],
    end: ['Saúde! Lição concluída.', 'Brinde final: você mandou bem!']
  },
  rolha: {
    name: 'Rolha',
    intro: ['POP! Cheguei! Bora abrir essa lição?', 'Desarrolhando o assunto de hoje!'],
    ok: ['POP! Essa estourou!', 'Saquei! E você também!', 'Pulei de alegria!', 'Fechou com chave de ouro. Ou de cortiça!'],
    miss: ['Fiquei entalada nessa… a próxima sai!', 'Errar faz parte; até rolha às vezes quebra.', 'Respira e tenta de novo, sem pressão!'],
    combo: ['Pop, pop, pop! Sequência!', 'Tá saindo rolha pra todo lado!'],
    end: ['Lição desarrolhada com sucesso!', 'Pop final: você arrasou!']
  },
  garrafa: {
    name: 'Garrafa',
    intro: ['Rótulo arrumado, vamos começar!', 'Tô cheia de pergunta boa. Bora?'],
    ok: ['Isso vai direto pro rótulo!', 'Safra excelente de resposta!', 'Tô até borbulhando!', 'Nota 100 no rótulo!'],
    miss: ['Ops, rótulo errado. Lê de novo comigo?', 'Respira, que vinho bom também precisa de tempo.', 'Quase! Vamos para a próxima.'],
    combo: ['Grande safra!', 'Edição limitada de acertos!'],
    end: ['Engarrafado! Lição concluída.', 'Essa lição vai pra adega dos campeões!']
  }
};

const pick = a => a[Math.floor(Math.random() * a.length)];
const hash = s => [...(s || '')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

/** anfitrião da lição: o da lição, o da unidade ou um sorteado pelo código da unidade (estável) */
export const hostOf = (lesson, unit) => lesson?.host || unit?.host || HOSTS[hash(unit?.code || lesson?.id) % HOSTS.length];

/** fala de um momento: a da lição, se houver, senão a do personagem */
export const lineOf = (host, moment, lesson) => {
  const own = lesson?.lines?.[moment === 'end' ? 'outro' : moment];
  if (own) return Array.isArray(own) ? pick(own) : own;
  return pick(MASCOTS[host]?.[moment] || MASCOTS.uva[moment] || ['']);
};

/** avisa o componente dos personagens (e devolve a fala usada) */
export const mascotSay = (moment, host, lesson, extra = {}) => {
  const line = lineOf(host, moment, lesson);
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('trovino:mascot', { detail: { moment, host, line, ...extra } }));
  return line;
};

/* A turma do Trovino: 5 mascotes, cada um com poses recortadas (public/img/mascots)
   e um jeito de falar. Ids combinados com a trilha básica: uva, barril, taca, rolha, garrafa. */

export const CAST = {
  uva: {
    name: 'Uvinha', tint: '#A98BF0',
    poses: ['hello', 'jump', 'walk', 'sleep'],
    bio: 'A caçula da turma. Elétrica, fala rápido e acha que tudo é festa.'
  },
  barril: {
    name: 'Barrica', tint: '#C08A55',
    poses: ['hello', 'jump', 'walk', 'think', 'sleep'],
    bio: 'O veterano. Calmo, sábio e convencido de que tudo melhora com o tempo.'
  },
  taca: {
    name: 'Tacinha', tint: '#B0306A',
    poses: ['hello', 'jump', 'walk', 'think', 'sleep'],
    bio: 'Dramática. Quando fica feliz, transborda. Quando fica triste, também.'
  },
  rolha: {
    name: 'Rolhinha', tint: '#D7A86E',
    poses: ['hello', 'jump', 'walk', 'sleep'],
    bio: 'Piadista e dorminhoca. Vive dizendo que é ela quem segura a festa.'
  },
  garrafa: {
    name: 'Garrafinha', tint: '#7E2448',
    poses: ['hello', 'jump', 'walk', 'sleep'],
    bio: 'A sabe-tudo. Sempre tem um fato no rótulo para contar.'
  }
};
export const IDS = Object.keys(CAST);

/** pose que cada humor usa (o triste não tem arte própria: vira animação) */
export const poseFor = (id, mood) => {
  const has = p => CAST[id]?.poses.includes(p);
  switch (mood) {
    case 'cheer': case 'happy': return 'jump';
    case 'sad': return has('think') ? 'think' : 'hello';
    case 'think': return has('think') ? 'think' : 'walk';
    case 'sleep': return 'sleep';
    case 'walk': return 'walk';
    default: return 'hello';
  }
};
export const src = (id, pose) => `img/mascots/${id}-${pose}.webp`;

export const pick = a => a[Math.floor(Math.random() * a.length)];
export const hashPick = (key, arr) => { let h = 0; for (const c of String(key || '')) h = (h * 31 + c.charCodeAt(0)) | 0; return arr[Math.abs(h) % arr.length]; };

/* ---------- falas ---------- */
const L = {
  ok: {
    uva: ['AAAA acertou! Vou dar um pulo de alegria. Pronto, dei.', 'Isso! Tô mais animada que uva no dia da colheita!', 'Acertou! Bate aqui… ah, esqueci que eu sou um cacho.', 'Você tá maduro(a) pra isso, hein!'],
    barril: ['Acertou. Eu sabia. Eu sei de tudo, já tenho 18 meses de carvalho.', 'Muito bem. Conhecimento é que nem vinho: só melhora.', 'Hmm, resposta encorpada. Gostei.', 'Correto. Vou anotar no meu caderninho de madeira.'],
    taca: ['Ai, que emoção! Tô transbordando!', 'Acertou! Derramei um pouquinho de alegria aqui.', 'Isso foi lindo. Vou chorar… de vinho.', 'Brindemos! Tim-tim!'],
    rolha: ['POP! Esse foi o barulho do seu cérebro abrindo.', 'Acertou! Fiquei tão feliz que quase saltei da garrafa.', 'Mandou bem! Eu seguraria essa resposta por 10 anos.', 'Boa! Até acordei pra ver essa.'],
    garrafa: ['Correto! Tá escrito no meu rótulo que você é fera.', 'Exato. Eu teria dito o mesmo, mas você disse primeiro.', 'Acertou! Nota 95 pontos. Os outros 5 eu guardo pra mim.', 'Isso! Vou colar essa resposta no meu contrarrótulo.']
  },
  miss: {
    uva: ['Ops… essa ainda tá verde. Bora de novo!', 'Ai, errou. Mas uva que não cai, não vira vinho!', 'Tudo bem, eu também já confundi Malbec com Merlot. Ontem.'],
    barril: ['Calma. Ninguém envelhece bem com pressa.', 'Errar faz parte. Eu fiquei 2 anos no escuro até ficar bom.', 'Hmm. Deixa essa descansar um pouco que ela volta.'],
    taca: ['Ai não… vou ali chorar no decanter e já volto.', 'Errou?! Que drama! …Tá bom, passou. Próxima!', 'Meu coração de cristal trincou um pouquinho.'],
    rolha: ['Ihh, essa deu rolha. Brincadeira, tenta de novo!', 'Errou, mas relaxa: eu também vivo travada.', 'Zzz… ah, errou? Eu tava cochilando, não vi nada.'],
    garrafa: ['Segundo meu rótulo… não era essa. Mas quase!', 'Errar é humano. Acertar na segunda é sommelier.', 'Guarda essa na adega da memória. Ela volta melhor.']
  },
  combo: {
    uva: ['SEQUÊNCIA! Tô pulando igual pisa de uva!'], barril: ['Uma sequência dessas merece guarda.'], taca: ['Combo! Tô espumando de alegria!'],
    rolha: ['POP POP POP! Sequência!'], garrafa: ['Sequência registrada no rótulo. Safra excepcional!']
  },
  pass: {
    uva: ['Terminou! Vamos comemorar com suco de… mim?'], barril: ['Lição concluída. Envelheceu muito bem.'], taca: ['Que lição! Brinde em sua homenagem!'],
    rolha: ['Fim da lição! Pode estourar a champanhe. Eu deixo.'], garrafa: ['Lição completa. Vou atualizar seu rótulo.']
  },
  fail: {
    uva: ['Não foi dessa vez, mas a próxima colheita vem aí!'], barril: ['Tudo bem. Até eu precisei de mais tempo no barril.'], taca: ['Ai… mas amanhã a gente enche de novo!'],
    rolha: ['Rolhou… mas a gente tenta de novo, né?'], garrafa: ['Resultado anotado. Na revisão você arrasa.']
  },
  poke: {
    uva: ['Ei! Faz cócegas nos meus bagos!', 'Cuidado que eu amasso!', 'Sabia que uma garrafa leva uns 600 a 800 bagos de uva? Eu tô sozinha aqui!'],
    barril: ['Toc toc. Sim, sou oco. Mas cheio de sabedoria.', 'Um barril de carvalho dá aroma de baunilha e tosta ao vinho. De nada.', 'Não balança muito que o vinho tá descansando.'],
    taca: ['Segura pela haste, por favor! Senão esquenta o vinho.', 'Ai! Cuidado, eu sou de cristal!', 'Gira a taça, cheira, prova. É assim que se faz!'],
    rolha: ['Ei! Quem me acordou?', 'Rolha boa vem da casca do sobreiro, sabia? A árvore nem morre!', 'Se eu sair, a festa começa.'],
    garrafa: ['Garrafa deitada mantém a rolha úmida. Eu prefiro em pé, mas tá.', 'Vidro escuro protege o vinho da luz. Por isso eu sou essa beleza.', 'Lê meu rótulo! Tá tudo ali: uva, safra, região.']
  },
  wake: ['Hã?! Eu não tava dormindo, tava… decantando.', 'Zzz… ah! Oi! Tava descansando o buquê.', 'Acordei! Bora aprender mais um pouquinho?']
};

/* falas por tela: quem aparece e o que diz */
export const SCENES = {
  jornada: { who: ['uva', 'taca', 'garrafa', 'rolha', 'barril'], mood: 'idle', lines: [
    'Oi, {nome}! Pronto(a) pra mais uma taça de conhecimento?',
    'Uma liçãozinha por dia e logo você tá falando “taninos” no jantar.',
    'Bora! Hoje a gente desvenda mais um segredo do vinho.',
    'Bem-vindo(a) de volta! A turma tava com saudade.'
  ] },
  progresso: { who: ['barril', 'garrafa'], mood: 'think', lines: ['Olha quanto você já envelheceu… digo, evoluiu!', 'Seus números estão encorpados, hein.', 'Revisar os erros do caderno é o atalho dos sommeliers.'] },
  ranking: { who: ['taca', 'uva'], mood: 'happy', lines: ['Bora subir nesse ranking! Eu torço daqui.', 'Competição saudável: igual vinícola vizinha.', 'Quem estuda todo dia sobe rapidinho.'] },
  trilha: { who: ['uva', 'rolha', 'garrafa'], mood: 'walk', lines: ['Cada parada da trilha é uma garrafa nova pra abrir.', 'Vamos passo a passo, que nem a videira cresce.', 'Escolhe um caminho que eu vou junto!'] },
  country: { who: ['garrafa', 'uva'], mood: 'walk', lines: ['Malas prontas! Cada país tem seu jeitinho de fazer vinho.', 'Ah, viajar provando vinho… o sonho.', 'Terroir é isso: o lugar muda o vinho.'] },
  unit: { who: ['barril', 'uva'], mood: 'walk', lines: ['Escolhe a lição que eu te acompanho.', 'Essa unidade é das boas, confia.', 'Uma lição de cada vez. Sem pressa, sem ressaca.'] },
  reader: { who: ['barril', 'taca'], mood: 'think', lines: ['Leitura boa é que nem vinho: devagar e com atenção.', 'Psiu… tô lendo junto.', 'Anota isso que cai na prova!'] },
  chest: { who: ['rolha', 'uva'], mood: 'happy', lines: ['Baú! Abre logo que eu tô curiosa!', 'Será que tem vinho raro aí dentro?!'] },
  scan: { who: ['garrafa'], mood: 'idle', lines: ['Aponta pro rótulo que eu leio pra você!', 'Mostra a garrafa! Quero conhecer minha prima.'] },
  caderno: { who: ['barril'], mood: 'think', lines: ['Aqui ficam seus erros. Erro anotado é acerto amanhã.', 'Caderno em dia, sommelier feliz.'] },
  passaporte: { who: ['garrafa', 'taca'], mood: 'happy', lines: ['Olha esses carimbos! Que viajante!', 'Cada visto é uma região dominada.'] },
  adega: { who: ['taca', 'garrafa'], mood: 'idle', lines: ['Sua adega tá ficando chique, hein.', 'Selo novo? Deixa eu ver de perto!'] },
  perfil: { who: ['uva', 'rolha'], mood: 'idle', lines: ['Esse perfil tá com cara de sommelier.', 'Ajeita o perfil que eu tiro a foto.'] },
  lesson: { who: ['uva', 'barril', 'taca', 'rolha', 'garrafa'], mood: 'peek', lines: ['Bora! Essa lição é comigo.', 'Tô aqui do lado torcendo.', 'Respira, cheira, responde.'] },
  reward: { who: ['taca', 'uva'], mood: 'cheer', lines: [] }
};

export const lineFor = (moment, id) => {
  if (moment === 'wake') return pick(L.wake);
  const bank = L[moment]?.[id] || L[moment]?.uva;
  return bank ? pick(bank) : '';
};
export const fill = (s, name) => s.replace('{nome}', name || 'viajante');

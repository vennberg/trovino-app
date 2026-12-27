/* Guias ilustrados do Caderno. Arte sem texto em public/img/guias/<id>.webp; tudo que se lê vem daqui.
   Blocos: itens (cartões, com desenho opcional), passos, escala (degraus que se tocam), pares (tabela), meses (calendário), calc (contas da festa).
   units: unidades da Escola em que o botão do guia aparece. */
const p = id => ({ prato: id }), a = id => ({ aroma: id }), u = id => ({ uva: id });

export const GRUPOS = [
  ['comprar', 'Escolher e comprar'],
  ['servir', 'Abrir e servir'],
  ['provar', 'Sentir o vinho'],
  ['mesa', 'Na mesa'],
  ['fazer', 'Como o vinho nasce']
];

export const GUIAS = [
  {
    id: 'rotulo', grupo: 'comprar', title: 'Como ler um rótulo', sub: 'Seis linhas que contam quase tudo.', host: 'garrafa', cor: '#FBE0AE', units: ['ev_u10', 'ev_u11', 'ar_u01'],
    blocos: [
      { t: 'itens', h: 'Na frente', itens: [
        [null, 'Produtor', 'Quem fez. Gostou? Procure outros do mesmo nome.'],
        [null, 'Uva', 'No Brasil, o vinho com nome de uva tem pelo menos 75% dela.'],
        [null, 'Safra', 'O ano da colheita. Não é prazo de validade.'],
        [null, 'Lugar', 'Lugar quente: vinho maduro e forte. Lugar frio: leve e fresco.']] },
      { t: 'itens', h: 'No verso', itens: [
        [null, 'Seco, meio seco ou suave', 'Diz quanto açúcar tem. "Suave" é doce, e não leve.'],
        [null, 'Álcool', 'Perto de 11%, leve. Perto de 14% ou mais, encorpado.']] },
      { t: 'pares', h: 'Palavras que confundem', itens: [['Reserva', 'Descansou antes da venda. A regra muda de país para país.'], ['Vinho fino', 'Só uvas viníferas, como Merlot. Não quer dizer caro.'], ['Contém sulfitos', 'Conservante comum, presente em quase todo vinho.']] }
    ],
    dica: 'Com pressa? Leia três coisas: a uva, a palavra "seco" ou "suave" e o álcool.'
  },
  {
    id: 'acucar', grupo: 'comprar', title: 'Seco, meio seco ou suave', sub: 'Quanto açúcar mora em cada palavra.', host: 'taca', cor: '#DDD6FB', units: ['ev_u16'],
    blocos: [
      { t: 'escala', h: 'Toque para comparar', pontas: ['Menos açúcar', 'Mais açúcar'], itens: [
        ['Seco', 'até 4 g por litro', 'Uma taça tem menos de 1 g de açúcar. É o estilo da maioria dos vinhos finos.', 6],
        ['Meio seco', 'de 4 a 25 g por litro', 'Um toque doce. Bom para quem está saindo do suave e com comida picante.', 34],
        ['Suave', 'mais de 25 g por litro', 'Doce de verdade. Em 25 g por litro, a taça de 150 ml já tem quase uma colher de chá de açúcar.', 78]] },
      { t: 'pares', h: 'Não confunda', itens: [['Doce', 'Tem açúcar.'], ['Frutado', 'Cheira a fruta, mas pode ser seco.'], ['Leve', 'Pesa pouco na boca. Nada a ver com açúcar.']] },
      { t: 'passos', h: 'Do suave ao seco, sem susto', itens: [['Meio seco', 'Comece trocando o suave por um meio seco gelado.'], ['Seco frutado', 'Depois, um Merlot ou Malbec jovem.'], ['O que você quiser', 'Com o tempo o paladar abre. Voltar ao suave também vale.']] }
    ],
    dica: 'Vinho que amarra a boca não é "mais seco": é tanino. Seco só quer dizer sem doce.'
  },
  {
    id: 'espumante', grupo: 'comprar', title: 'A escada do espumante', sub: 'Do nature ao doce, degrau por degrau.', host: 'rolha', cor: '#CDEBDD', units: ['ev_u12'],
    blocos: [
      { t: 'escala', h: 'Toque em cada degrau', pontas: ['Mais seco', 'Mais doce'], itens: [
        ['Nature', 'até 3 g por litro', 'Quase sem açúcar. Com ostra e aperitivo.', 4],
        ['Extra-brut', 'de 3 a 8 g', 'Bem seco e afiado. Com peixe e frutos do mar.', 14],
        ['Brut', 'de 8 a 15 g', 'O coringa. Vai do salgadinho à feijoada.', 26],
        ['Seco ou extra-dry', 'de 15 a 20 g', 'A pegadinha: tem mais açúcar que o brut.', 38],
        ['Demi-sec', 'de 20 a 60 g', 'Doce de leve. Com torta de fruta e comida picante.', 66],
        ['Doce', 'mais de 60 g', 'Para a sobremesa. Muitos moscatéis ficam aqui.', 96]] },
      { t: 'pares', h: 'Os nomes da prateleira', itens: [['Champagne', 'Só o da região de Champagne, na França.'], ['Prosecco', 'Italiano, da uva Glera. Leve e frutado.'], ['Cava', 'Espanhol, com bolhas nascidas na garrafa.'], ['Moscatel', 'Doce, perfumado e com pouco álcool.']] }
    ],
    dica: 'Não sabe o que levar para a festa? Um brut e um moscatel agradam quase todo mundo.'
  },
  {
    id: 'finomesa', grupo: 'comprar', title: 'Fino, de mesa ou colonial', sub: 'Três famílias do vinho brasileiro.', host: 'garrafa', cor: '#F6EBC2', units: ['ev_u17'],
    blocos: [
      { t: 'itens', h: 'Quem é quem', itens: [
        [u('merlot'), 'Vinho fino', 'Só com uvas viníferas: Merlot, Chardonnay, Cabernet Sauvignon.'],
        [u('bordo'), 'Vinho de mesa', 'Com uvas americanas ou híbridas: Isabel, Bordô, Niágara. Cheira a suco de uva.'],
        [u('isabel'), 'Vinho colonial', 'De pequena família agricultora, com a maior parte da uva plantada por ela.']] },
      { t: 'itens', h: 'Do colonial, vale saber', itens: [
        [null, 'Produção pequena', 'A lei limita a 20 mil litros por ano.'],
        [null, 'Venda direta', 'Na propriedade, em cooperativa ou em feira da agricultura familiar.']] }
    ],
    dica: 'Fino não quer dizer melhor, e de mesa não quer dizer pior. São uvas diferentes, com gostos diferentes.'
  },
  {
    id: 'uvas', grupo: 'comprar', title: 'Uvas por personalidade', sub: 'Escolha pelo jeito, não pelo nome.', host: 'uva', cor: '#CDEBDD', units: ['ev_u17', 'ar_u02'],
    blocos: [
      { t: 'itens', h: 'Tintas, da leve à forte', itens: [
        [u('pinot_noir'), 'Delicada: Pinot Noir', 'Clarinha e perfumada. Boa até um pouco gelada.'],
        [u('merlot'), 'Macia: Merlot', 'Redonda, com jeito de ameixa. Ótima para começar.'],
        [u('malbec'), 'Frutada: Malbec', 'Fruta escura e corpo. A cara do churrasco.'],
        [u('tannat'), 'Poderosa: Tannat', 'Muito tanino. Peça uma costela junto.']] },
      { t: 'itens', h: 'Brancas, da fresca à cremosa', itens: [
        [u('sauvignon_blanc'), 'Cítrica: Sauvignon Blanc', 'Limão, maracujá e grama cortada.'],
        [u('moscato_giallo'), 'Florida: Moscatel', 'Perfume de flor, quase sempre docinha.'],
        [u('chardonnay'), 'Camaleoa: Chardonnay', 'Fresca no inox, cremosa na madeira.']] },
      { t: 'pares', h: 'Gosta desta? Prove aquela', itens: [['Malbec', 'Bonarda ou Syrah'], ['Merlot', 'Carménère'], ['Sauvignon Blanc', 'Alvarinho'], ['Pinot Noir', 'Cinsault']] }
    ],
    dica: 'As 37 fichas de uva estão no Caderno, com corpo, tanino, acidez e pratos.'
  },
  {
    id: 'temperatura', grupo: 'servir', title: 'A temperatura certa', sub: 'O truque que mais melhora um vinho simples.', host: 'garrafa', cor: '#D3DAFB', units: ['ev_u09'],
    blocos: [
      { t: 'escala', h: 'Toque no estilo', pontas: ['Bem gelado', 'Fresco'], itens: [
        ['Espumante', '6 a 8 °C', 'Umas 3 horas na geladeira, ou 30 minutos no balde com gelo e água.', 8],
        ['Branco leve', '8 a 10 °C', 'Saia com ele da geladeira e sirva em seguida.', 26],
        ['Rosé e branco encorpado', '10 a 12 °C', 'Tire da geladeira uns 10 minutos antes.', 44],
        ['Tinto leve', '12 a 14 °C', 'Uns 40 minutos de geladeira. Sim, tinto gelado!', 62],
        ['Tinto encorpado', '16 a 18 °C', 'Uns 20 minutos de geladeira em dia quente.', 90]] },
      { t: 'pares', h: 'Se errar a mão', itens: [['Quente demais', 'O álcool sobe e o vinho parece pesado.'], ['Gelado demais', 'O perfume some e o tanino fica duro.']] }
    ],
    dica: 'A "temperatura ambiente" do tinto nasceu em casas frias da Europa. No nosso calor, geladeira nele.'
  },
  {
    id: 'tacas', grupo: 'servir', title: 'Que taça usar', sub: 'Uma boa taça resolve quase tudo.', host: 'taca', cor: '#FACDD6', units: ['ev_u09'],
    blocos: [
      { t: 'itens', h: 'Para que serve cada uma', itens: [
        [null, 'Bojo grande', 'Tintos. Mais ar, mais perfume.'],
        [null, 'Bojo médio', 'Brancos e rosés. Também serve para tudo.'],
        [null, 'Alta e fina', 'Espumante. Mostra a subida das bolhas.'],
        [null, 'Pequena', 'Vinhos doces e fortificados, em dose menor.']] },
      { t: 'passos', h: 'Do jeito certo', itens: [['Segure pela haste', 'A mão não esquenta o vinho.'], ['Encha um terço', 'Sobra espaço para girar e cheirar.'], ['Lave sem perfume', 'Detergente demais mata a espuma. Enxágue bem.']] }
    ],
    dica: 'Vai comprar um tipo só? Fique com a de bojo médio e boca mais fechada.'
  },
  {
    id: 'abrir', grupo: 'servir', title: 'Abrir sem drama', sub: 'Rolha comum e rolha de espumante.', host: 'rolha', cor: '#FBF0CC', units: ['ev_u09'],
    blocos: [
      { t: 'passos', h: 'Com saca-rolhas', itens: [['Corte a cápsula', 'Logo abaixo do anel do gargalo.'], ['Gire no centro', 'Pare antes de atravessar a rolha.'], ['Puxe devagar', 'Apoie a alavanca e suba reto.'], ['Limpe a boca', 'Um guardanapo na borda e está pronto.']] },
      { t: 'passos', h: 'Espumante, com segurança', itens: [['Bem gelado', 'Garrafa quente espirra.'], ['Aponte para longe', 'Nunca para alguém. Mantenha o polegar na rolha.'], ['Gire a garrafa, não a rolha', 'Segure a rolha firme e deixe o gás sair num suspiro.']] }
    ],
    dica: 'A rolha quebrou? Tire o pedaço com calma ou empurre para dentro e coe. O vinho continua bom.'
  },
  {
    id: 'guardar', grupo: 'servir', title: 'Guardar aberto e fechado', sub: 'Quanto tempo dura cada garrafa.', host: 'garrafa', cor: '#F8EFCB', units: ['ev_u09'],
    blocos: [
      { t: 'pares', h: 'Depois de aberto, na geladeira', itens: [['Espumante', '1 a 3 dias, com tampa própria'], ['Branco e rosé', '3 a 5 dias'], ['Tinto', '3 a 5 dias'], ['Fortificado doce', 'Algumas semanas']] },
      { t: 'itens', h: 'Fechado, ele quer', itens: [
        [null, 'Escuro', 'Luz estraga o vinho aos poucos.'],
        [null, 'Fresco e estável', 'Longe do fogão e do sol. Em cima da geladeira é o pior lugar.'],
        [null, 'Deitado, se for rolha', 'A rolha molhada não resseca. Tampa de rosca pode ficar em pé.']] }
    ],
    dica: 'A maioria dos vinhos do mercado é para beber jovem, em 1 a 3 anos. Não espere uma data perfeita.'
  },
  {
    id: 'provar', grupo: 'provar', title: 'Olhar, cheirar, provar', sub: 'Um ritual de um minuto.', host: 'uva', cor: '#FFDDBF', units: ['ar_u10'],
    blocos: [
      { t: 'passos', h: 'O ritual', itens: [['Olhe', 'Incline a taça sobre algo branco. A cor conta a idade.'], ['Cheire', 'Primeiro parado, depois girando a taça.'], ['Prove', 'Um gole pequeno, passeando pela boca.'], ['Espere', 'Conte quanto tempo o gosto fica. Quanto mais longo, melhor sinal.']] },
      { t: 'itens', h: 'O que perguntar à boca', itens: [
        [a('citrus'), 'Fez salivar?', 'É acidez, o frescor do vinho.'],
        [null, 'Amarrou?', 'É tanino, como banana verde.'],
        [null, 'Pesou?', 'É corpo: do leite desnatado ao integral.'],
        [null, 'Esquentou?', 'É álcool, aquele calor na garganta.']] }
    ],
    dica: 'Não existe resposta errada. "Me lembra o quintal da minha avó" é uma nota de prova excelente.'
  },
  {
    id: 'cor', grupo: 'provar', title: 'A cor conta a idade', sub: 'Leia o vinho antes do primeiro gole.', host: 'taca', cor: '#C6E7D0', units: ['ar_u10'],
    blocos: [
      { t: 'escala', h: 'Branco: escurece com os anos', pontas: ['Jovem', 'Mais velho'], cores: ['#F3EDB4', '#EBCB5B', '#D9962E', '#A9651F'], itens: [
        ['Palha', 'jovem', 'Fresco, de lugar frio ou feito em inox.', 6],
        ['Dourado', 'alguns anos ou madeira', 'Pode ser idade, sol na uva ou barril.', 36],
        ['Âmbar', 'bem maduro', 'Normal em vinhos doces antigos e vinho laranja.', 66],
        ['Marrom', 'atenção', 'Num branco simples e novo, é sinal de oxidação.', 94]] },
      { t: 'escala', h: 'Tinto: clareia com os anos', pontas: ['Jovem', 'Mais velho'], cores: ['#5B2466', '#9B1B3A', '#A83E2C', '#8E5230'], itens: [
        ['Violeta', 'muito jovem', 'Borda roxa, fruta viva, tanino firme.', 6],
        ['Rubi', 'jovem', 'A cor mais comum nos tintos do dia a dia.', 36],
        ['Granada', 'alguns anos', 'Fruta madura e tanino mais macio.', 66],
        ['Tijolo', 'velho', 'Lembra couro, fruta seca e tabaco.', 94]] }
    ],
    dica: 'Uva também manda na cor: um Pinot Noir jovem já nasce claro.'
  },
  {
    id: 'aromas', grupo: 'provar', title: 'O mapa dos cheiros', sub: 'Comece pela família. O nome vem depois.', host: 'uva', cor: '#DFD9FB', units: ['ar_u10'],
    blocos: [
      { t: 'galeria', h: 'Da uva', itens: [['Frutas claras', ['citrus', 'green_apple', 'peach', 'passion_fruit']], ['Frutas vermelhas e negras', ['strawberry', 'cherry', 'plum', 'blackberry']], ['Flores', ['rose', 'violet', 'orange_blossom', 'jasmine']], ['Verdes', ['grass', 'mint', 'bell_pepper', 'eucalyptus']]] },
      { t: 'galeria', h: 'Da madeira e do tempo', itens: [['Do barril', ['vanilla', 'coconut', 'coffee', 'smoke']], ['Da idade', ['leather', 'tobacco', 'dried_fig', 'honey']], ['Temperos', ['black_pepper', 'cinnamon']]] },
      { t: 'passos', h: 'Se deu branco', itens: [['É fruta, flor ou tempero?', 'Escolha só a família.'], ['Clara ou escura?', 'Limão ou amora?'], ['Fresca ou madura?', 'Da feira ou da geleia?']] }
    ],
    dica: 'Treine na feira: cheire frutas, ervas e temperos. O nariz aprende rápido.'
  },
  {
    id: 'estrutura', grupo: 'provar', title: 'Acidez, tanino e corpo', sub: 'As três medidas de todo vinho.', host: 'barril', cor: '#F8CCD4', units: ['ar_u10', 'ar_u02'],
    blocos: [
      { t: 'escala', h: 'Régua do tanino', pontas: ['Não amarra', 'Amarra muito'], itens: [
        ['Pinot Noir', 'pouco tanino', 'Casca fina. Desliza na boca.', 10],
        ['Merlot', 'tanino macio', 'Presente, mas educado.', 38],
        ['Cabernet Sauvignon', 'tanino firme', 'Casca grossa. Melhora com carne.', 68],
        ['Tannat', 'tanino forte', 'O nome já avisa. Vá de costela.', 94]] },
      { t: 'itens', h: 'Como sentir cada um', itens: [
        [a('citrus'), 'Acidez', 'Boca cheia de água. Deixa o vinho vivo e corta a gordura.'],
        [a('black_pepper'), 'Tanino', 'Língua áspera. Vem da casca, da semente e da madeira.'],
        [a('caramel'), 'Corpo', 'O peso do vinho. Álcool, açúcar e casca aumentam.']] }
    ],
    dica: 'Tinto amarrando demais? Sirva com carne ou queijo, ou deixe respirar meia hora numa jarra.'
  },
  {
    id: 'defeitos', grupo: 'provar', title: 'Tem algo estranho?', sub: 'O que é defeito e o que é normal.', host: 'taca', cor: '#DDD6FB', units: ['ev_u13'],
    blocos: [
      { t: 'pares', h: 'Defeito: pode trocar', itens: [['Papelão molhado', 'Rolha contaminada.'], ['Vinagre ou esmalte', 'Bactérias agiram demais.'], ['Maçã passada', 'Pegou ar demais: oxidou.']] },
      { t: 'pares', h: 'Normal: pode beber', itens: [['Cristaizinhos no fundo', 'Sal natural da uva, sem gosto.'], ['Borra escura', 'Comum em tinto velho. Sirva devagar.'], ['Fósforo riscado', 'Costuma sumir girando a taça.'], ['Rolha com mancha', 'Só importa o cheiro do vinho.']] }
    ],
    dica: 'No restaurante, o golinho do garçom serve para isso: achar defeito. Não é para dizer se gostou.'
  },
  {
    id: 'churrasco', grupo: 'mesa', title: 'Churrasco, corte por corte', sub: 'Um vinho para cada hora da brasa.', host: 'barril', cor: '#FFDABB', units: ['ev_u15'],
    blocos: [
      { t: 'itens', h: 'Na ordem em que sai do fogo', itens: [
        [p('linguica'), 'Linguiça e pão de alho', 'Espumante brut ou rosé gelado.'],
        [p('frango'), 'Frango', 'Chardonnay ou um tinto leve.'],
        [p('picanha'), 'Picanha', 'Malbec ou Cabernet Sauvignon.'],
        [u('merlot'), 'Fraldinha e maminha', 'Merlot ou Carménère, mais macios.'],
        [p('costela'), 'Costela', 'Tannat ou Syrah. A gordura pede tanino.'],
        [p('queijo-fresco'), 'Queijo coalho', 'Branco fresco ou espumante.']] },
      { t: 'itens', h: 'No calor do quintal', itens: [
        [null, 'Balde com gelo e água', 'Gela mais rápido que só gelo. Serve para o tinto também.'],
        [null, 'Água sempre à mão', 'Sol, sal e vinho pedem água.']] }
    ],
    dica: 'Um vinho só para o churrasco inteiro? Malbec fresquinho, a uns 16 °C.'
  },
  {
    id: 'queijos', grupo: 'mesa', title: 'Tábua de queijos', sub: 'Quatro queijos, quatro pares.', host: 'taca', cor: '#F4D3D0', units: ['ev_u15'],
    blocos: [
      { t: 'itens', h: 'Os pares', itens: [
        [p('queijo-fresco'), 'Fresco: minas, cabra', 'Sauvignon Blanc ou outro branco leve.'],
        [p('brie'), 'Cremoso: brie, camembert', 'Espumante brut ou Chardonnay.'],
        [p('queijo-duro'), 'Curado: parmesão, canastra', 'Cabernet Sauvignon, Tannat ou Merlot.'],
        [p('queijo-azul'), 'Azul: gorgonzola, roquefort', 'Porto ou vinho de colheita tardia.']] },
      { t: 'passos', h: 'Montando a tábua', itens: [['Quantidade', 'Uns 100 g por pessoa como petisco, 200 g se for a refeição.'], ['Ordem', 'Do suave ao forte, em sentido horário.'], ['Companhia', 'Pão, uva, figo, nozes e mel.'], ['Temperatura', 'Fora da geladeira meia hora antes.']] }
    ],
    dica: 'Um vinho para todos os queijos? Espumante brut.'
  },
  {
    id: 'brasil', grupo: 'mesa', title: 'Vinho com comida brasileira', sub: 'Da feijoada ao brigadeiro.', host: 'garrafa', cor: '#C5E8CF', units: ['ev_u15', 'ev_u09'],
    blocos: [
      { t: 'pares', h: 'O prato e o par', itens: [['Feijoada', 'Espumante brut'], ['Moqueca', 'Chardonnay ou Viognier'], ['Pão de queijo', 'Espumante ou branco fresco'], ['Acarajé', 'Rosé ou moscatel gelado'], ['Bacalhau', 'Alvarinho ou tinto leve'], ['Macarronada', 'Sangiovese ou Merlot'], ['Pizza', 'Tinto leve e fresco'], ['Brigadeiro', 'Porto ou outro fortificado doce'], ['Bolo de festa', 'Moscatel']] },
      { t: 'itens', h: 'Três regras que resolvem', itens: [
        [null, 'Peso com peso', 'Prato leve, vinho leve. Prato forte, vinho forte.'],
        [null, 'Gordura pede frescor', 'Bolha e acidez limpam a boca.'],
        [null, 'Doce com mais doce', 'O vinho precisa ser tão doce quanto a sobremesa.']] }
    ],
    dica: 'Olhe o molho, e não a carne: é ele que escolhe o vinho.'
  },
  {
    id: 'festa', grupo: 'mesa', title: 'Contas para a festa', sub: 'Quantas garrafas comprar.', host: 'rolha', cor: '#F8CCD6', units: ['ev_u15'],
    blocos: [
      { t: 'calc', h: 'Faça a sua conta' },
      { t: 'pares', h: 'Números para guardar', itens: [['1 garrafa', '5 taças de 150 ml'], ['Espumante no brinde', '7 taças de 100 ml'], ['Almoço ou jantar', 'Umas 2 taças por adulto que bebe'], ['Água', 'Um copo para cada taça de vinho']] },
      { t: 'passos', h: 'A ordem de servir', itens: [['Espumante', 'Na chegada, com petiscos.'], ['Branco ou rosé', 'Na entrada.'], ['Tinto', 'No prato principal.'], ['Doce', 'Com a sobremesa.']] }
    ],
    dica: 'Quem dirige não bebe. Combine a volta antes de abrir a primeira garrafa.'
  },
  {
    id: 'fermentacao', grupo: 'fazer', title: 'De uva a vinho', sub: 'O trabalho das leveduras.', host: 'uva', cor: '#F6CDD4', units: ['ar_u01', 'ar_u08'],
    blocos: [
      { t: 'passos', h: 'O caminho', itens: [['Colher', 'No fresco e no ponto certo.'], ['Desengaçar', 'Tirar o cabinho verde, que amarga.'], ['Fermentar', 'A levedura come o açúcar e solta álcool e gás.'], ['Prensar', 'Separar o líquido das cascas.'], ['Descansar', 'Em inox, madeira, concreto ou barro.'], ['Engarrafar', 'E seguir para a sua mesa.']] },
      { t: 'itens', h: 'Curioso', itens: [
        [u('cabernet_sauvignon'), 'Pouco mais de 1 kg de uva', 'É o que cabe em uma garrafa.'],
        [null, 'A levedura morre no fim', 'Quando o açúcar acaba, ou quando o álcool sobe demais.']] }
    ],
    dica: 'Se a levedura come todo o açúcar, o vinho fica seco. Se para antes, sobra doçura.'
  },
  {
    id: 'tres-cores', grupo: 'fazer', title: 'Tinto, rosé e branco', sub: 'Tudo depende do tempo com a casca.', host: 'taca', cor: '#DED9FB', units: ['ar_u01', 'ar_u08'],
    blocos: [
      { t: 'escala', h: 'Tempo com as cascas', pontas: ['Quase nada', 'Semanas'], cores: ['#F1E3A0', '#F4A6B0', '#E2923C', '#7A1F3D'], itens: [
        ['Branco', 'quase nada', 'A casca sai antes de fermentar.', 5],
        ['Rosé', 'algumas horas', 'Um mergulho rápido de uva escura.', 24],
        ['Laranja', 'dias ou semanas', 'Uva branca feita como tinto. Ganha tanino.', 62],
        ['Tinto', 'dias ou semanas', 'Fermenta junto com as cascas: cor e tanino.', 92]] },
      { t: 'pares', h: 'Mito ou verdade', itens: [['Rosé é tinto com branco?', 'Quase nunca. A exceção famosa é o Champagne rosé.'], ['Uva escura dá branco?', 'Dá! O suco dela é quase transparente.']] }
    ],
    dica: 'Pense em chá: a casca é o saquinho. Mais tempo, mais cor.'
  },
  {
    id: 'madeira', grupo: 'fazer', title: 'O que o barril faz', sub: 'Baunilha, coco e paciência.', host: 'barril', cor: '#FBD3B4', units: ['ar_u09'],
    blocos: [
      { t: 'galeria', h: 'Cheiros que vêm da madeira', itens: [['Carvalho', ['vanilla', 'coconut', 'caramel']], ['Tosta do barril', ['coffee', 'chocolate', 'smoke']]] },
      { t: 'pares', h: 'Onde o vinho descansa', itens: [['Inox', 'Guarda a fruta fresca. Não dá gosto.'], ['Barril novo', 'Baunilha, tosta e tanino.'], ['Barril usado', 'Maciez, com pouco gosto de madeira.'], ['Concreto', 'Textura macia, sem gosto de madeira.'], ['Barro', 'O jeito mais antigo de todos.']] }
    ],
    dica: 'Mais madeira não quer dizer melhor. Se só se sente baunilha, a uva sumiu.'
  },
  {
    id: 'bolhas', grupo: 'fazer', title: 'De onde vêm as bolhas', sub: 'Na garrafa ou no tanque.', host: 'rolha', cor: '#F7CBD9', units: ['ev_u12'],
    blocos: [
      { t: 'passos', h: 'Na garrafa: método tradicional', itens: [['Segunda fermentação', 'Vinho, açúcar e levedura fechados na garrafa.'], ['Descanso', 'Meses ou anos com a levedura. Daí o cheiro de pão.'], ['Gira e inclina', 'A borra desce para o gargalo.'], ['Sai a borra', 'Entra o ajuste de açúcar e a rolha final.']] },
      { t: 'pares', h: 'Compare', itens: [['Tradicional', 'Pão, castanha, bolha fina. Champagne e Cava.'], ['Tanque (Charmat)', 'Fruta fresca e preço menor. Prosecco.'], ['Moscatel (Asti)', 'Uma fermentação só, interrompida. Doce e leve.']] }
    ],
    dica: 'Procure "método tradicional" no rótulo. Muitos espumantes brasileiros são feitos assim.'
  },
  {
    id: 'ano-videira', grupo: 'fazer', title: 'Um ano na videira', sub: 'O calendário do Sul do Brasil.', host: 'uva', cor: '#D2EAE2', units: ['ev_u03', 'ev_u05'],
    blocos: [
      { t: 'meses', h: 'Toque no mês', itens: [
        ['Repouso e poda', [6, 7, 8], 'Sem folhas, a planta dorme. É hora de podar.', '#D9E4F2'],
        ['Brotação', [9], 'O calor acorda a videira. Geada agora é um perigo.', '#CDEBB9'],
        ['Flor', [10, 11], 'Flores miúdas viram bagos. Chuva atrapalha.', '#FBE6A4'],
        ['A uva muda de cor', [12], 'O bago amolece, ganha açúcar e pinta a casca.', '#E3C6F1'],
        ['Colheita', [1, 2, 3], 'Primeiro as uvas de espumante, depois as brancas e as tintas.', '#F4A6B0'],
        ['Folhas caem', [4, 5], 'A planta guarda energia e se prepara para dormir.', '#F6C28B']] },
      { t: 'pares', h: 'As exceções', itens: [['Europa', 'Tudo seis meses depois: colheita em setembro e outubro.'], ['Vale do São Francisco', 'Calor o ano todo: até duas colheitas por ano.'], ['Sudeste', 'Poda dupla: colhe no inverno seco.']] }
    ],
    dica: 'As datas mudam com a uva, a altura e o ano. Serra mais alta colhe mais tarde.'
  },
  {
    id: 'solo', grupo: 'fazer', title: 'Solo, sol e altura', sub: 'O que o lugar faz com o vinho.', host: 'uva', cor: '#F7F0D0', units: ['ev_u04'],
    blocos: [
      { t: 'pares', h: 'Para que serve o solo', itens: [['Pedra e areia', 'Escorrem a água. A raiz vai fundo.'], ['Argila', 'Guarda água e ajuda na seca.'], ['Terra rica demais', 'Muita folha e uva sem graça.']] },
      { t: 'pares', h: 'O clima na taça', itens: [['Muito sol', 'Mais açúcar, mais álcool, fruta madura.'], ['Noite fria', 'Guarda a acidez, o frescor.'], ['Altura', 'Uns 6 °C a menos a cada mil metros.'], ['Mar por perto', 'Dias mais frescos e neblina.']] }
    ],
    dica: 'O gosto "de pedra" não é a pedra subindo pela raiz. Costuma ser acidez e aroma.'
  }
];
export const guiaById = Object.fromEntries(GUIAS.map(g => [g.id, g]));
export const guiasDa = code => GUIAS.filter(g => g.units.includes(code));

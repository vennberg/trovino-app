"""Lições extras da Escola. Entram no fim da unidade (antes da prova) e levam extra=True:
não travam o que vem depois, então quem já tinha passado da unidade continua de onde estava."""
from dsl import *
EXTRAS = [
('ar_u10', licao('ar_u10_l4', 'A cor conta a idade', 'Olhar a cor e adivinhar se o vinho é jovem ou velho.', 'Peguei meus pincéis! Hoje a gente lê cores.', 'Que olho bom! Já lê a cor como um pintor.', 'concept_tasting_steps', [
  M('Corte uma maçã e deixe na mesa. O que acontece com a cor?', 'Ela escurece', ['Ela fica azul', 'Nada'], 'É o ar trabalhando. Com o vinho branco é parecido: com os anos, ele escurece.', 'concept_oxidation concept_tasting_steps'),
  O('Do branco mais jovem ao mais velho.', ['Amarelo bem claro', 'Dourado', 'Âmbar'], 'O branco ganha cor com a idade. O de barril também pode nascer mais dourado.', 'concept_bottle_aging concept_tasting_steps'),
  M('Com o tinto é o contrário. Com os anos, a cor dele...', 'Vai clareando', ['Vai ficando preta', 'Vira branca'], 'O pigmento perde força aos poucos e uma parte desce para o fundo da garrafa.', 'concept_bottle_aging'),
  L('Ligue a borda do tinto à idade.', [('Violeta', 'Jovem'), ('Tijolo', 'Mais velho')], 'Incline a taça sobre algo branco e olhe a beirada. É ali que a idade aparece.', 'concept_tasting_steps concept_bottle_aging'),
  M('Um branco simples e novo está marrom. O que pensar?', 'Pode ter pegado ar demais', ['É sinal de luxo', 'É assim mesmo'], 'Marrom em vinho novo é aviso. Cheire: se lembrar maçã passada, oxidou.', 'concept_oxidation'),
  V('Tinto mais escuro é sempre melhor.', False, 'A cor fala da uva e da idade, não da qualidade. Pinot Noir é clarinho e pode ser incrível.', 'concept_wine_myths pinot_noir'),
])),
('ev_u17', licao('ev_u17_l4', 'Vinho fino e vinho de mesa', 'Entender por que alguns vinhos têm cheiro de suco de uva.', 'Hoje vieram os parentes da feira!', 'Família inteira apresentada!', 'concept_grape_variety', [
  M('Aquele vinho com cheiro de suco de uva costuma vir de...', 'Uvas americanas', ['Uvas verdes', 'Uvas congeladas'], 'Isabel, Bordô e Niágara têm esse cheiro. São as mesmas do suco e da feira.', 'isabel bordo concept_grape_variety'),
  M('No Brasil, "vinho fino" quer dizer que ele...', 'Vem só de uvas viníferas', ['Custa caro', 'É ralinho'], 'Viníferas são as da espécie Vitis vinifera, como Merlot e Chardonnay. Fala da uva, e não do preço.', 'concept_vitis_vinifera concept_wine_label'),
  M('E o "vinho de mesa"?', 'Feito com uvas americanas ou híbridas', ['Só pode ser bebido na mesa', 'Vem sempre em lata'], 'Híbrida é a mistura de espécies. O nome no rótulo já conta a família da uva.', 'isabel concept_wine_label'),
  L('Ligue a uva ao que ela mais faz.', [('Bordô', 'Suco e vinho de mesa'), ('Merlot', 'Vinho fino')], 'Cada família tem o seu lugar na mesa brasileira.', 'bordo merlot'),
  M('"Vinho colonial" é o vinho...', 'De pequena família agricultora', ['Do tempo do Império', 'Guardado em navio'], 'A família planta a maior parte da uva, produz pouco e vende direto, na propriedade ou em feiras.', 'concept_wine_label'),
  V('Quem gosta de vinho de mesa tem mau gosto.', False, 'Gosto é seu! Agora você sabe de onde vem aquele sabor e pode procurar mais dele.', 'concept_wine_myths niagara'),
])),
('ev_u17', licao('ev_u17_l5', 'Mais seis uvas para provar', 'Conhecer uvas novas pelo jeito delas.', 'Trouxe primos de longe. Põe mais pratos na mesa!', 'Seis nomes novos na ponta da língua!', 'concept_grape_variety', [
  M('Sangiovese tem acidez alta. Com que prato ela brilha?', 'Massa ao molho de tomate', ['Bolo de chocolate', 'Sorvete'], 'Tomate é ácido e pede vinho ácido. É a uva do Chianti, o tinto italiano famoso.', 'sangiovese concept_acidity'),
  M('Prosecco é um espumante feito com qual uva?', 'Glera', ['Malbec', 'Tannat'], 'Glera é leve e frutada. Prosecco é o nome do vinho; Glera, o da uva.', 'glera sparkling_charmat'),
  M('Gewürztraminer é difícil de falar e fácil de reconhecer. Ela cheira a...', 'Rosa e lichia', ['Pimentão e café', 'Couro e fumaça'], 'É uma das uvas mais perfumadas que existem. Diga "guevurz-traminer" e pronto.', 'gewurztraminer concept_primary_aromas'),
  M('Tempranillo vem de "temprano", cedo em espanhol. Por quê?', 'Ela amadurece cedo', ['Só se bebe de manhã', 'Foi a primeira uva do mundo'], 'É a grande tinta da Espanha. Lembra cereja e ganha um jeitinho de couro com a idade.', 'tempranillo concept_ripeness'),
  M('Zinfandel e Primitivo são...', 'A mesma uva', ['Pai e filho', 'Uma tinta e uma branca'], 'O DNA contou a verdade: uma uva, dois nomes. Fruta bem madura e álcool alto.', 'zinfandel garnacha'),
  L('Ligue a uva ao prato.', [('Alvarinho', 'Camarão'), ('Sangiovese', 'Pizza'), ('Touriga Nacional', 'Cordeiro')], 'Fresca com o mar, ácida com o tomate, forte com a carne.', 'alvarinho sangiovese touriga_nacional'),
])),
('ev_u11', licao('ev_u11_l4', 'O verso da garrafa', 'Achar no rótulo de trás o que a frente não conta.', 'Vira, vira! Meu melhor lado é o de trás.', 'Frente e verso lidos. Ninguém te enrola!', 'concept_wine_label', [
  M('Onde costuma estar escrito se o vinho é seco ou suave?', 'No rótulo de trás', ['Na rolha', 'No fundo da garrafa'], 'Vire a garrafa. É a linha que mais evita surpresa na hora de abrir.', 'concept_wine_label concept_sugar_and_alcohol'),
  M('No rótulo está "Merlot". Pela regra brasileira, o vinho tem...', 'Pelo menos 75% de Merlot', ['Só Merlot, sempre', 'Qualquer quantidade'], 'O resto pode ser outra uva, para equilibrar. É normal e costuma ser bom.', 'merlot concept_wine_label'),
  R('Olhe o verso desta garrafa. Que vinho é este?', 'Vinícola da Serra | Tinto de mesa | Bordô | | Vinho de mesa tinto suave. 10,5% vol. 750 ml', 'Um tinto doce', ['Um tinto seco', 'Um espumante'], 'Suave, no Brasil, é o vinho com bastante açúcar. Não quer dizer "leve".', 'concept_sugar_and_alcohol concept_wine_label bordo'),
  V('Vinho importado traz no verso o nome de quem trouxe para o Brasil.', True, 'O importador responde pelo vinho aqui. Gostou de um? Veja o que mais ele traz.', 'concept_wine_label'),
  M('Está escrito "Reserva" num tinto brasileiro. O que isso indica?', 'Que ele descansou antes da venda', ['Que alguém já comprou', 'Que é o melhor da loja'], 'No Brasil há regra de tempo mínimo. Em outros países, a palavra pode não garantir nada.', 'concept_wine_label concept_bottle_aging'),
  M('Você quer um tinto seco e leve para hoje. Quais pistas procurar?', 'A palavra "seco" e álcool mais baixo', ['Garrafa pesada e letra dourada', 'O preço mais alto'], 'Duas linhas pequenas valem mais que um rótulo bonito.', 'concept_wine_label concept_body'),
])),
('ev_u12', licao('ev_u12_l4', 'A escada do espumante', 'Escolher o espumante certo pela palavra do rótulo.', 'Ploc! Sobe comigo, degrau por degrau.', 'Escada conquistada. Tim-tim no topo!', 'sparkling_traditional sparkling_charmat', [
  M('Você já sabe que "brut" é seco. E "demi-sec"?', 'É docinho', ['É mais seco ainda', 'É sem gás'], 'O nome engana: quer dizer meio seco, mas na boca é claramente doce.', 'concept_sugar_and_alcohol sparkling_traditional'),
  O('Do mais seco ao mais doce.', ['Nature', 'Brut', 'Demi-sec', 'Doce'], 'Nature quase não tem açúcar. Cada degrau adoça um pouco.', 'concept_sugar_and_alcohol sparkling_traditional'),
  M('Tem no rótulo "extra-dry" ou "seco". Comparado ao brut, ele é...', 'Um pouco mais doce', ['Bem mais seco', 'Igualzinho'], 'Pegadinha clássica! No espumante, o "seco" fica um degrau acima do brut em açúcar.', 'concept_sugar_and_alcohol sparkling_charmat'),
  L('Ligue o momento ao espumante.', [('Salgadinhos', 'Brut'), ('Bolo de festa', 'Moscatel')], 'Salgado com seco, doce com doce.', 'sparkling_moscatel concept_pairing_rules'),
  M('Por que o moscatel tem menos álcool que o brut?', 'A fermentação para antes do fim', ['Leva água', 'A garrafa é menor'], 'Sobra açúcar da própria uva e nasce menos álcool. Por isso ele é doce e levinho.', 'sparkling_moscatel concept_fermentation'),
  M('Um amigo só gosta de bebida doce. Que espumante você leva?', 'Moscatel ou demi-sec', ['Nature', 'Extra-brut'], 'Você leu a escada certinho. Festa salva!', 'sparkling_moscatel concept_sugar_and_alcohol'),
])),
('ev_u15', licao('ev_u15_l4', 'Churrasco, corte por corte', 'Escolher o vinho para cada momento da brasa.', 'Fogo aceso! Eu cuido da brasa, você do vinho.', 'Churrasqueiro e sommelier. Que dupla!', 'concept_pairing_rules', [
  M('O churrasco começa com linguiça e pão de alho. O que abrir?', 'Espumante brut ou rosé', ['O tinto mais forte', 'Vinho de sobremesa'], 'Gordura e sal pedem bolha e frescor. E o tinto forte fica para depois.', 'sparkling_traditional concept_pairing_rules'),
  O('Que ordem de vinhos faz mais sentido no churrasco?', ['Espumante', 'Tinto macio', 'Tinto forte'], 'Do leve ao encorpado, como a carne. Se começar pelo forte, o leve perde a graça.', 'concept_pairing_rules concept_body'),
  M('Fraldinha é macia e tem menos gordura. Um tinto...', 'Macio, como o Merlot', ['O mais tânico da loja', 'Doce'], 'Carne delicada, tinto delicado. Carménère também vai bem.', 'merlot carmenere concept_pairing_rules'),
  M('E a costela, que passou horas no fogo e tem bastante gordura?', 'Tannat', ['Pinot Noir', 'Moscatel'], 'Gordura amacia o tanino e o tanino limpa a gordura. Um ajuda o outro.', 'tannat concept_tannin'),
  L('Ligue o corte ao vinho.', [('Picanha', 'Malbec'), ('Frango', 'Chardonnay'), ('Costela', 'Tannat')], 'Quanto mais peso no prato, mais peso na taça.', 'malbec chardonnay tannat'),
  M('Churrasco ao meio-dia, sol forte. O que fazer com o tinto?', 'Gelar uns 20 minutos', ['Deixar no sol', 'Pôr perto da brasa'], 'Tinto quente parece só álcool. Um tempinho na geladeira resolve.', 'concept_serving_temperature'),
])),
('ev_u15', licao('ev_u15_l5', 'Tábua de queijos', 'Montar uma tábua em que todo queijo acha o seu vinho.', 'Trouxe a tábua! Não belisca antes da hora.', 'Tábua perfeita. Agora pode beliscar!', 'concept_pairing_rules', [
  M('Queijo fresco, branquinho e leve. Que vinho?', 'Branco leve e fresco', ['Tinto bem forte', 'Vinho do Porto'], 'Leve com leve. Um tinto pesado apagaria o queijo.', 'sauvignon_blanc concept_pairing_rules'),
  M('Brie é cremoso e gruda na boca. O que limpa?', 'A bolha do espumante', ['O tanino', 'Um vinho quente'], 'Bolha e acidez lavam a gordura e pedem outro pedaço.', 'sparkling_traditional concept_acidity'),
  M('Queijo duro e curado tem muito sabor e gordura. Pode chamar...', 'Um tinto encorpado', ['Um branco levinho', 'Só água'], 'Aqui o tinto forte brilha. Cabernet Sauvignon com queijo curado é clássico.', 'cabernet_sauvignon concept_pairing_rules'),
  M('Queijo azul é salgado e intenso. O par famoso é um vinho...', 'Doce', ['Seco e leve', 'Sem álcool'], 'Sal com doce, como goiabada com queijo! Porto e gorgonzola são velhos amigos.', 'concept_fortified_wine concept_pairing_rules'),
  L('Ligue o queijo ao vinho.', [('Fresco', 'Sauvignon Blanc'), ('Curado', 'Cabernet Sauvignon'), ('Azul', 'Porto')], 'Leve, forte e salgado: três queijos, três vinhos.', 'sauvignon_blanc cabernet_sauvignon concept_fortified_wine'),
  M('Só dá para abrir uma garrafa para a tábua inteira. Qual?', 'Espumante brut', ['O tinto mais caro', 'Vinho de sobremesa'], 'Ele conversa com quase todo queijo. O coringa de sempre!', 'sparkling_traditional concept_pairing_rules'),
])),
('ev_u15', licao('ev_u15_l6', 'Contas para a festa', 'Calcular quantas garrafas comprar sem faltar nem sobrar.', 'Vai ter festa! Quem trouxe a calculadora?', 'Conta fechada e ninguém com sede!', 'concept_wine_list', [
  M('Uma garrafa tem 750 ml. Quantas taças de 150 ml ela serve?', '5 taças', ['3 taças', '10 taças'], '750 dividido por 150. Guarde esse número: é a base de toda conta de festa.', 'concept_glassware'),
  M('Num almoço, calcule umas 2 taças por adulto que bebe. Para 10 pessoas, são...', '20 taças', ['12 taças', '50 taças'], 'Pessoas vezes taças. Agora falta só virar garrafa.', 'concept_wine_list'),
  M('São 20 taças e cada garrafa serve 5. Quantas garrafas?', '4 garrafas', ['2 garrafas', '10 garrafas'], '20 dividido por 5. Leve uma de reserva, caso alguém derrube a taça.', 'concept_wine_list concept_glassware'),
  V('Água na mesa faz parte da conta.', True, 'Um copo de água para cada taça de vinho. A festa dura mais e o dia seguinte agradece.', 'concept_wine_myths'),
  M('Vai abrir vários tipos. Quais servir primeiro?', 'Os mais leves', ['Os mais fortes', 'Os doces'], 'Espumante, branco, tinto e, no fim, o doce. O paladar acompanha.', 'concept_body concept_pairing_rules'),
  M('Um convidado bebeu uma taça e quer dirigir. O certo é...', 'Chamar um carro', ['Esperar 15 minutos', 'Tomar café'], 'Café não tira o álcool. Bebeu, não dirija. Bom anfitrião cuida da volta.', 'concept_wine_myths'),
])),
]

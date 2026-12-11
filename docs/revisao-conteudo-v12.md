# Revisão de conteúdo da v1.2 (Adega e Barrica)

Textos novos que um especialista em vinho deve conferir antes do envio à Apple. O resto das curiosidades do Barrica sai do conteúdo já revisado do `game.json` (origem e resumo de uvas, regiões, países e vinícolas).

## Curiosidades extras das uvas (`src/data/facts.json`)

- [ ] Malbec: em Cahors, no sudoeste da França, se chama Côt.
- [ ] Cabernet Sauvignon: filha de Cabernet Franc com Sauvignon Blanc, descoberto por DNA nos anos 1990.
- [ ] Sauvignon Blanc: mãe da Cabernet Sauvignon, junto com a Cabernet Franc.
- [ ] Syrah: na Austrália se chama Shiraz e é a uva mais plantada do país.
- [ ] Tannat: uva-símbolo do Uruguai.
- [ ] Chardonnay: uma das três uvas principais do Champagne.
- [ ] Chenin Blanc: na África do Sul é chamada de Steen.
- [ ] Pinot Noir: uva tinta que, com a casca tirada logo, vira espumante branco no Champagne.

## Estilos (`src/game/cellar.js`, objeto `STYLES`)

Cada estilo tem: janela de reserva em anos depois da safra (`from`–`to`), teto da estimativa da IA (`max`), prazo sem safra (`nv`), cuidados de guarda e uma curiosidade geral.

| Estilo | Janela de reserva | Teto | Sem safra |
| --- | --- | --- | --- |
| Tinto leve | 0 a 3 anos | 6 | 2 anos |
| Tinto encorpado | 1 a 6 anos | 15 | 3 anos |
| Branco | 0 a 2 anos | 8 | 1 ano |
| Rosé | 0 a 1 ano | 3 | 1 ano |
| Espumante | 0 a 2 anos | 8 | 2 anos |
| Fortificado ou doce | 0 a 10 anos | 30 | 5 anos |

- [ ] As janelas e tetos fazem sentido para o público (vinhos do dia a dia, sem adega climatizada)?
- [ ] Os 6 textos de cuidados de guarda estão corretos?
- [ ] As 6 curiosidades gerais de estilo estão corretas?

## Instrução da IA (`supabase/functions/scan-label/index.ts`)

- [ ] A regra "a maioria dos vinhos é para beber em 1 a 3 anos depois da safra; só linhas reserva e ícones de regiões de guarda passam de 8 anos" está boa?

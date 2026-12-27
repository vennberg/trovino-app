// Mapas ilustrados (public/img/maps): a arte não tem texto nem pinos. Os nomes e os pontos ficam aqui,
// em % da imagem, e a tela desenha por cima. x/y = centro da zona, base = borda de baixo (onde vai o nome).
export const PLACES = {
  'ar': [
    { slug: 'salta', name: 'Salta', x: 46, y: 13, base: 16.5 },
    { slug: 'sj_san_juan', name: 'San Juan', x: 42, y: 25.5, base: 29.5 },
    { slug: 'mendoza', name: 'Mendoza', x: 42, y: 37, base: 42 },
    { slug: 'pat_patagonia', name: 'Patagônia', x: 45, y: 57, base: 64 },
  ],
  'br': [
    { slug: 'br_vale_sao_francisco', name: 'Vale do São Francisco', x: 69, y: 22.5, base: 27.5 },
    { slug: 'br_serra_catarinense', name: 'Serra Catarinense', x: 52, y: 56, base: 60.5 },
    { slug: 'br_serra_gaucha', name: 'Serra Gaúcha', x: 38, y: 66.5, base: 71 },
    { slug: 'br_campanha', name: 'Campanha Gaúcha', x: 27, y: 78, base: 82 },
  ],
  'cl': [
    { slug: 'cl_casablanca', name: 'Casablanca', x: 46, y: 13, base: 17 },
    { slug: 'cl_maipo', name: 'Maipo', x: 54, y: 37, base: 41 },
    { slug: 'cl_colchagua', name: 'Colchagua', x: 53, y: 53, base: 59 },
    { slug: 'cl_itata', name: 'Itata', x: 45, y: 74, base: 78.5 },
  ],
  'ar-mendoza': [
    { slug: 'lujan_de_cuyo', name: 'Luján de Cuyo', x: 48, y: 33, base: 41 },
    { slug: 'maipu', name: 'Maipú', x: 71, y: 39.5, base: 47 },
    { slug: 'valle_de_uco', name: 'Vale de Uco', x: 52, y: 52, base: 62 },
  ],
  'ar-patagonia': [
    { slug: 'pat_neuquen', name: 'Neuquén', x: 52, y: 27, base: 35.5 },
    { slug: 'pat_rio_negro', name: 'Río Negro', x: 56, y: 48.5, base: 57.5 },
    { slug: 'pat_chubut', name: 'Chubut', x: 63, y: 68, base: 75.5 },
  ],
  'ar-salta': [
    { slug: 'sla_cachi', name: 'Cachi', x: 47.9, y: 21.8, base: 29 },
    { slug: 'sla_molinos', name: 'Molinos', x: 51, y: 40.4, base: 47.2 },
    { slug: 'sla_san_carlos', name: 'San Carlos', x: 52.1, y: 55.4, base: 61.1 },
    { slug: 'sla_cafayate', name: 'Cafayate', x: 55.2, y: 70.5, base: 76.7 },
  ],
  'ar-san-juan': [
    { slug: 'sj_valle_calingasta', name: 'Vale de Calingasta', x: 33, y: 33, base: 40.5 },
    { slug: 'sj_valle_tulum', name: 'Vale de Tulum', x: 80, y: 40, base: 52 },
    { slug: 'sj_valle_zonda', name: 'Vale de Zonda', x: 57, y: 47, base: 57.5 },
    { slug: 'sj_valle_pedernal', name: 'Vale de Pedernal', x: 44, y: 67, base: 77 },
  ],
  'br-campanha': [
    { slug: 'brcg_santana_do_livramento', name: 'Santana do Livramento', x: 33, y: 27, base: 33.5 },
    { slug: 'brcg_dom_pedrito', name: 'Dom Pedrito', x: 69, y: 45, base: 54 },
    { slug: 'brcg_bage', name: 'Bagé', x: 36, y: 56, base: 63.5 },
    { slug: 'brcg_candiota', name: 'Candiota', x: 73, y: 69, base: 78 },
  ],
  'br-serra-catarinense': [
    { slug: 'brsc_campos_novos', name: 'Campos Novos', x: 45, y: 22.5, base: 29 },
    { slug: 'brsc_lages', name: 'Lages', x: 75, y: 34, base: 40 },
    { slug: 'brsc_urubici', name: 'Urubici', x: 48, y: 45, base: 52 },
    { slug: 'brsc_sao_joaquim', name: 'São Joaquim', x: 55, y: 62, base: 69 },
  ],
  'br-serra-gaucha': [
    { slug: 'brsg_bento_goncalves', name: 'Bento Gonçalves', x: 57.3, y: 33.3, base: 41.1 },
    { slug: 'brsg_vale_dos_vinhedos', name: 'Vale dos Vinhedos', x: 35.4, y: 46.9, base: 54.2 },
    { slug: 'brsg_pinto_bandeira', name: 'Pinto Bandeira', x: 79.2, y: 51, base: 60.4 },
    { slug: 'brsg_garibaldi', name: 'Garibaldi', x: 34.4, y: 63.5, base: 71.9 },
    { slug: 'brsg_farroupilha', name: 'Farroupilha', x: 65.6, y: 64.6, base: 74 },
  ],
  'br-vale-sao-francisco': [
    { slug: 'brsf_petrolina', name: 'Petrolina', x: 56, y: 29.5, base: 36.5 },
    { slug: 'brsf_lagoa_grande', name: 'Lagoa Grande', x: 82, y: 36, base: 43 },
    { slug: 'brsf_casa_nova', name: 'Casa Nova', x: 45, y: 49.5, base: 57 },
    { slug: 'brsf_juazeiro', name: 'Juazeiro', x: 75, y: 64, base: 71 },
  ],
  'cl-casablanca': [
    { slug: 'clcb_casablanca', name: 'Casablanca', x: 56, y: 30.5, base: 37.5 },
    { slug: 'clcb_lo_ovalle', name: 'Lo Ovalle', x: 60, y: 47, base: 53.5 },
    { slug: 'clcb_tapihue', name: 'Tapihue', x: 68, y: 64, base: 71.5 },
  ],
  'cl-colchagua': [
    { slug: 'clcg_santa_cruz', name: 'Santa Cruz', x: 49, y: 32.3, base: 40 },
    { slug: 'clcg_apalta', name: 'Apalta', x: 68.5, y: 46.2, base: 54.4 },
    { slug: 'clcg_marchigue', name: 'Marchigüe', x: 39.7, y: 50.3, base: 56.9 },
    { slug: 'clcg_lolol', name: 'Lolol', x: 61.3, y: 63.6, base: 71.3 },
    { slug: 'clcg_paredones', name: 'Paredones', x: 31.5, y: 68.7, base: 75.9 },
  ],
  'cl-itata': [
    { slug: 'clit_guarilihue', name: 'Guarilihue', x: 41.8, y: 19, base: 26.2 },
    { slug: 'clit_coelemu', name: 'Coelemu', x: 64.4, y: 32.8, base: 41 },
    { slug: 'clit_portezuelo', name: 'Portezuelo', x: 49, y: 47.2, base: 54.4 },
    { slug: 'clit_quillon', name: 'Quillón', x: 67.4, y: 60, base: 68.2 },
    { slug: 'clit_ranquil', name: 'Ránquil', x: 45.9, y: 68.7, base: 76.9 },
  ],
  'cl-maipo': [
    { slug: 'clmp_santiago', name: 'Santiago', x: 50, y: 13, base: 16 },
    { slug: 'clmp_pirque', name: 'Pirque', x: 49, y: 33.5, base: 41 },
    { slug: 'clmp_puente_alto', name: 'Puente Alto', x: 62, y: 49, base: 57.5 },
    { slug: 'clmp_buin', name: 'Buin', x: 40, y: 55, base: 65 },
    { slug: 'clmp_isla_de_maipo', name: 'Isla de Maipo', x: 61, y: 74, base: 81 },
  ],
};

/** lugar de um mapa pelo slug da região */
export const placeOn = (map, slug) => PLACES[map]?.find(p => p.slug === slug) || null;

// pinos das lições nas telas de unidade: por zona (slug) ou ponto livre [x, y], na ordem das lições
const PINS = {
  world: [[52, 27], [36, 40], [60, 50], [44, 60], [24, 52]],
  'ar-mendoza': ['lujan_de_cuyo', 'valle_de_uco', [78, 71]],
  'ar-san-juan': ['sj_valle_calingasta', 'sj_valle_zonda', 'sj_valle_pedernal'],
  'br-serra-gaucha': ['brsg_bento_goncalves', 'brsg_vale_dos_vinhedos', 'brsg_garibaldi'],
  'br-campanha': ['brcg_santana_do_livramento', 'brcg_dom_pedrito', 'brcg_bage'],
  'br-serra-catarinense': ['brsc_campos_novos', 'brsc_urubici', 'brsc_sao_joaquim'],
  'br-vale-sao-francisco': ['brsf_petrolina', 'brsf_casa_nova', 'brsf_juazeiro'],
  'cl-colchagua': ['clcg_santa_cruz', 'clcg_apalta', 'clcg_lolol'],
  'cl-itata': ['clit_guarilihue', 'clit_portezuelo', 'clit_ranquil'],
  'cl-maipo': ['clmp_pirque', 'clmp_puente_alto', 'clmp_isla_de_maipo'],
  ev_u15: [[52, 21], [35, 29], [58, 36], [40, 44], [62, 51], [42, 58], [22, 51]],
  // unidade sem zona própria no mapa do Brasil: Sudeste
  brsd_unit_vinhos_de_inverno: [[66, 34], [45, 38], [58, 47.5]]
};

export const pinsOf = (map, code) => (PINS[code] || PINS[map] || (PLACES[map] || []).map(p => p.slug)).map(p => {
  if (Array.isArray(p)) return { x: p[0], y: p[1] };
  const z = placeOn(map, p);
  return { x: z.x, y: z.y };
});

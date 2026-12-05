/**
 * Vessels and drinks. Vessels are lathe profiles in centimetres, (r, y) with y up from the table: `outer` runs from
 * the axis at the bottom up the outside to the rim, `inner` from the rim down the inside to the axis at the cavity
 * floor. The glass is the region between them; 1 cm³ of cavity = 1 ml, so the volumes are real.
 * Liquids are optical: `abs` absorption per cm (linear RGB), `scat` scattering per cm, `alb` the colour it scatters.
 */
export type P = [number, number];

export interface Vessel {
  outer: P[];
  inner: P[];
  /** D-shaped loop handle on +x: centre (x, y), half size, corner radius, rod radius, clip (handle only for x > clip) */
  handle?: {x: number; y: number; hw: number; hh: number; corner: number; rod: number; clip: number};
  bag?: boolean; // the tea bag + string + tag (tea cup only, placed in the shader)
  margin: number; // cm kept free under the rim at the largest volume
}

export const VESSELS = {
  mug: {
    outer: [[0, 0], [3.62, 0], [3.9, 0.12], [4.0, 0.5], [4.02, 1.2], [4.08, 9.6], [4.1, 10]],
    inner: [[3.86, 10], [3.84, 9.6], [3.78, 1.6], [3.62, 1.08], [3.2, 0.92], [0, 0.88]],
    handle: {x: 5.45, y: 5.4, hw: 1.55, hh: 3.05, corner: 1.35, rod: 0.4, clip: 3.95},
    margin: 0.8,
  },
  cup: {
    outer: [[0, 0], [2.42, 0], [2.68, 0.1], [2.92, 0.42], [3.55, 1.45], [4.22, 2.8], [4.6, 4.3], [4.74, 5.8], [4.72, 6.6]],
    inner: [[4.52, 6.6], [4.54, 5.82], [4.4, 4.36], [4.03, 2.92], [3.38, 1.72], [2.75, 0.9], [2.0, 0.64], [0, 0.6]],
    handle: {x: 5.75, y: 3.95, hw: 1.2, hh: 1.6, corner: 1.1, rod: 0.36, clip: 4.35},
    bag: true,
    margin: 0.7,
  },
  highball: {
    outer: [[0, 0], [2.78, 0], [2.97, 0.14], [3.02, 0.6], [3.02, 1.6], [3.08, 14.3], [3.08, 14.5]],
    inner: [[2.88, 14.5], [2.88, 14.3], [2.82, 1.85], [2.66, 1.38], [2.3, 1.24], [0, 1.2]],
    margin: 0.9,
  },
  tumbler: {
    outer: [[0, 0], [3.24, 0], [3.44, 0.14], [3.5, 0.6], [3.54, 1.3], [3.96, 11.3], [3.97, 11.5]],
    inner: [[3.77, 11.5], [3.76, 11.3], [3.34, 1.55], [3.16, 1.12], [2.8, 0.98], [0, 0.95]],
    margin: 0.9,
  },
  rocks: {
    outer: [[0, 0], [3.94, 0], [4.15, 0.14], [4.22, 0.7], [4.24, 1.8], [4.32, 8.8], [4.32, 9]],
    inner: [[4.1, 9], [4.1, 8.8], [4.0, 2.1], [3.84, 1.6], [3.4, 1.44], [0, 1.4]],
    margin: 0.8,
  },
  wine: {
    outer: [
      [0, 0], [3.7, 0], [3.82, 0.07], [3.58, 0.22], [1.1, 0.36], [0.42, 0.72], [0.32, 2.5], [0.32, 6.6], [0.42, 7.5],
      [1.05, 8.15], [2.3, 8.75], [3.55, 9.85], [4.28, 11.6], [4.44, 13.2], [4.2, 15.4], [3.64, 17.6],
    ],
    inner: [[3.52, 17.6], [4.08, 15.4], [4.32, 13.2], [4.16, 11.65], [3.45, 9.95], [2.22, 8.88], [1.0, 8.32], [0, 8.2]],
    margin: 1.6,
  },
  coupe: {
    outer: [
      [0, 0], [3.5, 0], [3.62, 0.07], [3.38, 0.22], [1.0, 0.36], [0.4, 0.72], [0.31, 3], [0.31, 7.6], [0.45, 8.5],
      [1.1, 9.05], [2.7, 9.62], [4.3, 10.45], [5.25, 11.5], [5.68, 12.6], [5.74, 12.8],
    ],
    inner: [[5.62, 12.8], [5.56, 12.66], [5.14, 11.62], [4.22, 10.58], [2.66, 9.76], [1.05, 9.2], [0, 9.1]],
    margin: 0.42,
  },
  flute: {
    outer: [
      [0, 0], [3.3, 0], [3.42, 0.07], [3.2, 0.22], [0.95, 0.36], [0.38, 0.72], [0.29, 2.5], [0.3, 7.2], [0.42, 8.2],
      [0.95, 9.0], [1.72, 10.2], [2.42, 12.4], [2.74, 15.2], [2.86, 18.2], [2.76, 20.6],
    ],
    inner: [[2.64, 20.6], [2.74, 18.2], [2.62, 15.25], [2.3, 12.5], [1.6, 10.35], [0.8, 9.25], [0, 8.95]],
    margin: 2.2,
  },
} satisfies Record<string, Vessel>;

export type VesselKey = keyof typeof VESSELS;

/**
 * The tea bag in the cup (cm, cup frame): a thin pouch leaning on the left wall, its string over the rim to a paper
 * tag hanging outside. Rotations are radians, applied Rz then Ry (world = centre + Ry·Rz·local).
 */
export const BAG = {
  pouch: {c: [-1.3, 2.95, 0.6] as [number, number, number], half: [1.45, 1.75, 0.07] as [number, number, number], rz: 0.3, ry: 0.55},
  tag: {c: [-5.22, 3.9, 0.9] as [number, number, number], half: [0.6, 0.8, 0.025] as [number, number, number], rz: 0.05, ry: -0.3},
  over: [
    [-4.52, 6.69, 0.62],
    [-4.79, 6.12, 0.72],
  ] as [number, number, number][],
  string: 0.022,
};

export interface Liquid {
  abs: [number, number, number];
  scat: number;
  alb: [number, number, number];
}

export interface Drink {
  name: string;
  vessel: VesselKey;
  liquid: Liquid;
  /** layered drinks: the lower liquid and where the boundary sits (share of the fill) */
  lower?: Liquid;
  split?: number;
  fizz?: number; // bubble density 0..1
  bead?: boolean; // a bead column from the bottom point (flute)
  presets: [number, number, number];
  start: number;
  hydration: number; // %
  stat: {kind: 'caffeine' | 'kcal' | 'free'; perMl: number};
  alcohol?: boolean;
}

export const DRINKS: Drink[] = [
  {
    name: 'Pour-over',
    vessel: 'mug',
    liquid: {abs: [1.55, 2.5, 3.5], scat: 0, alb: [0, 0, 0]},
    presets: [150, 250, 330],
    start: 240,
    hydration: 98,
    stat: {kind: 'caffeine', perMl: 0.4},
  },
  {
    name: 'Chamomile',
    vessel: 'cup',
    liquid: {abs: [0.1, 0.32, 1.05], scat: 0, alb: [0, 0, 0]},
    presets: [120, 180, 240],
    start: 180,
    hydration: 100,
    stat: {kind: 'free', perMl: 0},
  },
  {
    name: 'Sparkling water',
    vessel: 'highball',
    liquid: {abs: [0.022, 0.009, 0.005], scat: 0, alb: [0, 0, 0]},
    fizz: 0.55,
    presets: [150, 200, 270],
    start: 200,
    hydration: 100,
    stat: {kind: 'kcal', perMl: 0},
  },
  {
    name: 'Blood orange',
    vessel: 'tumbler',
    liquid: {abs: [0.06, 0.85, 1.6], scat: 2.4, alb: [0.93, 0.34, 0.14]},
    presets: [150, 220, 300],
    start: 220,
    hydration: 88,
    stat: {kind: 'kcal', perMl: 0.45},
  },
  {
    name: 'Matcha latte',
    vessel: 'rocks',
    liquid: {abs: [0.5, 0.16, 0.85], scat: 2.8, alb: [0.46, 0.64, 0.24]},
    lower: {abs: [0.02, 0.03, 0.07], scat: 5, alb: [0.95, 0.91, 0.83]},
    split: 0.48,
    presets: [180, 240, 300],
    start: 240,
    hydration: 90,
    stat: {kind: 'caffeine', perMl: 0.28},
  },
  {
    name: 'Rosé',
    vessel: 'wine',
    liquid: {abs: [0.05, 0.5, 0.34], scat: 0, alb: [0, 0, 0]},
    presets: [100, 150, 200],
    start: 150,
    hydration: 0,
    stat: {kind: 'kcal', perMl: 0.8},
    alcohol: true,
  },
  {
    name: 'Negroni',
    vessel: 'coupe',
    liquid: {abs: [0.22, 1.85, 1.95], scat: 0, alb: [0, 0, 0]},
    presets: [90, 120, 150],
    start: 120,
    hydration: 0,
    stat: {kind: 'kcal', perMl: 1.9},
    alcohol: true,
  },
  {
    name: 'Pét-nat',
    vessel: 'flute',
    liquid: {abs: [0.03, 0.06, 0.3], scat: 0.12, alb: [0.95, 0.92, 0.8]},
    fizz: 0.32,
    bead: true,
    presets: [100, 125, 150],
    start: 125,
    hydration: 0,
    stat: {kind: 'kcal', perMl: 0.75},
    alcohol: true,
  },
];

export const COPY = {
  choose: 'Choose a drink',
  custom: 'Custom',
  add: (ml: number) => `Add ${ml} ml`,
  added: 'Added',
  hydration: 'hydration',
  caffeine: 'mg caffeine',
  kcal: 'kcal',
  free: 'caffeine-free',
  warn: 'Alcohol doesn’t count toward your water. Chase it with a glass.',
  today: 'Today',
  goal: 2000,
  start: 1240,
};

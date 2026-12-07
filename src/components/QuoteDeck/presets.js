/**
 * Colour presets for <QuoteDeck />.
 *
 * Cards take their colours from `palette` in turn unless an item brings its
 * own `colors` ({ bg, text, mark }). `mark` is the highlighter behind a
 * `*phrase*` and the avatar's ground — a lighter tint of the card.
 */
export const presets = {
  paper: {
    background: '#f8f6f1',
    text: '#141414',
    muted: '#6d6a63',
    control: '#141414',
    controlIcon: '#ffffff',
    palette: [
      { bg: '#f2e890', text: '#33321f', mark: '#fff8cb' },
      { bg: '#dcd5ef', text: '#352d48', mark: '#f0ebff' },
      { bg: '#d6e3cb', text: '#293b26', mark: '#eef6e7' },
      { bg: '#f2d9cd', text: '#493128', mark: '#fff0e9' },
      { bg: '#cbddeb', text: '#263948', mark: '#e9f3fb' },
    ],
  },

  /* Trovino: the pastel blocks of the app. */
  trovino: {
    background: 'transparent',
    text: '#1e1a1d',
    muted: '#8b807d',
    control: '#1e1a1d',
    controlIcon: '#ffffff',
    palette: [
      { bg: '#FDE2E7', text: '#3a1d24', mark: '#F7A8B8' },
      { bg: '#FBF3D0', text: '#3a2a12', mark: '#FFD36E' },
      { bg: '#E4E1FD', text: '#2a2160', mark: '#C9C4FF' },
      { bg: '#D9F1EA', text: '#173a32', mark: '#A6E1D0' },
      { bg: '#FDE7CF', text: '#4a2a10', mark: '#F8C48A' },
    ],
  },
}

export default presets

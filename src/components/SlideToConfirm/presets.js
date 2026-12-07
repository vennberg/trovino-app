/**
 * Colour presets for <SlideToConfirm />.
 *
 * `fill` is any CSS background — a gradient by default, an image works too
 * (`url(...) center / cover` is sized to the whole track, so the fill reveals
 * the picture rather than stretching it). `glow` is the light the fill throws
 * onto the page under the track.
 */
export const presets = {
  /* Violet → pink → orange on dark glass. */
  aurora: {
    track: 'rgba(255, 255, 255, 0.055)',
    line: 'rgba(255, 255, 255, 0.1)',
    label: 'rgba(255, 255, 255, 0.46)',
    shine: '#ffffff',
    fill: 'linear-gradient(90deg, #4c2bff 0%, #9b3dff 28%, #ff4f9a 62%, #ff9d42 100%)',
    glow: 'linear-gradient(90deg, #4c2bff, #b13dff 35%, #ff4f9a 65%, #ff9d42)',
    glowStrength: 0.75,
    knob: '#ffffff',
    knobInk: '#17121f',
    onFill: '#ffffff',
    socket: 'rgba(255, 255, 255, 0.22)',
    error: '#ff6b6b',
  },

  /* Teal → lime, dark ink on the fill. */
  mint: {
    track: 'rgba(255, 255, 255, 0.05)',
    line: 'rgba(200, 255, 230, 0.1)',
    label: 'rgba(225, 255, 240, 0.46)',
    shine: '#eafff4',
    fill: 'linear-gradient(90deg, #0b8f8a 0%, #19c99a 40%, #7cf28c 75%, #d8ff6b 100%)',
    glow: 'linear-gradient(90deg, #0b8f8a, #19c99a 40%, #9cff7a)',
    glowStrength: 0.65,
    knob: '#f4fff9',
    knobInk: '#06301f',
    onFill: '#052a1c',
    socket: 'rgba(200, 255, 230, 0.22)',
    error: '#ff7a6b',
  },

  /* Destructive: oxblood → red → orange. */
  ember: {
    track: 'rgba(255, 240, 235, 0.05)',
    line: 'rgba(255, 200, 190, 0.1)',
    label: 'rgba(255, 228, 220, 0.46)',
    shine: '#fff1ec',
    fill: 'linear-gradient(90deg, #5e0b18 0%, #c4162c 38%, #ff3d3d 68%, #ff8a3d 100%)',
    glow: 'linear-gradient(90deg, #8a0f22, #ff2e3a 50%, #ff8a3d)',
    glowStrength: 0.7,
    knob: '#fff6f2',
    knobInk: '#3a0710',
    onFill: '#ffffff',
    socket: 'rgba(255, 200, 190, 0.22)',
    error: '#ffb36b',
  },

  /* Light track for light pages. */
  paper: {
    track: '#ecebe7',
    line: 'rgba(20, 20, 30, 0.06)',
    label: 'rgba(30, 30, 36, 0.5)',
    shine: '#17171c',
    fill: 'linear-gradient(90deg, #1f3cff 0%, #3f7bff 50%, #4ec3ff 100%)',
    glow: 'linear-gradient(90deg, #1f3cff, #4ec3ff)',
    glowStrength: 0.35,
    knob: '#ffffff',
    knobInk: '#16182a',
    onFill: '#ffffff',
    socket: 'rgba(20, 20, 30, 0.2)',
    error: '#e5383b',
  },

  /* Trovino (visual pastel): trilho creme, lilás → rosa → laranja. */
  trovino: {
    track: '#EFE7DE',
    line: 'rgba(30, 26, 29, 0.06)',
    label: 'rgba(30, 26, 29, 0.55)',
    shine: '#1E1A1D',
    fill: 'linear-gradient(90deg, #6C61DA 0%, #A9A3F2 32%, #E06A85 66%, #F4A340 100%)',
    glow: 'linear-gradient(90deg, #6C61DA, #E06A85 55%, #F4A340)',
    glowStrength: 0.4,
    knob: '#ffffff',
    knobInk: '#1E1A1D',
    onFill: '#ffffff',
    socket: 'rgba(30, 26, 29, 0.22)',
    error: '#C2334F',
  },

  /* Trovino, ação de saída: bordô → rosa → laranja. */
  trovinoExit: {
    track: '#EFE7DE',
    line: 'rgba(30, 26, 29, 0.06)',
    label: 'rgba(30, 26, 29, 0.55)',
    shine: '#5B2E37',
    fill: 'linear-gradient(90deg, #5B2E37 0%, #C2334F 40%, #E06A85 70%, #F4A340 100%)',
    glow: 'linear-gradient(90deg, #5B2E37, #E06A85 55%, #F4A340)',
    glowStrength: 0.38,
    knob: '#ffffff',
    knobInk: '#5B2E37',
    onFill: '#ffffff',
    socket: 'rgba(91, 46, 55, 0.25)',
    error: '#C2334F',
  },
}

export default presets

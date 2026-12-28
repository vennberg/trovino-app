// Ícones: Material Symbols Outlined (a mesma família usada no design do Stitch).
// A fonte é carregada só com os glifos desta lista (ver vite.config.js).
export const ICON_NAMES = { camera: 'photo_camera', share: 'ios_share', timer: 'timer', bell: 'notifications', trophy: 'trophy', route: 'route', scan: 'center_focus_strong', image: 'image', history: 'history', wine: 'wine_bar',
  home: 'home', compass: 'explore', map: 'map', book: 'menu_book', passport: 'approval', cellar: 'wine_bar', user: 'account_circle', person: 'person',
  back: 'arrow_back', close: 'close', check: 'check', x: 'close', lock: 'lock', play: 'play_arrow', playc: 'play_circle', flame: 'local_fire_department',
  star: 'star', chest: 'featured_seasonal_and_gifts', gift: 'card_giftcard', bolt: 'bolt', cards: 'style', globe: 'public', seal: 'verified',
  arrow: 'arrow_forward', clock: 'schedule', logout: 'logout', grape: 'nutrition', pin: 'location_on', sparkle: 'auto_awesome', refresh: 'refresh',
  medal: 'military_tech', premium: 'workspace_premium', terrain: 'terrain', leaf: 'eco', bulb: 'lightbulb', search: 'search', more: 'expand_more',
  chevron: 'chevron_right', edit: 'ink_pen', key: 'vpn_key', eye: 'visibility', flag: 'flag', landscape: 'landscape', scroll: 'history_edu',
  hourglass: 'hourglass_top', shield: 'shield', tune: 'tune', drop: 'water_drop', spa: 'spa', flower: 'local_florist', styler: 'styler',
  checkc: 'check_circle', target: 'my_location', sound: 'volume_up', up: 'keyboard_arrow_up', down: 'keyboard_arrow_down', stories: 'auto_stories',
  broken: 'heart_broken', school: 'school', sunny: 'wb_sunny', layers: 'layers', inventory: 'inventory_2', add: 'add', drag: 'drag_indicator',
  verifiedUser: 'verified_user', nav: 'navigation', restaurant: 'restaurant', label: 'sell', swap: 'swap_horiz', mood: 'sentiment_satisfied',
  heart: 'favorite', calendar: 'calendar_month', cart: 'shopping_cart', open: 'open_in_new'
};
const FILLED = new Set(['play', 'flame', 'star', 'checkc', 'bolt', 'nav', 'heart']);

const make = key => ({ width, height, size, fill, className = '', style, ...rest }) => (
  <span className={'mi' + (fill ?? FILLED.has(key) ? ' fill' : '') + (className ? ' ' + className : '')} aria-hidden="true" style={{ fontSize: size || width || height ? `${size || width || height}px` : undefined, ...style }} {...rest}>
    {ICON_NAMES[key]}
  </span>
);
export const I = Object.fromEntries(Object.keys(ICON_NAMES).map(k => [k, make(k)]));

/* gradientes SVG globais */
export const Defs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <defs>
      <linearGradient id="gold-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8e5e1b" /><stop offset=".5" stopColor="#ffb958" /><stop offset="1" stopColor="#c98a2c" />
      </linearGradient>
      <linearGradient id="wine-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3d0017" /><stop offset=".6" stopColor="#5b132b" /><stop offset="1" stopColor="#974259" />
      </linearGradient>
    </defs>
  </svg>
);

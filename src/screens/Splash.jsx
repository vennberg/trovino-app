import { LogoV, Mark } from '../ui/brand.jsx';
import Mascot from '../mascots/Mascot.jsx';

/* Marca: medalhão de cera bordô com bússola de latão */
export const Crest = ({ size = 92, badge = true }) => (
  <span className="crest" style={{ width: size, height: size }}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="url(#wine-grad)" />
      <circle cx="50" cy="50" r="41" fill="none" stroke="rgba(255,185,88,.35)" strokeWidth="1" strokeDasharray="2 5" />
      <circle cx="50" cy="50" r="22" fill="none" stroke="#ffb958" strokeWidth="4.5" />
      <path className="crest-needle" d="M62 38l-6.500 17.500L38 62l6.500-17.500z" fill="#ffb958" />
      <circle cx="50" cy="50" r="2.600" fill="#5b132b" />
    </svg>
    {badge && <i>+18</i>}
  </span>
);

export default function Splash() {
  return (
    <div className="screen splash">
      <div className="paper rose" />
      <div className="splash-in">
        <LogoV width={210} animate />
        <p className="splash-tag">Abrindo a adega…</p>
      </div>
      <div className="splash-gang" aria-hidden="true">
        {['uva', 'barril', 'taca', 'rolha', 'garrafa'].map(id => <Mascot key={id} id={id} mood="happy" size={64} />)}
      </div>
    </div>
  );
}

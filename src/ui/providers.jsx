// Logos e botões de "Continuar com Apple / Google" (seguindo as regras de marca da Apple e do Google:
// Apple preto com a maçã branca; Google branco com o "G" colorido).
export const AppleLogo = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 814 1000" aria-hidden="true" fill="currentColor">
    <path d="M788 340c-6 4-108 62-108 190 0 149 131 201 135 203-1 3-21 72-69 142-43 62-88 124-156 124s-86-40-164-40c-77 0-104 41-167 41s-106-57-156-127C45 791 0 666 0 548c0-191 124-292 246-292 65 0 119 43 160 43 39 0 100-45 174-45 28 0 129 3 197 86zM554 162c31-37 53-88 53-139 0-7-1-14-2-20-50 2-110 34-146 76-28 32-55 83-55 135 0 8 1 16 2 18 3 1 9 2 14 2 45 0 102-30 134-72z" />
  </svg>
);
export const GoogleLogo = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
    <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.6 10.8l7.9-6.2z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.2-8.5 2.2-6.3 0-11.6-4.2-13.5-10l-7.9 6.2C6.6 42.6 14.6 48 24 48z" />
  </svg>
);
export const ProviderLogo = ({ p, size }) => (p === 'apple' ? <AppleLogo size={size} /> : p === 'google' ? <GoogleLogo size={size} /> : null);

/** Botões de entrar com Apple e Google. A Apple vem primeiro e com o mesmo destaque (regra 4.8 da App Store). */
export function ProviderButtons({ onPick, busy, verb = 'Continuar com' }) {
  return (
    <div className="oauth">
      <button type="button" className="btn oauth-apple" disabled={!!busy} onClick={() => onPick('apple')}>
        {busy === 'apple' ? <span className="dots"><i /><i /><i /></span> : <><AppleLogo /> {verb} Apple</>}
      </button>
      <button type="button" className="btn oauth-google" disabled={!!busy} onClick={() => onPick('google')}>
        {busy === 'google' ? <span className="dots"><i /><i /><i /></span> : <><GoogleLogo /> {verb} Google</>}
      </button>
    </div>
  );
}

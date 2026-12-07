import SlideToConfirm from './SlideToConfirm';

/* Deslize-para-confirmar no visual do Trovino: confirma, mostra o "feito"
   e só então executa a ação (navegar, sair...). */
export default function Slide({ label, done = 'Pronto!', busy = 'Abrindo', exit = false, icon, go, style }) {
  const onConfirm = () => new Promise(r => setTimeout(r, 280)).then(() => { setTimeout(go, 620); });
  return (
    <SlideToConfirm
      label={label} busyLabel={busy} doneLabel={done} errorLabel="Tente de novo"
      icon={icon || (exit ? 'chevrons' : 'arrow')}
      preset={exit ? 'trovinoExit' : 'trovino'}
      onConfirm={onConfirm}
      style={{ width: '100%', ...style }}
    />
  );
}

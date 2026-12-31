import { useEffect } from 'react';
import { Alignment, Fit, Layout, RuntimeLoader, useRive, useViewModelInstanceNumber } from '@rive-app/react-canvas';
import wasmUrl from '@rive-app/canvas/rive.wasm?url';

/* O leitor do Rive vem junto com o app (nada é baixado da internet). */
RuntimeLoader.setWasmUrl(wasmUrl);
RuntimeLoader.setWasmFallbackUrl(null); // o iPhone e os navegadores atuais não precisam da versão reserva

/* humor do arquivo .riv: 0 parada (respira, acena, pisca), 1 comemorar, 2 triste */
const HUMOR = { cheer: 1, happy: 1, sad: 2 };

/* Mascote animado no Rive. Arquivos em public/rive/<id>.riv, feitos a partir da arte original. */
export default function RiveMascot({ id, mood, onFail }) {
  const { rive, RiveComponent } = useRive({
    src: `rive/${id}.riv`,
    stateMachines: 'Humor',
    autoplay: true,
    autoBind: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.BottomCenter }),
    onLoadError: () => onFail?.()
  });
  const { setValue } = useViewModelInstanceNumber('humor', rive?.viewModelInstance);
  useEffect(() => { setValue?.(HUMOR[mood] ?? 0); }, [mood, setValue]);
  return <RiveComponent className="msc-rive" aria-hidden="true" />;
}

import { useInstallPrompt } from '../hooks/useInstallPrompt';

export function InstallHint() {
  const { installed, canPrompt, install, isIos } = useInstallPrompt();
  if (installed) return <p className="hint">App instalada. Os teus treinos ficam guardados neste dispositivo.</p>;
  if (canPrompt)
    return (
      <p className="hint">
        <button type="button" className="btn btn--ghost" onClick={() => void install()}>
          Instalar a app
        </button>
      </p>
    );
  return (
    <p className="hint">
      {isIos
        ? 'Para instalar: no Safari, toca em Partilhar e depois em «Adicionar ao ecrã principal».'
        : 'Podes instalar esta app pelo menu do browser («Instalar app» ou «Adicionar ao ecrã principal»).'}
    </p>
  );
}

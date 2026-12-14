import { FILE_NAME } from './textFile';

export type ExportResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Exporta o .txt. No telemóvel abre a folha de partilha (Guardar em Ficheiros / Dropbox);
 * no computador descarrega o ficheiro.
 * Tem de ser chamado diretamente a partir de um clique.
 */
export async function exportFile(text: string): Promise<ExportResult> {
  const file = new File([text], FILE_NAME, { type: 'text/plain' });
  const isTouch = matchMedia('(pointer: coarse)').matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: FILE_NAME });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // Se a partilha falhar por outro motivo, descarrega.
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = FILE_NAME;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

export function readFile(file: File): Promise<string> {
  return file.text();
}

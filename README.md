# Mealheiro Garmin

Pequena app (PWA) para juntar dinheiro com treino: cada treino de reforço muscular põe dinheiro no mealheiro, que enche as metas por ordem.

## Os dados: um ficheiro .txt teu

Os treinos não ficam no GitHub. Ficam no dispositivo e num ficheiro `mealheiro-garmin.txt` que guardas onde quiseres (por exemplo na Dropbox):

- **Importar ficheiro:** escolhe o teu `.txt` (no iPhone, a Dropbox aparece em Ficheiros). Substitui os dados do dispositivo, depois de confirmares.
- **Exportar ficheiro:** no telemóvel abre a folha de partilha (Guardar em Ficheiros → Dropbox); no computador descarrega o ficheiro. Guarda-o por cima do anterior.
- A app avisa quando há **alterações por exportar**.

O formato lê-se e edita-se à mão:

```
# por treino: 5 €
# meta 1: Cinta Polar H12 | 200 € | por comprar
# meta 2: Relógio Garmin Forerunner 570 | 450 € | por comprar

2026-11-26 | 5 €
2026-12-03 | 5 € | pernas e core
```

- `# por treino` e `# meta` definem o valor e as metas (a ordem é a ordem de enchimento; `comprado AAAA-MM-DD` marca uma compra).
- Cada outra linha é um treino: `data | valor | nota`. O valor e a nota são opcionais; vírgula ou ponto, com ou sem €.
- Se uma linha estiver mal escrita, a importação diz qual é e não muda nada.

O ficheiro [`public/exemplo-mealheiro.txt`](public/exemplo-mealheiro.txt) é um exemplo com dados fictícios (também no site, em «Ver exemplo»).
A importação também aceita as cópias de segurança JSON e o `dados.json` das versões anteriores.

## Instalar

- **iPhone:** abre o endereço no Safari → Partilhar → «Adicionar ao ecrã principal».
- **Android:** abre no Chrome → menu → «Instalar app».

## Código

React 18 + TypeScript (strict) + Vite, com `vite-plugin-pwa` para o service worker e o manifest. Classes CSS em BEM.

```
src/
  main.tsx               arranque, registo do service worker
  App.tsx                composição da página
  styles.css             estilos (BEM)
  components/            GoalStrap, ReadyBanner, SessionForm, FilePanel, StatsGrid, SessionLog, InstallHint
  hooks/                 useMealheiro (estado + ações), useInstallPrompt
  lib/
    types.ts             tipos do domínio
    calc.ts              enchimento das metas por ordem, previsões, segmentos
    state.ts             estado por omissão e validação (inclui formatos antigos)
    textFile.ts          ler/escrever o ficheiro .txt
    fileIO.ts            exportar (partilhar ou descarregar) e ler ficheiros
    store.ts             estado fora do React; alterações por exportar
    storage.ts           localStorage (mesma chave de estado da versão anterior)
    backup.ts, dataFile.ts  importar formatos antigos (JSON)
    lib.test.ts          testes (vitest)
```

```bash
npm install
npm run dev        # http://localhost:5173/mealheiro-garmin/
npm test
npm run build      # gera dist/
```

O site é publicado pelo GitHub Actions (`.github/workflows/deploy.yml`) a cada push para `main`.

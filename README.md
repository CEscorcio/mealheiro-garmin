# Mealheiro Garmin

Pequena app (PWA) para juntar dinheiro com treino: cada treino de reforço muscular põe dinheiro no mealheiro, que enche as metas por ordem.

## dados.json

Tudo vive em [`dados.json`](dados.json):

```json
{
  "por_treino": 5,
  "metas": [
    {"nome": "Cinta Garmin", "preco": 200, "tipo": "cinta", "comprado": null},
    {"nome": "Relógio Garmin 370", "preco": 450, "tipo": "relogio", "comprado": null}
  ],
  "treinos": [
    {"data": "2026-12-08", "valor": 5, "nota": "pernas e core"}
  ],
  "total": {"treinos": 1, "euros": 5}
}
```

- **Metas e valor por treino:** edita-se à mão aqui no GitHub (lápis ✎ → Commit changes). A ordem das metas é a ordem em que enchem. `tipo` é `cinta` ou `relogio` (muda o desenho). `comprado` é `null` ou uma data `"AAAA-MM-DD"`.
- **Treinos:** a app escreve-os sozinha, com um commit por alteração. Cada treino guarda o seu valor, por isso mudar `por_treino` não altera treinos antigos.
- `total` é só informativo; a app recalcula-o.

Se o ficheiro ficar com um erro de JSON (vírgula a mais, aspas em falta), a app avisa e não envia nada até ser corrigido.

A app escreve no ficheiro através da API do GitHub, o que precisa de um token guardado no dispositivo. Sem token, a app lê o `dados.json`, mas os treinos novos ficam só nesse dispositivo até se juntar o token. Cada dispositivo guarda também uma cópia local para funcionar sem internet.

### Criar o token

1. [github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new) (fine-grained token)
2. Repository access: **Only select repositories** → `mealheiro-garmin`
3. Permissions → Repository permissions → **Contents: Read and write**
4. Gerar, copiar e colar na app em «Ligação ao GitHub (dados.txt)» → «Guardar token»

O token só dá acesso a este repositório e fica guardado apenas no dispositivo onde foi colado.

Se registares treinos em dois dispositivos ao mesmo tempo, sem ligação, ganha o último a enviar.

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
  components/            GoalStrap, ReadyBanner, SessionForm, StatsGrid, SessionLog, BackupPanel, GitHubPanel, InstallHint
  hooks/                 useMealheiro (estado + ações), useInstallPrompt
  lib/
    types.ts             tipos do domínio
    calc.ts              enchimento das metas por ordem, previsões, segmentos
    state.ts             estado por omissão e validação (inclui formatos antigos)
    dataFile.ts          ler/escrever dados.json e juntar com o GitHub antes de enviar
    github.ts            API de conteúdos do GitHub
    store.ts             estado fora do React + sincronização
    storage.ts           localStorage (mesmas chaves da versão anterior)
    backup.ts            exportação em texto e cópias de segurança
    lib.test.ts          testes (vitest)
```

```bash
npm install
npm run dev        # http://localhost:5173/mealheiro-garmin/
npm test
npm run build      # gera dist/
```

O site é publicado pelo GitHub Actions (`.github/workflows/deploy.yml`) a cada push para `main` que mexa no código. Commits que só alteram o `dados.json` não voltam a publicar.

# Mealheiro Garmin

Pequena app (PWA) para juntar dinheiro com treino: cada treino de reforço muscular põe **5 €** no mealheiro.
O dinheiro enche as metas por ordem:

1. Cinta Garmin: 200 €
2. Relógio Garmin 270: 450 €

Total: 650 €, ou seja 130 treinos. Nomes, preços, ordem e valor por treino mudam-se em «Definições das metas».

## Onde ficam os dados

Os treinos ficam em [`dados.txt`](dados.txt), neste repositório (público), uma linha por treino:

```
2026-12-08 | 5 € | pernas e core
```

A app escreve no ficheiro através da API do GitHub, com um commit por alteração. Para isso precisa de um token guardado no dispositivo (ver abaixo). Sem token, a app lê o `dados.txt` mas os treinos novos ficam só nesse dispositivo até se juntar o token.
Cada dispositivo guarda também uma cópia local, para funcionar sem internet; as alterações seguem para o GitHub quando a ligação voltar.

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

## Ficheiros

- `index.html`: a app inteira (HTML, CSS e JavaScript)
- `manifest.webmanifest`: nome, cores e ícones da app instalada
- `sw.js`: service worker para a app abrir sem internet (ao alterar a app, aumenta `VERSION`)
- `icons/`: ícones

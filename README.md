# IA Radar — motor de carrossel diário (Agência Shoot)

Motor **single-tenant, semi-automático** que, todo dia, transforma uma notícia quente
do nicho num **carrossel de 8 cards** (HTML/CSS renderizado, **não** imagem de IA),
exporta cada card em **PNG de alta resolução** e escreve a **legenda** no tom de voz da
marca. Saída: 8 PNGs + `legenda.txt` prontos pra postar manualmente.

> Insight central: os cards são HTML/CSS "fotografados" com browser headless (Playwright).
> **Custo zero de API de imagem.** Tudo editável via JSON.

## Como funciona (o arco)

```
Radar (RSS → ranqueio Anthropic)  →  Carrossel (8 cards via Anthropic)  →  Export (Playwright → PNG)  →  Legenda (Anthropic)
```

Arco narrativo dos cards: `01 ARRASTA` → `02 O QUE ROLOU` → `03 O DADO` → `04 O QUE MUDOU`
→ `05 COMO FUNCIONA` → `06 POR QUE IMPORTA` → `07 O INSIGHT` → `08 BORA?`

## Setup

```bash
npm install
cp .env.example .env          # cole sua ANTHROPIC_API_KEY no .env
```

A `.env` é gitignored — a chave nunca vai pro repositório.

## Comandos

```bash
npm run radar           # roda TUDO: radar → carrossel → export → legenda
npm run render:sample   # só renderiza um carrossel de EXEMPLO (notícia hardcoded), sem usar a API
npx tsx scripts/test-radar-data.ts   # testa só os feeds RSS (sem gastar API)
```

A saída de cada dia fica em `output/AAAA-MM-DD/`:
`card-01.png … card-08.png`, `legenda.txt`, `carousel.html` (conferência) e `meta.json` (auditoria do radar).

## Configuração do nicho

Tudo num arquivo só: [`niches/marketing-digital.json`](niches/marketing-digital.json)
— paleta de cores, fonte, perfil de voz (descrição + exemplos), `@` da marca, feeds RSS
e o arco dos cards. Edite à vontade; o motor lê daí.

- **Trocar/adicionar feeds:** edite `feeds[]`.
- **Mudar o visual:** edite `palette` e `font`.
- **Ajustar o tom:** edite `voice.description` e `voice.examples`.

Pra rodar outro nicho: crie `niches/<id>.json` e rode com `NICHE=<id> npm run radar`.

## Variáveis de ambiente

| Variável | Default | O quê |
|---|---|---|
| `ANTHROPIC_API_KEY` | — (obrigatória) | Chave da API da Anthropic |
| `ANTHROPIC_MODEL` | `claude-opus-4-8` | Modelo usado no ranqueio e nos textos |
| `NICHE` | `marketing-digital` | Nicho ativo (arquivo em `niches/`) |

## Estrutura (motor separado de apresentação)

```
src/
  core/         ← o MOTOR: radar, carrossel, legenda, fontes de notícia (plugável)
  render/       ← APRESENTAÇÃO: template HTML/CSS + export Playwright
  llm/          ← wrapper da Anthropic (structured outputs)
  pipeline.ts   ← orquestra core + render
niches/         ← config isolada por nicho
scripts/run.ts  ← npm run radar
output/         ← saída diária (gitignored)
```

A config por nicho é isolada e a lógica de radar/geração é separada da renderização —
de propósito, pra que **multi-tenant** e **dashboard** sejam adicionáveis depois sem reescrever.

## Nota sobre execução remota (Claude Code on the web)

O ambiente remoto pode ter **política de rede restrita** (allowlist). Nesse caso o fetch
dos feeds RSS é bloqueado e o radar não acha notícias — rode localmente, ou use um ambiente
com rede liberada. A API da Anthropic e o `npm install` funcionam normalmente. O
`npm run render:sample` (render puro) roda em qualquer lugar.

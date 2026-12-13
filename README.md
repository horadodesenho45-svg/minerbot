# Garimpo

Inteligência de mercado e criação de conteúdo com IA para afiliados do TikTok Shop Brasil. Protótipo privado (`robots: noindex`).

O app reúne um catálogo estático de produtos do TikTok Shop BR com métricas estimadas, um índice próprio de oportunidade (Garimpo Score) e o Estúdio IA, que monta roteiros e storyboards de vídeos 9:16 para os produtos.

> Contexto completo em [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md). Regras para quem desenvolve (pessoas ou agentes) em [`AGENTS.md`](AGENTS.md). Estado atual em [`docs/HANDOFF.md`](docs/HANDOFF.md).

## Requisitos

- Node.js 20 ou superior
- pnpm (versão fixada em `packageManager` no `package.json`)

## Executar localmente

```bash
pnpm install
cp .env.example .env.local   # preencha os valores; nunca faça commit deste arquivo
pnpm dev                     # http://localhost:3000
```

Sem chaves de IA o app funciona normalmente: o Estúdio usa o gerador local de roteiro como alternativa.

## Scripts

| Comando | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento Next.js |
| `pnpm build` | Build de produção |
| `pnpm start` | Serve o build de produção |
| `pnpm test` | Testes unitários (`node --test "lib/**/*.test.mjs"`) |
| `pnpm exec tsc --noEmit` | Verificação de tipos (o build ignora erros de tipo, ver `next.config.mjs`) |

## Variáveis de ambiente

Listadas em [`.env.example`](.env.example). Resumo:

- `AI_PROVIDER`: `groq` ou `gemini`. Vazio usa `gemini`.
- `GROQ_API_KEY`, `GROQ_MODEL`: credenciais e modelo da Groq.
- `GEMINI_API_KEY`, `GEMINI_MODEL`: credenciais e modelo do Gemini.
- `STUDIO_AI_ALLOW_PRODUCTION`: `true` libera as rotas de IA em produção. Por padrão ficam desligadas em produção.

## Estrutura

```
app/                Rotas (App Router) e rotas de API em app/api/studio
components/         Componentes de interface (ui/ = shadcn)
lib/ai/             Provedores de IA (Groq, Gemini) e erros
lib/data/           Leitura do catálogo JSON
lib/score/          Garimpo Score e oportunidades
lib/security/       Proteção e limites das rotas de IA
lib/studio/         Lógica do Estúdio IA (roteiro, validação, projetos)
data/               Catálogo estático
docs/               Contexto, roadmap, changelog e handoff
```

## Deploy

Hospedado na Vercel (projeto vinculado ao repositório). Cada push em branch gera um deploy de Preview protegido.

# Contexto do projeto

## Objetivo comercial

O Garimpo é uma ferramenta para afiliados do TikTok Shop Brasil. Ele ajuda a:

1. Encontrar produtos com potencial de venda (catálogo, rankings, radar e Garimpo Score).
2. Produzir conteúdo de vídeo para esses produtos (Estúdio IA: roteiro e storyboard 9:16).

Estado: protótipo privado. A página não é indexada (`robots: noindex`). As páginas "Planos e créditos", "Vídeos virais" e "Configurações" ainda são placeholders "em breve", o que indica a intenção de assinatura e créditos de IA, mas nada disso está implementado.

## Tecnologias

- Next.js 16 (App Router), React 19, TypeScript 5.7
- Tailwind CSS v4, componentes shadcn/ui (`@base-ui/react`), ícones `lucide-react`
- Recharts para gráficos
- `@vercel/analytics`
- pnpm
- Testes com o runner nativo do Node (`node --test`)
- Hospedagem na Vercel

Não há banco de dados nem autenticação de usuários no app.

## Arquitetura

### Dados

- `data/catalogo-garimpo-completo.json`: catálogo estático lido por `lib/data/sources/json-repository.ts` e exposto por `lib/data/catalog-service.ts`.
  - Fonte: TokConnect, mercado BR, moeda BRL. Coletado em 2026-12-09, dados até 2026-12-07.
  - 99 produtos, 100 posições de ranking, totais de 8 categorias (janela de 7 dias).
  - Enriquecido com snapshots do Apify de 2026-12-12 (imagens, dados do anúncio, disponibilidade). Das 99 consultas, 98 retornaram e 1 não foi encontrada; 86 disponíveis e 12 indisponíveis.
  - Notas da própria fonte: estimativas de terceiros, uso interno, verificar licença e direitos de imagem antes de redistribuir. Imagens vêm do CDN do TikTok (`*.ibyteimg.com`).
- `data/catalogo-tiktok-shop-br.json`: arquivo presente no repositório, sem referência no código atual.

### Persistência no navegador

- Favoritos (`hooks/use-favorites.ts`) e projetos do Estúdio (`lib/studio/project-store.ts`) ficam no `localStorage`. Não há sincronização entre dispositivos.

### Garimpo Score

- `lib/score/garimpo-score.ts` e `lib/score/opportunities.ts`: índice de oportunidade por produto e seções de oportunidades. Coberto por `lib/score/garimpo-score.test.mjs`.

### Estúdio IA

Fluxo do editor (`components/studio/editor/`): produto (do catálogo ou próprio), configurações do vídeo, roteiro, storyboard e geração.

- Roteiro local: `lib/studio/script-generator.ts` monta um roteiro a partir dos dados do anúncio, sem IA. Também gera as cenas do storyboard (`generateScenes`).
- Roteiro com IA: `lib/studio/ai-script.ts` monta o prompt e valida a resposta. `lib/studio/script-claims.ts` exige que cada afirmação sobre o produto tenha evidência literal nos dados do anúncio; caso contrário a resposta é rejeitada.
- Origem do roteiro: `lib/studio/script-source.ts` registra se o roteiro veio da IA (e de qual provedor) ou do gerador local. O painel de roteiro mostra essa origem.
- Storyboard: editável manualmente (até 12 cenas). Ainda não é gerado por IA.
- Geração de vídeo: `lib/studio/providers.ts` define a interface; Higgsfield está listado como planejado e nenhum provedor está conectado.

### Provedores de IA

- `lib/ai/provider.ts` escolhe o provedor pela variável `AI_PROVIDER` (`groq` ou `gemini`; vazio = `gemini`).
- `lib/ai/groq.ts`: API da Groq com saída JSON, nova tentativa em `json_validate_failed` e `reasoning_effort: low` para modelos `gpt-oss`.
- `lib/ai/gemini.ts`: API do Gemini.
- `lib/ai/errors.ts`: erros padronizados.

### Rotas de API

| Rota | Método | Função |
|---|---|---|
| `/api/studio/script` | POST | Gera roteiro com IA para um produto |
| `/api/studio/ai/status` | GET | Diagnóstico do provedor configurado (faz uma chamada curta) |

Proteção (`lib/security/studio-guard.ts`, `studio-limits.ts`):

- Desligadas em produção (`VERCEL_ENV=production`) a menos que `STUDIO_AI_ALLOW_PRODUCTION=true`.
- Exigem mesma origem (`Origin` igual ao host e `Sec-Fetch-Site`); caso contrário, 403.
- Corpo JSON com tamanho máximo.
- Limites em memória por instância:
  - Roteiro: 4 por minuto e 40 por dia por cliente; 200 por dia no total.
  - Status: 6 por minuto por cliente.
  - Orçamento diário de 400 mil tokens.
  - Excesso retorna 429 `RATE_LIMITED` com `retry-after`.
- Os Previews da Vercel são protegidos pela autenticação de deploy da Vercel.

## Páginas

| Rota | Conteúdo |
|---|---|
| `/` | Painel: KPIs, receita por categoria, rankings, destaques em alta, atalho do Estúdio |
| `/explorar` | Explorador de produtos com filtros, cards e tabela |
| `/mais-vendidos` | Produtos mais vendidos |
| `/radar` | Radar de oportunidades |
| `/produto/[id]` | Detalhe do produto: galeria, anúncio, canais, Garimpo Score |
| `/favoritos` | Favoritos salvos no navegador |
| `/estudio`, `/estudio/criar` | Estúdio IA |
| `/projetos` | Projetos do Estúdio salvos no navegador |
| `/videos-virais`, `/planos`, `/configuracoes` | Em breve (placeholder) |

## Integrações

| Integração | Uso | Estado |
|---|---|---|
| Groq | Geração de roteiro | Ativa no Preview; testada (ver HANDOFF) |
| Gemini | Geração de roteiro (padrão quando `AI_PROVIDER` está vazio) | Implementada; não validada no histórico atual |
| Vercel | Hospedagem, Previews e Analytics | Ativa |
| TokConnect / Apify | Origem dos dados do catálogo (coleta offline) | Sem conexão ao vivo |
| Higgsfield | Geração de vídeo | Planejada, não implementada |

# Handoff

Atualizado em 2026-12-13. Atualize ao final de cada implementação.

## Estado atual

- **Branch de trabalho:** `v0/groq-script-validation`, com o PR #1 aberto contra `main`.
- **`main`:** `2a1a1ad` (Groq selecionável por `AI_PROVIDER`).
- **Último commit funcional testado:** `56adae2`, validado no Preview protegido da Vercel com a Groq (modelo `openai/gpt-oss-120b`).
- Os commits seguintes nesta branch alteram apenas documentação e o `.gitignore` (exceção para `.env.example`).

## Testes realizados

Locais, no commit `56adae2`:

- `pnpm exec tsc --noEmit` sem erros.
- `pnpm test` com 39 testes aprovados (Garimpo Score, gerador local, roteiro com IA e validador).

No Preview da Vercel, no commit `56adae2`:

| Verificação | Resultado |
|---|---|
| `GET /api/studio/ai/status` | 200, provedor `groq`, cerca de 97 tokens por chamada |
| `POST /api/studio/script` | 200, roteiro aprovado pelo validador na 2ª tentativa, com 2.842 tokens no total |
| Origem do roteiro | `origin: "groq"` e `source: "groq"` |
| Afirmações | As 3 aparecem literalmente no anúncio; nenhuma característica inventada |
| Proteção | Requisições sem autenticação e de outra origem são bloqueadas |
| Limite de consumo | 6 chamadas por minuto ao status retornam 200; a 7ª retorna 429 `RATE_LIMITED` |

## Problemas conhecidos

- O selo do provedor no painel de roteiro ("Groq · variação 1") foi conferido pelo código e pelos testes, mas não visualmente no navegador.
- Os limites de uso e o orçamento de tokens ficam em memória por instância e zeram quando ela reinicia. Por isso as rotas de IA ficam desligadas em produção, a menos que `STUDIO_AI_ALLOW_PRODUCTION=true`.
- A geração com Gemini não tem teste real registrado.
- `next.config.mjs` usa `typescript.ignoreBuildErrors: true`. Rode `pnpm exec tsc --noEmit` separadamente.
- Projetos e favoritos ficam só no `localStorage` do navegador.
- O catálogo é estático (dados até 2026-12-07) e contém estimativas de terceiros. 1 dos 99 produtos não foi encontrado no enriquecimento.
- `data/catalogo-tiktok-shop-br.json` não é referenciado pelo código.
- Nas chamadas em lote com `vercel curl` dentro de substituição de comando (`$(...)`), o CLI retornou 302. Chamadas diretas retornaram 200. O problema é do método de teste, não do app.

## Próxima tarefa

Storyboard inteligente: gerar as cenas do storyboard com IA a partir do roteiro aprovado. Ele deve seguir o mesmo padrão de origem, validação e proteção do roteiro e manter o gerador local como alternativa. Ainda não foi iniciado.

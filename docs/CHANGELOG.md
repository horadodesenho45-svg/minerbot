# Changelog

Alterações relevantes, da mais recente para a mais antiga. Hashes referem-se ao repositório `horadodesenho45-svg/minerbot`.

## 2026-12-13 — branch `v0/groq-script-validation` (PR #1)

- **Documentação:** README, AGENTS.md, docs/PROJECT_CONTEXT.md, docs/ROADMAP.md, docs/CHANGELOG.md, docs/HANDOFF.md e `.env.example`. O `.gitignore` passa a permitir só o `.env.example`.
- `56adae2` — As afirmações declaradas pela IA passam a ser validadas com as mesmas regras do texto falado. A checagem de evidência literal no anúncio foi mantida.
- `baa1fe8` — Groq: nova tentativa quando a API retorna `json_validate_failed` e `reasoning_effort: low` para modelos `gpt-oss`.
- `f557c26` — Aceita evidência citada com o rótulo do prompt (por exemplo, "Nome: ..."). A rota de status ganhou mais margem de tokens para modelos de raciocínio.
- `decc8b8` — Registro do provedor de origem do roteiro, validação das afirmações da IA e proteção das rotas de IA (bloqueio em produção, mesma origem, limites de uso e orçamento de tokens).

## 2026-12-13 — `main`

- `2a1a1ad` — Provedor Groq selecionado por `AI_PROVIDER`; Gemini continua como padrão.
- `b787639` — Geração de roteiro com Gemini, diagnóstico e uso do gerador local como alternativa.

## 2026-12-12

- `8d0d65d` — Estúdio: remove emojis, textos de loja/frete e títulos de seção dos benefícios extraídos do anúncio.
- `46b96c3` — Editor do Estúdio IA e página Meus projetos.
- `1074de7` — Garimpo Score e seções de oportunidades.
- `3166663` — Catálogo enriquecido com imagens, dados do anúncio e disponibilidade.
- `d5e0d3d` — Commit inicial (v0).

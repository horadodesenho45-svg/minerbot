# AGENTS.md

Regras permanentes para qualquer pessoa ou agente de IA que trabalhe no Garimpo. Leia também `docs/HANDOFF.md` antes de começar: ele descreve o estado atual e a próxima tarefa.

## Antes de começar

1. Leia `docs/HANDOFF.md`, `docs/ROADMAP.md` e `docs/PROJECT_CONTEXT.md`.
2. Confira a branch e o último commit (`git status`, `git log --oneline -5`).
3. Trabalhe em uma branch própria (`v0/<tema>` ou `feat/<tema>`). Nunca faça push direto em `main` sem pedido explícito.

## Preservação do que já funciona

- Não altere funcionalidades, design ou dependências fora do escopo da tarefa pedida.
- Corrija apenas os erros encontrados na tarefa atual; registre os demais em "Problemas conhecidos" no `HANDOFF.md`.
- Não remova o gerador local de roteiro (`lib/studio/script-generator.ts`). Ele é a alternativa quando a IA não está configurada ou falha.
- Mantenha o validador de afirmações (`lib/studio/script-claims.ts`): todo roteiro de IA só é aceito se as afirmações sobre o produto tiverem evidência literal nos dados do anúncio.
- Mantenha a proteção das rotas de IA (`lib/security/`): bloqueio em produção por padrão, mesma origem obrigatória e limites de uso.
- Não marque uma funcionalidade como concluída sem teste que comprove o funcionamento.

## Segurança e credenciais

- Nunca faça commit de chaves de API, tokens ou arquivos `.env*` com valores. Apenas `.env.example`, sem valores secretos, é versionado.
- Chaves de IA são lidas só no servidor (`import 'server-only'`). Nunca as exponha com prefixo `NEXT_PUBLIC_`.
- Não use serviços pagos sem autorização explícita.

## Dados

- O catálogo em `data/` contém estimativas de terceiros, sem conexão ao vivo. Campos nulos devem aparecer como "Não disponível", nunca como valor inventado.
- Conteúdo gerado por IA não pode inventar características nem fazer promessas exageradas.

## Ao finalizar cada implementação

1. Rode os testes pertinentes: `pnpm test` e `pnpm exec tsc --noEmit`. Para mudanças de IA, teste também no Preview.
2. Atualize `docs/ROADMAP.md`, `docs/CHANGELOG.md` e `docs/HANDOFF.md` (branch, último commit funcional, testes feitos, problemas conhecidos, próxima tarefa).
3. Atualize `.env.example` se uma variável de ambiente for adicionada ou removida.
4. Faça commit e push para o GitHub e confirme o hash do commit enviado.

## Convenções

- Next.js App Router, TypeScript, Tailwind CSS v4, componentes shadcn em `components/ui`.
- Gerenciador de pacotes: pnpm.
- Textos da interface em português; nomes de arquivos e código em inglês.
- Testes em `lib/**/*.test.mjs` com `node --test`, sem acesso à rede.

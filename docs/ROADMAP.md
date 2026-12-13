# Roadmap

Só entra em "Concluído" o que foi testado. Atualize este arquivo ao final de cada implementação.

## Concluído

- Catálogo enriquecido com imagens, dados do anúncio e disponibilidade (`3166663`).
- Garimpo Score e seções de oportunidades (`1074de7`), com testes unitários.
- Estúdio IA: editor de projeto e página Meus projetos com armazenamento no navegador (`46b96c3`).
- Gerador local de roteiro com filtro de emojis, textos de loja/frete e títulos de seção (`8d0d65d`), com testes unitários.
- Geração de roteiro com Groq validada no Preview (`56adae2`, branch `v0/groq-script-validation`):
  - rota de status com HTTP 200;
  - roteiro aprovado pelo validador de afirmações;
  - origem registrada como `groq`;
  - rotas bloqueadas sem autenticação e para outra origem;
  - limite de consumo retornando 429.

## Em desenvolvimento

- Integração da branch `v0/groq-script-validation` em `main` (PR #1 aberto).
- Confirmação visual, no navegador, do selo do provedor no painel de roteiro. Até agora foi conferido pelo código e pelos testes.

## Pendente

- Storyboard inteligente: gerar cenas com IA a partir do roteiro. Hoje é manual ou derivado do gerador local.
- Validar a geração de roteiro com Gemini (implementada, sem teste registrado).
- Limites de uso persistentes. Os atuais ficam em memória por instância, e por isso as rotas de IA seguem desligadas em produção.
- Geração de vídeo (Higgsfield listado como planejado).
- Páginas "Vídeos virais", "Planos e créditos" e "Configurações" (hoje placeholders).
- Contas de usuário e armazenamento de projetos e favoritos no servidor.
- Atualização periódica dos dados do catálogo (hoje é um arquivo estático).

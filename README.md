# Rumo

Rumo é um aplicativo de finanças pessoais em português do Brasil. Ele permite registrar entradas e saídas, acompanhar o mês, definir orçamentos por categoria e seguir metas de economia.

O projeto foi escrito do zero, com arquitetura simples e foco em segurança: cada pessoa cria a própria conta e só acessa os próprios dados.

## Stack

- Next.js 16 (App Router) e React 19
- TypeScript, Tailwind CSS e Zod
- PostgreSQL em produção, com PGlite no desenvolvimento local
- Sessões em cookie `HttpOnly` e senhas com bcrypt
- Vitest para testes automatizados

## Segurança

- Cadastro, login e logout com hash bcrypt e cookie de sessão assinado (`HttpOnly`, `SameSite=Lax`, `Secure` em produção)
- Rate limiting nos endpoints de autenticação
- Toda leitura e escrita financeira exige sessão válida no servidor
- O `userId` vem exclusivamente da sessão verificada — nunca do corpo, da query ou da URL
- Consultas por id usam `{ id, userId }` para impedir acesso a dados de outra conta
- Validação no cliente e no servidor, com whitelist de campos nas atualizações
- Exportação CSV com BOM UTF-8 e neutralização de fórmulas (`=`, `+`, `-`, `@`)
- Visitantes sem sessão veem apenas a página inicial e o login

## Funcionalidades

- Painel com saldo líquido, totais de entradas e saídas, taxa de economia, gráfico mensal e recortes por categoria e forma de pagamento
- Lançamentos com busca, filtros, ordenação, paginação e totais do conjunto filtrado
- Categorias padrão em PT-BR, categorias personalizadas e limites mensais
- Metas de economia com acompanhamento de progresso
- Exportação CSV dos lançamentos filtrados
- Tema claro/escuro e interface responsiva

## Como rodar localmente

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). Sem `DATABASE_URL`, o app usa PGlite em `.pglite/`.

Outros comandos:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Licença

MIT. Veja [LICENSE](LICENSE).

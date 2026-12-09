# Deploy do banco AIVEL no Supabase

## Estado atual

O banco do projeto `aivel` (`uzikcfngaedmtplaqwyl`) já recebeu as 10 migrações. A verificação de `supabase migration list --remote` confirmou os IDs locais e remotos correspondentes; `supabase db push --dry-run --remote` retornou que o banco está atualizado e não há alterações pendentes.

As migrações versionadas usadas pela CLI ficam em `supabase/migrations/`. As migrações numeradas de `backend/migrations/` são mantidas para referência e execução manual legada.

## Aplicar migrações futuras

Execute os comandos a partir da raiz do repositório:

```bash
npx supabase login
npx supabase link --project-ref uzikcfngaedmtplaqwyl
npx supabase migration list --remote
npx supabase db push --dry-run --remote
npx supabase db push --remote
```

Revise a lista mostrada pelo `dry-run` antes do `db push`. Não use `db reset` em produção. A CLI registra as migrações aplicadas no histórico remoto e ignora as que já foram executadas.

## Conectar o backend ao banco

O deploy das tabelas e a conexão do backend são etapas separadas. O backend usa `DATABASE_URL`; configure-a no `backend/.env` durante desenvolvimento e no painel de variáveis secretas do host em produção. Nunca faça commit do `.env`.

Em **Supabase Dashboard → Connect**, copie a string **Session pooler** se a máquina ou o host não tiver conectividade IPv6. Use a string completa mostrada pelo painel, incluindo o host e usuário do pooler; não tente montar o host manualmente. O formato é semelhante a:

```text
postgresql://postgres.<PROJECT_REF>:<DATABASE_PASSWORD>@<POOLER_HOST>:5432/postgres?sslmode=require
```

Substitua os marcadores localmente. Codifique caracteres reservados da senha conforme a connection string exige. Não envie essa URL em mensagens nem a coloque no app mobile.

Após atualizar `DATABASE_URL`, reinicie o backend e verifique uma consulta PostgreSQL. O endpoint `/health` do backend verifica apenas se o processo HTTP responde; sozinho, ele não confirma a conexão com o banco.

## Credenciais e ambiente

- A senha da connection string é a senha do banco criada no Supabase, não a senha do PostgreSQL local.
- Em produção, armazene `DATABASE_URL` como variável secreta do serviço do backend.
- Troque `JWT_SECRET` antes de produção. Uma troca invalida tokens já emitidos.
- Não use chaves `service_role` no aplicativo mobile; o backend conecta ao PostgreSQL com a credencial privada do banco.

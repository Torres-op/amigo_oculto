# Amigo Secreto da Família

Site simples para organizar o amigo secreto da família. O admin cria o grupo, o sorteio acontece na hora e cada participante entra pelo link público, confirma o próprio nome por e-mail e descobre quem tirou.

## Stack

- Next.js (App Router, TypeScript, pasta `src/`)
- Tailwind CSS
- MongoDB Atlas com Mongoose
- Resend para envio de e-mails
- jose para sessão com JWT em cookie httpOnly
- Zod para validação
- open-graph-scraper para prévia de links
- Vitest para testes
- Hospedagem na Vercel

## Requisitos

- Node.js 20.9 ou superior (recomendado 24)
- npm
- Um cluster no MongoDB Atlas (o plano gratuito M0 é suficiente)
- Opcional em desenvolvimento: conta no Resend

## Setup local

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie o arquivo de exemplo de variáveis de ambiente:

   ```bash
   cp .env.example .env.local
   ```

3. Preencha o `.env.local`:

   | Variável              | Descrição                                                                                      |
   | --------------------- | ---------------------------------------------------------------------------------------------- |
   | `MONGODB_URI`         | String de conexão do MongoDB Atlas, incluindo o nome do banco (ex.: `.../amigo-secreto?...`)    |
   | `JWT_SECRET`          | Segredo para assinar as sessões. Use pelo menos 32 caracteres aleatórios                        |
   | `RESEND_API_KEY`      | Chave da API do Resend. Se ficar vazia em desenvolvimento, os e-mails aparecem no terminal       |
   | `EMAIL_FROM`          | Remetente dos e-mails, com domínio verificado no Resend                                         |
   | `NEXT_PUBLIC_APP_URL` | URL base do site, usada para montar os links compartilhados                                     |

   Para gerar um `JWT_SECRET`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

4. Rode o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

   O site fica disponível em [http://localhost:3000](http://localhost:3000).

### Configurando o MongoDB Atlas

1. Crie um cluster em [cloud.mongodb.com](https://cloud.mongodb.com).
2. Em **Database Access**, crie um usuário com permissão de leitura e escrita.
3. Em **Network Access**, libere o seu IP para desenvolvimento.
4. Em **Connect > Drivers**, copie a string de conexão e coloque em `MONGODB_URI`, adicionando o nome do banco antes do `?`.

As coleções e índices são criados automaticamente pelo Mongoose na primeira execução.

## Docker

O `docker-compose.yml` sobe dois serviços:

| Serviço | Descrição                                                          | Porta             |
| ------- | ------------------------------------------------------------------ | ----------------- |
| `app`   | Build de produção do site (saída `standalone` do Next.js)          | `3000`            |
| `mongo` | MongoDB 8 com volume persistente `mongo-data`                      | `127.0.0.1:27017` |

### Subindo tudo com Docker

```bash
docker compose up -d --build
```

O site fica disponível em [http://localhost:3000](http://localhost:3000). Sem `RESEND_API_KEY`, os e-mails (incluindo os códigos de acesso) aparecem nos logs:

```bash
docker compose logs -f app
```

As variáveis `JWT_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM` e `NEXT_PUBLIC_APP_URL` podem ser definidas em um arquivo `.env` na raiz, que o Docker Compose lê automaticamente. Sem ele, valores padrão de desenvolvimento são usados. O `MONGODB_URI` do container já aponta para o serviço `mongo`.

Para parar:

```bash
docker compose down
```

Para parar e apagar os dados do banco:

```bash
docker compose down -v
```

### Usando só o MongoDB do Docker no desenvolvimento

```bash
docker compose up -d mongo
```

E no `.env.local`:

```
MONGODB_URI=mongodb://127.0.0.1:27017/amigo-secreto
```

## Testes

```bash
npm test
```

Os testes de integração com o MongoDB são pulados por padrão. Para rodá-los, suba o banco e informe `MONGODB_TEST_URI`. Cada arquivo de teste usa um banco derivado desse nome (ex.: `amigo-secreto-test-entry`) e esvazia as coleções no início e no fim, então use um nome exclusivo para testes.

```bash
docker compose up -d mongo
```

Bash:

```bash
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/amigo-secreto-test npm test
```

PowerShell:

```powershell
$env:MONGODB_TEST_URI="mongodb://127.0.0.1:27017/amigo-secreto-test"; npm test
```

## Scripts

| Comando              | Descrição                               |
| -------------------- | --------------------------------------- |
| `npm run dev`        | Servidor de desenvolvimento             |
| `npm run build`      | Build de produção                       |
| `npm start`          | Executa o build de produção             |
| `npm run lint`       | Verifica o código com ESLint            |
| `npm test`           | Executa os testes uma vez               |
| `npm run test:watch` | Executa os testes em modo de observação |

## Deploy na Vercel

1. Envie o repositório para o GitHub.
2. Em [vercel.com/new](https://vercel.com/new), importe o repositório. O framework Next.js é detectado automaticamente.
3. Em **Settings > Environment Variables**, cadastre as mesmas variáveis do `.env.example`:
   - `MONGODB_URI`
   - `JWT_SECRET` (gere um valor novo, diferente do usado localmente)
   - `RESEND_API_KEY`
   - `EMAIL_FROM`
   - `NEXT_PUBLIC_APP_URL` com o domínio final (ex.: `https://amigo-secreto.vercel.app`)
4. No MongoDB Atlas, em **Network Access**, libere o acesso a partir de `0.0.0.0/0`, pois a Vercel não usa IPs fixos no plano gratuito.
5. No Resend, verifique o domínio usado em `EMAIL_FROM`.
6. Faça o deploy. A cada push na branch principal, a Vercel publica uma nova versão.

## Estrutura

```
src/
  app/          rotas e páginas
  components/   componentes de interface
  lib/          conexão com o banco, sessão, sorteio, e-mail e validações
  models/       models do Mongoose
tests/          testes unitários
  integration/  testes com MongoDB real
```

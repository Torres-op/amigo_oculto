# Amigo Secreto Los Torres Lustosa

Site simples para organizar o amigo secreto da família. O admin cria o grupo, o sorteio acontece na hora e cada participante entra pelo link público, confirma o próprio nome por e-mail e descobre quem tirou.

## Stack

- Next.js (App Router, TypeScript, pasta `src/`)
- Tailwind CSS
- MongoDB Atlas com Mongoose
- Nodemailer com Gmail para envio de e-mails (Resend como alternativa)
- jose para sessão com JWT em cookie httpOnly
- Zod para validação
- open-graph-scraper para prévia de links
- Vitest para testes
- Hospedagem na Vercel

## Requisitos

- Node.js 20.9 ou superior (recomendado 24)
- npm
- Um cluster no MongoDB Atlas (o plano gratuito M0 é suficiente)
- Para enviar e-mails de verdade: uma conta do Gmail com verificação em duas etapas e uma senha de app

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
   | `GMAIL_USER`          | Conta do Gmail que envia os e-mails (ex.: `amigosecreto.familia@gmail.com`)                     |
   | `GMAIL_APP_PASSWORD`  | Senha de app de 16 letras gerada na conta Google (não é a senha normal da conta)                |
   | `RESEND_API_KEY`      | Opcional. Usada só se o Gmail não estiver configurado; exige domínio verificado no Resend       |
   | `EMAIL_LOG_FALLBACK`  | Opcional. Com `true`, permite mostrar os e-mails no log em produção quando nenhum serviço de envio está configurado. Usado só no Docker local |
   | `EMAIL_FROM`          | Remetente. Com o Gmail, só o nome é usado (ex.: `Amigo Secreto <...>` vira "Amigo Secreto"); o endereço é sempre o do `GMAIL_USER` |
   | `NEXT_PUBLIC_APP_URL` | URL base do site, usada para montar os links compartilhados                                     |

   Sem `GMAIL_USER` e `GMAIL_APP_PASSWORD` (nem `RESEND_API_KEY`), os e-mails aparecem no terminal em desenvolvimento.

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

O site fica disponível em [http://localhost:3000](http://localhost:3000). Sem um serviço de envio configurado, os e-mails (incluindo os códigos de acesso) aparecem nos logs, porque o compose define `EMAIL_LOG_FALLBACK=true`:

```bash
docker compose logs -f app
```

As variáveis `JWT_SECRET`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `RESEND_API_KEY`, `EMAIL_FROM` e `NEXT_PUBLIC_APP_URL` podem ser definidas em um arquivo `.env` na raiz, que o Docker Compose lê automaticamente. Sem ele, valores padrão de desenvolvimento são usados. O `MONGODB_URI` do container já aponta para o serviço `mongo`.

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

## Segurança

- O sorteio só aparece para o próprio participante, na "Minha área". O painel do admin, as respostas das actions e a API nunca devolvem os pares sorteados
- As páginas públicas mostram apenas os nomes. E-mails aparecem mascarados no painel do admin (`ma***@gmail.com`)
- O token do admin é gerado com 32 bytes aleatórios e guardado só como hash SHA-256. A página do admin não é indexada e não envia o endereço como referência para outros sites
- Os códigos de acesso são guardados como HMAC, expiram em 10 minutos, aceitam 5 tentativas e podem ser reenviados 1 vez por minuto
- No fluxo "Já escolhi meu nome", a resposta é sempre a mesma, para não revelar quem está cadastrado
- A sessão usa JWT em cookie `httpOnly`, `secure` em produção e `SameSite=Lax`, com validade de 60 dias. Liberar um participante invalida a sessão na hora
- A prévia de links exige sessão do grupo, aceita só `http` e `https` nas portas padrão e bloqueia endereços privados, inclusive depois de redirects e na resolução de DNS
- Os headers de segurança (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` e `Strict-Transport-Security`) são enviados em todas as páginas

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

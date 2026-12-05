# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Organizador:** um membro da família que cria o grupo, informa os nomes, a data, o valor sugerido e os pares que não podem se tirar (por exemplo, casais). Recebe o link público e um link secreto de admin.
- **Participantes:** parentes, em geral mais jovens e acostumados com apps. Eles recebem o link no grupo da família do WhatsApp e abrem quase sempre pelo celular. A tarefa deles é escolher o próprio nome, confirmar pelo e-mail, ver quem tiraram e montar a própria lista de desejos.

## Product Purpose

Organizar o amigo secreto de Natal da família sem cadastro, sem senha e sem esperar que todos entrem. O sorteio acontece no momento em que o grupo é criado. O produto dá certo quando cada pessoa abre o link, descobre quem tirou em poucos passos e encontra uma lista de desejos que ajuda a escolher o presente.

## Positioning

- **Sorteio na hora:** o grupo é sorteado no instante em que é criado, e ninguém depende dos outros para ver o resultado.
- **Sigilo de verdade:** nem o organizador vê os pares. O link de admin mostra só o status de cada pessoa e os e-mails mascarados.
- **Entrada sem cadastro:** a pessoa escolhe o nome numa lista e confirma com um código de 6 dígitos enviado por e-mail.

## Operating Context

- **Distribuição:** o link público circula no grupo de WhatsApp da família, e a prévia do link (imagem Open Graph) aparece na conversa.
- **Uso:** principalmente no celular, em momentos curtos, como logo depois de receber o link ou ao voltar outro dia pelo botão "Já escolhi meu nome".
- **Rotina:** a família costuma sortear semanas antes do Natal e consulta a lista de desejos perto da compra do presente.

## Capabilities and Constraints

**O que o produto já faz:**
- Cria o grupo com sorteio imediato e exclusões de pares.
- Gera um link público `/g/[slug]` e um link secreto de admin `/admin/[token]`.
- Faz a escolha de nome com confirmação forte e reserva temporária, depois o código por e-mail (Resend), a sessão em cookie e a "Minha área".
- Mantém a lista de desejos com até 5 itens, por link (com prévia de foto, título e preço) ou por texto livre.
- No admin: edita os dados do grupo, adiciona e remove participantes, libera nomes e refaz o sorteio.

**Restrições:**
- A interface é em português do Brasil, e o código em inglês.
- A stack é fixa: Next.js (App Router), Tailwind, MongoDB com Mongoose, Resend, jose, Zod, open-graph-scraper e Vercel.
- Não entra biblioteca de UI pronta nem dependência nova sem aprovação.
- Nenhuma rota ou tela pode expor quem tirou quem (`receiverId`) nem e-mails completos.
- O código não leva comentários.

**Nome:** "Amigo Secreto Los Torres Lustosa", o amigo secreto da família Torres Lustosa.

## Brand Commitments

- O tema de Natal é um compromisso e se mantém, na linha de Natal retrô de família.
- O selo oval com azevinho (`public/selo-los-torres-lustosa.png`) é a marca da família e aparece na home.
- O bordão "ACABA NÃO MUNDÃO!!!" faz parte da identidade e acompanha o selo.
- O tom é caloroso, direto e familiar, com frases curtas e tratamento por "você".

## Evidence on Hand

- **Selo da família:** `public/selo-los-torres-lustosa.png`, PNG com transparência.
- **Referência visual da home:** `design-refs/design-natal.jpg`.
- **Ícone:** `src/app/icon.svg`, um presente.
- **Imagem de compartilhamento:** `src/app/opengraph-image.tsx`.
- **O que não existe:** depoimentos, fotos reais ou números de uso. Nada disso deve ser inventado.

## Product Principles

1. **Sigilo acima de conveniência:** qualquer recurso novo precisa preservar que ninguém, nem o organizador, descubra os pares.
2. **Zero espera e zero cadastro:** cada pessoa resolve a sua parte sozinha, no próprio ritmo.
3. **Celular primeiro:** cada fluxo precisa funcionar bem com uma mão, a partir de um link do WhatsApp.
4. **Poucos passos até a revelação:** o momento de descobrir quem tirou é o centro da experiência e não deve ser atrasado por telas extras.

## Accessibility & Inclusion

O texto mantém o contraste WCAG AA, que já foi aplicado no projeto, e as animações respeitam a preferência por movimento reduzido.

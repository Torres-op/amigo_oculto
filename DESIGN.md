---
name: Amigo Secreto Los Torres Lustosa
description: Amigo secreto de Natal da família, com cara de lata de biscoito natalina dos anos 60.
colors:
  berry: "#a51e2a"
  berry-deep: "#7b1419"
  berry-shadow: "#5e0f14"
  holly: "#1e5b3e"
  holly-deep: "#14422b"
  parchment: "#faf3ea"
  snow: "#fbf3e4"
  tinsel: "#c9a04a"
  tinsel-ink: "#7a5d22"
  biscuit: "#f3e3c7"
  ink: "#1f1a17"
typography:
  shout:
    fontFamily: "Grandstander, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 7vw, 3.25rem)"
    fontWeight: 900
    lineHeight: 1
  headline:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(1.75rem, 5vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  md: "12px"
  lg: "16px"
  card: "28px"
  full: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.berry}"
    textColor: "{colors.snow}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "14px 32px"
    height: "52px"
  button-primary-pressed:
    backgroundColor: "{colors.berry-deep}"
  chip:
    backgroundColor: "{colors.parchment}"
    textColor: "{colors.holly-deep}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
    padding: "6px 14px"
  home-card:
    backgroundColor: "{colors.parchment}"
    textColor: "{colors.holly-deep}"
    rounded: "{rounded.card}"
    padding: "32px 20px"
  step-card:
    backgroundColor: "{colors.biscuit}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  step-number:
    backgroundColor: "{colors.berry}"
    textColor: "{colors.snow}"
    typography: "{typography.headline}"
    rounded: "{rounded.full}"
    size: "44px"
---

# Design System: Amigo Secreto Los Torres Lustosa

## Overview

**Creative North Star: "A Lata de Biscoito da Vó"**

O site é a lata de biscoito amanteigado que aparece todo Natal na casa da avó: tampa xadrez vermelha e verde, selo oval com azevinho, letras gordas com sombra deslocada e um cartão creme por dentro. É Natal retrô de família, impresso e um pouco gasto, nunca digital e brilhante.

A tela tem duas camadas bem separadas. Por fora fica a **toalha xadrez**, barulhenta e festiva, com grão de impressão, estrelinhas douradas e flocos. Por dentro fica o **cartão de pergaminho**, calmo e legível, onde está todo o conteúdo. A festa fica na moldura e a clareza no miolo. O selo da família morde a borda de cima do cartão e liga as duas camadas.

O volume vem de recursos de impressão, não de efeitos de tela: contorno grosso, sombra chapada deslocada, borda inferior mais escura que faz o botão parecer uma peça física. Nada de brilho, desfoque, vidro ou gradiente decorativo.

**Key Characteristics:**
- Fundo xadrez vermelho e verde em CSS, com grão sutil e ornamentos dourados espalhados sem padrão.
- Um cartão de pergaminho central com cantos generosos, que concentra todo o conteúdo.
- Selo oval da família sobreposto à borda superior do cartão.
- Letreiro "ACABA NÃO MUNDÃO!!!" em itálico gordo, creme com contorno vinho e sombra chapada.
- Botões e cartões com "prateleira": borda inferior sólida e mais escura no lugar de sombra difusa.

## Colors

Quatro famílias, como numa lata impressa em poucas cores: vermelho, verde, creme e dourado.

### Primary
- **Vermelho Biscoito** (berry): o vermelho da tampa. Quadrados vermelhos do xadrez, botão principal, círculos numerados e borda do passo do meio.
- **Vermelho Queimado** (berry-deep): o hover do botão principal e o contorno do letreiro.
- **Sombra de Tinta** (berry-shadow): a prateleira do botão principal (em todos os estados), a sombra chapada do letreiro e a sombra do selo.

### Secondary
- **Verde Azevinho** (holly): contorno dos chips, borda dos cartões de passo, título "Como funciona" e links.
- **Verde Pinheiro Fundo** (holly-deep): quadrados verdes do xadrez, texto de apoio dentro do cartão e prateleira dos cartões de passo.

### Tertiary
- **Ouro de Fita** (tinsel): só ornamento. Estrelinhas e brilhos do fundo, nunca texto.
- **Ouro Envelhecido** (tinsel-ink): a versão legível do dourado, para qualquer texto dourado sobre o creme.

### Neutral
- **Pergaminho** (parchment): o cartão principal, os chips e os cartões de passo.
- **Neve** (snow): preenchimento do letreiro, texto sobre vermelho, cor dos flocos e fundo dos campos de formulário.
- **Biscoito** (biscuit): fundo das etiquetas de passo, um creme mais quente que separa a etiqueta do cartão.
- **Tinta Preta** (ink): títulos dos passos e textos que precisam do máximo de contraste.

### Named Rules
**The Tablecloth Stays Outside Rule.** O xadrez é só moldura. Nenhum texto fica direto sobre o xadrez; tudo que precisa ser lido está no pergaminho ou no selo.

**The Readable Gold Rule.** O Ouro de Fita tem 2,2:1 sobre o pergaminho e nunca é texto. Texto dourado usa o Ouro Envelhecido (5,6:1).

**The Two-Ink Text Rule.** Sobre o pergaminho, o texto é Verde Pinheiro Fundo (10,3:1), Tinta Preta (15,7:1) ou Vermelho Biscoito (6,8:1). Nenhum texto usa opacidade reduzida.

## Typography

**Shout Font:** Grandstander Black Italic (com system-ui)
**Display Font:** Fraunces (com Georgia e serif)
**Body Font:** Geist (com system-ui e sans-serif)

**Character:** O letreiro em Grandstander é a voz da família gritando da cozinha: gordo, inclinado e brincalhão. Fraunces dá o tom de cartão de Natal aos títulos de seção. Geist segura todo o resto, neutra e legível no celular.

### Hierarchy
- **Shout** (900 itálico, 1,75rem a 3,25rem, altura 1): só o letreiro "ACABA NÃO MUNDÃO!!!", sempre em SVG, com contorno e sombra.
- **Headline** (600, 1,75rem a 2,25rem, 1,15): títulos de seção dentro do cartão, como "Como funciona", e os números dos passos.
- **Title** (600, 1,0625rem): título de cada passo e texto do botão.
- **Body** (400, 1,0625rem, 1,6): texto de apoio do cartão, com no máximo 34rem de largura de linha.
- **Small** (400, 0,9375rem, 1,5): descrição dos passos e texto dos chips.

### Named Rules
**The Heading Color Rule.** Todo `h1` é Verde Azevinho, centralizado nas telas do participante e alinhado à esquerda nas telas de tarefa do organizador (`/criar`, admin). O Vermelho Biscoito em títulos fica reservado aos momentos de peso: "Você é Fulano?", o nome revelado, "Tudo pronto!" e avisos de perigo.

**The One Shout Rule.** Há no máximo um letreiro Grandstander por tela. Ele é exclamação, não sistema.

**The Outline Needs Paint Order Rule.** Todo texto com contorno usa `paint-order: stroke fill`, para o contorno crescer para fora e não comer a letra.

## Layout

O layout é pensado primeiro para o celular. O cartão é uma coluna centralizada, com 12 px de respiro lateral no celular (quase a largura toda), até 64rem no desktop. O selo fica centralizado e o cartão sobe por trás dele cerca de 27% da altura do selo, de modo que o letreiro cruza a borda do cartão. O selo ocupa 92% da largura disponível no celular e no máximo 38rem no desktop, sem nunca ser cortado.

Dentro do cartão: 40 px de respiro entre o letreiro e o texto, 24 px entre blocos, 12 px entre os chips (que quebram linha e ficam centralizados) e 48 px antes de "Como funciona". Os passos ficam empilhados no celular e tablet e passam a três colunas a partir de 1024 px, com o número acima do título. Títulos usam `text-wrap: balance` e parágrafos `text-wrap: pretty`, para nenhuma palavra ficar sozinha na última linha.

O xadrez tem quadrados de 56 px no celular e 72 px a partir de 768 px. Os ornamentos ficam em posições fixas escolhidas à mão, nunca numa grade regular.

## Elevation & Depth

A profundidade é de impressão: sólida, chapada e deslocada para baixo. Não há sombras difusas.

### Shadow Vocabulary
- **Prateleira** (`box-shadow: 0 5px 0 0 var(--berry-shadow)` no botão e `0 4px 0 0 var(--holly-deep)` nas etiquetas de passo): faz o elemento parecer uma peça física apoiada. A prateleira do botão continua visível no hover.
- **Pressionado** (`box-shadow: 0 1px 0 0 var(--berry-shadow)` e `translateY(4px)`): o botão afunda até a prateleira ao clicar.
- **Cartão** (`box-shadow: 0 10px 0 0 rgb(20 66 43 / 0.45)`): uma sombra chapada verde translúcida que descola o pergaminho do xadrez. O selo usa um `drop-shadow` curto em Sombra de Tinta (`0 4px 0 rgb(94 15 20 / 0.3)`), que acompanha o contorno do PNG sem manchar o creme.

### Named Rules
**The Clickable Shelf Rule.** A prateleira (borda inferior sólida) é exclusiva do que é clicável: botões, etiquetas de nome e o cartão de revelação. Painéis e cartões de conteúdo (`tin-panel`, `tin-panel-alert`, `tin-list`) têm só a borda de 2 px, sem prateleira.

**The No Blur Rule.** Toda sombra tem desfoque zero. Se ela precisa de blur para parecer boa, o elemento está errado.

## Shapes

As curvas são de lata estampada: cantos bem arredondados no cartão principal (28 px), médios nos cartões de passo (16 px) e no botão (12 px), e pílula completa nos chips. As bordas são sólidas, com 2 px nos chips e nos cartões de passo, sempre em cor cheia, nunca translúcida. Os círculos numerados são círculos perfeitos de 40 px.

## Components

### Buttons
- **Shape:** 12 px de canto, 52 px de altura, 32 px de respiro lateral.
- **Primary:** fundo Vermelho Biscoito, texto Neve em 600, com prateleira de 5 px em Sombra de Tinta.
- **Hover / Focus:** no hover, o fundo escurece para o Vermelho Queimado e a prateleira em Sombra de Tinta continua visível. O foco por teclado ganha um anel de 3 px em Verde Pinheiro Fundo, afastado 4 px.
- **Active:** o botão desce 4 px e a prateleira some quase toda, como uma tecla apertada.

### Chips
- **Style:** pílula de pergaminho com contorno de 2 px em Verde Azevinho, texto Verde Pinheiro Fundo e uma estrelinha de quatro pontas em SVG à esquerda. A altura é bem menor que a do botão, para não parecerem clicáveis.
- **State:** são estáticos e informativos, sem hover. O primeiro é sempre "Nem o organizador vê os pares".

### Cards / Containers
- **Corner Style:** 28 px no cartão principal e 16 px nos passos.
- **Background:** Pergaminho no cartão principal e Biscoito nas etiquetas de passo.
- **Shadow Strategy:** sombra chapada verde no cartão principal e prateleira nos passos.
- **Border:** os passos têm 2 px em Verde Azevinho, todos iguais; o ritmo vem da inclinação.
- **Internal Padding:** 32 px no topo e 20 px nas laterais do cartão principal no celular, 48 px no desktop. 16 px nos passos.

### Etiqueta de Passo
Cada passo é uma etiqueta de lata: fundo Biscoito, borda de 2 px em Verde Azevinho, prateleira verde e uma leve inclinação alternada (-0,6°, 0,5°, -0,4°). O número é um carimbo: círculo Vermelho Biscoito de 44 px com um anel tracejado em Neve por dentro, numeral em Fraunces e uma pequena contrarrotação.

### Telas de Tarefa (`/criar`)
Usam a Toalha Xadrez como moldura, sem neve, e um único cartão de pergaminho (`tin-card`) com até 40rem. Seções separadas por linhas de 2 px em Biscoito, títulos em Fraunces Verde Azevinho, campos com borda de 2 px em Verde Azevinho e fundo Neve, erro com borda Vermelho Biscoito mais ícone e texto. As utilidades `tin-*` do `globals.css` são o vocabulário de todas as telas fora da home, e o `PageShell` já entrega a moldura e o cartão: o conteúdo nunca ganha um segundo cartão por dentro, só seções, divisórias em Biscoito ou um `tin-panel` quando um bloco precisa de moldura própria. O painel do admin usa a largura maior (48rem).

### Escolha de Nome
Na página do grupo, cada nome disponível é uma etiqueta da lata: fundo Biscoito, borda de 2 px em Verde Azevinho, prateleira verde, texto Verde Pinheiro Fundo, 56 px de altura e leve inclinação alternada. Duas colunas no celular e três no desktop quando há mais de 6 nomes; acima de 12 nomes aparece o campo "Procurar meu nome". Nomes já escolhidos aparecem como etiquetas apagadas, sem inclinação e sem prateleira, com "já entrou" (ou "confirmando"), levando a "Entrar de novo"; nunca revelam pares. Quem já tem sessão vai direto para a Minha área. A confirmação e o código mostram uma linha de passo ("Passo 2 de 3", "Passo 3 de 3").

### Campo de Link
Links que a pessoa precisa copiar (link da família, link do organizador) aparecem num campo somente leitura com o estilo `tin-field-input`, que seleciona tudo ao receber foco e corta o excesso com reticências.

### Cartão de Desejo
Um único estilo para a lista de quem a pessoa tirou e para a própria lista. Desejos por texto não têm miniatura; desejos por link sem imagem têm um quadro de 48 px com ícone de link; com imagem, a miniatura tem 80 px. Na própria lista, só entram as ações Editar e Remover. O formulário "Adicionar desejo" fica recolhido atrás de um botão secundário, aberto por padrão quando a lista está vazia, e o tipo "Por texto" vem primeiro.

### Estado Vazio
Todo estado vazio usa a mesma caixa (`tin-empty`): borda tracejada de 2 px em Ouro Envelhecido sobre Neve, texto Verde Pinheiro Fundo centralizado, com uma frase que diz o próximo passo. O tracejado verde fica reservado ao chip "Aguardando" e ao anel do cartão de revelação.

### Links de Texto
Links soltos (fora de uma frase), como "Voltar ao início", "Já escolhi meu nome" e "Usar outro e-mail", usam `tin-link-block`, com 44 px de área de toque. Botões discretos (`tin-btn-quiet`) têm sublinhado sempre visível, para não parecerem texto comum no celular.

### Passos do Participante
Uma linha de três pontos com "Passo 1 de 3", "Passo 2 de 3" e "Passo 3 de 3" fica logo abaixo do título na escolha de nome, na confirmação e no código. Quem já tem sessão vai direto para a Minha área; quem tem uma confirmação pendente vê a página do grupo abrir com "Continue de onde parou" (com "Passo 3 de 3", "Você estava confirmando Fulano", "Digitar o código" e "Não sou Fulano"), e a lista desce para "Não é Fulano? Escolha seu nome". Na lista, nomes com reserva ativa aparecem com borda tracejada fina, ícone de relógio e "confirmando", sem clique.

### Painel do Organizador
Depois de criar o grupo, a organizadora vai para o próprio painel com o aviso "Tudo pronto!" no topo, em três passos numerados ("1. Guarde seu link de organizador", "2. Chame a família", "3. Escolha o seu nome"), e o endereço da página é o link de organizador. Se ela informar um e-mail no `/criar` (opcional e não guardado), o link também chega por e-mail. Só o convite da família fica em verde cheio; "Mandar para mim" é contornado em Vermelho Biscoito. No painel, os pares proibidos podem ser acrescentados (sem revelar se o sorteio mudou) e nomes de quem ainda não entrou podem ser corrigidos. Antes de "Criar e sortear", uma linha resume participantes, pares e valor. Os participantes aparecem com três estados, sempre com ícone e texto: "Entrou", "Aguardando" e "Confirmando" (com a ação "Liberar reserva"). Confirmações em linha recebem o foco ao abrir e devolvem o foco ao botão de origem.

### Cartão de Revelação
O momento central do produto, na Minha área. É um botão que gira 180° no eixo Y. A frente é uma tampa de lata em Vermelho Biscoito, com um anel tracejado em Neve, um carimbo com presente e "Toque para revelar seu amigo secreto" em Fraunces. O verso é Biscoito com anel tracejado em Verde Azevinho, "Você tirou" e o nome em Fraunces Vermelho Biscoito entre duas estrelinhas, grande (até 4,5rem) e limitado pela palavra mais longa para nunca quebrar no meio. Com movimento reduzido, a troca é instantânea.

### Status de Participante
No admin, cada pessoa tem um chip de status que nunca depende só da cor: "Entrou" é uma pílula cheia em Verde Azevinho com ícone de check, e "Aguardando" é um contorno tracejado em Verde Azevinho com ícone de relógio. Ações de linha são botões discretos, com "Remover" em Vermelho Biscoito.

### Selo da Família
Aparece no topo de todas as telas: grande na home, com o letreiro "ACABA NÃO MUNDÃO!!!" sobre a faixa inferior, e menor (até 20rem) nas demais, mordendo a borda de cima do cartão. O selo é estático: fica centralizado no topo e rola junto com a página, sem nenhuma interação. Só na home o letreiro balança como uma placa pendurada (±1,2°, zoom ±1%, ciclo de 7 s) por três ciclos e assenta em repouso; a neve diminui a partir de 17 s e some sem recomeçar. Com movimento reduzido, o letreiro fica parado e a neve não aparece. As páginas não têm rodapé.

### Valor Sugerido
O campo aceita só números e aplica a máscara de reais enquanto a pessoa digita (os dígitos entram pelos centavos: "15000" vira "R$ 150,00"), com teclado numérico no celular. O código de acesso também aceita só números, no máximo 6, com teclado numérico e preenchimento automático do código recebido.

### Toalha Xadrez
Fundo em `repeating-conic-gradient` com Vermelho Biscoito e Verde Pinheiro Fundo, coberto por um grão de ruído em SVG (`feTurbulence`) a 45% em modo overlay e por estrelinhas de quatro pontas em Ouro de Fita e flocos em Neve, todos em SVG inline e posições irregulares.

## Do's and Don'ts

### Do:
- **Do** manter todo texto legível dentro do pergaminho ou do selo, e o xadrez só como moldura.
- **Do** usar a prateleira (borda inferior sólida e mais escura) para dar corpo a botões e cartões clicáveis ou destacados.
- **Do** usar `paint-order: stroke fill` em todo texto com contorno.
- **Do** desligar a gangorra do letreiro e a neve quando a pessoa prefere movimento reduzido.
- **Do** garantir um anel de foco de 3 px em Verde Pinheiro Fundo, afastado 4 px, em todo elemento interativo.

### Don't:
- **Don't** usar sombras com desfoque, brilho, vidro fosco ou gradientes decorativos.
- **Don't** escrever texto em Ouro de Fita nem em qualquer cor com opacidade reduzida.
- **Don't** usar mais de um letreiro Grandstander por tela.
- **Don't** colocar texto direto sobre o xadrez.
- **Don't** escrever cores soltas no JSX. Toda cor vem dos tokens do tema.

# projetos# Conversor de preços ao passar o mouse

Página em HTML, CSS e JavaScript puro (sem bibliotecas) que mostra a conversão de um preço para outras moedas quando o usuário passa o mouse, foca com o teclado ou toca nele.

## Como rodar

Abra o `index.html` no navegador. Não há instalação nem build.

## Estrutura

- `index.html`: conteúdo da página (lista de materiais e texto corrido com preços).
- `style.css`: layout responsivo, estilo dos preços e da etiqueta.
- `script.js`: toda a lógica.

## Como funciona

1. **Detecção de preços**: uma expressão regular encontra valores como `R$ 1.299,90`, `US$ 95`, `€ 89,90` e `£ 74,50` e os envolve em `<span class="preco">`, usando `TreeWalker` para percorrer só os nós de texto.
2. **Cotações**: busca na AwesomeAPI, guarda o resultado no `localStorage` por 1 hora e usa valores de exemplo se a API não responder.
3. **Etiqueta**: um único elemento `role="tooltip"` é preenchido e posicionado perto do preço, invertendo para baixo quando falta espaço acima.
4. **Eventos**: delegação de eventos no `document`, em vez de um ouvinte por preço.
5. **Acessibilidade**: preços focáveis com Tab, `aria-describedby`, fechamento com Esc e respeito a `prefers-reduced-motion`.

## Para personalizar

- Moedas: edite `MOEDAS`, `SIMBOLOS` e `COTACOES_EXEMPLO` no início do `script.js`, e a lista de pares na constante `API`.
- Cores e fontes: variáveis no topo do `style.css`.

## Ideias para evoluir

- Transformar em extensão do Chrome (o `script.js` serviria quase igual como *content script*).
- Campo para digitar um valor e converter na hora.
- Gráfico com a variação da cotação nos últimos dias.
- Testes automáticos para `lerNumero` e `converter`.

## Como descrever no currículo

> Desenvolvi um conversor de preços interativo em JavaScript puro: detecção de valores com regex e manipulação do DOM, consumo de API REST com cache e fallback, tooltip acessível (teclado, toque e leitores de tela) e layout responsivo.
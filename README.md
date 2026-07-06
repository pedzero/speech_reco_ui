# Arvore dos Desejos

Prototipo do fluxo web para a arvore de Natal interativa, agora organizado em duas camadas:

- visao remota: depende da API e de SSE para informar disponibilidade, cena atual da arvore e tempo restante;
- visao local: sempre disponivel para o visitante ver a simulacao e o significado das cores.

## O que esta pronto

- Layout reorganizado na ordem pedida: titulo, resposta visual, textarea e explicacao das cores.
- Campo de texto com suporte a microfone via `SpeechRecognition`, quando o navegador suportar.
- Analise local da frase para encontrar de 1 a 6 cores.
- Explicacao textual do significado de cada cor escolhida.
- Regra de envio alterada: o formulario nunca bloqueia o usuario; quem bloqueia e libera o envio para a arvore e a API.
- Simulacao de `GET` inicial e de atualizacoes `SSE` no frontend para validar o fluxo.

## Contrato inicial da API

- `GET /Arvore dos desejos2/:cityid`
  Retorna info da cidade, info da arvore em tempo real e tempo restante para o proximo envio.
- `GET /Arvore dos desejos2/:cityid/sse`
  Publica eventos com disponibilidade atual, cores ativas, efeito e contagem regressiva.

## Como usar

1. Abra `index.html` em um navegador moderno.
2. Digite ou dite uma mensagem.
3. Veja sempre a resposta local.
4. Quando a API estiver liberada, o pedido tambem segue para a visao remota da arvore.

## Proxima etapa sugerida

Substituir a simulacao atual por uma API real com:

- endpoint de leitura da cidade e estado da arvore;
- stream SSE real;
- endpoint de envio de desejos com fila e janela de liberacao centralizada;
- integracao com o computador que opera o xLights, sem MQTT.

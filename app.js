const CITY_ID = "praca-central";
const API_BASE = "/Arvore dos desejos2";

const colorCatalog = {
  vermelho: {
    label: "Vermelho",
    hex: "#cf2e2e",
    meaning: "amor, coragem e energia para recomecar",
    words: ["amor", "paixao", "coragem", "forca"]
  },
  verde: {
    label: "Verde",
    hex: "#2e9d57",
    meaning: "esperanca, renovacao e vida nova",
    words: ["esperanca", "vida", "natureza", "renovacao"]
  },
  dourado: {
    label: "Amarelo dourado",
    hex: "#d6aa2d",
    meaning: "felicidade, alegria e prosperidade",
    words: ["felicidade", "alegria", "prosperidade", "abundancia", "sucesso", "vitoria"]
  },
  azul: {
    label: "Azul",
    hex: "#2b6ed6",
    meaning: "paz, calma e harmonia",
    words: ["paz", "calma", "serenidade", "harmonia"]
  },
  branco: {
    label: "Branco",
    hex: "#f3f4f6",
    meaning: "saude, luz e pureza de intencao",
    words: ["saude", "luz", "pureza", "fe"]
  },
  rosa: {
    label: "Rosa",
    hex: "#db5fa2",
    meaning: "carinho, uniao e afeto entre as familias",
    words: ["carinho", "afeto", "ternura", "uniao"]
  }
};

const allColors = Object.values(colorCatalog);
const effects = [
  "Cintilacao suave",
  "Pulso em ondas",
  "Giro ascendente",
  "Explosao de brilho",
  "Respiracao luminosa",
  "Chuva de faixas"
];

const state = {
  apiSnapshot: null,
  localResult: null,
  remoteResult: null
};

const form = document.getElementById("wishForm");
const wishInput = document.getElementById("wishInput");
const voiceButton = document.getElementById("voiceButton");
const voiceHint = document.getElementById("voiceHint");
const statusStrip = document.getElementById("statusStrip");
const visualTitle = document.getElementById("visualTitle");
const sendHint = document.getElementById("sendHint");
const remoteBadge = document.getElementById("remoteBadge");
const remoteGlow = document.getElementById("remoteGlow");
const remoteLabel = document.getElementById("remoteLabel");
const remoteStatusText = document.getElementById("remoteStatusText");
const remoteCountdown = document.getElementById("remoteCountdown");
const localGlow = document.getElementById("localGlow");
const localLabel = document.getElementById("localLabel");
const localStatusText = document.getElementById("localStatusText");
const colorChips = document.getElementById("colorChips");
const meaningText = document.getElementById("meaningText");
const keywordsText = document.getElementById("keywordsText");
const apiContract = document.getElementById("apiContract");

let recognition;
let sseTimer;

function normalizeText(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, " ");
}

function unique(array) {
  return [...new Set(array)];
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function formatRelativeWindow(seconds) {
  if (seconds <= 0) {
    return "agora";
  }

  if (seconds < 60) {
    return `em ${seconds} segundos`;
  }

  const minutes = Math.ceil(seconds / 60);
  return `em ${minutes} minuto${minutes > 1 ? "s" : ""}`;
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function buildPreviewGradient(colors) {
  if (!colors || !colors.length) {
    return "radial-gradient(circle at center, rgba(255,255,255,0.08) 0%, rgba(8,15,12,0.9) 65%, rgba(8,15,12,1) 100%)";
  }

  if (colors.length === 1) {
    return `radial-gradient(circle at center, ${colors[0].hex} 0%, rgba(8, 15, 12, 0.6) 45%, rgba(8, 15, 12, 1) 100%)`;
  }

  const stops = colors
    .map((color, index) => `${color.hex} ${Math.round((index / (colors.length - 1)) * 100)}%`)
    .join(", ");

  return `linear-gradient(135deg, ${stops})`;
}

function getMatchedColors(message) {
  const words = normalizeText(message).split(/\s+/).filter(Boolean);
  const matchedColors = [];
  const matchedKeywords = [];

  Object.values(colorCatalog).forEach((color) => {
    const foundWords = color.words.filter((word) => words.includes(word));
    if (foundWords.length) {
      matchedColors.push(color);
      matchedKeywords.push(...foundWords);
    }
  });

  return {
    colors: matchedColors.slice(0, 6).length ? matchedColors.slice(0, 6) : [pickRandom(allColors)],
    keywords: unique(matchedKeywords)
  };
}

function processWish(message) {
  const { colors, keywords } = getMatchedColors(message);
  return {
    message,
    colors,
    keywords,
    effect: pickRandom(effects),
    summary: colors
      .map((color) => `${color.label} significa ${color.meaning}`)
      .join(". ")
  };
}

function renderColorChips(colors) {
  colorChips.innerHTML = "";

  colors.forEach((color) => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.innerHTML = `
      <span class="chip-swatch" style="background:${color.hex}"></span>
      <span>${color.label}</span>
    `;
    colorChips.appendChild(chip);
  });
}

function renderLocalResult(result, wasQueued) {
  state.localResult = result;
  localGlow.style.background = buildPreviewGradient(result.colors);
  localLabel.textContent = result.colors.map((color) => color.label).join(" + ");
  visualTitle.textContent = result.effect;
  renderColorChips(result.colors);
  meaningText.textContent = result.summary;
  keywordsText.textContent = result.keywords.length
    ? result.keywords.join(", ")
    : "Nenhuma palavra da lista foi encontrada. Uma cor aleatoria foi escolhida para a simulacao.";
  localStatusText.textContent = wasQueued
    ? "Seu pedido foi analisado localmente e aguardara a proxima janela da API para seguir para a arvore."
    : "Seu pedido foi analisado localmente e tambem enviado para a arvore real.";
}

function renderRemoteSnapshot(snapshot) {
  state.apiSnapshot = snapshot;

  const currentColors = snapshot.tree.currentScene.colors;
  remoteGlow.style.background = buildPreviewGradient(currentColors);
  remoteLabel.textContent = currentColors.map((color) => color.label).join(" + ");
  remoteBadge.textContent = snapshot.tree.isAvailable ? "Disponivel" : "Bloqueada";
  remoteStatusText.textContent = snapshot.tree.isAvailable
    ? `A arvore esta pronta para receber um novo pedido ${formatRelativeWindow(snapshot.tree.nextWindowSeconds)}.`
    : `Novo envio para a arvore sera liberado ${formatRelativeWindow(snapshot.tree.nextWindowSeconds)}.`;
  remoteCountdown.textContent = `Tempo restante: ${formatClock(snapshot.tree.nextWindowSeconds)}. Intervalo atual: ${snapshot.tree.intervalMinutes} minuto(s).`;
  statusStrip.textContent = `${snapshot.city.name}: ${snapshot.tree.isAvailable ? "API liberada para novo envio." : "API em espera entre pedidos."}`;
  sendHint.textContent = snapshot.tree.isAvailable
    ? "Se voce enviar agora, a API pode encaminhar o pedido para a arvore."
    : "Voce pode continuar enviando mensagens. A API so segura o encaminhamento para a arvore ate abrir a proxima janela.";
}

function renderRemoteAccepted(result) {
  state.remoteResult = result;
  const remoteSnapshot = {
    city: {
      id: CITY_ID,
      name: "Praca Central",
      timezone: "America/Sao_Paulo"
    },
    tree: {
      isAvailable: false,
      intervalMinutes: 1,
      nextWindowSeconds: 60,
      currentScene: {
        effect: result.effect,
        colors: result.colors
      }
    }
  };

  renderRemoteSnapshot(remoteSnapshot);
  remoteStatusText.textContent = `Pedido aceito pela API. A arvore mudou para ${result.colors.map((color) => color.label).join(", ")} com ${result.effect.toLowerCase()}.`;
}

function buildApiContract(snapshot) {
  return {
    "GET /Arvore dos desejos2/:cityid": {
      requestExample: `${API_BASE}/${CITY_ID}`,
      response: snapshot
    },
    "GET /Arvore dos desejos2/:cityid/sse": {
      description: "Fluxo SSE com atualizacoes de disponibilidade, cena atual da arvore e tempo restante.",
      eventExample: {
        type: "tree_status",
        cityId: CITY_ID,
        tree: snapshot.tree
      }
    }
  };
}

function updateApiContract(snapshot) {
  apiContract.textContent = JSON.stringify(buildApiContract(snapshot), null, 2);
}

function createInitialSnapshot() {
  return {
    city: {
      id: CITY_ID,
      name: "Praca Central",
      timezone: "America/Sao_Paulo"
    },
    tree: {
      isAvailable: false,
      intervalMinutes: 1,
      nextWindowSeconds: 42,
      currentScene: {
        effect: "Respiracao luminosa",
        colors: [colorCatalog.azul]
      }
    }
  };
}

function startMockSSE() {
  clearInterval(sseTimer);

  let snapshot = createInitialSnapshot();
  renderRemoteSnapshot(snapshot);
  updateApiContract(snapshot);

  sseTimer = window.setInterval(() => {
    snapshot = {
      ...snapshot,
      tree: {
        ...snapshot.tree,
        nextWindowSeconds: snapshot.tree.nextWindowSeconds > 0 ? snapshot.tree.nextWindowSeconds - 1 : 0
      }
    };

    if (snapshot.tree.nextWindowSeconds === 0 && !snapshot.tree.isAvailable) {
      snapshot = {
        ...snapshot,
        tree: {
          ...snapshot.tree,
          isAvailable: true
        }
      };
    }

    renderRemoteSnapshot(snapshot);
    updateApiContract(snapshot);
  }, 1000);
}

function submitToApi(result) {
  const snapshot = state.apiSnapshot;
  if (!snapshot) {
    return { accepted: false, reason: "API ainda carregando." };
  }

  if (!snapshot.tree.isAvailable) {
    return {
      accepted: false,
      reason: `A arvore esta em intervalo. Novo envio sera liberado ${formatRelativeWindow(snapshot.tree.nextWindowSeconds)}.`
    };
  }

  renderRemoteAccepted(result);
  updateApiContract(state.apiSnapshot);
  return { accepted: true, reason: "Pedido encaminhado para a arvore com sucesso." };
}

function handleSubmit(event) {
  event.preventDefault();

  const message = wishInput.value.trim();
  if (!message) {
    statusStrip.textContent = "Escreva ou dite uma mensagem antes de enviar.";
    return;
  }

  const result = processWish(message);
  const apiResult = submitToApi(result);
  renderLocalResult(result, !apiResult.accepted);

  statusStrip.textContent = apiResult.accepted
    ? `${apiResult.reason} Sua resposta visual local foi atualizada.`
    : `${apiResult.reason} A visualizacao local continua ativa enquanto a API segura o envio.`;
}

function setupVoiceInput() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    voiceButton.disabled = true;
    voiceHint.textContent = "Este navegador nao oferece reconhecimento de voz. A digitacao continua disponivel.";
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "pt-BR";
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    voiceButton.textContent = "Ouvindo...";
    statusStrip.textContent = "Microfone ativo. Fale seu desejo normalmente.";
  };

  recognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map((result) => result[0].transcript)
      .join(" ");

    wishInput.value = transcript.trim();
  };

  recognition.onerror = () => {
    voiceButton.textContent = "Usar microfone";
    statusStrip.textContent = "Nao foi possivel captar a fala agora. Voce ainda pode digitar sua mensagem.";
  };

  recognition.onend = () => {
    voiceButton.textContent = "Usar microfone";
    statusStrip.textContent = "Mensagem de voz capturada. Revise o texto e envie quando quiser.";
  };

  voiceButton.addEventListener("click", async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      recognition.start();
    } catch (error) {
      statusStrip.textContent = "O acesso ao microfone foi negado ou indisponivel. A digitacao continua liberada.";
    }
  });
}

form.addEventListener("submit", handleSubmit);
setupVoiceInput();
startMockSSE();

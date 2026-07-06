import { detectBrowserCapabilities } from "../app/capabilities";
import { askSaint } from "../ai/ask-saint";
import { rankingMock } from "../data/ranking.mock";
import { saintsMock } from "../data/saints.mock";
import { stationsMock } from "../data/stations.mock";
import {
  countCompletedStations,
  createInitialGameState,
  getStationProgress,
  selectStation,
  startGame,
  submitStationAnswer,
  unlockStationDemo,
} from "../game/game-engine";
import type {
  BrowserCapabilities,
  GameState,
  Saint,
  Station,
  StationProgress,
} from "../game/types";
import type { StationScoreBreakdown } from "../game/scoring";
import {
  type QrScannerSession,
  isBarcodeDetectorAvailable,
  startQrScanner,
} from "../qr/qr-scanner";
import { validateStationQrToken } from "../qr/qr-token-validator";
import { renderSaintScene } from "../scene/saint-scene";
import {
  getStationNarrationText,
  introNarrationText,
  narrateText,
} from "../speech/narration";
import { canUseSpeechToText, speechToText } from "../speech/speech-to-text";
import { canSpeakText, speakText, stopSpeaking } from "../speech/text-to-speech";
import {
  type XrSupportStatus,
  getXrSupportStatus,
} from "../xr/xr-capabilities";
import { enterBestEffortImmersiveMode } from "../xr/xr-session";
import { escapeHtml } from "./html";
import { renderQrPrintSheet } from "./qr-print-sheet";

const capabilities = detectBrowserCapabilities();

type ScannerMessageTone = "info" | "success" | "error";
type ChallengeMessageTone = "info" | "success" | "error";
type SaintChatRole = "user" | "saint";

interface ScannerUiState {
  isOpen: boolean;
  message: string;
  messageTone: ScannerMessageTone;
  lastCode: string;
}

interface ChallengeFeedbackState {
  stationId?: string;
  message: string;
  messageTone: ChallengeMessageTone;
  scoreBreakdown?: StationScoreBreakdown;
}

interface SaintChatMessage {
  role: SaintChatRole;
  text: string;
  source?: "mock" | "api";
}

interface SaintChatState {
  messages: SaintChatMessage[];
  status: string;
  recognizedText: string;
  lastAnswerText?: string;
}

interface NarrationUiState {
  message: string;
  tone: "info" | "success" | "error";
}

let state: GameState = createInitialGameState(stationsMock, rankingMock);
let currentView = getViewFromHash();
let scannerSession: QrScannerSession | undefined;
let scannerState: ScannerUiState = {
  isOpen: false,
  message: "Presiona Escanear pista para leer un QR o ingresar un codigo manual.",
  messageTone: "info",
  lastCode: "",
};
let challengeFeedback: ChallengeFeedbackState = {
  message: "Responde el reto para completar la estacion.",
  messageTone: "info",
};
const saintChatStateById: Record<string, SaintChatState> = {};
let narrationState: NarrationUiState = {
  message: "La narracion esta lista. El audio se activa con botones para evitar bloqueo de autoplay.",
  tone: "info",
};
let xrStatus: XrSupportStatus = {
  hasNavigatorXr: capabilities.webXr,
  immersiveAr: false,
  immersiveVr: false,
  recommendedMode: "web-fallback",
  message: "Soporte WebXR pendiente de comprobar.",
};
let xrMessage = "Comprueba soporte WebXR antes de entrar en modo inmersivo.";
let hasCheckedXrSupport = false;

export function renderWebApp(root: HTMLElement): void {
  void refreshXrStatus(root, false);

  window.addEventListener("hashchange", () => {
    currentView = getViewFromHash();
    if (currentView !== "game") {
      stopActiveScanner();
    }
    render(root);
  });

  root.addEventListener("submit", (event) => {
    const target = event.target;

    if (!(target instanceof HTMLFormElement)) {
      return;
    }

    if (target.dataset.form === "manual-qr") {
      event.preventDefault();
      const input = target.querySelector<HTMLInputElement>("[name='manual-qr-code']");
      processQrCode(root, input?.value ?? "", "manual");
      return;
    }

    if (target.dataset.form === "challenge-answer") {
      event.preventDefault();
      const stationId = target.dataset.stationId;
      const input = target.querySelector<HTMLInputElement>(
        "[name='challenge-answer']",
      );

      if (stationId) {
        submitChallengeAnswer(root, stationId, input?.value ?? "");
      }
      return;
    }

    if (target.dataset.form === "saint-chat") {
      event.preventDefault();
      const saintId = target.dataset.saintId;
      const input = target.querySelector<HTMLInputElement>("[name='saint-question']");

      if (saintId) {
        void submitSaintQuestion(root, saintId, input?.value ?? "");
      }
    }
  });

  root.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    const actionTarget = target.closest<HTMLElement>("[data-action]");

    if (!actionTarget) {
      return;
    }

    const action = actionTarget.dataset.action;
    const stationId = actionTarget.dataset.stationId;

    if (action === "show-game") {
      setView("game");
      render(root);
      return;
    }

    if (action === "show-qr-print") {
      stopActiveScanner();
      setView("qr-print");
      render(root);
      return;
    }

    if (action === "print-qr-sheet") {
      window.print();
      return;
    }

    if (action === "open-scanner") {
      scannerState = {
        ...scannerState,
        isOpen: true,
        message:
          "Listo para escanear. Puedes activar la camara o usar el codigo manual impreso.",
        messageTone: "info",
      };
      render(root);
      return;
    }

    if (action === "close-scanner") {
      stopActiveScanner();
      scannerState = {
        ...scannerState,
        isOpen: false,
        message:
          "Scanner cerrado. Puedes abrirlo otra vez cuando llegues a una estacion.",
        messageTone: "info",
      };
      render(root);
      return;
    }

    if (action === "start-camera-scan") {
      void initializeCameraScanner(root);
      return;
    }

    if (action === "stop-camera-scan") {
      stopActiveScanner();
      setScannerMessage(
        root,
        "Camara detenida. Puedes ingresar el codigo manual o volver a activarla.",
        "info",
      );
      return;
    }

    if (action === "submit-manual-code") {
      const input = root.querySelector<HTMLInputElement>("[name='manual-qr-code']");
      processQrCode(root, input?.value ?? "", "manual");
      return;
    }

    if (action === "use-mock-code") {
      processQrCode(root, actionTarget.dataset.code ?? "", "mock");
      return;
    }

    if (action === "listen-saint-question") {
      const saintId = actionTarget.dataset.saintId;

      if (saintId) {
        void listenSaintQuestion(root, saintId);
      }
      return;
    }

    if (action === "send-recognized-question") {
      const saintId = actionTarget.dataset.saintId;

      if (saintId) {
        const chat = getSaintChatState(saintId);
        void submitSaintQuestion(root, saintId, chat.recognizedText);
      }
      return;
    }

    if (action === "speak-last-answer") {
      const saintId = actionTarget.dataset.saintId;

      if (saintId) {
        void speakLastSaintAnswer(root, saintId);
      }
      return;
    }

    if (action === "play-intro-narration") {
      void playNarration(root, introNarrationText, "Narracion inicial");
      return;
    }

    if (action === "play-station-narration" && stationId) {
      const station = stationsMock.find((candidate) => candidate.id === stationId);

      if (station) {
        void playNarration(root, getStationNarrationText(station), station.name);
      }
      return;
    }

    if (action === "play-hint-narration" && stationId) {
      const station = stationsMock.find((candidate) => candidate.id === stationId);

      if (station) {
        void playNarration(
          root,
          station.hintNarrationText ?? station.hint,
          `Pista de ${station.name}`,
        );
      }
      return;
    }

    if (action === "stop-speech") {
      stopSpeaking();
      narrationState = {
        message: "Audio detenido.",
        tone: "info",
      };
      render(root);
      return;
    }

    if (action === "check-xr-support") {
      void refreshXrStatus(root, true);
      return;
    }

    if (action === "enter-immersive") {
      void enterImmersiveMode(root);
      return;
    }

    if (action === "open-xr-scan-fallback") {
      scannerState = {
        ...scannerState,
        isOpen: true,
        message:
          "Fallback XR activo: escanea fuera del modo inmersivo o usa el codigo manual.",
        messageTone: "info",
      };
      xrMessage =
        "Escaneo preparado fuera/alrededor de XR. Si Quest no da camara dentro de XR, usa este panel.";
      render(root);
      return;
    }

    if (action === "place-fixed-front") {
      placeSaintRoot(actionTarget.dataset.stationId, "0 0 -2.2");
      xrMessage = "Santo colocado frente al usuario como fallback fijo.";
      render(root);
      return;
    }

    if (action === "place-virtual-floor") {
      placeSaintRoot(actionTarget.dataset.stationId, "0 0 -2.2");
      xrMessage =
        "Santo colocado sobre el suelo virtual. En AR, A-Frame intentara hit-test si el navegador lo soporta.";
      render(root);
      return;
    }

    if (action === "start") {
      const input = root.querySelector<HTMLInputElement>("#team-name");
      state = startGame(state, stationsMock, input?.value ?? "");
      void playNarration(root, introNarrationText, "Narracion inicial");
      render(root);
      return;
    }

    if (action === "select-station" && stationId) {
      state = selectStation(state, stationId);
      render(root);
      return;
    }

    if (action === "unlock-demo" && stationId) {
      state = unlockStationDemo(state, stationId);
      render(root);
      return;
    }

    if (action === "reset") {
      stopActiveScanner();
      state = createInitialGameState(stationsMock, rankingMock);
      scannerState = {
        isOpen: false,
        message: "Presiona Escanear pista para leer un QR o ingresar un codigo manual.",
        messageTone: "info",
        lastCode: "",
      };
      challengeFeedback = {
        message: "Responde el reto para completar la estacion.",
        messageTone: "info",
      };
      Object.keys(saintChatStateById).forEach((saintId) => {
        delete saintChatStateById[saintId];
      });
      narrationState = {
        message:
          "La narracion esta lista. El audio se activa con botones para evitar bloqueo de autoplay.",
        tone: "info",
      };
      xrMessage = "Comprueba soporte WebXR antes de entrar en modo inmersivo.";
      render(root);
    }
  });

  render(root);
}

function render(root: HTMLElement): void {
  if (currentView === "qr-print") {
    root.innerHTML = renderQrPrintSheet(stationsMock);
    return;
  }

  const currentStation = getCurrentStation();
  const currentSaint = currentStation?.saintId
    ? saintsMock.find((saint) => saint.id === currentStation.saintId)
    : undefined;

  root.innerHTML = `
    <main class="app-shell">
      <section class="topbar" aria-label="Estado general">
        <div>
          <p class="eyebrow">MVP Web Normal · Fases 5-11</p>
          <h1>Busqueda del Tesoro La Salle XR</h1>
          <nav class="view-nav" aria-label="Vistas de desarrollo">
            <button class="ghost-button is-active" type="button" data-action="show-game">Juego</button>
            <button class="ghost-button" type="button" data-action="show-qr-print">QR Print Sheet</button>
          </nav>
        </div>
        <div class="score-panel">
          <span>Puntaje</span>
          <strong>${state.score}</strong>
        </div>
      </section>

      ${renderStartPanel()}
      ${renderNarrationPanel(currentStation)}
      ${renderScannerPanel()}

      <section class="dashboard-grid">
        <div class="panel station-panel">
          ${renderStationList()}
        </div>
        <div class="panel detail-panel">
          ${renderStationDetail(currentStation, currentSaint)}
        </div>
        <div class="panel side-panel">
          ${renderCapabilityPanel(capabilities)}
          ${renderRankingPanel()}
        </div>
      </section>

      <section class="panel activity-panel">
        <div class="panel-header">
          <h2>Actividad</h2>
          <button class="ghost-button" type="button" data-action="reset">Reiniciar demo</button>
        </div>
        <ol class="activity-list">
          ${state.log.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
        </ol>
      </section>
    </main>
  `;
}

function renderStartPanel(): string {
  if (state.isStarted) {
    return `
      <section class="status-band" aria-label="Busqueda iniciada">
        <div>
          <span class="status-dot"></span>
          <strong>${escapeHtml(state.teamName)}</strong> esta en busqueda.
        </div>
        <span>${countCompletedStations(state)} de ${stationsMock.length} estaciones completadas</span>
      </section>
    `;
  }

  return `
    <section class="start-panel" aria-label="Inicio de busqueda">
      <div>
        <p class="eyebrow">Modo web normal</p>
        <h2>Inicia la demo local</h2>
        <p>
          Esta primera fase valida el estado del juego, estaciones mock y flujo base sin depender de Quest, camara, audio ni WebXR.
        </p>
      </div>
      <label class="team-field" for="team-name">
        Nombre del equipo
        <input id="team-name" type="text" value="${escapeHtml(state.teamName)}" />
      </label>
      <button class="primary-button" type="button" data-action="start">Iniciar busqueda</button>
    </section>
  `;
}

function renderScannerPanel(): string {
  if (!scannerState.isOpen) {
    return `
      <section class="scanner-panel panel" aria-label="Escaneo de pista">
        <div>
          <p class="eyebrow">Escaneo QR</p>
          <h2>Escanear pista</h2>
          <p>
            Abre el scanner al llegar a una estacion. Si la camara o el detector QR fallan,
            el codigo manual impreso permite continuar la demo.
          </p>
        </div>
        <button class="primary-button" type="button" data-action="open-scanner">Escanear pista</button>
      </section>
    `;
  }

  return `
    <section class="scanner-panel scanner-panel-open panel" aria-label="Escaneo de pista">
      <div class="panel-header">
        <div>
          <p class="eyebrow">Escaneo QR</p>
          <h2>Escanear pista</h2>
        </div>
        <button class="ghost-button" type="button" data-action="close-scanner">Cerrar scanner</button>
      </div>

      <div class="scanner-grid">
        <div class="camera-box">
          <video id="qr-video" aria-label="Vista previa de camara para QR"></video>
          <div class="scanner-reticle" aria-hidden="true"></div>
        </div>

        <div class="scanner-controls">
          <p class="scanner-message scanner-${scannerState.messageTone}" data-scanner-message>
            ${escapeHtml(scannerState.message)}
          </p>
          <div class="scanner-actions">
            <button class="primary-button" type="button" data-action="start-camera-scan" ${capabilities.mediaDevices ? "" : "disabled"}>
              Activar camara
            </button>
            <button class="secondary-button" type="button" data-action="stop-camera-scan">
              Detener camara
            </button>
          </div>
          <form class="manual-code-form" data-form="manual-qr">
            <label for="manual-qr-code">
              Codigo manual de respaldo
              <input
                id="manual-qr-code"
                name="manual-qr-code"
                type="text"
                autocomplete="off"
                placeholder="Ej. STATION_SAN_01"
                value="${escapeHtml(scannerState.lastCode)}"
              />
            </label>
            <button class="secondary-button" type="submit">Validar codigo</button>
          </form>
          <div class="mock-code-panel">
            <span>Codigos mock rapidos</span>
            <div class="mock-code-list">
              ${stationsMock
                .map(
                  (station) => `
                    <button class="ghost-button" type="button" data-action="use-mock-code" data-code="${escapeHtml(station.qrCode)}">
                      ${escapeHtml(station.qrCode)}
                    </button>
                  `,
                )
                .join("")}
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderNarrationPanel(station?: Station): string {
  return `
    <section class="narration-control-panel panel" aria-label="Narracion">
      <div>
        <p class="eyebrow">Fase 7 · Narracion</p>
        <h2>Narracion inicial y por estacion</h2>
        <p>${escapeHtml(introNarrationText)}</p>
      </div>
      <div class="narration-actions">
        <button class="primary-button" type="button" data-action="play-intro-narration" ${capabilities.speechSynthesis ? "" : "disabled"}>
          Reproducir introduccion
        </button>
        <button class="secondary-button" type="button" data-action="play-station-narration" data-station-id="${escapeHtml(station?.id ?? "")}" ${station && capabilities.speechSynthesis ? "" : "disabled"}>
          Repetir explicacion
        </button>
        <button class="secondary-button" type="button" data-action="play-hint-narration" data-station-id="${escapeHtml(station?.id ?? "")}" ${station && capabilities.speechSynthesis ? "" : "disabled"}>
          Escuchar pista
        </button>
        <button class="ghost-button" type="button" data-action="stop-speech">
          Detener audio
        </button>
      </div>
      <p class="narration-message narration-${narrationState.tone}">
        ${escapeHtml(narrationState.message)}
      </p>
    </section>
  `;
}

function renderStationList(): string {
  return `
    <div class="panel-header">
      <h2>Estaciones</h2>
      <span>${stationsMock.length} puntos</span>
    </div>
    <div class="station-list">
      ${stationsMock.map(renderStationItem).join("")}
    </div>
  `;
}

function renderStationItem(station: Station): string {
  const progress = getStationProgress(state, station.id);
  const isCurrent = state.currentStationId === station.id;
  const statusLabel = getStatusLabel(progress.status);

  return `
    <article class="station-item ${isCurrent ? "is-current" : ""}">
      <button type="button" data-action="select-station" data-station-id="${station.id}">
        <span>
          <strong>${escapeHtml(station.name)}</strong>
          <small>${escapeHtml(station.qrCode)}</small>
        </span>
        <span class="status-pill status-${progress.status}">${statusLabel}</span>
      </button>
    </article>
  `;
}

function renderStationDetail(station?: Station, saint?: Saint): string {
  if (!station) {
    return `
      <div class="empty-state">
        <h2>Sin estacion seleccionada</h2>
        <p>Inicia la busqueda para activar la primera estacion mock.</p>
      </div>
    `;
  }

  const progress = getStationProgress(state, station.id);
  const actionMarkup = renderStationActions(station, progress);
  const stationFeedback =
    challengeFeedback.stationId === station.id ? challengeFeedback : undefined;
  const isUnlocked = progress.status !== "locked";

  return `
    <div class="panel-header">
      <div>
        <p class="eyebrow">Estacion actual</p>
        <h2>${escapeHtml(station.name)}</h2>
      </div>
      <span class="status-pill status-${progress.status}">${getStatusLabel(progress.status)}</span>
    </div>

    <div class="station-summary">
      <div>
        <span>Tipo</span>
        <strong>${getTypeLabel(station.type)}</strong>
      </div>
      <div>
        <span>Puntos base</span>
        <strong>${station.basePoints}</strong>
      </div>
      <div>
        <span>Colocacion futura</span>
        <strong>${station.saintPlacementMode === "floor" ? "suelo" : "frente fijo"}</strong>
      </div>
    </div>

    <section class="narration-preview" aria-label="Narracion de estacion">
      <h3>Narracion</h3>
      <p>${escapeHtml(station.introNarrationText)}</p>
      <p>${escapeHtml(station.challengeNarrationText)}</p>
    </section>

    <section class="challenge-preview" aria-label="Reto de estacion">
      <h3>Reto</h3>
      <p>${escapeHtml(station.question ?? "Esta estacion se resolvera con una accion especial.")}</p>
      <p class="hint-text">Pista: ${escapeHtml(station.hint)}</p>
      ${renderChallengeAnswerPanel(station, progress, stationFeedback)}
    </section>

    ${renderSaintPreview(saint)}
    ${renderSaintScene({
      station,
      saint,
      isUnlocked,
      xrSupported: xrStatus.immersiveAr || xrStatus.immersiveVr,
    })}
    ${renderSaintChatPanel(station, saint, progress)}
    ${renderXrPanel(station, isUnlocked)}
    ${actionMarkup}
  `;
}

function renderStationActions(
  station: Station,
  progress: StationProgress,
): string {
  if (!state.isStarted) {
    return `
      <div class="action-row">
        <button class="secondary-button" type="button" disabled>Inicia la busqueda primero</button>
      </div>
    `;
  }

  if (progress.status === "completed") {
    return `
      <div class="action-row">
        <button class="secondary-button" type="button" disabled>Estacion completada</button>
      </div>
    `;
  }

  const isAvailable = progress.status === "available";

  return `
    <div class="action-row">
      <button class="secondary-button" type="button" data-action="unlock-demo" data-station-id="${station.id}" ${isAvailable ? "disabled" : ""}>
        ${isAvailable ? "QR validado" : "Desbloquear demo"}
      </button>
    </div>
  `;
}

function renderChallengeAnswerPanel(
  station: Station,
  progress: StationProgress,
  feedback?: ChallengeFeedbackState,
): string {
  const isAvailable = progress.status === "available";
  const isCompleted = progress.status === "completed";
  const isDisabled = !state.isStarted || !isAvailable || isCompleted;
  const message =
    feedback?.message ??
    (isCompleted
      ? "Reto completado."
      : isAvailable
        ? "Escribe tu respuesta para completar la estacion."
        : "Escanea el QR de esta estacion antes de responder.");
  const messageTone =
    feedback?.messageTone ?? (isCompleted ? "success" : isAvailable ? "info" : "error");

  return `
    <div class="challenge-answer-box">
      <div class="challenge-meta">
        <span>Intentos fallidos: <strong>${progress.attempts}</strong></span>
        <span>Respuesta por texto</span>
      </div>
      <form class="challenge-answer-form" data-form="challenge-answer" data-station-id="${station.id}">
        <label for="challenge-answer-${station.id}">
          Tu respuesta
          <input
            id="challenge-answer-${station.id}"
            name="challenge-answer"
            type="text"
            autocomplete="off"
            placeholder="Escribe la respuesta del reto"
            ${isDisabled ? "disabled" : ""}
          />
        </label>
        <button class="primary-button" type="submit" ${isDisabled ? "disabled" : ""}>
          Enviar respuesta
        </button>
      </form>
      <p class="challenge-message challenge-${messageTone}">
        ${escapeHtml(message)}
      </p>
      ${feedback?.scoreBreakdown ? renderScoreBreakdown(feedback.scoreBreakdown) : ""}
    </div>
  `;
}

function renderScoreBreakdown(breakdown: StationScoreBreakdown): string {
  return `
    <dl class="score-breakdown" aria-label="Desglose de puntaje">
      <div>
        <dt>Base</dt>
        <dd>${breakdown.basePoints}</dd>
      </div>
      <div>
        <dt>Orden</dt>
        <dd>+${breakdown.orderBonus}</dd>
      </div>
      <div>
        <dt>Tiempo</dt>
        <dd>+${breakdown.speedBonus}</dd>
      </div>
      <div>
        <dt>Intentos</dt>
        <dd>-${breakdown.attemptPenalty}</dd>
      </div>
      <div>
        <dt>Total</dt>
        <dd>${breakdown.total}</dd>
      </div>
    </dl>
  `;
}

function renderSaintChatPanel(
  station: Station,
  saint: Saint | undefined,
  progress: StationProgress,
): string {
  if (!saint) {
    return "";
  }

  const chat = getSaintChatState(saint.id);
  const canAsk = state.isStarted && progress.status !== "locked";
  const messages =
    chat.messages.length > 0
      ? chat.messages
          .map(
            (message) => `
              <li class="chat-message chat-${message.role}">
                <strong>${message.role === "user" ? "Tu" : saint.displayName}</strong>
                <span>${escapeHtml(message.text)}</span>
                ${message.source ? `<small>${message.source}</small>` : ""}
              </li>
            `,
          )
          .join("")
      : `<li class="chat-empty">${escapeHtml(saint.greetingText)}</li>`;

  return `
    <section class="saint-chat-panel" aria-label="Chat con santo">
      <div class="panel-header">
        <div>
          <p class="eyebrow">Fase 6 · Chat mock</p>
          <h3>Conversar con ${escapeHtml(saint.displayName)}</h3>
        </div>
      </div>
      <ol class="chat-list">${messages}</ol>
      <form class="saint-chat-form" data-form="saint-chat" data-saint-id="${saint.id}">
        <label for="saint-question-${station.id}">
          Pregunta al santo
          <input
            id="saint-question-${station.id}"
            name="saint-question"
            type="text"
            autocomplete="off"
            placeholder="Ej. Que pista me das?"
            value="${escapeHtml(chat.recognizedText)}"
            ${canAsk ? "" : "disabled"}
          />
        </label>
        <button class="primary-button" type="submit" ${canAsk ? "" : "disabled"}>
          Enviar
        </button>
      </form>
      <div class="saint-chat-actions">
        <button class="secondary-button" type="button" data-action="listen-saint-question" data-saint-id="${saint.id}" ${canAsk && capabilities.speechRecognition ? "" : "disabled"}>
          Usar microfono
        </button>
        <button class="secondary-button" type="button" data-action="send-recognized-question" data-saint-id="${saint.id}" ${canAsk && chat.recognizedText ? "" : "disabled"}>
          Enviar texto reconocido
        </button>
        <button class="ghost-button" type="button" data-action="speak-last-answer" data-saint-id="${saint.id}" ${chat.lastAnswerText && capabilities.speechSynthesis ? "" : "disabled"}>
          Escuchar respuesta
        </button>
      </div>
      <p class="chat-status">${escapeHtml(chat.status)}</p>
    </section>
  `;
}

function renderXrPanel(station: Station, isUnlocked: boolean): string {
  return `
    <section class="xr-control-panel" aria-label="Modo inmersivo">
      <div class="panel-header">
        <div>
          <p class="eyebrow">Fases 8-10 · WebXR / Quest 3</p>
          <h3>Modo inmersivo</h3>
        </div>
        <span class="status-pill ${xrStatus.recommendedMode === "web-fallback" ? "status-locked" : "status-available"}">
          ${xrStatus.recommendedMode}
        </span>
      </div>
      <p>${escapeHtml(xrStatus.message)}</p>
      <p>${escapeHtml(xrMessage)}</p>
      <div class="xr-action-row">
        <button class="secondary-button" type="button" data-action="check-xr-support">
          Comprobar WebXR
        </button>
        <button class="primary-button" type="button" data-action="enter-immersive" ${isUnlocked ? "" : "disabled"}>
          Entrar en modo inmersivo
        </button>
        <button class="secondary-button" type="button" data-action="place-virtual-floor" data-station-id="${station.id}" ${isUnlocked ? "" : "disabled"}>
          Usar suelo virtual
        </button>
        <button class="secondary-button" type="button" data-action="place-fixed-front" data-station-id="${station.id}" ${isUnlocked ? "" : "disabled"}>
          Colocar frente a mi
        </button>
        <button class="ghost-button" type="button" data-action="open-xr-scan-fallback">
          Escaneo fallback
        </button>
      </div>
    </section>
  `;
}

function renderSaintPreview(saint?: Saint): string {
  if (!saint) {
    return `
      <section class="saint-preview" aria-label="Santo asociado">
        <h3>Santo asociado</h3>
        <p>Esta estacion no tiene santo asociado en los datos mock.</p>
      </section>
    `;
  }

  return `
    <section class="saint-preview" aria-label="Santo asociado">
      <h3>${escapeHtml(saint.displayName)}</h3>
      <p>${escapeHtml(saint.description)}</p>
      <blockquote>${escapeHtml(saint.initialMessage)}</blockquote>
      <small>Modelo futuro: ${escapeHtml(saint.modelUrl ?? "placeholder 3D")}</small>
    </section>
  `;
}

function renderCapabilityPanel(browserCapabilities: BrowserCapabilities): string {
  const items: Array<[string, boolean]> = [
    ["WebXR", browserCapabilities.webXr],
    ["Camara", browserCapabilities.mediaDevices],
    ["Detector QR", browserCapabilities.barcodeDetector],
    ["STT", browserCapabilities.speechRecognition],
    ["TTS", browserCapabilities.speechSynthesis],
  ];

  return `
    <section class="capability-panel" aria-label="Capacidades detectadas">
      <div class="panel-header compact">
        <h2>Capacidades</h2>
      </div>
      <div class="capability-list">
        ${items
          .map(
            ([label, enabled]) => `
              <div class="capability-item">
                <span>${label}</span>
                <strong class="${enabled ? "ok" : "warn"}">${enabled ? "Disponible" : "Fallback"}</strong>
              </div>
            `,
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderRankingPanel(): string {
  return `
    <section class="ranking-panel" aria-label="Ranking local">
      <div class="panel-header compact">
        <h2>Ranking</h2>
      </div>
      <ol class="ranking-list">
        ${state.ranking
          .map(
            (entry) => `
              <li class="${entry.isCurrentTeam ? "is-current-team" : ""}">
                <span>${escapeHtml(entry.teamName)}</span>
                <strong>${entry.score}</strong>
              </li>
            `,
          )
          .join("")}
      </ol>
    </section>
  `;
}

async function initializeCameraScanner(root: HTMLElement): Promise<void> {
  if (!state.isStarted) {
    setScannerMessage(
      root,
      "Inicia la busqueda antes de escanear una estacion.",
      "error",
    );
    return;
  }

  if (!capabilities.mediaDevices) {
    setScannerMessage(
      root,
      "Camara no disponible. Puedes escribir el codigo manual.",
      "error",
    );
    return;
  }

  stopActiveScanner();
  scannerState = {
    ...scannerState,
    isOpen: true,
    message: "Solicitando permiso de camara...",
    messageTone: "info",
  };
  setScannerMessage(root, scannerState.message, "info");

  const video = root.querySelector<HTMLVideoElement>("#qr-video");

  if (!video) {
    scannerState = { ...scannerState, isOpen: true };
    render(root);
    await initializeCameraScanner(root);
    return;
  }

  try {
    scannerSession = await startQrScanner({
      video,
      onDetect: (code) => {
        processQrCode(root, code, "camera");
      },
      onError: (message) => {
        setScannerMessage(root, message, "error");
      },
      onStatus: (message) => {
        const status = isBarcodeDetectorAvailable()
          ? message
          : "Camara activa, pero el detector QR nativo no esta disponible. Usa el codigo manual.";
        setScannerMessage(root, status, "info");
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo abrir la camara. Puedes escribir el codigo manual.";
    stopActiveScanner();
    setScannerMessage(root, message, "error");
  }
}

function processQrCode(
  root: HTMLElement,
  rawCode: string,
  source: "camera" | "manual" | "mock",
): void {
  scannerState = {
    ...scannerState,
    isOpen: true,
    lastCode: rawCode,
  };

  if (!state.isStarted) {
    setScannerMessage(
      root,
      "Inicia la busqueda antes de desbloquear estaciones.",
      "error",
    );
    return;
  }

  const result = validateStationQrToken(stationsMock, rawCode);

  if (!result.ok) {
    setScannerMessage(root, result.reason, "error");
    return;
  }

  stopActiveScanner();
  state = unlockStationDemo(state, result.station.id);
  challengeFeedback = {
    stationId: result.station.id,
    message: "Estacion desbloqueada. Responde el reto para sumar puntos.",
    messageTone: "info",
  };
  scannerState = {
    ...scannerState,
    isOpen: true,
    message: `QR valido (${result.code}). Estacion desbloqueada: ${result.station.name}.`,
    messageTone: "success",
    lastCode: result.code,
  };
  state = {
    ...state,
    log: [
      `QR ${source === "mock" ? "mock" : source} valido: ${result.station.name}.`,
      ...state.log,
    ],
  };
  render(root);
}

function submitChallengeAnswer(
  root: HTMLElement,
  stationId: string,
  answer: string,
): void {
  const submission = submitStationAnswer(state, stationsMock, stationId, answer);
  state = submission.state;

  if (submission.result.ok) {
    challengeFeedback = {
      stationId,
      message: `${submission.result.message} Sumaste ${submission.result.stationScore} puntos.`,
      messageTone: "success",
      scoreBreakdown: submission.result.scoreBreakdown,
    };
  } else {
    challengeFeedback = {
      stationId,
      message: `${submission.result.message} Intentos fallidos: ${submission.result.attempts}.`,
      messageTone: "error",
    };
  }

  render(root);
}

async function submitSaintQuestion(
  root: HTMLElement,
  saintId: string,
  question: string,
): Promise<void> {
  const saint = saintsMock.find((candidate) => candidate.id === saintId);

  if (!saint) {
    return;
  }

  const trimmedQuestion = question.trim();
  const chat = getSaintChatState(saintId);

  if (!trimmedQuestion) {
    chat.status = "Escribe una pregunta o usa el microfono si esta disponible.";
    render(root);
    return;
  }

  chat.messages.push({
    role: "user",
    text: trimmedQuestion,
  });
  chat.status = "El santo esta respondiendo con el proveedor mock...";
  chat.recognizedText = "";
  render(root);

  try {
    const answer = await askSaint(saint.saintName, trimmedQuestion);
    const nextChat = getSaintChatState(saintId);
    nextChat.messages.push({
      role: "saint",
      text: answer.text,
      source: answer.source,
    });
    nextChat.lastAnswerText = answer.text;
    nextChat.status =
      answer.source === "mock"
        ? "Respuesta mock lista. La capa esta preparada para API real."
        : "Respuesta API lista.";
  } catch {
    const nextChat = getSaintChatState(saintId);
    nextChat.status =
      "No se pudo responder. Puedes intentar de nuevo o conectar la API real luego.";
  }

  render(root);
}

async function listenSaintQuestion(
  root: HTMLElement,
  saintId: string,
): Promise<void> {
  const chat = getSaintChatState(saintId);

  if (!canUseSpeechToText()) {
    chat.status = "Microfono no disponible. Puedes escribir tu pregunta manualmente.";
    render(root);
    return;
  }

  chat.status = "Escuchando... habla ahora.";
  render(root);

  try {
    const transcript = await speechToText();
    const nextChat = getSaintChatState(saintId);
    nextChat.recognizedText = transcript;
    nextChat.status = transcript
      ? "Texto reconocido. Puedes enviarlo o editarlo."
      : "No se pudo reconocer la voz. Puedes escribir manualmente.";
  } catch {
    const nextChat = getSaintChatState(saintId);
    nextChat.status =
      "No se pudo reconocer la voz. Puedes escribir tu pregunta manualmente.";
  }

  render(root);
}

async function speakLastSaintAnswer(
  root: HTMLElement,
  saintId: string,
): Promise<void> {
  const saint = saintsMock.find((candidate) => candidate.id === saintId);
  const chat = getSaintChatState(saintId);

  if (!chat.lastAnswerText) {
    chat.status = "Todavia no hay respuesta del santo para escuchar.";
    render(root);
    return;
  }

  if (!canSpeakText()) {
    chat.status = "TTS no disponible; la respuesta queda visible como texto.";
    render(root);
    return;
  }

  chat.status = "Reproduciendo respuesta del santo...";
  render(root);

  try {
    await speakText(chat.lastAnswerText, saint?.voiceProfile);
    getSaintChatState(saintId).status = "Audio de respuesta completado.";
  } catch {
    getSaintChatState(saintId).status =
      "No se pudo reproducir el audio. La respuesta sigue visible.";
  }

  render(root);
}

async function playNarration(
  root: HTMLElement,
  text: string,
  label: string,
): Promise<void> {
  if (!canSpeakText()) {
    narrationState = {
      message: "TTS no disponible. Lee la narracion en pantalla.",
      tone: "error",
    };
    render(root);
    return;
  }

  narrationState = {
    message: `Reproduciendo: ${label}.`,
    tone: "info",
  };
  render(root);

  try {
    await narrateText(text);
    narrationState = {
      message: `Narracion completada: ${label}.`,
      tone: "success",
    };
  } catch {
    narrationState = {
      message: "No se pudo reproducir la narracion. El texto sigue visible.",
      tone: "error",
    };
  }

  render(root);
}

async function refreshXrStatus(
  root: HTMLElement,
  shouldRender: boolean,
): Promise<void> {
  xrStatus = await getXrSupportStatus();
  hasCheckedXrSupport = true;
  xrMessage = xrStatus.message;

  if (shouldRender) {
    render(root);
  }
}

async function enterImmersiveMode(root: HTMLElement): Promise<void> {
  if (!hasCheckedXrSupport) {
    await refreshXrStatus(root, false);
  }

  try {
    xrMessage = await enterBestEffortImmersiveMode();
  } catch (error) {
    xrMessage =
      error instanceof Error
        ? error.message
        : "No se pudo entrar en modo inmersivo. Sigue en modo web normal.";
  }

  render(root);
}

function placeSaintRoot(stationId: string | undefined, position: string): void {
  if (!stationId) {
    return;
  }

  const saintRoot = document.querySelector(`#saint-root-${cssSafeId(stationId)}`);
  saintRoot?.setAttribute("position", position);
}

function getSaintChatState(saintId: string): SaintChatState {
  saintChatStateById[saintId] ??= {
    messages: [],
    status: "Listo para conversar por texto. El audio es opcional.",
    recognizedText: "",
  };

  return saintChatStateById[saintId];
}

function setScannerMessage(
  root: HTMLElement,
  message: string,
  tone: ScannerMessageTone,
): void {
  scannerState = {
    ...scannerState,
    message,
    messageTone: tone,
  };

  const messageElement = root.querySelector<HTMLElement>("[data-scanner-message]");

  if (!messageElement) {
    return;
  }

  messageElement.textContent = message;
  messageElement.classList.remove("scanner-info", "scanner-success", "scanner-error");
  messageElement.classList.add(`scanner-${tone}`);
}

function stopActiveScanner(): void {
  scannerSession?.stop();
  scannerSession = undefined;
}

function getCurrentStation(): Station | undefined {
  return stationsMock.find((station) => station.id === state.currentStationId);
}

function getViewFromHash(): "game" | "qr-print" {
  return window.location.hash === "#/qr-print" ? "qr-print" : "game";
}

function setView(view: "game" | "qr-print"): void {
  currentView = view;
  const nextHash = view === "qr-print" ? "#/qr-print" : "#/";

  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  }
}

function cssSafeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, "-");
}

function getStatusLabel(status: string): string {
  if (status === "available") {
    return "Disponible";
  }

  if (status === "completed") {
    return "Completada";
  }

  return "Bloqueada";
}

function getTypeLabel(type: Station["type"]): string {
  if (type === "saint-chat") {
    return "Chat santo";
  }

  if (type === "final-treasure") {
    return "Tesoro final";
  }

  return "Reto";
}

import type { Saint, Station } from "../game/types";
import { escapeHtml } from "../ui/html";
import "./aframe-setup";

export interface SaintSceneOptions {
  station?: Station;
  saint?: Saint;
  isUnlocked: boolean;
  xrSupported: boolean;
}

export function renderSaintScene(options: SaintSceneOptions): string {
  const { station, saint, isUnlocked, xrSupported } = options;

  if (!station || !saint) {
    return `
      <section class="xr-scene-section" aria-label="Escena 3D">
        <div class="empty-state">
          <h2>Escena 3D pendiente</h2>
          <p>Selecciona una estacion con santo asociado para ver el placeholder 3D.</p>
        </div>
      </section>
    `;
  }

  const sceneId = `saint-scene-${safeId(station.id)}`;
  const fallbackId = `saint-fallback-${safeId(station.id)}`;
  const hasModel = Boolean(saint.modelUrl);
  const modelEntity = hasModel
    ? `
      <a-entity
        gltf-model="${escapeHtml(saint.modelUrl!)}"
        position="0 0 0"
        scale="0.85 0.85 0.85"
        saint-model-fallback="fallback: #${fallbackId}">
      </a-entity>
    `
    : "";
  const stationMode = station.saintPlacementMode === "floor" ? "suelo" : "frente fijo";

  return `
    <section class="xr-scene-section" aria-label="Escena 3D de santo">
      <div class="scene-header-row">
        <div>
          <p class="eyebrow">Fase 5-10 · 3D / WebXR</p>
          <h3>${escapeHtml(saint.displayName)}</h3>
          <p>
            ${isUnlocked ? "Estacion desbloqueada." : "Desbloquea la estacion para usarla en la experiencia."}
            Colocacion: ${stationMode}. ${xrSupported ? "WebXR detectado." : "WebXR no detectado; usando escena web normal."}
          </p>
        </div>
      </div>

      <div class="aframe-shell">
        <a-scene
          id="${sceneId}"
          embedded
          renderer="colorManagement: true; antialias: true"
          vr-mode-ui="enabled: true"
          xr-mode-ui="enabled: true; XRMode: ar"
          webxr="optionalFeatures: hit-test,local-floor,dom-overlay; overlayElement: #app"
          ar-hit-test="target: #saint-root-${safeId(station.id)};"
          background="color: #10151f">
          <a-entity id="saint-root-${safeId(station.id)}" position="0 0 -2.2" rotation="0 0 0">
            <a-entity id="${fallbackId}" class="saint-placeholder-entity">
              <a-cylinder position="0 0.42 0" radius="0.34" height="0.84" color="#d9c98f"></a-cylinder>
              <a-sphere position="0 1.04 0" radius="0.26" color="#f4e6b4"></a-sphere>
              <a-cone position="0 1.5 0" radius-bottom="0.36" radius-top="0.08" height="0.65" color="#60a5fa"></a-cone>
              <a-torus position="0 1.26 0" radius="0.34" radius-tubular="0.015" color="#facc15"></a-torus>
              <a-text value="${escapeHtml(saint.displayName)}" position="-0.9 -0.05 0" align="center" width="1.8" color="#ffffff"></a-text>
            </a-entity>
            ${modelEntity}
          </a-entity>

          <a-plane position="0 0 -2.2" rotation="-90 0 0" width="5" height="5" color="#1f2937" opacity="0.72"></a-plane>
          <a-ring position="0 0.012 -2.2" rotation="-90 0 0" radius-inner="0.44" radius-outer="0.48" color="#2dd4bf"></a-ring>
          <a-light type="ambient" color="#ffffff" intensity="0.65"></a-light>
          <a-light type="directional" position="2 4 3" intensity="0.9"></a-light>
          <a-camera position="0 1.65 0" look-controls wasd-controls="enabled: false"></a-camera>
        </a-scene>
      </div>

      <p class="model-note">
        Modelo esperado: ${escapeHtml(saint.modelUrl ?? "sin modelo configurado")}. Si el GLB no existe, queda visible el placeholder.
      </p>
    </section>
  `;
}

function safeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, "-");
}

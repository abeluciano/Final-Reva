import type { Station } from "../game/types";
import { createQrPrintItems } from "../qr/qr-generator";
import { escapeHtml } from "./html";

export function renderQrPrintSheet(stations: Station[]): string {
  const items = createQrPrintItems(stations);

  return `
    <main class="app-shell print-shell">
      <section class="print-toolbar" aria-label="Herramientas de QR">
        <div>
          <p class="eyebrow">Fase 2 - QR Print Sheet</p>
          <h1>QR para imprimir</h1>
          <p>
            Estos codigos se generan automaticamente desde la configuracion mock de estaciones.
            En produccion, el mismo punto puede recibir tokens seguros del backend.
          </p>
        </div>
        <div class="toolbar-actions">
          <button class="secondary-button" type="button" data-action="show-game">Volver al juego</button>
          <button class="primary-button" type="button" data-action="print-qr-sheet">Imprimir</button>
        </div>
      </section>

      <section class="qr-print-grid" aria-label="Hoja de QR generados">
        ${items
          .map(
            (item) => `
              <article class="qr-print-card">
                <div class="qr-code-box">${item.svg}</div>
                <div class="qr-card-copy">
                  <h2>${escapeHtml(item.stationName)}</h2>
                  <dl>
                    <div>
                      <dt>ID de estacion</dt>
                      <dd>${escapeHtml(item.stationId)}</dd>
                    </div>
                    <div>
                      <dt>Codigo manual</dt>
                      <dd>${escapeHtml(item.manualCode)}</dd>
                    </div>
                    ${
                      item.qrImage
                        ? `<div><dt>PNG opcional</dt><dd>${escapeHtml(item.qrImage)}</dd></div>`
                        : ""
                    }
                  </dl>
                </div>
              </article>
            `,
          )
          .join("")}
      </section>
    </main>
  `;
}


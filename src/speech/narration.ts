import type { Station } from "../game/types";
import { speakText } from "./text-to-speech";

export const introNarrationText =
  "Bienvenido a la busqueda del tesoro lasallista. Escanea codigos QR en cada estacion, conversa con los santos y responde los retos para sumar puntos.";

export function getStationNarrationText(station: Station): string {
  return `${station.introNarrationText} ${station.challengeNarrationText}`;
}

export function narrateText(text: string): Promise<void> {
  return speakText(text, "narrator-calm");
}


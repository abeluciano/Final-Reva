import type { Station } from "../game/types";
import { buildStationQrPayload } from "./qr-generator";

export type QrValidationResult =
  | {
      ok: true;
      code: string;
      station: Station;
    }
  | {
      ok: false;
      code: string;
      reason: string;
    };

export function validateStationQrToken(
  stations: Station[],
  rawCode: string,
): QrValidationResult {
  const code = normalizeQrCode(rawCode);

  if (!code) {
    return {
      ok: false,
      code,
      reason: "Ingresa o escanea un codigo de estacion.",
    };
  }

  const station = stations.find(
    (candidate) => buildStationQrPayload(candidate) === code,
  );

  if (!station) {
    return {
      ok: false,
      code,
      reason: "Codigo no reconocido. Revisa el QR o usa el codigo manual impreso.",
    };
  }

  return {
    ok: true,
    code,
    station,
  };
}

export function normalizeQrCode(rawCode: string): string {
  return rawCode.trim().toUpperCase();
}


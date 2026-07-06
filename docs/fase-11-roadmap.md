# Fase 11 - Integraciones reales

Esta fase queda preparada, pero no implementa backend real dentro del MVP.

## IA / RAG

- Mantener la firma publica `askSaint(saintName: string, question: string)`.
- Reemplazar el provider mock por `ApiSaintProvider`.
- Endpoint previsto: `POST /api/saints/ask`.
- Body previsto: `{ "saintName": string, "question": string }`.
- Respuesta prevista: `{ "text": string }`.

## QR seguros

- Reemplazar `station.qrCode` visible por token seguro generado por backend.
- Mantener `validateStationQrToken()` como fachada frontend.
- En produccion, el backend debe validar expiracion, estacion, equipo y reuso.

## Ranking realtime

- Reemplazar ranking local por API + suscripcion.
- Opciones previstas: WebSocket, Supabase Realtime o Firebase.
- El frontend ya separa `updateLocalRanking()` para mover esa responsabilidad.

## STT / TTS reales

- STT actual usa Web Speech API si existe y fallback manual.
- TTS actual usa `speechSynthesis` si existe y fallback texto.
- Providers futuros pueden reemplazar `speechToText()` y `speakText()` sin cambiar UI.

## WebXR / Quest 3

- Probar en Quest Browser con HTTPS o red local confiable.
- Confirmar soporte real de `immersive-ar`, `immersive-vr`, hit-test y dom-overlay.
- Si camara dentro de XR no es confiable, mantener flujo seguro: salir a web scanner, codigo manual o simulacion dev.


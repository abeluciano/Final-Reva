# Final Reva

MVP web para una busqueda del tesoro educativa con estaciones, codigos QR,
retos, puntaje, ranking local, asistencia de santos y una experiencia 3D/WebXR
pensada para pruebas en Meta Quest 3.

## Caracteristicas

- Flujo de juego por equipos con inicio, progreso por estaciones y puntaje.
- Generacion de hoja imprimible con QR por estacion.
- Escaneo QR con camara cuando el navegador lo permite y fallback manual.
- Retos por estacion con validacion de respuesta y desglose de puntaje.
- Ranking local para comparar el progreso del equipo actual.
- Chat mock con santos y fachada preparada para conectar una API real.
- Narracion, texto a voz y reconocimiento de voz con fallbacks.
- Escena 3D con A-Frame y controles para WebXR/Quest 3.
- Roadmap de integraciones reales en `docs/fase-11-roadmap.md`.

## Tecnologias

- TypeScript
- Vite
- A-Frame
- Web APIs del navegador: MediaDevices, BarcodeDetector, Web Speech API y WebXR

## Requisitos

- Node.js LTS
- npm
- Navegador moderno para el modo web
- Para WebXR: Quest Browser o navegador compatible, preferiblemente servido por
  HTTPS o una red local confiable

## Instalacion

```bash
npm install
```

## Desarrollo

```bash
npm run dev
```

Vite mostrara la URL local disponible. Normalmente sera:

```text
http://localhost:5173/
```

Si ese puerto esta ocupado, Vite usara el siguiente puerto libre.

## Compilacion

```bash
npm run build
```

El resultado de produccion se genera en `dist/`.

## Vista previa de produccion

```bash
npm run preview
```

## Estructura principal

```text
src/
  ai/       Providers mock y fachada para preguntas a santos
  app/      Deteccion de capacidades del navegador
  data/     Datos mock de estaciones, santos y ranking
  game/     Motor de juego, scoring, retos y tipos
  qr/       Generacion, escaneo y validacion de QR
  scene/    Escena A-Frame y componentes 3D
  speech/   Narracion, STT y TTS
  styles/   Estilos globales de la experiencia
  ui/       Renderizado de la app web y hoja QR
  xr/       Deteccion y entrada a modo inmersivo
```

## Notas de WebXR

El MVP prioriza un flujo seguro en navegador normal. Si el entorno no soporta
WebXR, camara, voz o BarcodeDetector, la interfaz muestra fallbacks para seguir
probando el juego. Para Quest 3 se recomienda probar desde Quest Browser con una
URL HTTPS o una red local confiable.

## Roadmap

La fase de integraciones reales esta documentada en:

```text
docs/fase-11-roadmap.md
```

Incluye el plan para reemplazar mocks por API/RAG, QR seguros, ranking realtime
y providers reales de voz.

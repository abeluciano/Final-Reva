type BarcodeDetectorConstructor = {
  new (options?: { formats?: string[] }): BarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
};

type BarcodeDetector = {
  detect: (image: CanvasImageSource) => Promise<DetectedBarcode[]>;
};

type DetectedBarcode = {
  rawValue: string;
};

type WindowWithBarcodeDetector = Window & {
  BarcodeDetector?: BarcodeDetectorConstructor;
};

export interface QrScannerSession {
  stop: () => void;
}

export interface StartQrScannerOptions {
  video: HTMLVideoElement;
  onDetect: (code: string) => void;
  onStatus: (message: string) => void;
  onError: (message: string) => void;
}

export function isBarcodeDetectorAvailable(): boolean {
  return Boolean((window as WindowWithBarcodeDetector).BarcodeDetector);
}

export async function startQrScanner(
  options: StartQrScannerOptions,
): Promise<QrScannerSession> {
  const { video, onDetect, onError, onStatus } = options;

  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Camara no disponible en este navegador.");
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: "environment" },
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
  });
  const detector = createBarcodeDetector();
  let stopped = false;
  let animationFrameId = 0;
  let lastScanAt = 0;
  let isDetecting = false;

  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await video.play();

  if (!detector) {
    onStatus(
      "Camara activa, pero este navegador no tiene detector QR nativo. Usa el codigo manual.",
    );
  } else {
    onStatus("Camara activa. Apunta al QR grande de la estacion.");
  }

  const stop = (): void => {
    stopped = true;
    window.cancelAnimationFrame(animationFrameId);
    stream.getTracks().forEach((track) => track.stop());
    video.pause();
    video.srcObject = null;
  };

  const scanFrame = async (): Promise<void> => {
    if (!detector || stopped || isDetecting) {
      return;
    }

    isDetecting = true;

    try {
      const detections = await detector.detect(video);
      const detectedCode = detections.find((item) => item.rawValue)?.rawValue;

      if (detectedCode) {
        onDetect(detectedCode);
        stop();
      }
    } catch {
      onError(
        "No se pudo leer el QR desde la camara. Puedes ingresar el codigo manual.",
      );
    } finally {
      isDetecting = false;
    }
  };

  const tick = (timestamp: number): void => {
    if (stopped) {
      return;
    }

    if (detector && timestamp - lastScanAt > 450) {
      lastScanAt = timestamp;
      void scanFrame();
    }

    animationFrameId = window.requestAnimationFrame(tick);
  };

  animationFrameId = window.requestAnimationFrame(tick);

  return { stop };
}

function createBarcodeDetector(): BarcodeDetector | undefined {
  const BarcodeDetectorClass = (window as WindowWithBarcodeDetector).BarcodeDetector;

  if (!BarcodeDetectorClass) {
    return undefined;
  }

  try {
    return new BarcodeDetectorClass({ formats: ["qr_code"] });
  } catch {
    return new BarcodeDetectorClass();
  }
}


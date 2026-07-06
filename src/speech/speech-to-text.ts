type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

type WindowWithSpeechRecognition = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionResultEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

export function canUseSpeechToText(): boolean {
  const speechWindow = window as WindowWithSpeechRecognition;
  return Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition);
}

export function speechToText(): Promise<string> {
  const speechWindow = window as WindowWithSpeechRecognition;
  const Recognition =
    speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;

  if (!Recognition) {
    return Promise.reject(new Error("Microfono/STT no disponible."));
  }

  return new Promise((resolve, reject) => {
    const recognition = new Recognition();
    let resolved = false;

    recognition.lang = "es-PE";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      resolved = true;
      resolve(event.results[0]?.[0]?.transcript ?? "");
      recognition.stop();
    };
    recognition.onerror = () => {
      reject(new Error("No se pudo reconocer la voz."));
    };
    recognition.onend = () => {
      if (!resolved) {
        reject(new Error("No se pudo reconocer la voz."));
      }
    };
    recognition.start();
  });
}


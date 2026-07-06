export function canSpeakText(): boolean {
  return "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

export function speakText(text: string, voiceProfile?: string): Promise<void> {
  if (!canSpeakText()) {
    return Promise.reject(new Error("TTS no disponible en este navegador."));
  }

  window.speechSynthesis.cancel();

  return new Promise((resolve, reject) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-PE";
    utterance.rate = voiceProfile === "firm-calm" ? 0.92 : 0.96;
    utterance.pitch = voiceProfile === "gentle-teacher" ? 1.08 : 1;
    utterance.onend = () => resolve();
    utterance.onerror = () => reject(new Error("No se pudo reproducir el audio."));
    window.speechSynthesis.speak(utterance);
  });
}

export function stopSpeaking(): void {
  if (canSpeakText()) {
    window.speechSynthesis.cancel();
  }
}


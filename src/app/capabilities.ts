import type { BrowserCapabilities } from "../game/types";

type WindowWithSpeechRecognition = Window & {
  SpeechRecognition?: unknown;
  webkitSpeechRecognition?: unknown;
  BarcodeDetector?: unknown;
};

type NavigatorWithXr = Navigator & {
  xr?: unknown;
};

export function detectBrowserCapabilities(): BrowserCapabilities {
  const speechWindow = window as WindowWithSpeechRecognition;
  const xrNavigator = navigator as NavigatorWithXr;

  return {
    webXr: Boolean(xrNavigator.xr),
    mediaDevices: Boolean(navigator.mediaDevices?.getUserMedia),
    barcodeDetector: Boolean(speechWindow.BarcodeDetector),
    speechRecognition: Boolean(
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition,
    ),
    speechSynthesis: "speechSynthesis" in window,
  };
}

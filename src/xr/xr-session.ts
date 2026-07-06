import type { AFrameSceneElement } from "../scene/aframe-setup";

export async function enterBestEffortImmersiveMode(): Promise<string> {
  const scene = document.querySelector("a-scene") as AFrameSceneElement | null;

  if (!scene) {
    throw new Error("La escena 3D todavia no esta montada.");
  }

  if (scene.enterAR) {
    await scene.enterAR();
    return "Intentando entrar en modo immersive-ar.";
  }

  if (scene.enterVR) {
    await scene.enterVR();
    return "Intentando entrar en modo immersive-vr.";
  }

  throw new Error("A-Frame no expuso entrada inmersiva en este navegador.");
}


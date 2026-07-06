export interface XrSupportStatus {
  hasNavigatorXr: boolean;
  immersiveAr: boolean;
  immersiveVr: boolean;
  recommendedMode: "immersive-ar" | "immersive-vr" | "web-fallback";
  message: string;
}

type NavigatorWithXr = Navigator & {
  xr?: {
    isSessionSupported?: (mode: string) => Promise<boolean>;
  };
};

export async function getXrSupportStatus(): Promise<XrSupportStatus> {
  const xr = (navigator as NavigatorWithXr).xr;

  if (!xr?.isSessionSupported) {
    return {
      hasNavigatorXr: false,
      immersiveAr: false,
      immersiveVr: false,
      recommendedMode: "web-fallback",
      message: "WebXR no esta disponible; usando modo web normal.",
    };
  }

  const [immersiveAr, immersiveVr] = await Promise.all([
    xr.isSessionSupported("immersive-ar").catch(() => false),
    xr.isSessionSupported("immersive-vr").catch(() => false),
  ]);

  return {
    hasNavigatorXr: true,
    immersiveAr,
    immersiveVr,
    recommendedMode: immersiveAr
      ? "immersive-ar"
      : immersiveVr
        ? "immersive-vr"
        : "web-fallback",
    message: immersiveAr
      ? "immersive-ar disponible."
      : immersiveVr
        ? "immersive-vr disponible; AR queda en fallback."
        : "WebXR existe, pero no hay sesion inmersiva disponible.",
  };
}


declare module "aframe";

declare const AFRAME:
  | {
      registerComponent: (name: string, definition: Record<string, unknown>) => void;
      components?: Record<string, unknown>;
    }
  | undefined;


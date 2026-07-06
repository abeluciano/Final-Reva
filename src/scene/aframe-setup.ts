import "aframe";

type AFrameElement = HTMLElement & {
  object3D?: {
    visible: boolean;
    position?: {
      set: (x: number, y: number, z: number) => void;
    };
  };
  sceneEl?: AFrameSceneElement;
};

export type AFrameSceneElement = HTMLElement & {
  enterAR?: () => Promise<void> | void;
  enterVR?: () => Promise<void> | void;
};

const componentRegistry = AFRAME?.components ?? {};

if (AFRAME && !componentRegistry["saint-model-fallback"]) {
  AFRAME.registerComponent("saint-model-fallback", {
    schema: {
      fallback: { type: "selector" },
    },
    init: function init(this: {
      el: AFrameElement;
      data: { fallback?: AFrameElement };
    }) {
      const fallback = this.data.fallback;

      this.el.addEventListener("model-loaded", () => {
        if (fallback?.object3D) {
          fallback.object3D.visible = false;
        }
      });

      this.el.addEventListener("model-error", () => {
        if (fallback?.object3D) {
          fallback.object3D.visible = true;
        }
      });
    },
  });
}

if (AFRAME && !componentRegistry["face-camera"]) {
  AFRAME.registerComponent("face-camera", {
    tick: function tick(this: { el: AFrameElement }) {
      const camera = this.el.sceneEl?.querySelector("[camera]") as
        | AFrameElement
        | null;

      if (!camera?.object3D || !this.el.object3D) {
        return;
      }

      this.el.object3D.position?.set(0, 1.65, -2);
    },
  });
}


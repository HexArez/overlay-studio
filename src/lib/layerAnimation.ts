import type {
  LayerAnimation,
  LayerAnimationKeyframe,
} from "../types/studio";

export function defaultLayerAnimation(): LayerAnimation {
  return {
    enabled: false,
    duration: 5,
    loop: true,
    yoyo: false,
    keyframes: [],
  };
}

export function parseLayerAnimation(raw: string): LayerAnimation {
  try {
    const parsed = JSON.parse(raw || "{}") as Partial<LayerAnimation>;
    const keyframes = Array.isArray(parsed.keyframes)
      ? parsed.keyframes
          .map((keyframe) => ({
            id: String(keyframe?.id || crypto.randomUUID()),
            time: Math.max(
              0,
              Math.min(Number(parsed.duration || 5), Number(keyframe?.time) || 0)
            ),
            x: Number(keyframe?.x) || 0,
            y: Number(keyframe?.y) || 0,
            scale: Number(keyframe?.scale) || 1,
            rotation: Number(keyframe?.rotation) || 0,
            opacity: Math.max(
              0,
              Math.min(
                1,
                keyframe?.opacity === undefined
                  ? 1
                  : Number(keyframe.opacity)
              )
            ),
            ease: String(keyframe?.ease || "power2.inOut"),
          }))
          .sort((a, b) => a.time - b.time)
      : [];
    return {
      enabled: parsed.enabled === true,
      duration: Math.max(0.1, Number(parsed.duration) || 5),
      loop: parsed.loop !== false,
      yoyo: parsed.yoyo === true,
      keyframes,
    };
  } catch {
    return defaultLayerAnimation();
  }
}

export function makeKeyframe(
  time: number,
  values: Partial<LayerAnimationKeyframe> = {}
): LayerAnimationKeyframe {
  return {
    id: crypto.randomUUID(),
    time,
    x: values.x ?? 0,
    y: values.y ?? 0,
    scale: values.scale ?? 1,
    rotation: values.rotation ?? 0,
    opacity: values.opacity ?? 1,
    ease: values.ease ?? "power2.inOut",
  };
}

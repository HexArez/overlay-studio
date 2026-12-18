import type {
  IconLayerProps,
  WidgetLayerProps,
  ImageLayerProps,
  LayerType,
  TextLayerProps,
  VideoLayerProps,
  WebcamLayerProps,
} from "../types/studio";

export const DEFAULT_TEXT_PROPS: TextLayerProps = {
  text: "Nuevo Texto",
  fontFamily: "Inter, system-ui, sans-serif",
  fontSize: 42,
  fontWeight: "700",
  color: "#ffffff",
  textAlign: "left",
  textShadow: true,
  textShadowValue: "0 2px 10px rgba(0,0,0,0.85)",
};

export const DEFAULT_IMAGE_PROPS: ImageLayerProps = {
  src: "",
  assetFilename: "",
  objectFit: "contain",
};

export const DEFAULT_VIDEO_PROPS: VideoLayerProps = {
  src: "",
  assetFilename: "",
  objectFit: "contain",
  loop: true,
  muted: true,
};

export const DEFAULT_WEBCAM_PROPS: WebcamLayerProps = {
  label: "Webcam",
  mirror: false,
  borderRadius: 8,
};

export const DEFAULT_ICON_PROPS: IconLayerProps = {
  iconName: "lucide:sparkles",
  color: "#f97316",
};

export const DEFAULT_WIDGET_PROPS: WidgetLayerProps = {
  widgetType: "goal_bar",
  fontSize: 18,
  dateFontSize: 16,
  backgroundTransparent: true,
  backgroundOpacity: 0,
  title: "Meta de Seguidores",
  current: 35,
  target: 50,
  format24: true,
  showDate: true,
  countdownSeconds: 300,
  countdownRunning: true,
  text: "SÍGUENOS · ¡Bienvenidos al directo!",
  backgroundColor: "transparent",
  barColor: "#f97316",
  textColor: "#ffffff",
};

export function getDefaultPropsJson(type: LayerType): string {
  switch (type) {
    case "text":
      return JSON.stringify(DEFAULT_TEXT_PROPS);
    case "image":
      return JSON.stringify(DEFAULT_IMAGE_PROPS);
    case "video":
      return JSON.stringify(DEFAULT_VIDEO_PROPS);
    case "webcam":
      return JSON.stringify(DEFAULT_WEBCAM_PROPS);
    case "icon":
      return JSON.stringify(DEFAULT_ICON_PROPS);
    case "widget":
      return JSON.stringify(DEFAULT_WIDGET_PROPS);
  }
}

export function parseJsonSafe<T extends object>(raw: string, defaults: T): T {
  try {
    const parsed = JSON.parse(raw || "{}");
    if (parsed && typeof parsed === "object") {
      return { ...defaults, ...parsed };
    }
  } catch {
    // fallback to defaults
  }
  return { ...defaults };
}

export function parseTextProps(raw: string): TextLayerProps {
  return parseJsonSafe(raw, DEFAULT_TEXT_PROPS);
}

export function parseImageProps(raw: string): ImageLayerProps {
  return parseJsonSafe(raw, DEFAULT_IMAGE_PROPS);
}

export function parseVideoProps(raw: string): VideoLayerProps {
  return parseJsonSafe(raw, DEFAULT_VIDEO_PROPS);
}

export function parseWebcamProps(raw: string): WebcamLayerProps {
  return parseJsonSafe(raw, DEFAULT_WEBCAM_PROPS);
}

export function parseIconProps(raw: string): IconLayerProps {
  return parseJsonSafe(raw, DEFAULT_ICON_PROPS);
}

export function parseWidgetProps(raw: string): WidgetLayerProps {
  return parseJsonSafe(raw, DEFAULT_WIDGET_PROPS);
}

export type LayerType = "image" | "video" | "text" | "webcam" | "icon" | "widget";

export type EditorMode = "scenes" | "alerts" | "widgets" | "effects" | "live";

export type EditorTool =
  | "select"
  | "text"
  | "image"
  | "video"
  | "icon"
  | "webcam"
  | "pan";

export interface Project {
  id: string;
  name: string;
  thumbnail: string;
  updated_at: string;
}

export interface Scene {
  id: string;
  project_id: string;
  name: string;
  width: number;
  height: number;
}

export interface Layer {
  id: string;
  scene_id: string;
  type: LayerType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  z_index: number;
  visible: boolean;
  locked: boolean;
  properties_json: string;
  applied_effect_ids_json: string;
  animation_json: string;
}

export interface CssEffect {
  id: string;
  name: string;
  category: string;
  css_code: string;
  is_builtin: boolean;
}

export interface AlertConfig {
  id: string;
  project_id: string;
  event_type: string;
  media_url: string;
  audio_url: string;
  volume: number;
  duration: number;
  message_template: string;
  styles_json: string;
}

export interface ProjectBundle {
  projects: Project[];
  active_project: Project;
  scenes: Scene[];
  layers: Layer[];
  css_effects: CssEffect[];
  alerts: AlertConfig[];
}

export interface SaveProjectPayload {
  project_id: string;
  project_name: String | string;
  scenes: Scene[];
  layers: Layer[];
}

export interface ServerStatus {
  running: boolean;
  port: number;
  url: string;
  obs_clients: number;
}

export interface AssetInfo {
  filename: string;
  original_name: string;
  url: string;
  kind: "image" | "video" | "audio" | string;
  size_bytes: number;
}

export interface TextLayerProps {
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  color: string;
  textAlign: "left" | "center" | "right";
  textShadow: boolean;
  textShadowValue: string;
}

export interface ImageLayerProps {
  src: string;
  assetFilename: string;
  objectFit: "contain" | "cover" | "fill";
}

export interface VideoLayerProps {
  src: string;
  assetFilename: string;
  objectFit: "contain" | "cover" | "fill";
  loop: boolean;
  muted: boolean;
}

export interface WebcamLayerProps {
  label: string;
  mirror: boolean;
  borderRadius: number;
}

export interface IconLayerProps {
  iconName: string;
  color: string;
}

export interface WidgetLayerProps {
  widgetType: "goal_bar" | "clock" | "countdown" | "ticker";
  fontSize: number;
  dateFontSize: number;
  backgroundTransparent: boolean;
  backgroundOpacity: number;
  title: string;
  current: number;
  target: number;
  format24: boolean;
  showDate: boolean;
  countdownSeconds: number;
  countdownRunning: boolean;
  text: string;
  backgroundColor: string;
  barColor: string;
  textColor: string;
}

export interface LayerAnimationKeyframe {
  id: string;
  time: number;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  ease: string;
}

export interface LayerAnimation {
  enabled: boolean;
  duration: number;
  loop: boolean;
  yoyo: boolean;
  keyframes: LayerAnimationKeyframe[];
}

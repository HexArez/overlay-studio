import type { LayerAnimation, LayerType } from "../types/studio";

export type TemplateFormat = "horizontal" | "vertical";
export type TemplateCategory = "Iniciando" | "Jugando" | "Charlando" | "Pausa" | "Fin";

export interface TemplateLayerSpec {
  type: LayerType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  properties?: Record<string, unknown>;
  effectIds?: string[];
  animation?: LayerAnimation;
  opacity?: number;
}

export interface SceneTemplate {
  id: string;
  name: string;
  description: string;
  format: TemplateFormat;
  category: TemplateCategory;
  width: number;
  height: number;
  layers: TemplateLayerSpec[];
}

const text = (
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  textValue: string,
  fontSize: number,
  color = "#ffffff",
  effectIds: string[] = [],
): TemplateLayerSpec => ({
  type: "text",
  name,
  x,
  y,
  width,
  height,
  properties: {
    text: textValue,
    fontFamily: "Inter, system-ui, sans-serif",
    fontSize,
    fontWeight: "800",
    color,
    textAlign: "center",
    textShadow: true,
    textShadowValue: "0 4px 18px rgba(0,0,0,0.9)",
  },
  effectIds,
});

const icon = (
  name: string,
  x: number,
  y: number,
  size: number,
  iconName: string,
  color = "#f97316",
  effectIds: string[] = [],
): TemplateLayerSpec => ({
  type: "icon",
  name,
  x,
  y,
  width: size,
  height: size,
  properties: { iconName, color },
  effectIds,
});

const webcam = (
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  effectIds: string[] = ["builtin-neon-orange"],
): TemplateLayerSpec => ({
  type: "webcam",
  name,
  x,
  y,
  width,
  height,
  properties: { label: "Webcam", mirror: false, borderRadius: 18 },
  effectIds,
});

const widget = (
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  properties: Record<string, unknown>,
): TemplateLayerSpec => ({
  type: "widget",
  name,
  x,
  y,
  width,
  height,
  properties,
});

export const sceneTemplates: SceneTemplate[] = [
  {
    id: "starting-horizontal",
    name: "Iniciando Stream",
    description: "Pantalla de espera oscura con cuenta regresiva y ticker social.",
    format: "horizontal",
    category: "Iniciando",
    width: 1920,
    height: 1080,
    layers: [
      text("Fondo oscuro", 960, 540, 1920, 1080, "", 1, "#09090b", ["builtin-liquid-rgb"]),
      text("Titulo principal", 960, 360, 1500, 180, "EL DIRECTO COMIENZA PRONTO", 82),
      icon("Gaming", 960, 610, 220, "game-icons:gamepad", "#f97316", ["builtin-soft-float"]),
      widget("Cuenta regresiva", 960, 790, 620, 150, {
        widgetType: "countdown", title: "Comenzamos en", countdownSeconds: 300, countdownRunning: true,
        fontSize: 58, dateFontSize: 18, backgroundTransparent: false, backgroundOpacity: 0.82,
        backgroundColor: "#18181b", barColor: "#f97316", textColor: "#ffffff",
      }),
      widget("Ticker redes", 960, 1030, 1920, 70, {
        widgetType: "ticker", text: "TWITCH · YOUTUBE · KICK · INSTAGRAM · TIKTOK",
        fontSize: 24, backgroundTransparent: false, backgroundColor: "#09090b", textColor: "#f97316",
      }),
    ],
  },
  {
    id: "gameplay-horizontal",
    name: "Jugando / Gameplay HUD",
    description: "Lienzo limpio con webcam compacta y meta superior.",
    format: "horizontal",
    category: "Jugando",
    width: 1920,
    height: 1080,
    layers: [
      text("Fondo", 960, 540, 1920, 1080, "", 1, "#09090b", ["builtin-frosted-glass"]),
      webcam("Webcam gameplay", 240, 860, 420, 236),
      widget("Meta", 360, 70, 620, 110, {
        widgetType: "goal_bar", title: "Meta de Seguidores", current: 35, target: 50,
        fontSize: 20, backgroundTransparent: false, backgroundColor: "#18181b", barColor: "#f97316", textColor: "#ffffff",
      }),
      icon("Twitch", 1690, 74, 72, "simple-icons:twitch", "#9146ff"),
      icon("YouTube", 1770, 74, 72, "simple-icons:youtube", "#ff0033"),
      text("Area de juego", 1120, 540, 1320, 760, "ÁREA PRINCIPAL DE JUEGO", 36, "#52525b"),
    ],
  },
  {
    id: "chat-horizontal",
    name: "Charlando / Just Chatting",
    description: "Webcam grande y panel lateral de chat e información.",
    format: "horizontal",
    category: "Charlando",
    width: 1920,
    height: 1080,
    layers: [
      text("Fondo", 960, 540, 1920, 1080, "", 1, "#09090b"),
      webcam("Webcam principal", 575, 540, 1150, 650),
      text("Panel lateral", 1535, 540, 650, 900, "CHAT · INFO · ENLACES", 32, "#a1a1aa", ["builtin-frosted-glass"]),
      widget("Reloj", 1690, 80, 240, 90, {
        widgetType: "clock", title: "AHORA", format24: true, showDate: true,
        fontSize: 30, dateFontSize: 12, backgroundTransparent: false, backgroundColor: "#18181b", textColor: "#ffffff",
      }),
      widget("Meta suscriptores", 1690, 790, 360, 120, {
        widgetType: "goal_bar", title: "Meta de Suscriptores", current: 18, target: 25,
        fontSize: 18, backgroundTransparent: false, backgroundColor: "#18181b", barColor: "#f97316", textColor: "#ffffff",
      }),
    ],
  },
  {
    id: "pause-horizontal",
    name: "Pausa / Vuelvo Enseguida",
    description: "Diseño minimalista con pausa y ticker informativo.",
    format: "horizontal",
    category: "Pausa",
    width: 1920,
    height: 1080,
    layers: [
      text("Fondo", 960, 540, 1920, 1080, "", 1, "#09090b"),
      icon("Pausa", 960, 430, 220, "lucide:coffee", "#f97316", ["builtin-dynamic-heartbeat"]),
      text("Mensaje", 960, 650, 1500, 150, "VOLVEMOS EN UNOS MINUTOS", 70),
      widget("Ticker pausa", 960, 1030, 1920, 70, {
        widgetType: "ticker", text: "GRACIAS POR ESPERAR · ESTAMOS EN PAUSA · ¡VOLVEMOS PRONTO!",
        fontSize: 24, backgroundTransparent: false, backgroundColor: "#18181b", textColor: "#f97316",
      }),
    ],
  },
  {
    id: "ending-horizontal",
    name: "Fin del Stream",
    description: "Pantalla de cierre con redes sociales y créditos.",
    format: "horizontal",
    category: "Fin",
    width: 1920,
    height: 1080,
    layers: [
      text("Fondo", 960, 540, 1920, 1080, "", 1, "#09090b", ["builtin-liquid-rgb"]),
      text("Agradecimiento", 960, 380, 1600, 180, "¡GRACIAS POR PASARTE!", 78),
      icon("Twitch", 610, 620, 100, "simple-icons:twitch", "#9146ff"),
      icon("Kick", 790, 620, 100, "simple-icons:kick", "#53fc18"),
      icon("YouTube", 970, 620, 100, "simple-icons:youtube", "#ff0033"),
      icon("Instagram", 1150, 620, 100, "simple-icons:instagram", "#e4405f"),
      icon("TikTok", 1330, 620, 100, "simple-icons:tiktok", "#25f4ee"),
      text("Creditos", 960, 820, 1500, 100, "SÍGUEME EN MIS REDES · NOS VEMOS PRONTO", 32),
    ],
  },
  {
    id: "starting-vertical",
    name: "Iniciando Live",
    description: "Composición vertical con cuenta regresiva prominente.",
    format: "vertical",
    category: "Iniciando",
    width: 1080,
    height: 1920,
    layers: [
      text("Fondo", 540, 960, 1080, 1920, "", 1, "#09090b", ["builtin-liquid-rgb"]),
      text("Titulo", 540, 420, 900, 260, "EN VIVO\nEN BREVE", 78),
      widget("Cuenta", 540, 920, 820, 300, {
        widgetType: "countdown", title: "Comenzamos en", countdownSeconds: 300, countdownRunning: true,
        fontSize: 82, dateFontSize: 24, backgroundTransparent: false, backgroundOpacity: 0.82,
        backgroundColor: "#18181b", barColor: "#f97316", textColor: "#ffffff",
      }),
      icon("TikTok", 400, 1450, 180, "simple-icons:tiktok", "#25f4ee", ["builtin-soft-float"]),
      icon("Instagram", 680, 1450, 180, "simple-icons:instagram", "#e4405f", ["builtin-soft-float"]),
      widget("Ticker vertical", 540, 1830, 1080, 90, {
        widgetType: "ticker", text: "SÍGUEME · ACTIVA LAS NOTIFICACIONES",
        fontSize: 22, backgroundTransparent: false, backgroundColor: "#09090b", textColor: "#f97316",
      }),
    ],
  },
  {
    id: "dual-gameplay-vertical",
    name: "Gameplay + Cámara Dual",
    description: "Cámara superior y área vertical libre para gameplay.",
    format: "vertical",
    category: "Jugando",
    width: 1080,
    height: 1920,
    layers: [
      text("Fondo", 540, 960, 1080, 1920, "", 1, "#09090b"),
      webcam("Cámara superior", 540, 310, 1080, 620, ["builtin-neon-orange"]),
      text("Area inferior", 540, 1280, 1080, 1120, "ÁREA DE JUEGO VERTICAL", 38, "#52525b"),
      widget("Meta divisoria", 540, 820, 720, 120, {
        widgetType: "goal_bar", title: "Meta del Live", current: 35, target: 50,
        fontSize: 20, backgroundTransparent: false, backgroundColor: "#18181b", barColor: "#f97316", textColor: "#ffffff",
      }),
    ],
  },
  {
    id: "chat-vertical",
    name: "Charlando Full-Screen",
    description: "Webcam completa con controles seguros en la zona inferior.",
    format: "vertical",
    category: "Charlando",
    width: 1080,
    height: 1920,
    layers: [
      webcam("Webcam pantalla completa", 540, 960, 1080, 1920, ["builtin-frosted-glass"]),
      widget("Reloj superior", 230, 120, 260, 100, {
        widgetType: "clock", title: "EN VIVO", format24: true, showDate: false,
        fontSize: 26, dateFontSize: 12, backgroundTransparent: false, backgroundOpacity: 0.7,
        backgroundColor: "#18181b", textColor: "#ffffff",
      }),
      widget("Meta inferior", 540, 1580, 720, 120, {
        widgetType: "goal_bar", title: "Meta de Seguidores", current: 35, target: 50,
        fontSize: 18, backgroundTransparent: false, backgroundOpacity: 0.8,
        backgroundColor: "#18181b", barColor: "#f97316", textColor: "#ffffff",
      }),
      icon("TikTok", 340, 1780, 80, "simple-icons:tiktok", "#25f4ee"),
      icon("Instagram", 740, 1780, 80, "simple-icons:instagram", "#e4405f"),
    ],
  },
  {
    id: "pause-vertical",
    name: "Pausa / BRB",
    description: "Tarjeta central y cuenta regresiva corta.",
    format: "vertical",
    category: "Pausa",
    width: 1080,
    height: 1920,
    layers: [
      text("Fondo", 540, 960, 1080, 1920, "", 1, "#09090b"),
      text("Tarjeta cristal", 540, 960, 820, 900, "", 1, "#ffffff", ["builtin-frosted-glass"]),
      icon("Pausa vertical", 540, 700, 220, "lucide:coffee", "#f97316", ["builtin-dynamic-heartbeat"]),
      text("Mensaje BRB", 540, 980, 700, 180, "UN SEGUNDO,\nYA VUELVO", 64),
      widget("Cuenta corta", 540, 1320, 620, 180, {
        widgetType: "countdown", title: "Volvemos en", countdownSeconds: 120, countdownRunning: true,
        fontSize: 62, dateFontSize: 18, backgroundTransparent: true, backgroundColor: "transparent", textColor: "#ffffff",
      }),
    ],
  },
  {
    id: "ending-vertical",
    name: "Fin de Transmisión",
    description: "Cierre vertical limpio con recordatorio para seguir.",
    format: "vertical",
    category: "Fin",
    width: 1080,
    height: 1920,
    layers: [
      text("Fondo", 540, 960, 1080, 1920, "", 1, "#09090b", ["builtin-liquid-rgb"]),
      text("Agradecimiento", 540, 520, 900, 300, "¡GRACIAS\nPOR EL APOYO!", 72),
      icon("Seguir cuenta", 540, 980, 260, "simple-icons:tiktok", "#25f4ee", ["builtin-soft-float"]),
      text("Recordatorio", 540, 1250, 850, 180, "SÍGUEME PARA MÁS DIRECTOS", 38),
      widget("Ticker fin", 540, 1830, 1080, 90, {
        widgetType: "ticker", text: "TIKTOK · INSTAGRAM · NO TE PIERDAS EL PRÓXIMO LIVE",
        fontSize: 22, backgroundTransparent: false, backgroundColor: "#09090b", textColor: "#f97316",
      }),
    ],
  },
];

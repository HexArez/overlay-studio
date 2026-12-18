import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Clock3,
  Copy,
  LayoutGrid,
  Radio,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { useStudioStore } from "../store/useStudioStore";
import { apiHideCountdown, apiPlaySound, apiSetLiveTimer } from "../lib/tauri";
import type { EditorMode } from "../types/studio";

const MODE_INFO: Record<
  Exclude<EditorMode, "scenes">,
  { title: string; phase: string; desc: string; icon: typeof Bell }
> = {
  alerts: {
    title: "Estudio de Alertas",
    phase: "Fase 6",
    desc: "Configuración de eventos (Follow, Sub, Donación, Raid) y cola FIFO en Rust sin solapamientos.",
    icon: Bell,
  },
  widgets: {
    title: "Widgets Dinámicos",
    phase: "Fases siguientes",
    desc: "Contadores, barras de meta y chat local integrados en el servidor Axum.",
    icon: LayoutGrid,
  },
  effects: {
    title: "Colección de Efectos CSS",
    phase: "Fase 4",
    desc: "Galería de 8 presets animados (Neón Naranja, Glitch, Cristal Esmerilado, etc.) + taller CSS en vivo.",
    icon: Sparkles,
  },
  live: {
    title: "Panel En Directo (Stream Deck Local)",
    phase: "Fase 6",
    desc: "Botonera de disparo instantáneo vía WebSocket para alertas y sonidos en tiempo real.",
    icon: Radio,
  },
};

export function ModePlaceholderViews({
  mode,
}: {
  mode: Exclude<EditorMode, "scenes">;
}) {
  const setMode = useStudioStore((s) => s.setMode);
  const info = MODE_INFO[mode];
  const Icon = info.icon;

  return (
    <div className="flex-1 h-full bg-[#09090b] studio-canvas-grid flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded border border-white/[0.08] bg-[#121215] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-100">
            <Icon className="w-4 h-4 text-[#f97316]" />
            <span>{info.title}</span>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-[#f97316]/15 border border-[#f97316]/40 text-[10px] font-medium text-[#f97316]">
            {info.phase}
          </span>
        </div>
        <p className="text-[11px] text-zinc-400 leading-relaxed">{info.desc}</p>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setMode("scenes")}
            className="h-7 px-3 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-[#f97316] text-[11px] text-zinc-200 cursor-pointer"
          >
            Volver al Editor de Escenas
          </button>
        </div>
      </div>
    </div>
  );
}

const EVENT_TYPES = [
  { id: "follow", label: "Nuevo Seguidor" },
  { id: "sub", label: "Suscripción" },
  { id: "donation", label: "Donación" },
  { id: "raid", label: "Raid" },
] as const;

export function AlertsStudioView() {
  const activeProject = useStudioStore((s) => s.activeProject);
  const alerts = useStudioStore((s) => s.alerts);
  const saveAlert = useStudioStore((s) => s.saveAlert);
  const deleteAlert = useStudioStore((s) => s.deleteAlert);
  const triggerAlert = useStudioStore((s) => s.triggerAlert);
  const importAssetViaDialog = useStudioStore((s) => s.importAssetViaDialog);
  const [eventType, setEventType] = useState<string>("follow");
  const [apiHelpOpen, setApiHelpOpen] = useState(false);

  const selected = useMemo(
    () => alerts.find((alert) => alert.event_type === eventType) ?? null,
    [alerts, eventType]
  );
  const [draft, setDraft] = useState(() => ({
    id: `alert-${crypto.randomUUID()}`,
    media_url: "",
    audio_url: "",
    volume: 0.8,
    duration: 5,
    message_template: "¡Gracias {user}!",
    styles_json: JSON.stringify({
      textColor: "#ffffff",
      accentColor: "#f97316",
      textSize: 42,
      entry: "bounce",
    }),
  }));

  useEffect(() => {
    if (selected) {
      setDraft({
        id: selected.id,
        media_url: selected.media_url,
        audio_url: selected.audio_url,
        volume: selected.volume,
        duration: selected.duration,
        message_template: selected.message_template,
        styles_json: selected.styles_json,
      });
    } else {
      setDraft((current) => ({
        ...current,
        id: `alert-${crypto.randomUUID()}`,
        media_url: "",
        audio_url: "",
        volume: 0.8,
        duration: 5,
        message_template: "¡Gracias {user}!",
        styles_json: JSON.stringify({
          textColor: "#ffffff",
          accentColor: "#f97316",
          textSize: 42,
          entry: "bounce",
        }),
      }));
    }
  }, [selected]);

  const styles = useMemo(() => {
    try {
      return JSON.parse(draft.styles_json || "{}");
    } catch {
      return {};
    }
  }, [draft.styles_json]);

  const setStyle = (key: string, value: unknown) => {
    setDraft((state) => ({
      ...state,
      styles_json: JSON.stringify({ ...styles, [key]: value }),
    }));
  };

  const save = async () => {
    if (!activeProject) return;
    await saveAlert({
      id: draft.id,
      project_id: activeProject.id,
      event_type: eventType,
      media_url: draft.media_url,
      audio_url: draft.audio_url,
      volume: draft.volume,
      duration: draft.duration,
      message_template: draft.message_template,
      styles_json: draft.styles_json,
    });
  };

  const testAlert = async () => {
    if (!activeProject) return;
    await triggerAlert(
      {
        id: draft.id,
        project_id: activeProject.id,
        event_type: eventType,
        media_url: draft.media_url,
        audio_url: draft.audio_url,
        volume: draft.volume,
        duration: draft.duration,
        message_template: draft.message_template,
        styles_json: draft.styles_json,
      },
      "HexArez",
      "5",
      "3"
    );
  };

  return (
    <div className="flex-1 min-h-0 flex overflow-hidden bg-[#09090b]">
      <aside className="w-[220px] border-r border-white/[0.08] bg-[#121215] p-2">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-2">Tipo de evento</div>
        <div className="space-y-1">
          {EVENT_TYPES.map((event) => (
                <div
                  key={event.id}
                  className={`w-full h-8 px-2 rounded border text-[11px] flex items-center gap-2 ${
                    eventType === event.id
                      ? "border-[#f97316]/60 bg-[#f97316]/15 text-zinc-100"
                      : "border-white/[0.08] bg-[#1c1c21] text-zinc-400"
                  }`}
                >
                  <button type="button" onClick={() => setEventType(event.id)} className="flex-1 flex items-center gap-2 h-full text-left">
                    <Bell className="w-3.5 h-3.5" />{event.label}
                  </button>
                  <input
                    type="checkbox"
                    aria-label={`Activar ${event.label}`}
                    checked={(() => {
                      const item = alerts.find((alert) => alert.event_type === event.id);
                      if (!item) return true;
                      try { return JSON.parse(item.styles_json || "{}").enabled !== false; } catch { return true; }
                    })()}
                    onChange={async (e) => {
                      const item = alerts.find((alert) => alert.event_type === event.id);
                      const base = item ?? {
                        id: `alert-${crypto.randomUUID()}`,
                        project_id: activeProject?.id ?? "",
                        event_type: event.id,
                        media_url: "",
                        audio_url: "",
                        volume: 0.8,
                        duration: 5,
                        message_template: event.id === "donation" ? "¡Gracias {user} por los {amount}!" : "¡Gracias {user}!",
                        styles_json: "{}",
                      };
                      let styles: Record<string, unknown> = {};
                      try { styles = JSON.parse(base.styles_json || "{}"); } catch {}
                      await saveAlert({ ...base, styles_json: JSON.stringify({ ...styles, enabled: e.target.checked }) });
                    }}
                    className="accent-[#f97316]"
                  />
                </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setApiHelpOpen((open) => !open)}
          className="w-full h-7 mt-2 rounded border border-[#f97316]/40 bg-[#f97316]/10 text-[#f97316] text-[10px]"
        >
          Conectar Bot Externo (API Local)
        </button>
      </aside>

      <main className="flex-1 min-w-0 p-3 overflow-y-auto">
        <div className="max-w-3xl space-y-2">
          {apiHelpOpen && (
            <div className="rounded border border-[#f97316]/30 bg-[#121215] p-2 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-zinc-200">API Local para bots</span>
                <button
                  type="button"
                  onClick={() => void navigator.clipboard.writeText("http://localhost:3456/api/trigger-alert")}
                  className="h-6 px-2 rounded border border-white/[0.08] bg-[#1c1c21] text-[10px] flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Copiar URL
                </button>
              </div>
              <code className="block text-[10px] text-[#f97316] break-all">POST http://localhost:3456/api/trigger-alert</code>
              <pre className="p-1.5 rounded bg-[#09090b] border border-white/[0.08] text-[9px] text-zinc-400 overflow-x-auto select-text">{`{"event_type":"follow","user":"NombreUsuario","amount":"5","months":"3","message":"Mensaje opcional"}`}</pre>
              <code className="block text-[9px] text-zinc-500 select-text">GET http://localhost:3456/api/trigger-alert?event_type=sub&amp;user=Test</code>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">Imagen / video</label>
              <button type="button" onClick={async () => {
                const asset = await importAssetViaDialog("any");
                if (asset) setDraft((s) => ({ ...s, media_url: asset.url }));
              }} className="h-7 w-full rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-300">
                {draft.media_url ? "Cambiar multimedia..." : "Asignar multimedia..."}
              </button>
            </div>
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1">Sonido</label>
              <button type="button" onClick={async () => {
                const asset = await importAssetViaDialog("any");
                if (asset) setDraft((s) => ({ ...s, audio_url: asset.url }));
              }} className="h-7 w-full rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-300">
                {draft.audio_url ? "Cambiar sonido..." : "Asignar sonido..."}
              </button>
            </div>
          </div>

          <label className="block text-[10px] text-zinc-400">
            Volumen {Math.round(draft.volume * 100)}%
            <input type="range" min="0" max="1" step="0.05" value={draft.volume} onChange={(e) => setDraft((s) => ({ ...s, volume: Number(e.target.value) }))} className="w-full accent-[#f97316]" />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[10px] text-zinc-400">Duración (s)
              <input type="number" min="1" value={draft.duration} onChange={(e) => setDraft((s) => ({ ...s, duration: Math.max(1, Number(e.target.value) || 1) }))} className="h-7 w-full mt-1 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100" />
            </label>
            <label className="text-[10px] text-zinc-400">Animación
              <select value={styles.entry || "bounce"} onChange={(e) => setStyle("entry", e.target.value)} className="h-7 w-full mt-1 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100">
                <option value="bounce">Entrada con Rebote</option>
                <option value="slide">Deslizar</option>
                <option value="fade">Fundido</option>
              </select>
            </label>
          </div>

          <label className="block text-[10px] text-zinc-400">Plantilla de mensaje
            <textarea value={draft.message_template} onChange={(e) => setDraft((s) => ({ ...s, message_template: e.target.value }))} className="h-16 w-full mt-1 p-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 resize-none" />
            <span className="text-zinc-500">Variables: {"{user}"} {"{amount}"} {"{months}"}</span>
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="text-[10px] text-zinc-400">Color texto
              <input type="color" value={styles.textColor || "#ffffff"} onChange={(e) => setStyle("textColor", e.target.value)} className="h-7 w-full mt-1" />
            </label>
            <label className="text-[10px] text-zinc-400">Acento
              <input type="color" value={styles.accentColor || "#f97316"} onChange={(e) => setStyle("accentColor", e.target.value)} className="h-7 w-full mt-1" />
            </label>
            <label className="text-[10px] text-zinc-400">Tamaño
              <input type="number" min="10" value={styles.textSize || 42} onChange={(e) => setStyle("textSize", Number(e.target.value))} className="h-7 w-full mt-1 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100" />
            </label>
          </div>

          <div className="h-[150px] rounded border border-white/[0.08] bg-[#09090b] studio-canvas-grid flex items-center justify-center overflow-hidden">
            <div
              className="max-w-[80%] px-5 py-3 rounded-lg border-2 text-center shadow-2xl"
              style={{
                borderColor: styles.accentColor || "#f97316",
                background: "rgba(18,18,21,0.88)",
                color: styles.textColor || "#ffffff",
              }}
            >
              {draft.media_url && (
                <div className="text-[10px] text-zinc-500 mb-1 truncate">Multimedia asignada</div>
              )}
              <div
                className="font-extrabold"
                style={{ fontSize: styles.textSize || 42 }}
              >
                {(draft.message_template || "¡Gracias {user}!").replace("{user}", "HexArez").replace("{amount}", "5").replace("{months}", "3")}
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => void save()} className="h-8 px-3 rounded bg-[#f97316] text-zinc-950 text-[11px] font-semibold">Guardar Alerta</button>
            <button type="button" onClick={() => void testAlert()} className="h-8 px-3 rounded border border-[#f97316]/50 bg-[#f97316]/10 text-[#f97316] text-[11px]">Probar Alerta</button>
            {selected && <button type="button" onClick={() => void deleteAlert(selected.id)} className="h-8 w-8 rounded border border-white/[0.08] text-red-400 flex items-center justify-center"><Trash2 className="w-3.5 h-3.5" /></button>}
          </div>
        </div>
      </main>
    </div>
  );
}

const WIDGET_CATALOG = [
  { id: "goal_bar", label: "Barra de Meta", desc: "Seguidores / Subs" },
  { id: "clock", label: "Reloj y Fecha", desc: "Hora local en vivo" },
  { id: "countdown", label: "Cuenta Regresiva", desc: "Empezamos en..." },
  { id: "ticker", label: "Cinta de Noticias", desc: "Marquee desplazable" },
] as const;

export function WidgetsStudioView() {
  const [selected, setSelected] = useState<(typeof WIDGET_CATALOG)[number]["id"]>("goal_bar");
  const [draft, setDraft] = useState({
    title: "Meta de Seguidores",
    fontSize: 18,
    dateFontSize: 16,
    backgroundTransparent: true,
    backgroundOpacity: 0,
    current: 35,
    target: 50,
    format24: true,
    showDate: true,
    countdownSeconds: 300,
    text: "SÍGUENOS · ¡Bienvenidos al directo!",
    backgroundColor: "#121215",
    barColor: "#f97316",
    textColor: "#ffffff",
  });
  const addLayer = useStudioStore((s) => s.addLayer);
  const setMode = useStudioStore((s) => s.setMode);
  const selectLayer = useStudioStore((s) => s.selectLayer);

  const chooseWidget = (id: (typeof WIDGET_CATALOG)[number]["id"]) => {
    setSelected(id);
    if (id === "goal_bar") setDraft((d) => ({ ...d, title: "Meta de Seguidores", fontSize: 18 }));
    if (id === "clock") setDraft((d) => ({ ...d, title: "Hora Actual", fontSize: 36, dateFontSize: 16 }));
    if (id === "countdown") setDraft((d) => ({ ...d, title: "Empezamos en", fontSize: 36 }));
    if (id === "ticker") setDraft((d) => ({ ...d, title: "Noticias", fontSize: 18 }));
  };

  const addToScene = () => {
    addLayer("widget", {
      customName: draft.title,
      width: selected === "ticker" ? 720 : selected === "goal_bar" ? 520 : 420,
      height: selected === "ticker" ? 80 : selected === "goal_bar" ? 140 : 220,
      properties: {
        widgetType: selected,
        fontSize: draft.fontSize,
        dateFontSize: draft.dateFontSize,
        backgroundTransparent: draft.backgroundTransparent,
        backgroundOpacity: draft.backgroundOpacity,
        title: draft.title,
        current: draft.current,
        target: draft.target,
        format24: draft.format24,
        showDate: draft.showDate,
        countdownSeconds: draft.countdownSeconds,
        countdownRunning: true,
        text: draft.text,
        backgroundColor: draft.backgroundColor,
        barColor: draft.barColor,
        textColor: draft.textColor,
      },
    });
    const state = useStudioStore.getState();
    const newest = [...state.layers].filter((l) => l.scene_id === state.activeSceneId).sort((a, b) => b.z_index - a.z_index)[0];
    if (newest) selectLayer(newest.id);
    setMode("scenes");
  };

  const pct = draft.target > 0 ? Math.max(0, Math.min(100, (draft.current / draft.target) * 100)) : 0;
  const previewTime = new Date();

  return (
    <div className="flex-1 min-h-0 flex overflow-hidden bg-[#09090b]">
      <aside className="w-[220px] shrink-0 border-r border-white/[0.08] bg-[#121215] p-2">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-2">Catálogo Offline</div>
        <div className="space-y-1">
          {WIDGET_CATALOG.map((widget) => (
            <button
              key={widget.id}
              type="button"
              onClick={() => chooseWidget(widget.id)}
              className={`w-full h-[58px] px-2 rounded border text-left ${
                selected === widget.id
                  ? "border-[#f97316]/60 bg-[#f97316]/15"
                  : "border-white/[0.08] bg-[#1c1c21] hover:border-white/20"
              }`}
            >
              <div className="text-[11px] font-semibold text-zinc-100">{widget.label}</div>
              <div className="text-[9px] text-zinc-500 mt-0.5">{widget.desc}</div>
            </button>
          ))}
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-3 overflow-y-auto">
        <div className="max-w-3xl space-y-2">
          <div className="h-[180px] rounded border border-white/[0.08] bg-[#09090b] studio-canvas-grid flex items-center justify-center overflow-hidden p-4">
            <div className="w-[420px] h-[130px] rounded-lg overflow-hidden" style={{ background: draft.backgroundTransparent ? "transparent" : draft.backgroundColor, color: draft.textColor, opacity: 1 }}>
              {selected === "goal_bar" && (
                <div className="h-full p-4 flex flex-col justify-center">
                  <div className="flex justify-between font-semibold mb-3" style={{ fontSize: `${draft.fontSize}px` }}><span>{draft.title}</span><span>{draft.current}/{draft.target} · {Math.round(pct)}%</span></div>
                  <div className="h-6 rounded overflow-hidden bg-white/10"><div className="h-full transition-all" style={{ width: `${pct}%`, background: draft.barColor }} /></div>
                </div>
              )}
              {selected === "clock" && (
                <div className="h-full flex flex-col items-center justify-center font-mono">
                  <div className="font-bold" style={{ fontSize: `${draft.fontSize}px` }}>{previewTime.toLocaleTimeString([], { hour12: !draft.format24 })}</div>
                  {draft.showDate && <div className="mt-1 opacity-80" style={{ fontSize: `${draft.dateFontSize}px` }}>{previewTime.toLocaleDateString()}</div>}
                </div>
              )}
              {selected === "countdown" && (
                <div className="h-full flex flex-col items-center justify-center">
                  <div className="text-[11px] opacity-75 mb-1">{draft.title}</div>
                  <div className="font-mono font-bold" style={{ color: draft.barColor, fontSize: `${draft.fontSize}px` }}>{Math.floor(draft.countdownSeconds / 60)}:{String(draft.countdownSeconds % 60).padStart(2, "0")}</div>
                </div>
              )}
              {selected === "ticker" && (
                <div className="h-full flex items-center overflow-hidden">
                  <div className="widget-ticker whitespace-nowrap font-semibold" style={{ fontSize: `${draft.fontSize}px` }}><span>{draft.text}</span><span className="mx-12">{draft.text}</span></div>
                </div>
              )}
            </div>
          </div>

          <label className="block text-[10px] text-zinc-400">Título
            <input type="text" value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} className="h-7 w-full mt-0.5 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100" />
          </label>

          <label className="block text-[10px] text-zinc-400">Tamaño de fuente (px)
            <input type="number" min="8" max="200" value={draft.fontSize} onChange={(e) => setDraft((d) => ({ ...d, fontSize: Math.max(8, Math.min(200, Number(e.target.value) || 8)) }))} className="h-7 w-full mt-0.5 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100" />
          </label>

          {selected === "goal_bar" && (
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[10px] text-zinc-400">Valor actual<input type="number" min="0" value={draft.current} onChange={(e) => setDraft((d) => ({ ...d, current: Math.max(0, Number(e.target.value) || 0) }))} className="h-7 w-full mt-0.5 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px]" /></label>
              <label className="text-[10px] text-zinc-400">Objetivo<input type="number" min="1" value={draft.target} onChange={(e) => setDraft((d) => ({ ...d, target: Math.max(1, Number(e.target.value) || 1) }))} className="h-7 w-full mt-0.5 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px]" /></label>
            </div>
          )}
          {selected === "clock" && (
            <div className="grid grid-cols-2 gap-2">
              <label className="h-7 px-2 rounded border border-white/[0.08] bg-[#1c1c21] flex items-center justify-between text-[10px] text-zinc-400">Formato 24 horas<input type="checkbox" checked={draft.format24} onChange={(e) => setDraft((d) => ({ ...d, format24: e.target.checked }))} className="accent-[#f97316]" /></label>
              <label className="h-7 px-2 rounded border border-white/[0.08] bg-[#1c1c21] flex items-center justify-between text-[10px] text-zinc-400">Mostrar fecha<input type="checkbox" checked={draft.showDate} onChange={(e) => setDraft((d) => ({ ...d, showDate: e.target.checked }))} className="accent-[#f97316]" /></label>
            </div>
          )}
          {selected === "countdown" && (
            <label className="block text-[10px] text-zinc-400">Duración (segundos)<input type="number" min="0" value={draft.countdownSeconds} onChange={(e) => setDraft((d) => ({ ...d, countdownSeconds: Math.max(0, Number(e.target.value) || 0) }))} className="h-7 w-full mt-0.5 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px]" /></label>
          )}
          {selected === "ticker" && (
            <label className="block text-[10px] text-zinc-400">Texto del ticker<textarea value={draft.text} onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))} className="h-16 w-full mt-0.5 p-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] resize-none" /></label>
          )}
          {selected === "clock" && (
            <label className="block text-[10px] text-zinc-400">Tamaño de fecha (px)
              <input type="number" min="8" max="120" value={draft.dateFontSize} onChange={(e) => setDraft((d) => ({ ...d, dateFontSize: Math.max(8, Math.min(120, Number(e.target.value) || 8)) }))} className="h-7 w-full mt-0.5 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100" />
            </label>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="h-7 px-2 rounded border border-white/[0.08] bg-[#1c1c21] flex items-center justify-between text-[10px] text-zinc-400">
              Fondo transparente
              <input type="checkbox" checked={draft.backgroundTransparent} onChange={(e) => setDraft((d) => ({ ...d, backgroundTransparent: e.target.checked, backgroundOpacity: e.target.checked ? 0 : d.backgroundOpacity }))} className="accent-[#f97316]" />
            </label>
            {!draft.backgroundTransparent && (
              <label className="text-[10px] text-zinc-400">Opacidad fondo
                <input type="range" min="0" max="100" value={Math.round(draft.backgroundOpacity * 100)} onChange={(e) => setDraft((d) => ({ ...d, backgroundOpacity: Number(e.target.value) / 100 }))} className="w-full accent-[#f97316]" />
              </label>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(["backgroundColor", "barColor", "textColor"] as const).map((field) => (
              <label key={field} className="text-[10px] text-zinc-400">{field === "backgroundColor" ? "Fondo" : field === "barColor" ? "Acento" : "Texto"}
                <input type="color" value={draft[field]} onChange={(e) => setDraft((d) => ({ ...d, [field]: e.target.value }))} className="h-7 w-full mt-0.5" />
              </label>
            ))}
          </div>

          <button type="button" onClick={addToScene} className="h-8 px-4 rounded bg-[#f97316] text-zinc-950 text-[11px] font-semibold">Añadir a la Escena Actual</button>
        </div>
      </main>
    </div>
  );
}

export function LiveStudioView() {
  const alerts = useStudioStore((s) => s.alerts);
  const scenes = useStudioStore((s) => s.scenes);
  const activeSceneId = useStudioStore((s) => s.activeSceneId);
  const selectScene = useStudioStore((s) => s.selectScene);
  const triggerAlert = useStudioStore((s) => s.triggerAlert);
  const importAssetViaDialog = useStudioStore((s) => s.importAssetViaDialog);
  const [seconds, setSeconds] = useState(300);
  const [countdownBase, setCountdownBase] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [soundboard, setSoundboard] = useState<{ name: string; url: string }[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("overlay-studio-soundboard") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!timerRunning || seconds <= 0) return;
    const timer = window.setInterval(() => {
      setSeconds((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timerRunning, seconds]);

  useEffect(() => {
    if (!activeSceneId) return;
    void apiSetLiveTimer(activeSceneId, seconds, timerRunning);
  }, [activeSceneId, seconds, timerRunning]);

  useEffect(() => {
    if (!timerRunning || seconds !== 0 || !activeSceneId) return;
    const timeout = window.setTimeout(() => {
      void apiHideCountdown(activeSceneId);
      setTimerRunning(false);
    }, 3000);
    return () => window.clearTimeout(timeout);
  }, [activeSceneId, seconds, timerRunning]);

  const playSound = async (assetUrl: string) => {
    try {
      if (activeSceneId) await apiPlaySound(activeSceneId, assetUrl, 0.8);
    } catch (err) {
      toast.error(`No se pudo reproducir el sonido: ${String(err)}`);
    }
  };

  const addSound = async () => {
    const asset = await importAssetViaDialog("any");
    if (!asset) return;
    const next = [...soundboard, { name: asset.original_name, url: asset.url }];
    setSoundboard(next);
    localStorage.setItem("overlay-studio-soundboard", JSON.stringify(next));
  };

  const formatTime = () => {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return `${minutes}:${remainder.toString().padStart(2, "0")}`;
  };

  const hideCountdown = () => {
    setTimerRunning(false);
    if (activeSceneId) void apiHideCountdown(activeSceneId);
  };

  const resetCountdown = () => {
    setTimerRunning(false);
    setSeconds(countdownBase);
    if (activeSceneId) void apiHideCountdown(activeSceneId);
  };

  return (
    <div className="flex-1 h-full bg-[#09090b] p-3 overflow-y-auto">
      <div className="grid grid-cols-12 gap-2">
        <section className="col-span-8 rounded border border-white/[0.08] bg-[#121215] p-2">
          <div className="text-xs font-semibold text-zinc-200 mb-2">Alertas</div>
          <div className="grid grid-cols-4 gap-2">
            {[
              ["follow", "Probar Follow", "¡Gracias {user} por seguir el canal!"],
              ["sub", "Probar Sub", "¡Gracias {user} por suscribirte {months} meses!"],
              ["donation", "Probar Donación", "¡Gracias {user} por la donación de {amount}!"],
              ["raid", "Probar Raid", "¡Bienvenidos raiders de {user}!"],
            ].map(([eventType, label, message]) => {
              const configured = alerts.find((alert) => alert.event_type === eventType);
              const alert = configured ?? {
                id: `live-${eventType}`,
                project_id: "",
                event_type: eventType,
                media_url: "",
                audio_url: "",
                volume: 0.8,
                duration: 5,
                message_template: message,
                styles_json: JSON.stringify({ textColor: "#ffffff", accentColor: "#f97316", textSize: 42, entry: "bounce" }),
              };
              return (
              <button key={eventType} type="button" onClick={() => void triggerAlert(alert, "HexArez", "5", "3")} className="h-20 rounded border border-[#f97316]/40 bg-[#f97316]/10 hover:bg-[#f97316]/20 text-[11px] font-semibold text-zinc-100">
                <Bell className="w-5 h-5 mx-auto mb-1 text-[#f97316]" />
                {label}
              </button>
              );
            })}
          </div>
        </section>

        <section className="col-span-4 rounded border border-white/[0.08] bg-[#121215] p-2">
          <div className="text-xs font-semibold text-zinc-200 mb-2 flex items-center gap-1"><Clock3 className="w-3.5 h-3.5 text-[#f97316]" />Cuenta regresiva</div>
          <div className="text-3xl font-mono text-center text-[#f97316] mb-2">{formatTime()}</div>
          <div className="grid grid-cols-3 gap-1">
            {[60, 300, 600].map((value) => <button key={value} type="button" onClick={() => { setCountdownBase(value); setSeconds(value); setTimerRunning(false); }} className="h-7 rounded bg-[#1c1c21] border border-white/[0.08] text-[10px]">{value / 60} min</button>)}
          </div>
          <button type="button" onClick={() => setTimerRunning((value) => !value)} className="h-7 w-full mt-1 rounded bg-[#f97316] text-zinc-950 text-[10px] font-semibold">
            {timerRunning ? "Pausar" : "Mostrar / Iniciar"}
          </button>
          <div className="grid grid-cols-2 gap-1 mt-1">
            <button type="button" onClick={resetCountdown} className="h-7 rounded bg-[#1c1c21] border border-white/[0.08] text-[10px] text-zinc-300">Reiniciar</button>
            <button type="button" onClick={hideCountdown} className="h-7 rounded bg-red-950/40 border border-red-500/30 text-[10px] text-red-300">Ocultar de OBS</button>
          </div>
        </section>

        <section className="col-span-6 rounded border border-white/[0.08] bg-[#121215] p-2">
          <div className="text-xs font-semibold text-zinc-200 mb-2">Cambiar escena</div>
          <div className="grid grid-cols-3 gap-2">
            {scenes.map((scene) => (
              <button key={scene.id} type="button" onClick={() => selectScene(scene.id)} className={`h-14 rounded border text-[11px] ${scene.id === activeSceneId ? "border-[#f97316] bg-[#f97316]/15 text-zinc-100" : "border-white/[0.08] bg-[#1c1c21] text-zinc-400"}`}>
                {scene.name}
              </button>
            ))}
          </div>
        </section>

        <section className="col-span-6 rounded border border-white/[0.08] bg-[#121215] p-2">
          <div className="text-xs font-semibold text-zinc-200 mb-2 flex items-center gap-1"><Volume2 className="w-3.5 h-3.5 text-[#f97316]" />Soundboard</div>
          <button type="button" onClick={() => void addSound()} className="h-7 w-full mb-2 rounded border border-[#f97316]/50 bg-[#f97316]/10 text-[#f97316] text-[10px] font-semibold">+ Añadir Sonido</button>
          <div className="grid grid-cols-3 gap-2">
            {soundboard.map((sound) => (
              <button key={sound.url} type="button" onClick={() => void playSound(sound.url)} className="h-10 rounded border border-white/[0.08] bg-[#1c1c21] text-[10px] truncate px-2">{sound.name}</button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

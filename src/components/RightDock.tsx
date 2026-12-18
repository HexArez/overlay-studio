import { useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from "lucide-react";
import { parseAppliedEffectIds } from "../lib/effectCompiler";
import {
  parseIconProps,
  parseImageProps,
  parseTextProps,
  parseVideoProps,
  parseWebcamProps,
  parseWidgetProps,
} from "../lib/layerProps";
import { useStudioStore } from "../store/useStudioStore";
import type { Layer } from "../types/studio";

const FONT_FAMILIES = [
  { label: "Inter", value: "Inter, system-ui, sans-serif" },
  { label: "Montserrat", value: "Montserrat, sans-serif" },
  { label: "Oswald", value: "Oswald, sans-serif" },
  { label: "Impact", value: "Impact, Haettenschweiler, sans-serif" },
  { label: "Roboto Mono", value: "'Roboto Mono', monospace" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
];

function TypeSpecificInspector({ layer }: { layer: Layer }) {
  const updateLayerProperties = useStudioStore((s) => s.updateLayerProperties);
  const importAssetViaDialog = useStudioStore((s) => s.importAssetViaDialog);
  const disabled = layer.locked;

  if (layer.type === "text") {
    const props = parseTextProps(layer.properties_json);
    return (
      <div className="pt-2 border-t border-white/[0.08] space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Propiedades de Texto
        </div>

        <div>
          <label className="text-[10px] text-zinc-400 block mb-0.5">
            Contenido
          </label>
          <textarea
            rows={2}
            disabled={disabled}
            value={props.text}
            onChange={(e) =>
              updateLayerProperties(layer.id, { text: e.target.value })
            }
            className="w-full p-1.5 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316] resize-none disabled:opacity-50"
          />
        </div>

        <div>
          <label className="text-[10px] text-zinc-400 block mb-0.5">
            Tipografía
          </label>
          <select
            disabled={disabled}
            value={props.fontFamily}
            onChange={(e) =>
              updateLayerProperties(layer.id, { fontFamily: e.target.value })
            }
            className="h-7 w-full px-1.5 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316] disabled:opacity-50"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.label} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">
              Tamaño (px)
            </label>
            <input
              type="number"
              min={8}
              max={300}
              disabled={disabled}
              value={props.fontSize}
              onChange={(e) =>
                updateLayerProperties(layer.id, {
                  fontSize: Math.max(8, Number(e.target.value) || 16),
                })
              }
              className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] font-mono text-zinc-100 outline-none focus:border-[#f97316] disabled:opacity-50"
            />
          </div>

          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">
              Peso
            </label>
            <select
              disabled={disabled}
              value={props.fontWeight}
              onChange={(e) =>
                updateLayerProperties(layer.id, { fontWeight: e.target.value })
              }
              className="h-7 w-full px-1.5 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316] disabled:opacity-50"
            >
              <option value="400">Regular (400)</option>
              <option value="600">SemiBold (600)</option>
              <option value="700">Bold (700)</option>
              <option value="800">ExtraBold (800)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 items-end">
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">
              Color Hex
            </label>
            <div className="flex items-center gap-1">
              <input
                type="color"
                disabled={disabled}
                value={props.color}
                onChange={(e) =>
                  updateLayerProperties(layer.id, { color: e.target.value })
                }
                className="h-7 w-7 p-0.5 rounded bg-[#1c1c21] border border-white/[0.08] cursor-pointer shrink-0"
              />
              <input
                type="text"
                disabled={disabled}
                value={props.color}
                onChange={(e) =>
                  updateLayerProperties(layer.id, { color: e.target.value })
                }
                className="h-7 w-full px-1.5 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] font-mono text-zinc-100 outline-none focus:border-[#f97316] disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">
              Alineación
            </label>
            <div className="h-7 grid grid-cols-3 rounded overflow-hidden border border-white/[0.08] bg-[#1c1c21]">
              {(
                [
                  ["left", AlignLeft],
                  ["center", AlignCenter],
                  ["right", AlignRight],
                ] as const
              ).map(([align, Icon]) => (
                <button
                  key={align}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    updateLayerProperties(layer.id, { textAlign: align })
                  }
                  className={`flex items-center justify-center cursor-pointer ${
                    props.textAlign === align
                      ? "bg-[#f97316] text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="flex items-center justify-between h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] cursor-pointer">
          <span className="text-[11px] text-zinc-300">Sombra de texto</span>
          <input
            type="checkbox"
            disabled={disabled}
            checked={props.textShadow}
            onChange={(e) =>
              updateLayerProperties(layer.id, { textShadow: e.target.checked })
            }
            className="accent-[#f97316]"
          />
        </label>
      </div>
    );
  }

  if (layer.type === "image") {
    const props = parseImageProps(layer.properties_json);
    return (
      <div className="pt-2 border-t border-white/[0.08] space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Propiedades de Imagen
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => void importAssetViaDialog("image", layer.id)}
          className="h-7 w-full px-2 rounded bg-[#f97316] hover:bg-orange-600 text-zinc-950 font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{props.src ? "Cambiar Imagen..." : "Importar Imagen..."}</span>
        </button>
        {props.assetFilename && (
          <div className="text-[10px] text-zinc-400 font-mono truncate">
            Archivo: {props.assetFilename}
          </div>
        )}
        <div>
          <label className="text-[10px] text-zinc-400 block mb-0.5">
            Ajuste (Object Fit)
          </label>
          <select
            disabled={disabled}
            value={props.objectFit}
            onChange={(e) =>
              updateLayerProperties(layer.id, { objectFit: e.target.value })
            }
            className="h-7 w-full px-1.5 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316]"
          >
            <option value="contain">Contener (Contain)</option>
            <option value="cover">Cubrir (Cover)</option>
            <option value="fill">Estirar (Fill)</option>
          </select>
        </div>
      </div>
    );
  }

  if (layer.type === "video") {
    const props = parseVideoProps(layer.properties_json);
    return (
      <div className="pt-2 border-t border-white/[0.08] space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Propiedades de Video
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => void importAssetViaDialog("video", layer.id)}
          className="h-7 w-full px-2 rounded bg-[#f97316] hover:bg-orange-600 text-zinc-950 font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{props.src ? "Cambiar Video..." : "Importar Video..."}</span>
        </button>
        {props.assetFilename && (
          <div className="text-[10px] text-zinc-400 font-mono truncate">
            Archivo: {props.assetFilename}
          </div>
        )}
        <div>
          <label className="text-[10px] text-zinc-400 block mb-0.5">
            Ajuste (Object Fit)
          </label>
          <select
            disabled={disabled}
            value={props.objectFit}
            onChange={(e) =>
              updateLayerProperties(layer.id, { objectFit: e.target.value })
            }
            className="h-7 w-full px-1.5 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316]"
          >
            <option value="contain">Contener (Contain)</option>
            <option value="cover">Cubrir (Cover)</option>
            <option value="fill">Estirar (Fill)</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex items-center justify-between h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] cursor-pointer">
            <span className="text-[11px] text-zinc-300">Bucle</span>
            <input
              type="checkbox"
              disabled={disabled}
              checked={props.loop}
              onChange={(e) =>
                updateLayerProperties(layer.id, { loop: e.target.checked })
              }
              className="accent-[#f97316]"
            />
          </label>
          <label className="flex items-center justify-between h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] cursor-pointer">
            <span className="text-[11px] text-zinc-300">Mute</span>
            <input
              type="checkbox"
              disabled={disabled}
              checked={props.muted}
              onChange={(e) =>
                updateLayerProperties(layer.id, { muted: e.target.checked })
              }
              className="accent-[#f97316]"
            />
          </label>
        </div>
      </div>
    );
  }

  if (layer.type === "webcam") {
    const props = parseWebcamProps(layer.properties_json);
    return (
      <div className="pt-2 border-t border-white/[0.08] space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Propiedades de Webcam
        </div>
        <div>
          <label className="text-[10px] text-zinc-400 block mb-0.5">
            Etiqueta
          </label>
          <input
            type="text"
            disabled={disabled}
            value={props.label}
            onChange={(e) =>
              updateLayerProperties(layer.id, { label: e.target.value })
            }
            className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316]"
          />
        </div>
        <div className="grid grid-cols-2 gap-1.5 items-end">
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">
              Radio Borde (px)
            </label>
            <input
              type="number"
              min={0}
              max={200}
              disabled={disabled}
              value={props.borderRadius}
              onChange={(e) =>
                updateLayerProperties(layer.id, {
                  borderRadius: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] font-mono text-zinc-100 outline-none focus:border-[#f97316]"
            />
          </div>
          <label className="flex items-center justify-between h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] cursor-pointer">
            <span className="text-[11px] text-zinc-300">Espejo</span>
            <input
              type="checkbox"
              disabled={disabled}
              checked={props.mirror}
              onChange={(e) =>
                updateLayerProperties(layer.id, { mirror: e.target.checked })
              }
              className="accent-[#f97316]"
            />
          </label>
        </div>
      </div>
    );
  }

  if (layer.type === "icon") {
    const props = parseIconProps(layer.properties_json);
    return (
      <div className="pt-2 border-t border-white/[0.08] space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Propiedades de Icono
        </div>
        <div>
          <label className="text-[10px] text-zinc-400 block mb-0.5">
            ID Iconify
          </label>
          <input
            type="text"
            disabled={disabled}
            value={props.iconName}
            onChange={(e) =>
              updateLayerProperties(layer.id, { iconName: e.target.value })
            }
            className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] font-mono text-zinc-100 outline-none focus:border-[#f97316]"
          />
        </div>
        <div>
          <label className="text-[10px] text-zinc-400 block mb-0.5">
            Color (si aplica)
          </label>
          <div className="flex items-center gap-1">
            <input
              type="color"
              disabled={disabled}
              value={props.color}
              onChange={(e) =>
                updateLayerProperties(layer.id, { color: e.target.value })
              }
              className="h-7 w-7 p-0.5 rounded bg-[#1c1c21] border border-white/[0.08] cursor-pointer shrink-0"
            />
            <input
              type="text"
              disabled={disabled}
              value={props.color}
              onChange={(e) =>
                updateLayerProperties(layer.id, { color: e.target.value })
              }
              className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] font-mono text-zinc-100 outline-none focus:border-[#f97316]"
            />
          </div>
        </div>
      </div>
    );
  }

  if (layer.type === "widget") {
    const props = parseWidgetProps(layer.properties_json);
    return (
      <div className="pt-2 border-t border-white/[0.08] space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Propiedades de Widget
        </div>
        <label className="block text-[10px] text-zinc-400">
          Título / Texto
          <input
            type="text"
            disabled={disabled}
            value={props.title}
            onChange={(e) => updateLayerProperties(layer.id, { title: e.target.value })}
            className="h-7 w-full mt-0.5 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100"
          />
        </label>
        <label className="block text-[10px] text-zinc-400">
          Tamaño de texto (px)
          <input
            type="number"
            min="8"
            max="200"
            disabled={disabled}
            value={props.fontSize || 18}
            onChange={(e) =>
              updateLayerProperties(layer.id, {
                fontSize: Math.max(8, Math.min(200, Number(e.target.value) || 8)),
              })
            }
            className="h-7 w-full mt-0.5 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100"
          />
        </label>
        {props.widgetType === "clock" && (
          <label className="block text-[10px] text-zinc-400">
            Tamaño de fecha (px)
            <input
              type="number"
              min="8"
              max="120"
              disabled={disabled}
              value={props.dateFontSize || 16}
              onChange={(e) =>
                updateLayerProperties(layer.id, {
                  dateFontSize: Math.max(8, Math.min(120, Number(e.target.value) || 8)),
                })
              }
              className="h-7 w-full mt-0.5 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100"
            />
          </label>
        )}
        <div className="grid grid-cols-2 gap-1.5">
          <label className="h-7 px-2 rounded border border-white/[0.08] bg-[#1c1c21] flex items-center justify-between text-[10px] text-zinc-400">
            Fondo transparente
            <input
              type="checkbox"
              disabled={disabled}
              checked={props.backgroundTransparent !== false}
              onChange={(e) =>
                updateLayerProperties(layer.id, {
                  backgroundTransparent: e.target.checked,
                  backgroundOpacity: e.target.checked ? 0 : 0.85,
                })
              }
              className="accent-[#f97316]"
            />
          </label>
          {props.backgroundTransparent === false && (
            <label className="text-[10px] text-zinc-400">
              Opacidad fondo
              <input
                type="range"
                min="0"
                max="100"
                disabled={disabled}
                value={Math.round((props.backgroundOpacity ?? 0.85) * 100)}
                onChange={(e) =>
                  updateLayerProperties(layer.id, {
                    backgroundOpacity: Number(e.target.value) / 100,
                  })
                }
                className="w-full accent-[#f97316]"
              />
            </label>
          )}
        </div>

        {props.widgetType === "goal_bar" && (
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" disabled={disabled} onClick={() => updateLayerProperties(layer.id, { current: Math.max(0, props.current - 1) })} className="h-7 rounded border border-white/[0.08] bg-[#1c1c21] text-[11px]">-1 Meta</button>
            <button type="button" disabled={disabled} onClick={() => updateLayerProperties(layer.id, { current: props.current + 1 })} className="h-7 rounded border border-[#f97316]/50 bg-[#f97316]/10 text-[#f97316] text-[11px]">+1 Meta</button>
            <label className="text-[10px] text-zinc-400">Actual
              <input type="number" min="0" disabled={disabled} value={props.current} onChange={(e) => updateLayerProperties(layer.id, { current: Math.max(0, Number(e.target.value) || 0) })} className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100" />
            </label>
            <label className="text-[10px] text-zinc-400">Objetivo
              <input type="number" min="1" disabled={disabled} value={props.target} onChange={(e) => updateLayerProperties(layer.id, { target: Math.max(1, Number(e.target.value) || 1) })} className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100" />
            </label>
          </div>
        )}

        {props.widgetType === "countdown" && (
          <div className="grid grid-cols-2 gap-1.5">
            <label className="text-[10px] text-zinc-400">Segundos
              <input type="number" min="0" disabled={disabled} value={props.countdownSeconds} onChange={(e) => updateLayerProperties(layer.id, { countdownSeconds: Math.max(0, Number(e.target.value) || 0) })} className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100" />
            </label>
            <button type="button" disabled={disabled} onClick={() => updateLayerProperties(layer.id, { countdownRunning: !props.countdownRunning })} className="h-7 mt-[14px] rounded border border-[#f97316]/50 bg-[#f97316]/10 text-[#f97316] text-[11px]">
              {props.countdownRunning ? "Pausar" : "Iniciar"}
            </button>
          </div>
        )}

        {props.widgetType === "ticker" && (
          <label className="block text-[10px] text-zinc-400">Texto continuo
            <textarea rows={2} disabled={disabled} value={props.text} onChange={(e) => updateLayerProperties(layer.id, { text: e.target.value })} className="w-full mt-0.5 p-1.5 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 resize-none" />
          </label>
        )}

        {props.widgetType === "clock" && (
          <div className="grid grid-cols-2 gap-1.5">
            <label className="h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] flex items-center justify-between text-[10px] text-zinc-400">24 horas
              <input type="checkbox" checked={props.format24} disabled={disabled} onChange={(e) => updateLayerProperties(layer.id, { format24: e.target.checked })} className="accent-[#f97316]" />
            </label>
            <label className="h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] flex items-center justify-between text-[10px] text-zinc-400">Fecha
              <input type="checkbox" checked={props.showDate} disabled={disabled} onChange={(e) => updateLayerProperties(layer.id, { showDate: e.target.checked })} className="accent-[#f97316]" />
            </label>
          </div>
        )}
      </div>
    );
  }

  return null;
}

function LayerEffectsSection({ layer }: { layer: Layer }) {
  const cssEffects = useStudioStore((s) => s.cssEffects);
  const toggleLayerEffect = useStudioStore((s) => s.toggleLayerEffect);
  const activeIds = parseAppliedEffectIds(layer.applied_effect_ids_json);

  return (
    <div className="pt-2 border-t border-white/[0.08] space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-[#f97316]" />
          Efectos Activos
        </span>
        <span className="text-[10px] font-mono text-[#f97316]">
          {activeIds.length}
        </span>
      </div>

      <div className="space-y-1">
        {cssEffects.map((eff) => {
          const enabled = activeIds.includes(eff.id);
          return (
            <button
              key={eff.id}
              type="button"
              disabled={layer.locked}
              onClick={() => toggleLayerEffect(layer.id, eff.id)}
              className={`w-full h-7 px-2 rounded border flex items-center justify-between gap-2 text-[11px] cursor-pointer transition-colors disabled:opacity-45 ${
                enabled
                  ? "bg-[#f97316]/15 border-[#f97316]/60 text-zinc-100"
                  : "bg-[#1c1c21] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <span className="truncate">{eff.name}</span>
              <span
                className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                  enabled ? "bg-[#f97316] justify-end" : "bg-zinc-700 justify-start"
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-white shadow" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function RightDock() {
  const rightDockOpen = useStudioStore((s) => s.panels.rightDockOpen);
  const scenes = useStudioStore((s) => s.scenes);
  const activeSceneId = useStudioStore((s) => s.activeSceneId);
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);

  const selectLayer = useStudioStore((s) => s.selectLayer);
  const updateLayer = useStudioStore((s) => s.updateLayer);
  const addLayer = useStudioStore((s) => s.addLayer);
  const duplicateSelectedLayer = useStudioStore((s) => s.duplicateSelectedLayer);
  const deleteSelectedLayer = useStudioStore((s) => s.deleteSelectedLayer);
  const moveLayerZ = useStudioStore((s) => s.moveLayerZ);
  const toggleLayerVisibility = useStudioStore((s) => s.toggleLayerVisibility);
  const toggleLayerLock = useStudioStore((s) => s.toggleLayerLock);
  const renameLayer = useStudioStore((s) => s.renameLayer);

  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  if (!rightDockOpen) return null;

  const activeScene = scenes.find((s) => s.id === activeSceneId);
  const sceneLayers = layers
    .filter((l) => l.scene_id === activeSceneId)
    .sort((a, b) => b.z_index - a.z_index);

  const selectedLayer = sceneLayers.find((l) => l.id === selectedLayerId);

  const commitRename = () => {
    if (editingLayerId && draftName.trim()) {
      renameLayer(editingLayerId, draftName);
    }
    setEditingLayerId(null);
  };

  return (
    <aside className="w-[270px] shrink-0 h-full bg-[#121215] border-l border-white/[0.08] flex flex-col overflow-hidden">
      {/* Upper Half: Inspector de Propiedades */}
      <div className="flex-[1.2] min-h-0 flex flex-col border-b border-white/[0.08]">
        <div className="h-[26px] shrink-0 px-2 flex items-center justify-between border-b border-white/[0.08] bg-[#16161a]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
            <SlidersHorizontal className="w-3 h-3 text-[#f97316]" />
            Propiedades
          </span>
          {selectedLayer && (
            <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#1c1c21] text-[#f97316] border border-white/[0.08]">
              {selectedLayer.type}
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {selectedLayer ? (
            <>
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-400 block">Nombre</label>
                <input
                  type="text"
                  value={selectedLayer.name}
                  disabled={selectedLayer.locked}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, { name: e.target.value }, false)
                  }
                  className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316] disabled:opacity-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="text-[10px] text-zinc-400 block mb-0.5">
                    Pos X
                  </label>
                  <input
                    type="number"
                    disabled={selectedLayer.locked}
                    value={Math.round(selectedLayer.x)}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, {
                        x: Number(e.target.value) || 0,
                      })
                    }
                    className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] font-mono text-zinc-100 outline-none focus:border-[#f97316] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-400 block mb-0.5">
                    Pos Y
                  </label>
                  <input
                    type="number"
                    disabled={selectedLayer.locked}
                    value={Math.round(selectedLayer.y)}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, {
                        y: Number(e.target.value) || 0,
                      })
                    }
                    className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] font-mono text-zinc-100 outline-none focus:border-[#f97316] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-400 block mb-0.5">
                    Ancho (W)
                  </label>
                  <input
                    type="number"
                    min={10}
                    disabled={selectedLayer.locked}
                    value={Math.round(selectedLayer.width)}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, {
                        width: Math.max(10, Number(e.target.value) || 10),
                      })
                    }
                    className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] font-mono text-zinc-100 outline-none focus:border-[#f97316] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-400 block mb-0.5">
                    Alto (H)
                  </label>
                  <input
                    type="number"
                    min={10}
                    disabled={selectedLayer.locked}
                    value={Math.round(selectedLayer.height)}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, {
                        height: Math.max(10, Number(e.target.value) || 10),
                      })
                    }
                    className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] font-mono text-zinc-100 outline-none focus:border-[#f97316] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-400 block mb-0.5">
                    Rotación (°)
                  </label>
                  <input
                    type="number"
                    disabled={selectedLayer.locked}
                    value={Math.round(selectedLayer.rotation)}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, {
                        rotation: Number(e.target.value) || 0,
                      })
                    }
                    className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] font-mono text-zinc-100 outline-none focus:border-[#f97316] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-400 block mb-0.5">
                    Opacidad ({Math.round(selectedLayer.opacity * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    disabled={selectedLayer.locked}
                    value={selectedLayer.opacity}
                    onPointerDown={() =>
                      useStudioStore.getState().recordHistorySnapshot()
                    }
                    onChange={(e) =>
                      updateLayer(
                        selectedLayer.id,
                        { opacity: Number(e.target.value) },
                        false
                      )
                    }
                    className="h-7 w-full accent-[#f97316] cursor-pointer"
                  />
                </div>
              </div>

              <TypeSpecificInspector layer={selectedLayer} />

              <LayerEffectsSection layer={selectedLayer} />

              <div className="pt-2 border-t border-white/[0.08] flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={duplicateSelectedLayer}
                  className="h-7 flex-1 px-2 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-white/20 text-[11px] text-zinc-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Duplicar
                </button>
                <button
                  type="button"
                  onClick={deleteSelectedLayer}
                  disabled={selectedLayer.locked}
                  className="h-7 flex-1 px-2 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-red-500/50 hover:text-red-400 text-[11px] text-zinc-200 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Trash2 className="w-3 h-3" />
                  Eliminar
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-2 text-[11px] text-zinc-400">
              <div className="p-2 rounded bg-[#1c1c21]/70 border border-white/[0.06]">
                <div className="text-zinc-200 font-medium mb-0.5">
                  {activeScene?.name ?? "Sin escena"}
                </div>
                <div className="text-[10px] text-zinc-500 font-mono">
                  Resolución: {activeScene?.width ?? 1920} ×{" "}
                  {activeScene?.height ?? 1080}
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5">
                  Capas en escena: {sceneLayers.length}
                </div>
              </div>
              <p className="text-[10px] text-zinc-500 leading-relaxed">
                Selecciona una capa en el lienzo o en el panel inferior para editar sus propiedades y transformaciones.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Lower Half: Gestor de Capas */}
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="h-[26px] shrink-0 px-2 flex items-center justify-between border-b border-white/[0.08] bg-[#16161a]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Capas ({sceneLayers.length})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => addLayer("text")}
              title="Añadir capa de Texto"
              className="h-5 px-1.5 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-[#f97316] text-[10px] text-zinc-200 flex items-center gap-0.5 cursor-pointer"
            >
              <Plus className="w-3 h-3 text-[#f97316]" />
              Texto
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
          {sceneLayers.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center px-3 text-[11px] text-zinc-500">
              No hay capas en esta escena. Usa las herramientas o arrastra archivos al lienzo.
            </div>
          ) : (
            sceneLayers.map((layer, index) => {
              const isSelected = layer.id === selectedLayerId;
              return (
                <div
                  key={layer.id}
                  onClick={() => selectLayer(layer.id)}
                  onDoubleClick={() => {
                    setEditingLayerId(layer.id);
                    setDraftName(layer.name);
                  }}
                  className={`px-1.5 py-1 rounded border flex items-center justify-between gap-1 text-[11px] cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[#1c1c21] border-[#f97316]/60 text-zinc-100"
                      : "bg-[#16161a]/60 border-transparent text-zinc-300 hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center gap-1 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLayerVisibility(layer.id);
                      }}
                      title={layer.visible ? "Ocultar capa" : "Mostrar capa"}
                      className="w-5 h-5 rounded hover:bg-white/[0.08] flex items-center justify-center text-zinc-400 hover:text-zinc-100 shrink-0 cursor-pointer"
                    >
                      {layer.visible ? (
                        <Eye className="w-3 h-3" />
                      ) : (
                        <EyeOff className="w-3 h-3 text-zinc-600" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLayerLock(layer.id);
                      }}
                      title={layer.locked ? "Desbloquear capa" : "Bloquear capa"}
                      className="w-5 h-5 rounded hover:bg-white/[0.08] flex items-center justify-center text-zinc-400 hover:text-zinc-100 shrink-0 cursor-pointer"
                    >
                      {layer.locked ? (
                        <Lock className="w-3 h-3 text-[#f97316]" />
                      ) : (
                        <Unlock className="w-3 h-3 text-zinc-500" />
                      )}
                    </button>

                    {editingLayerId === layer.id ? (
                      <input
                        autoFocus
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onBlur={commitRename}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitRename();
                          if (e.key === "Escape") setEditingLayerId(null);
                        }}
                        className="h-5 w-full px-1 rounded bg-[#09090b] border border-[#f97316] text-[11px] text-zinc-100 outline-none"
                      />
                    ) : (
                      <span
                        className={`truncate ${
                          !layer.visible ? "opacity-45 line-through" : ""
                        }`}
                      >
                        {layer.name}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveLayerZ(layer.id, "up");
                      }}
                      title="Subir capa"
                      className="w-5 h-5 rounded hover:bg-white/[0.08] flex items-center justify-center text-zinc-400 disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={index === sceneLayers.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveLayerZ(layer.id, "down");
                      }}
                      title="Bajar capa"
                      className="w-5 h-5 rounded hover:bg-white/[0.08] flex items-center justify-center text-zinc-400 disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}

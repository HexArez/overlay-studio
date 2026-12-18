import {
  Crosshair,
  Film,
  Magnet,
  Maximize2,
  Minus,
  Plus,
  Redo2,
  Undo2,
} from "lucide-react";
import { useStudioStore } from "../store/useStudioStore";

const PRESETS = [
  { label: "1920×1080 (16:9)", w: 1920, h: 1080 },
  { label: "1080×1920 (9:16)", w: 1080, h: 1920 },
  { label: "1080×1080 (1:1)", w: 1080, h: 1080 },
];

export function ContextToolbar() {
  const scenes = useStudioStore((s) => s.scenes);
  const activeSceneId = useStudioStore((s) => s.activeSceneId);
  const zoom = useStudioStore((s) => s.zoom);
  const snapping = useStudioStore((s) => s.snapping);
  const sequencerOpen = useStudioStore((s) => s.panels.sequencerOpen);
  const pastCount = useStudioStore((s) => s.past.length);
  const futureCount = useStudioStore((s) => s.future.length);

  const setSceneResolution = useStudioStore((s) => s.setSceneResolution);
  const zoomIn = useStudioStore((s) => s.zoomIn);
  const zoomOut = useStudioStore((s) => s.zoomOut);
  const fitZoomToViewport = useStudioStore((s) => s.fitZoomToViewport);
  const centerCanvas = useStudioStore((s) => s.centerCanvas);
  const toggleSnapping = useStudioStore((s) => s.toggleSnapping);
  const togglePanel = useStudioStore((s) => s.togglePanel);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);

  const activeScene = scenes.find((s) => s.id === activeSceneId);
  const currentPresetValue = activeScene
    ? `${activeScene.width}x${activeScene.height}`
    : "1920x1080";

  const isKnownPreset = PRESETS.some(
    (p) => `${p.w}x${p.h}` === currentPresetValue
  );

  return (
    <div className="h-[34px] shrink-0 bg-[#121215] border-b border-white/[0.08] px-2 flex items-center justify-between gap-2">
      {/* Left: Undo/Redo + Resolution */}
      <div className="flex items-center gap-1.5">
        <div className="flex items-center gap-0.5 pr-1.5 border-r border-white/[0.08]">
          <button
            type="button"
            disabled={pastCount === 0}
            onClick={undo}
            title="Deshacer (Ctrl+Z)"
            className="h-7 w-7 rounded flex items-center justify-center bg-[#1c1c21] border border-white/[0.08] text-zinc-200 hover:border-white/20 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={futureCount === 0}
            onClick={redo}
            title="Rehacer (Ctrl+Y)"
            className="h-7 w-7 rounded flex items-center justify-center bg-[#1c1c21] border border-white/[0.08] text-zinc-200 hover:border-white/20 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <label className="text-[11px] text-zinc-400">Formato:</label>
        <select
          value={isKnownPreset ? currentPresetValue : "custom"}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "custom") return;
            const [w, h] = val.split("x").map(Number);
            if (w && h) setSceneResolution(w, h);
          }}
          className="h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316]"
        >
          {PRESETS.map((p) => (
            <option key={p.label} value={`${p.w}x${p.h}`}>
              {p.label}
            </option>
          ))}
          {!isKnownPreset && (
            <option value="custom">
              Personalizado ({activeScene?.width}×{activeScene?.height})
            </option>
          )}
        </select>

        {activeScene && (
          <div className="hidden md:flex items-center gap-1 ml-1">
            <input
              type="number"
              min={120}
              max={7680}
              value={activeScene.width}
              onChange={(e) =>
                setSceneResolution(Number(e.target.value) || 1920, activeScene.height)
              }
              aria-label="Ancho escena"
              className="h-7 w-14 px-1.5 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-200 text-center outline-none focus:border-[#f97316]"
            />
            <span className="text-zinc-500 text-[10px]">×</span>
            <input
              type="number"
              min={120}
              max={4320}
              value={activeScene.height}
              onChange={(e) =>
                setSceneResolution(activeScene.width, Number(e.target.value) || 1080)
              }
              aria-label="Alto escena"
              className="h-7 w-14 px-1.5 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-200 text-center outline-none focus:border-[#f97316]"
            />
          </div>
        )}
      </div>

      {/* Center: Zoom & Snapping */}
      <div className="flex items-center gap-1.5">
        <div className="flex items-center bg-[#1c1c21] border border-white/[0.08] rounded h-7 overflow-hidden">
          <button
            type="button"
            onClick={zoomOut}
            title="Alejar (Ctrl+-)"
            className="h-full px-2 hover:bg-white/[0.06] text-zinc-300 cursor-pointer"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="px-2 text-[11px] font-mono text-zinc-200 min-w-[46px] text-center border-x border-white/[0.08]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={zoomIn}
            title="Acercar (Ctrl++)"
            className="h-full px-2 hover:bg-white/[0.06] text-zinc-300 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={fitZoomToViewport}
          title="Ajustar a pantalla (Ctrl+0)"
          className="h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-white/20 text-[11px] text-zinc-200 flex items-center gap-1 cursor-pointer"
        >
          <Maximize2 className="w-3 h-3 text-zinc-400" />
          <span>Ajustar</span>
        </button>

        <button
          type="button"
          onClick={centerCanvas}
          title="Centrar vista"
          className="h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-white/20 text-[11px] text-zinc-200 flex items-center gap-1 cursor-pointer"
        >
          <Crosshair className="w-3 h-3 text-zinc-400" />
          <span>Centrar</span>
        </button>

        <button
          type="button"
          onClick={toggleSnapping}
          className={`h-7 px-2 rounded border text-[11px] flex items-center gap-1 cursor-pointer transition-colors ${
            snapping
              ? "bg-[#f97316]/15 border-[#f97316]/50 text-[#f97316]"
              : "bg-[#1c1c21] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Magnet className="w-3 h-3" />
          <span>Snapping {snapping ? "ON" : "OFF"}</span>
        </button>
      </div>

      {/* Right: Sequencer toggle */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => togglePanel("sequencerOpen")}
          className={`h-7 px-2.5 rounded border text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
            sequencerOpen
              ? "bg-[#f97316] border-[#f97316] text-zinc-950"
              : "bg-[#1c1c21] border-white/[0.08] text-zinc-200 hover:border-white/20"
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          <span>Secuenciador</span>
        </button>
      </div>
    </div>
  );
}

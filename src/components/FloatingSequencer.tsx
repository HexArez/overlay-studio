import { useEffect, useMemo, useState } from "react";
import { Rnd } from "react-rnd";
import {
  Diamond,
  Film,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { makeKeyframe, parseLayerAnimation } from "../lib/layerAnimation";
import { useStudioStore } from "../store/useStudioStore";
import type { LayerAnimation, LayerAnimationKeyframe } from "../types/studio";

const TRACKS = [
  { id: "x", label: "Posición X" },
  { id: "y", label: "Posición Y" },
  { id: "scale", label: "Escala" },
  { id: "rotation", label: "Rotación" },
  { id: "opacity", label: "Opacidad" },
] as const;

export function FloatingSequencer() {
  const sequencerOpen = useStudioStore((s) => s.panels.sequencerOpen);
  const togglePanel = useStudioStore((s) => s.togglePanel);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const layers = useStudioStore((s) => s.layers);
  const updateLayerAnimation = useStudioStore((s) => s.updateLayerAnimation);

  const playing = useStudioStore((s) => s.sequencerPlaying);
  const loop = useStudioStore((s) => s.sequencerLoop);
  const time = useStudioStore((s) => s.sequencerTime);
  const duration = useStudioStore((s) => s.sequencerDuration);
  const setPlaying = useStudioStore((s) => s.setSequencerPlaying);
  const toggleLoop = useStudioStore((s) => s.toggleSequencerLoop);
  const setTime = useStudioStore((s) => s.setSequencerTime);
  const setDuration = useStudioStore((s) => s.setSequencerDuration);

  const [selectedKeyframeId, setSelectedKeyframeId] = useState<string | null>(null);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const state = useStudioStore.getState();
      const nextTime = state.sequencerTime + dt;
      if (nextTime >= state.sequencerDuration) {
        if (state.sequencerLoop) setTime(0);
        else {
          setTime(state.sequencerDuration);
          setPlaying(false);
          return;
        }
      } else {
        setTime(nextTime);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, setPlaying, setTime]);

  useEffect(() => {
    setSelectedKeyframeId(null);
  }, [selectedLayerId]);

  const rulerMarkers = useMemo(() => {
    const count = Math.ceil(duration);
    return Array.from({ length: count + 1 }, (_, i) => i);
  }, [duration]);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId);
  const animation = selectedLayer
    ? parseLayerAnimation(selectedLayer.animation_json)
    : parseLayerAnimation("{}");

  const commitAnimation = (next: LayerAnimation) => {
    if (!selectedLayer) return;
    updateLayerAnimation(selectedLayer.id, next, true);
  };

  const selectedKeyframe =
    animation.keyframes.find((kf) => kf.id === selectedKeyframeId) ?? null;

  const playheadPct = duration > 0 ? (time / duration) * 100 : 0;

  const applyPreset = (preset: "bounce" | "left" | "float" | "pulse") => {
    if (!selectedLayer) return;
    let keyframes: LayerAnimationKeyframe[];
    if (preset === "bounce") {
      keyframes = [
        makeKeyframe(0, { scale: 0, opacity: 0, ease: "elastic.out(1, 0.5)" }),
        makeKeyframe(duration, { scale: 1, opacity: 1, ease: "elastic.out(1, 0.5)" }),
      ];
    } else if (preset === "left") {
      keyframes = [
        makeKeyframe(0, { x: -120, opacity: 0, ease: "power2.out" }),
        makeKeyframe(duration, { x: 0, opacity: 1, ease: "power2.out" }),
      ];
    } else if (preset === "float") {
      keyframes = [
        makeKeyframe(0, { y: 0, ease: "sine.inOut" }),
        makeKeyframe(duration / 2, { y: -15, ease: "sine.inOut" }),
        makeKeyframe(duration, { y: 0, ease: "sine.inOut" }),
      ];
    } else {
      keyframes = [
        makeKeyframe(0, { scale: 1, ease: "power2.inOut" }),
        makeKeyframe(duration / 2, { scale: 1.12, ease: "power2.inOut" }),
        makeKeyframe(duration, { scale: 1, ease: "power2.inOut" }),
      ];
    }
    commitAnimation({
      enabled: true,
      duration,
      loop: preset === "float" || preset === "pulse",
      yoyo: false,
      keyframes,
    });
  };

  const addKeyframe = () => {
    if (!selectedLayer) return;
    const base = selectedKeyframe
      ? { ...selectedKeyframe, id: crypto.randomUUID(), time }
      : makeKeyframe(time);
    const keyframes = [
      ...animation.keyframes.filter((kf) => kf.id !== base.id),
      base,
    ].sort((a, b) => a.time - b.time);
    commitAnimation({
      ...animation,
      enabled: true,
      duration,
      keyframes,
    });
  };

  const updateKeyframe = (patch: Partial<LayerAnimationKeyframe>) => {
    if (!selectedKeyframe) return;
    commitAnimation({
      ...animation,
      keyframes: animation.keyframes
        .map((kf) => (kf.id === selectedKeyframe.id ? { ...kf, ...patch } : kf))
        .sort((a, b) => a.time - b.time),
    });
  };

  const deleteKeyframe = () => {
    if (!selectedKeyframe) return;
    commitAnimation({
      ...animation,
      keyframes: animation.keyframes.filter((kf) => kf.id !== selectedKeyframe.id),
    });
    setSelectedKeyframeId(null);
  };

  if (!sequencerOpen) return null;

  return (
    <Rnd
      default={{ x: 290, y: 430, width: 620, height: 250 }}
      minWidth={480}
      minHeight={220}
      bounds="window"
      dragHandleClassName="sequencer-drag-handle"
      className="z-30 rounded border border-white/[0.12] bg-[#121215]/95 backdrop-blur shadow-2xl flex flex-col overflow-hidden"
    >
      <div className="sequencer-drag-handle h-[32px] shrink-0 px-2 bg-[#16161a] border-b border-white/[0.08] flex items-center justify-between cursor-move">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-200">
          <Film className="w-3.5 h-3.5 text-[#f97316]" />
          <span>Secuenciador GSAP</span>
          {selectedLayer && <span className="text-zinc-500">· {selectedLayer.name}</span>}
        </div>
        <button type="button" onClick={() => togglePanel("sequencerOpen", false)} className="w-5 h-5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] flex items-center justify-center">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="h-[32px] shrink-0 px-2 border-b border-white/[0.08] flex items-center gap-1">
        <button type="button" onClick={() => setPlaying(!playing)} className="h-6 px-2 rounded bg-[#f97316] text-zinc-950 text-[10px] font-semibold flex items-center gap-1">
          {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          {playing ? "Pausa" : "Play"}
        </button>
        <button type="button" onClick={() => { setPlaying(false); setTime(0); }} title="Stop" className="h-6 w-6 rounded bg-[#1c1c21] border border-white/[0.08] flex items-center justify-center">
          <RotateCcw className="w-3 h-3" />
        </button>
        <button type="button" onClick={() => { toggleLoop(); commitAnimation({ ...animation, loop: !loop }); }} className={`h-6 px-2 rounded border text-[10px] flex items-center gap-1 ${loop ? "border-[#f97316]/50 bg-[#f97316]/15 text-[#f97316]" : "border-white/[0.08] bg-[#1c1c21] text-zinc-400"}`}>
          <Repeat className="w-3 h-3" /> Loop
        </button>
        <button type="button" disabled={!selectedLayer} onClick={addKeyframe} className="h-6 px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[10px] flex items-center gap-1 disabled:opacity-40">
          <Plus className="w-3 h-3" /><Diamond className="w-3 h-3" /> Keyframe
        </button>
        <label className="ml-auto flex items-center gap-1 text-[10px] text-zinc-400">
          Duración
          <input type="number" min="0.1" step="0.1" value={duration} onChange={(e) => setDuration(Number(e.target.value) || 0.1)} className="h-6 w-14 px-1 rounded bg-[#1c1c21] border border-white/[0.08] text-[10px] text-zinc-100" />
          s
        </label>
        <span className="text-[10px] font-mono text-zinc-300 min-w-[52px] text-right">{time.toFixed(2)}s</span>
      </div>

      <div className="h-[40px] shrink-0 px-2 flex items-center gap-1 border-b border-white/[0.08] overflow-x-auto">
        {[
          ["bounce", "Entrada Rebote"],
          ["left", "Desde Izquierda"],
          ["float", "Flotar"],
          ["pulse", "Pulso"],
        ].map(([preset, label]) => (
          <button key={preset} type="button" disabled={!selectedLayer} onClick={() => applyPreset(preset as "bounce" | "left" | "float" | "pulse")} className="h-6 shrink-0 px-2 rounded border border-white/[0.08] bg-[#1c1c21] hover:border-[#f97316] text-[10px] text-zinc-300 disabled:opacity-40">
            {label}
          </button>
        ))}
        {selectedLayer && (
          <label className="ml-auto h-6 px-2 rounded border border-white/[0.08] flex items-center gap-1 text-[10px] text-zinc-400 shrink-0">
            Activa
            <input type="checkbox" checked={animation.enabled} onChange={(e) => commitAnimation({ ...animation, enabled: e.target.checked, duration })} className="accent-[#f97316]" />
          </label>
        )}
      </div>

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div className="w-[120px] shrink-0 border-r border-white/[0.08] bg-[#121215]">
          <div className="h-[22px] px-2 flex items-center text-[9px] uppercase text-zinc-500 border-b border-white/[0.08]">Propiedades</div>
          {TRACKS.map((track) => (
            <div key={track.id} className="h-[22px] px-2 flex items-center text-[10px] text-zinc-300 border-b border-white/[0.05]">{track.label}</div>
          ))}
        </div>
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div
            className="h-[22px] relative border-b border-white/[0.08] bg-[#16161a] cursor-pointer"
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setTime(Math.max(0, Math.min(duration, ((e.clientX - rect.left) / rect.width) * duration)));
            }}
          >
            {rulerMarkers.map((sec) => (
              <span key={sec} style={{ left: `${duration ? (sec / duration) * 100 : 0}%` }} className="absolute -translate-x-1/2 top-1 text-[9px] font-mono text-zinc-500">{sec}s</span>
            ))}
            <div style={{ left: `${playheadPct}%` }} className="absolute top-0 bottom-0 w-[2px] bg-[#f97316] z-10 pointer-events-none" />
          </div>
          {TRACKS.map((track) => (
            <div
              key={track.id}
              className="h-[22px] relative border-b border-white/[0.05] bg-[#09090b]/60 cursor-pointer"
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setTime(Math.max(0, Math.min(duration, ((e.clientX - rect.left) / rect.width) * duration)));
              }}
            >
              {animation.keyframes.map((kf) => (
                <button
                  key={`${track.id}-${kf.id}`}
                  type="button"
                  title={`${track.label}: ${kf[track.id as keyof LayerAnimationKeyframe]}`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedKeyframeId(kf.id);
                    const trackEl = e.currentTarget.parentElement;
                    if (!trackEl) return;
                    const move = (ev: PointerEvent) => {
                      const rect = trackEl.getBoundingClientRect();
                      const nextTime = Math.max(0, Math.min(duration, ((ev.clientX - rect.left) / rect.width) * duration));
                      updateKeyframe({ time: nextTime });
                      setTime(nextTime);
                    };
                    const stop = () => {
                      window.removeEventListener("pointermove", move);
                      window.removeEventListener("pointerup", stop);
                    };
                    window.addEventListener("pointermove", move);
                    window.addEventListener("pointerup", stop, { once: true });
                  }}
                  style={{ left: `${duration ? (kf.time / duration) * 100 : 0}%` }}
                  className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 border ${selectedKeyframeId === kf.id ? "bg-[#f97316] border-orange-200" : "bg-[#d97706] border-orange-300"}`}
                />
              ))}
            </div>
          ))}
        </div>

        {selectedKeyframe && (
          <div className="w-[150px] shrink-0 border-l border-white/[0.08] p-1.5 space-y-1 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-[9px] uppercase text-zinc-500">Keyframe</span>
              <button type="button" onClick={deleteKeyframe} className="w-5 h-5 rounded text-red-400 hover:bg-red-500/10 flex items-center justify-center"><Trash2 className="w-3 h-3" /></button>
            </div>
            {(["time", "x", "y", "scale", "rotation", "opacity"] as const).map((field) => (
              <label key={field} className="flex items-center justify-between text-[9px] text-zinc-400">
                {field}
                <input type="number" step={field === "opacity" || field === "scale" ? "0.05" : "1"} value={selectedKeyframe[field]} onChange={(e) => updateKeyframe({ [field]: Number(e.target.value) })} className="h-6 w-20 px-1 rounded bg-[#1c1c21] border border-white/[0.08] text-[10px] text-zinc-100" />
              </label>
            ))}
            <label className="block text-[9px] text-zinc-400">
              Ease
              <input type="text" value={selectedKeyframe.ease} onChange={(e) => updateKeyframe({ ease: e.target.value })} className="mt-0.5 h-6 w-full px-1 rounded bg-[#1c1c21] border border-white/[0.08] text-[10px] text-zinc-100" />
            </label>
          </div>
        )}
      </div>
    </Rnd>
  );
}

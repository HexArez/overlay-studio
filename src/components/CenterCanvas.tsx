import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type MouseEvent,
  type WheelEvent,
} from "react";
import { Icon } from "@iconify/react";
import Moveable from "react-moveable";
import gsap from "gsap";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { Film, Image as ImageIcon, Lock, Webcam } from "lucide-react";
import { compileSceneEffects } from "../lib/effectCompiler";
import { initOfflineIcons } from "../lib/initOfflineIcons";
import { parseLayerAnimation } from "../lib/layerAnimation";
import {
  parseIconProps,
  parseWidgetProps,
  parseImageProps,
  parseTextProps,
  parseVideoProps,
  parseWebcamProps,
} from "../lib/layerProps";
import { isTauriEnv } from "../lib/tauri";
import { useStudioStore } from "../store/useStudioStore";
import type { AssetInfo, Layer, LayerType } from "../types/studio";

function WidgetVisualContent({ layer }: { layer: Layer }) {
  const props = parseWidgetProps(layer.properties_json);
  const fontSize = props.fontSize || 18;
  const dateFontSize = props.dateFontSize || Math.round(fontSize * 0.45);
  const background = props.backgroundTransparent !== false
    ? "transparent"
    : props.backgroundColor;
  const [now, setNow] = useState(() => new Date());
  const [countdown, setCountdown] = useState(props.countdownSeconds);

  useEffect(() => {
    setCountdown(props.countdownSeconds);
  }, [props.countdownSeconds]);

  useEffect(() => {
    if (props.widgetType !== "clock") return;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [props.widgetType]);

  useEffect(() => {
    if (props.widgetType !== "countdown" || !props.countdownRunning) return;
    const timer = window.setInterval(() => {
      setCountdown((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [props.widgetType, props.countdownRunning]);

  if (props.widgetType === "goal_bar") {
    const pct = props.target > 0 ? Math.max(0, Math.min(100, (props.current / props.target) * 100)) : 0;
    return (
      <div className="w-full h-full p-3 flex flex-col justify-center" style={{ background, color: props.textColor }}>
        <div className="flex justify-between font-semibold mb-2" style={{ fontSize }}><span>{props.title}</span><span>{props.current}/{props.target} · {Math.round(pct)}%</span></div>
        <div className="h-6 rounded overflow-hidden" style={{ background: "rgba(255,255,255,.10)" }}>
          <div className="h-full transition-all duration-500" style={{ width: `${pct}%`, background: props.barColor }} />
        </div>
      </div>
    );
  }

  if (props.widgetType === "clock") {
    const time = props.format24
      ? now.toLocaleTimeString([], { hour12: false })
      : now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const date = now.toLocaleDateString([], { weekday: "long", year: "numeric", month: "short", day: "numeric" });
    return (
      <div className="w-full h-full flex flex-col items-center justify-center font-mono" style={{ background, color: props.textColor }}>
        <div className="font-bold" style={{ fontSize }}>{time}</div>
        {props.showDate && <div className="mt-1 opacity-80" style={{ fontSize: dateFontSize }}>{date}</div>}
      </div>
    );
  }

  if (props.widgetType === "countdown") {
    const total = Math.max(0, countdown);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return (
      <div className="w-full h-full flex flex-col items-center justify-center" style={{ background, color: props.textColor }}>
        <div className="text-[11px] opacity-75 mb-1">{props.title}</div>
        <div className="font-mono font-bold" style={{ color: props.barColor, fontSize }}>{minutes}:{seconds.toString().padStart(2, "0")}</div>
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-hidden flex items-center" style={{ background, color: props.textColor }}>
      <div className="widget-ticker whitespace-nowrap font-semibold" style={{ fontSize }}>
        <span>{props.text}</span><span className="mx-12">{props.text}</span>
      </div>
    </div>
  );
}

function LayerVisualContent({ layer }: { layer: Layer }) {
  if (layer.type === "text") {
    const props = parseTextProps(layer.properties_json);
    return (
      <div
        className="w-full h-full flex items-center p-1 overflow-hidden pointer-events-none select-none"
        style={{
          fontFamily: props.fontFamily,
          fontSize: `${props.fontSize}px`,
          fontWeight: props.fontWeight,
          color: props.color,
          textAlign: props.textAlign,
          justifyContent:
            props.textAlign === "center"
              ? "center"
              : props.textAlign === "right"
              ? "flex-end"
              : "flex-start",
          textShadow: props.textShadow ? props.textShadowValue : "none",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          lineHeight: 1.2,
        }}
      >
        {props.text || layer.name}
      </div>
    );
  }

  if (layer.type === "image") {
    const props = parseImageProps(layer.properties_json);
    if (!props.src) {
      return (
        <div className="w-full h-full rounded-sm border border-dashed border-zinc-500/60 bg-[#1c1c21]/75 flex flex-col items-center justify-center gap-2 text-zinc-400 pointer-events-none">
          <ImageIcon className="w-10 h-10 text-[#f97316]/80" />
          <span className="text-lg font-medium text-zinc-300">{layer.name}</span>
          <span className="text-sm text-zinc-500">Importa una imagen desde el Inspector</span>
        </div>
      );
    }
    return (
      <img
        src={props.src}
        alt={layer.name}
        draggable={false}
        style={{ objectFit: props.objectFit }}
        className="w-full h-full block pointer-events-none select-none"
      />
    );
  }

  if (layer.type === "video") {
    const props = parseVideoProps(layer.properties_json);
    if (!props.src) {
      return (
        <div className="w-full h-full rounded-sm border border-dashed border-zinc-500/60 bg-[#1c1c21]/75 flex flex-col items-center justify-center gap-2 text-zinc-400 pointer-events-none">
          <Film className="w-10 h-10 text-[#f97316]/80" />
          <span className="text-lg font-medium text-zinc-300">{layer.name}</span>
          <span className="text-sm text-zinc-500">Importa un video (.webm / .mp4)</span>
        </div>
      );
    }
    return (
      <video
        src={props.src}
        autoPlay
        loop={props.loop}
        muted={props.muted}
        playsInline
        style={{ objectFit: props.objectFit }}
        className="w-full h-full block pointer-events-none select-none"
      />
    );
  }

  if (layer.type === "webcam") {
    const props = parseWebcamProps(layer.properties_json);
    return (
      <div
        style={{ borderRadius: `${props.borderRadius}px` }}
        className="w-full h-full border-2 border-dashed border-[#f97316]/80 bg-[#18181c]/75 flex flex-col items-center justify-center gap-2 pointer-events-none"
      >
        <Webcam className="w-12 h-12 text-[#f97316]" />
        <span className="text-xl font-semibold text-zinc-100">
          {props.label || "Webcam"}
        </span>
        <span className="text-sm text-zinc-400">
          Vista previa cámara en OBS {props.mirror ? "· Espejo" : ""}
        </span>
      </div>
    );
  }

  if (layer.type === "widget") {
    return <WidgetVisualContent layer={layer} />;
  }

  const iconProps = parseIconProps(layer.properties_json);
  const isEmoji = iconProps.iconName.startsWith("fluent-emoji-flat:");
  return (
    <div className="w-full h-full flex items-center justify-center pointer-events-none select-none">
      <Icon
        icon={iconProps.iconName || "lucide:sparkles"}
        style={{ color: isEmoji ? undefined : iconProps.color || "#f97316" }}
        className="w-full h-full"
      />
    </div>
  );
}

export function CenterCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const moveableRef = useRef<Moveable>(null);
  const layerRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const animationRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const timelines = useRef<Map<string, gsap.core.Timeline>>(new Map());
  const isImportingRef = useRef(false);
  const importResetTimerRef = useRef<number | null>(null);

  const [isPanning, setIsPanning] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const scenes = useStudioStore((s) => s.scenes);
  const activeSceneId = useStudioStore((s) => s.activeSceneId);
  const layers = useStudioStore((s) => s.layers);
  const cssEffects = useStudioStore((s) => s.cssEffects);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const activeTool = useStudioStore((s) => s.activeTool);
  const zoom = useStudioStore((s) => s.zoom);
  const pan = useStudioStore((s) => s.pan);
  const snapping = useStudioStore((s) => s.snapping);

  const setViewportSize = useStudioStore((s) => s.setViewportSize);
  const fitZoomToViewport = useStudioStore((s) => s.fitZoomToViewport);
  const setPan = useStudioStore((s) => s.setPan);
  const setZoom = useStudioStore((s) => s.setZoom);
  const setCursorCoords = useStudioStore((s) => s.setCursorCoords);
  const selectLayer = useStudioStore((s) => s.selectLayer);
  const addLayer = useStudioStore((s) => s.addLayer);
  const addLayerFromAsset = useStudioStore((s) => s.addLayerFromAsset);
  const updateLayer = useStudioStore((s) => s.updateLayer);
  const recordHistorySnapshot = useStudioStore((s) => s.recordHistorySnapshot);
  const importAssetFromPath = useStudioStore((s) => s.importAssetFromPath);
  const importAssetFromFile = useStudioStore((s) => s.importAssetFromFile);

  const activeScene = scenes.find((s) => s.id === activeSceneId);
  const sceneLayers = useMemo(
    () =>
      layers
        .filter((l) => l.scene_id === activeSceneId)
        .sort((a, b) => a.z_index - b.z_index),
    [layers, activeSceneId]
  );

  useEffect(() => {
    initOfflineIcons();
  }, []);

  useEffect(() => {
    timelines.current.forEach((timeline) => timeline.kill());
    timelines.current.clear();

    for (const layer of sceneLayers) {
      if (!layer.visible) continue;
      const target = animationRefs.current.get(layer.id);
      if (!target) continue;
      const animation = parseLayerAnimation(layer.animation_json);
      if (!animation.enabled || animation.keyframes.length < 2) continue;

      const timeline = gsap.timeline({
        paused: true,
        repeat: animation.loop ? -1 : 0,
        yoyo: animation.yoyo,
      });
      const sorted = [...animation.keyframes].sort((a, b) => a.time - b.time);
      if (sorted[0]) {
        timeline.set(target, {
          x: sorted[0].x,
          y: sorted[0].y,
          scale: sorted[0].scale,
          rotation: sorted[0].rotation,
          opacity: sorted[0].opacity,
        }, sorted[0].time);
      }
      for (let i = 1; i < sorted.length; i++) {
        const previous = sorted[i - 1];
        const keyframe = sorted[i];
        const duration = Math.max(0.01, keyframe.time - previous.time);
        timeline.to(
          target,
          {
            x: keyframe.x,
            y: keyframe.y,
            scale: keyframe.scale,
            rotation: keyframe.rotation,
            opacity: keyframe.opacity,
            duration,
            ease: keyframe.ease || "power2.inOut",
          },
          previous.time
        );
      }
      timelines.current.set(layer.id, timeline);
    }

    const unsubscribe = useStudioStore.subscribe((state, previous) => {
      if (
        state.sequencerTime === previous.sequencerTime &&
        state.sequencerPlaying === previous.sequencerPlaying
      ) {
        return;
      }
      const currentTime = state.sequencerTime;
      timelines.current.forEach((timeline) => {
        if (state.sequencerPlaying) timeline.play();
        else timeline.pause(currentTime);
      });
    });

    return () => {
      unsubscribe();
      timelines.current.forEach((timeline) => timeline.kill());
      timelines.current.clear();
    };
  }, [sceneLayers, activeSceneId]);

  const compiledEffectsCss = useMemo(
    () => compileSceneEffects(sceneLayers, cssEffects),
    [sceneLayers, cssEffects]
  );

  const selectedLayer = sceneLayers.find((l) => l.id === selectedLayerId);
  const selectedTargetEl =
    selectedLayer && selectedLayer.visible && !selectedLayer.locked
      ? layerRefs.current.get(selectedLayer.id) ?? null
      : null;

  const elementGuidelineEls = sceneLayers
    .filter((l) => l.visible && l.id !== selectedLayerId)
    .map((l) => layerRefs.current.get(l.id))
    .filter((el): el is HTMLDivElement => Boolean(el));

  const clientToSceneCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current || !activeScene) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2 + pan.x;
    const centerY = rect.top + rect.height / 2 + pan.y;
    const sceneLeft = centerX - (activeScene.width * zoom) / 2;
    const sceneTop = centerY - (activeScene.height * zoom) / 2;
    return {
      x: Math.round((clientX - sceneLeft) / zoom),
      y: Math.round((clientY - sceneTop) / zoom),
    };
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setViewportSize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    observer.observe(el);
    setViewportSize(el.clientWidth, el.clientHeight);
    fitZoomToViewport();
    return () => observer.disconnect();
  }, [setViewportSize, fitZoomToViewport]);

  // Keep react-moveable rect synchronized when coordinates change via Inspector, Undo/Redo, or keyboard arrows
  useEffect(() => {
    moveableRef.current?.updateRect();
  }, [
    selectedLayer?.id,
    selectedLayer?.x,
    selectedLayer?.y,
    selectedLayer?.width,
    selectedLayer?.height,
    selectedLayer?.rotation,
    selectedLayer?.visible,
    selectedLayer?.locked,
    zoom,
    pan.x,
    pan.y,
  ]);

  // Tauri native OS file drag-and-drop onto the canvas
  useEffect(() => {
    if (!isTauriEnv()) return;
    let unlisten: (() => void) | undefined;
    let disposed = false;

    void getCurrentWebview()
      .onDragDropEvent((event) => {
        if (event.payload.type === "over") {
          setIsDragOver(true);
        } else if (event.payload.type === "leave") {
          setIsDragOver(false);
        } else if (event.payload.type === "drop") {
          setIsDragOver(false);
          if (isImportingRef.current) return;
          isImportingRef.current = true;
          if (importResetTimerRef.current !== null) {
            window.clearTimeout(importResetTimerRef.current);
          }
          importResetTimerRef.current = window.setTimeout(() => {
            isImportingRef.current = false;
            importResetTimerRef.current = null;
          }, 1000);

          const paths = event.payload.paths;
          const pos = event.payload.position;
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect || !paths.length) {
            isImportingRef.current = false;
            return;
          }
          const insideCanvas =
            pos.x >= rect.left &&
            pos.x <= rect.right &&
            pos.y >= rect.top &&
            pos.y <= rect.bottom;
          if (!insideCanvas) {
            isImportingRef.current = false;
            return;
          }

          const state = useStudioStore.getState();
          const activeScene = state.scenes.find((s) => s.id === state.activeSceneId);
          if (!activeScene) return;
          const centerX = rect.left + rect.width / 2 + state.pan.x;
          const centerY = rect.top + rect.height / 2 + state.pan.y;
          const sceneLeft = centerX - (activeScene.width * state.zoom) / 2;
          const sceneTop = centerY - (activeScene.height * state.zoom) / 2;
          const scenePos = {
            x: Math.round((pos.x - sceneLeft) / state.zoom),
            y: Math.round((pos.y - sceneTop) / state.zoom),
          };
          for (const p of paths) {
            void importAssetFromPath(p, true, scenePos);
          }
        }
      })
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      });

    return () => {
      disposed = true;
      if (unlisten) unlisten();
      if (importResetTimerRef.current !== null) {
        window.clearTimeout(importResetTimerRef.current);
      }
    };
  }, []);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (activeTool === "pan" || e.button === 1) {
      e.preventDefault();
      setIsPanning(true);
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      return;
    }

    if (e.target === containerRef.current || e.target === stageRef.current) {
      if (
        activeTool === "text" ||
        activeTool === "image" ||
        activeTool === "video" ||
        activeTool === "icon" ||
        activeTool === "webcam"
      ) {
        const coords = clientToSceneCoords(e.clientX, e.clientY);
        addLayer(activeTool as LayerType, { x: coords.x, y: coords.y });
      } else {
        selectLayer(null);
      }
    }
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (isPanning) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPan(panStartRef.current.panX + dx, panStartRef.current.panY + dy);
    }

    const coords = clientToSceneCoords(e.clientX, e.clientY);
    setCursorCoords(coords.x, coords.y);
  };

  const handleMouseUp = () => {
    if (isPanning) setIsPanning(false);
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setZoom(zoom + delta);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (isImportingRef.current) return;
    isImportingRef.current = true;
    if (importResetTimerRef.current !== null) {
      window.clearTimeout(importResetTimerRef.current);
    }
    importResetTimerRef.current = window.setTimeout(() => {
      isImportingRef.current = false;
      importResetTimerRef.current = null;
    }, 1000);
    const scenePos = clientToSceneCoords(e.clientX, e.clientY);

    const assetPayload = e.dataTransfer.getData("application/x-overlay-asset");
    if (assetPayload) {
      try {
        const asset = JSON.parse(assetPayload) as AssetInfo;
        addLayerFromAsset(asset, scenePos);
        return;
      } catch {
        // ignore invalid json
      }
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      Array.from(e.dataTransfer.files).forEach((file) => {
        void importAssetFromFile(file, true, scenePos);
      });
    }
  };

  const cursorClass =
    activeTool === "pan" || isPanning
      ? isPanning
        ? "cursor-grabbing"
        : "cursor-grab"
      : activeTool === "select"
      ? "cursor-default"
      : "cursor-crosshair";

  return (
    <main
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex-1 h-full overflow-hidden studio-canvas-grid flex items-center justify-center ${cursorClass}`}
    >
      <style id="compiled-effects">{compiledEffectsCss}</style>
      {isDragOver && (
        <div className="pointer-events-none absolute inset-2 z-30 rounded border-2 border-dashed border-[#f97316] bg-[#f97316]/10 flex items-center justify-center">
          <div className="px-3 py-1.5 rounded bg-[#121215] border border-[#f97316]/60 text-xs font-medium text-[#f97316]">
            Suelta imágenes o videos aquí para añadirlos a la escena
          </div>
        </div>
      )}

      {activeScene ? (
        <div
          id="canvas-stage"
          ref={stageRef}
          style={{
            width: activeScene.width,
            height: activeScene.height,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "center center",
          }}
          className="relative shrink-0 scene-checkerboard border border-[#f97316]/50 shadow-[0_0_0_1px_rgba(0,0,0,0.8),0_20px_50px_rgba(0,0,0,0.65)]"
        >
          {/* Scene Frame Label */}
          <div
            style={{
              transform: `scale(${1 / Math.max(zoom, 0.25)})`,
              transformOrigin: "bottom left",
            }}
            className="absolute -top-6 left-0 px-1.5 py-0.5 rounded bg-[#121215]/95 border border-white/[0.08] text-[10px] font-mono text-zinc-300 pointer-events-none whitespace-nowrap"
          >
            {activeScene.name} · {activeScene.width}×{activeScene.height}
          </div>

          {sceneLayers.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center p-8">
              <div className="px-6 py-4 rounded border border-dashed border-white/15 bg-[#09090b]/70">
                <div className="text-2xl font-semibold text-zinc-200 mb-1">
                  {activeScene.width} × {activeScene.height}
                </div>
                <div className="text-base text-zinc-400">
                  Usa las herramientas de la izquierda o arrastra imágenes/videos aquí
                </div>
              </div>
            </div>
          )}

          {sceneLayers.map((layer) => {
            if (!layer.visible) return null;
            const isSelected = layer.id === selectedLayerId;
            return (
              <div
                key={layer.id}
                ref={(el) => {
                  if (el) layerRefs.current.set(layer.id, el);
                  else layerRefs.current.delete(layer.id);
                }}
                onMouseDown={(e) => {
                  if (activeTool === "pan" || e.button === 1) return;
                  e.stopPropagation();
                  selectLayer(layer.id);
                }}
                style={{
                  position: "absolute",
                  left: layer.x,
                  top: layer.y,
                  width: layer.width,
                  height: layer.height,
                  transform: `rotate(${layer.rotation}deg)`,
                  transformOrigin: "center center",
                  zIndex: layer.z_index,
                }}
                className={`group ${
                  isSelected && layer.locked
                    ? "ring-2 ring-amber-500/80"
                    : isSelected
                    ? ""
                    : "hover:ring-1 hover:ring-white/30"
                }`}
              >
                <div
                    ref={(el) => {
                      if (el) animationRefs.current.set(layer.id, el);
                      else animationRefs.current.delete(layer.id);
                    }}
                    className="w-full h-full"
                    style={{ opacity: layer.opacity, transformOrigin: "center center" }}
                >
                    <div
                      id={`layer-${layer.id}`}
                      className="w-full h-full"
                    >
                      <LayerVisualContent layer={layer} />
                    </div>
                </div>
                {layer.locked && isSelected && (
                  <div className="absolute -top-6 right-0 px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 text-[11px] font-semibold flex items-center gap-1 pointer-events-none">
                    <Lock className="w-3 h-3" />
                    Bloqueada
                  </div>
                )}
              </div>
            );
          })}

          {selectedLayer && selectedTargetEl && !selectedLayer.locked && (
            <Moveable
              ref={moveableRef}
              className="studio-moveable"
              target={selectedTargetEl}
              origin={false}
              zoom={1 / Math.max(zoom, 0.2)}
              draggable={true}
              resizable={true}
              rotatable={true}
              rotationPosition="top"
              throttleDrag={0}
              throttleResize={0}
              throttleRotate={0}
              snappable={snapping}
              snapContainer={stageRef}
              snapGap={true}
              snapThreshold={6}
              isDisplaySnapDigit={true}
              snapDirections={{
                top: true,
                left: true,
                bottom: true,
                right: true,
                center: true,
                middle: true,
              }}
              elementSnapDirections={{
                top: true,
                left: true,
                bottom: true,
                right: true,
                center: true,
                middle: true,
              }}
              verticalGuidelines={[
                0,
                Math.round(activeScene.width / 2),
                activeScene.width,
              ]}
              horizontalGuidelines={[
                0,
                Math.round(activeScene.height / 2),
                activeScene.height,
              ]}
              elementGuidelines={elementGuidelineEls}
              onDragStart={() => {
                recordHistorySnapshot();
              }}
              onDrag={(e) => {
                e.target.style.left = `${e.left}px`;
                e.target.style.top = `${e.top}px`;
                updateLayer(
                  selectedLayer.id,
                  {
                    x: Math.round(e.left),
                    y: Math.round(e.top),
                  },
                  false
                );
              }}
              onResizeStart={() => {
                recordHistorySnapshot();
              }}
              onResize={(e) => {
                const nextW = Math.max(16, Math.round(e.width));
                const nextH = Math.max(16, Math.round(e.height));
                const nextX = Math.round(e.drag.left);
                const nextY = Math.round(e.drag.top);
                e.target.style.width = `${nextW}px`;
                e.target.style.height = `${nextH}px`;
                e.target.style.left = `${nextX}px`;
                e.target.style.top = `${nextY}px`;
                updateLayer(
                  selectedLayer.id,
                  {
                    width: nextW,
                    height: nextH,
                    x: nextX,
                    y: nextY,
                  },
                  false
                );
              }}
              onRotateStart={() => {
                recordHistorySnapshot();
              }}
              onRotate={(e) => {
                const nextRot = Math.round(e.rotation);
                e.target.style.transform = `rotate(${nextRot}deg)`;
                updateLayer(
                  selectedLayer.id,
                  {
                    rotation: nextRot,
                  },
                  false
                );
              }}
            />
          )}
        </div>
      ) : (
        <div className="text-xs text-zinc-500">Sin escena activa</div>
      )}
    </main>
  );
}

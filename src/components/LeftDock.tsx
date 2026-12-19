import { useEffect, useState, type DragEvent } from "react";
import {
  LayoutTemplate,
  Copy,
  FileAudio,
  FileImage,
  FileVideo,
  Hand,
  Image,
  MousePointer2,
  Plus,
  Smile,
  Trash2,
  Type,
  Upload,
  Video,
  Webcam,
} from "lucide-react";
import { IconPickerPanel } from "./IconPickerPanel";
import { useStudioStore } from "../store/useStudioStore";
import type { EditorTool } from "../types/studio";

const TOOLS: {
  id: EditorTool;
  label: string;
  shortcut?: string;
  icon: typeof MousePointer2;
}[] = [
  { id: "select", label: "Seleccionar", shortcut: "V", icon: MousePointer2 },
  { id: "text", label: "Texto", shortcut: "T", icon: Type },
  { id: "image", label: "Imagen", icon: Image },
  { id: "video", label: "Video", icon: Video },
  { id: "icon", label: "Icono", shortcut: "I", icon: Smile },
  { id: "webcam", label: "Webcam", icon: Webcam },
  { id: "pan", label: "Mano / Mover lienzo", shortcut: "Espacio", icon: Hand },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function LeftDock() {
  const activeTool = useStudioStore((s) => s.activeTool);
  const scenes = useStudioStore((s) => s.scenes);
  const activeSceneId = useStudioStore((s) => s.activeSceneId);
  const assets = useStudioStore((s) => s.assets);
  const leftDockOpen = useStudioStore((s) => s.panels.leftDockOpen);

  const setTool = useStudioStore((s) => s.setTool);
  const selectScene = useStudioStore((s) => s.selectScene);
  const createScene = useStudioStore((s) => s.createScene);
  const duplicateScene = useStudioStore((s) => s.duplicateScene);
  const deleteScene = useStudioStore((s) => s.deleteScene);
  const renameScene = useStudioStore((s) => s.renameScene);
  const addLayerFromAsset = useStudioStore((s) => s.addLayerFromAsset);
  const importAssetViaDialog = useStudioStore((s) => s.importAssetViaDialog);
  const importAssetFromFile = useStudioStore((s) => s.importAssetFromFile);
  const togglePanel = useStudioStore((s) => s.togglePanel);

  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [resourceTab, setResourceTab] = useState<"files" | "icons">("files");

  useEffect(() => {
    if (activeTool === "icon") {
      setResourceTab("icons");
    }
  }, [activeTool]);

  const startRename = (id: string, name: string) => {
    setEditingSceneId(id);
    setDraftName(name);
  };

  const commitRename = () => {
    if (editingSceneId && draftName.trim()) {
      renameScene(editingSceneId, draftName);
    }
    setEditingSceneId(null);
  };

  const handleResourceDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      Array.from(e.dataTransfer.files).forEach((file) => {
        void importAssetFromFile(file, false);
      });
    }
  };

  return (
    <aside className="shrink-0 flex h-full bg-[#121215] border-r border-white/[0.08]">
      {/* 42px Tool Rail */}
      <div className="w-[42px] shrink-0 border-r border-white/[0.08] py-1.5 flex flex-col items-center gap-1 bg-[#121215]">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              title={`${tool.label}${tool.shortcut ? ` (${tool.shortcut})` : ""}`}
              onClick={() => setTool(tool.id)}
              className={`w-[30px] h-[30px] rounded flex items-center justify-center transition-colors cursor-pointer ${
                active
                  ? "bg-[#f97316] text-zinc-950 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]"
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>

      {/* 220px Scenes & Resources Split Panel */}
      {leftDockOpen && (
        <div className="w-[220px] shrink-0 flex flex-col h-full overflow-hidden">
          {/* Upper Section: Escenas */}
          <div className="flex-1 min-h-0 flex flex-col border-b border-white/[0.08]">
            <div className="h-[26px] shrink-0 px-2 flex items-center justify-between border-b border-white/[0.08] bg-[#16161a]">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Escenas ({scenes.length})
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => togglePanel("templateGalleryModalOpen", true)}
                  title="Nueva escena desde plantilla"
                  className="h-5 px-1 rounded hover:bg-white/[0.08] text-[#f97316] flex items-center gap-1 cursor-pointer"
                >
                  <LayoutTemplate className="w-3 h-3" />
                  <span className="text-[9px] font-semibold">Plantilla</span>
                </button>
                <button
                  type="button"
                  onClick={createScene}
                  title="Nueva escena"
                  className="w-5 h-5 rounded hover:bg-white/[0.08] text-zinc-300 flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                {activeSceneId && (
                  <>
                    <button
                      type="button"
                      onClick={() => duplicateScene(activeSceneId)}
                      title="Duplicar escena"
                      className="w-5 h-5 rounded hover:bg-white/[0.08] text-zinc-300 flex items-center justify-center cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteScene(activeSceneId)}
                      title="Eliminar escena"
                      className="w-5 h-5 rounded hover:bg-red-500/20 text-zinc-400 hover:text-red-400 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
              {scenes.map((scene) => {
                const isSelected = scene.id === activeSceneId;
                return (
                  <div
                    key={scene.id}
                    onClick={() => selectScene(scene.id)}
                    onDoubleClick={() => startRename(scene.id, scene.name)}
                    className={`px-2 py-1.5 rounded border text-[11px] flex items-center justify-between gap-1 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#1c1c21] border-[#f97316]/60 text-zinc-100"
                        : "bg-transparent border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                    }`}
                  >
                    {editingSceneId === scene.id ? (
                      <input
                        autoFocus
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onBlur={commitRename}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitRename();
                          if (e.key === "Escape") setEditingSceneId(null);
                        }}
                        className="h-5 w-full px-1 rounded bg-[#09090b] border border-[#f97316] text-[11px] text-zinc-100 outline-none"
                      />
                    ) : (
                      <>
                        <span className="truncate font-medium">{scene.name}</span>
                        <span className="text-[10px] text-zinc-500 font-mono shrink-0">
                          {scene.width}×{scene.height}
                        </span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Lower Section: Recursos / Iconos */}
          <div
            className="flex-1 min-h-0 flex flex-col"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleResourceDrop}
          >
            <div className="h-[26px] shrink-0 px-2 flex items-center justify-between border-b border-white/[0.08] bg-[#16161a]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setResourceTab("files")}
                  className={`text-[10px] font-semibold uppercase tracking-wider cursor-pointer ${
                    resourceTab === "files"
                      ? "text-[#f97316]"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Recursos ({assets.length})
                </button>
                <button
                  type="button"
                  onClick={() => setResourceTab("icons")}
                  className={`text-[10px] font-semibold uppercase tracking-wider cursor-pointer ${
                    resourceTab === "icons"
                      ? "text-[#f97316]"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Iconos
                </button>
              </div>
              <button
                type="button"
                title="Importar imagen o video local"
                onClick={() => void importAssetViaDialog("any")}
                className="w-5 h-5 rounded hover:bg-white/[0.08] text-zinc-300 flex items-center justify-center cursor-pointer"
              >
                <Upload className="w-3 h-3 text-[#f97316]" />
              </button>
            </div>

            {resourceTab === "files" ? (
              <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
                {assets.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-2 gap-1.5">
                    <p className="text-[10px] text-zinc-500 leading-relaxed">
                      Importa imágenes o videos locales (.png, .webp, .webm, .mp4)
                    </p>
                    <button
                      type="button"
                      onClick={() => void importAssetViaDialog("any")}
                      className="h-7 px-2.5 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-[#f97316] text-[11px] text-zinc-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3 text-[#f97316]" />
                      <span>Importar Archivo</span>
                    </button>
                  </div>
                ) : (
                  assets.map((asset) => {
                    const Icon =
                      asset.kind === "video"
                        ? FileVideo
                        : asset.kind === "audio"
                        ? FileAudio
                        : FileImage;
                    return (
                      <div
                        key={asset.filename}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            "application/x-overlay-asset",
                            JSON.stringify(asset)
                          );
                        }}
                        className="p-1.5 rounded bg-[#1c1c21]/70 border border-white/[0.06] hover:border-white/[0.15] flex items-center justify-between gap-1.5 cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Icon className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[11px] text-zinc-200 truncate">
                              {asset.original_name}
                            </div>
                            <div className="text-[9px] text-zinc-500 uppercase">
                              {asset.kind} · {formatBytes(asset.size_bytes)}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          title="Añadir a la escena"
                          onClick={() => addLayerFromAsset(asset)}
                          className="h-6 px-1.5 rounded bg-white/[0.06] hover:bg-[#f97316] hover:text-zinc-950 text-zinc-300 text-[10px] shrink-0 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <IconPickerPanel />
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

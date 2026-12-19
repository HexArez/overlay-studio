import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  FolderPlus,
  Layers,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { useStudioStore } from "../store/useStudioStore";

type MenuId = "archivo" | "editar" | "herramientas" | "ventana" | "ayuda" | null;

export function TopMenuBar() {
  const [openMenu, setOpenMenu] = useState<MenuId>(null);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  const projects = useStudioStore((s) => s.projects);
  const activeProject = useStudioStore((s) => s.activeProject);
  const activeSceneId = useStudioStore((s) => s.activeSceneId);
  const serverUrl = useStudioStore((s) => s.serverStatus.url);
  const panels = useStudioStore((s) => s.panels);
  const pastCount = useStudioStore((s) => s.past.length);
  const futureCount = useStudioStore((s) => s.future.length);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const isDirty = useStudioStore((s) => s.isDirty);

  const switchProject = useStudioStore((s) => s.switchProject);
  const saveProject = useStudioStore((s) => s.saveProject);
  const exportOvl = useStudioStore((s) => s.exportOvl);
  const importOvl = useStudioStore((s) => s.importOvl);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const duplicateSelectedLayer = useStudioStore((s) => s.duplicateSelectedLayer);
  const deleteSelectedLayer = useStudioStore((s) => s.deleteSelectedLayer);
  const setTool = useStudioStore((s) => s.setTool);
  const togglePanel = useStudioStore((s) => s.togglePanel);
  const resetPanels = useStudioStore((s) => s.resetPanels);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setProjectMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleCopyObsUrl = async () => {
    if (!activeSceneId) {
      toast.warning("No hay ninguna escena activa");
      return;
    }
    const url = `${serverUrl}/overlay/${activeSceneId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("URL OBS copiada al portapapeles", {
        description: url,
      });
    } catch {
      toast.info(`URL OBS: ${url}`);
    }
  };

  const closeAll = () => {
    setOpenMenu(null);
    setProjectMenuOpen(false);
  };

  const menuBtnClass = (id: MenuId) =>
    `h-[22px] px-2 rounded text-[11px] font-medium transition-colors cursor-pointer ${
      openMenu === id
        ? "bg-[#1c1c21] text-[#f97316]"
        : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
    }`;

  const dropdownClass =
    "absolute left-0 top-[26px] z-50 min-w-[210px] rounded border border-white/[0.08] bg-[#121215] py-1 shadow-2xl";

  const itemClass =
    "w-full flex items-center justify-between px-2.5 py-1 text-left text-[11px] text-zinc-200 hover:bg-[#f97316] hover:text-zinc-950 disabled:opacity-40 disabled:pointer-events-none cursor-pointer";

  return (
    <header
      ref={barRef}
      className="h-[28px] shrink-0 bg-[#121215] border-b border-white/[0.08] px-1.5 flex items-center justify-between gap-2 z-40"
    >
      {/* Left: Brand + Menus */}
      <div className="flex items-center gap-1">
        <div className="flex items-center gap-1 pr-2 mr-1 border-r border-white/[0.08]">
          <Layers className="w-3.5 h-3.5 text-[#f97316]" />
          <span className="text-[11px] font-semibold tracking-tight text-zinc-100">
            Overlay Studio
          </span>
        </div>

        {/* Archivo */}
        <div className="relative">
          <button
            type="button"
            className={menuBtnClass("archivo")}
            onClick={() => setOpenMenu(openMenu === "archivo" ? null : "archivo")}
            onMouseEnter={() => openMenu && setOpenMenu("archivo")}
          >
            Archivo
          </button>
          {openMenu === "archivo" && (
            <div className={dropdownClass}>
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  togglePanel("newProjectModalOpen", true);
                }}
              >
                <span className="flex items-center gap-1.5">
                  <FolderPlus className="w-3 h-3" />
                  Nuevo Proyecto...
                </span>
              </button>
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  togglePanel("templateGalleryModalOpen", true);
                }}
              >
                <span>Nueva escena desde plantilla...</span>
              </button>
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  void saveProject();
                }}
              >
                <span className="flex items-center gap-1.5">
                  <Save className="w-3 h-3" />
                  Guardar Proyecto
                </span>
                <span className="text-[10px] opacity-60">Ctrl+S</span>
              </button>
              <div className="my-1 border-t border-white/[0.08]" />
              <div className="px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-zinc-500">
                Abrir Proyecto Reciente
              </div>
              <div className="max-h-32 overflow-y-auto">
                {projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={itemClass}
                    onClick={() => {
                      closeAll();
                      void switchProject(p.id);
                    }}
                  >
                    <span className="truncate">{p.name}</span>
                    {p.id === activeProject?.id && (
                      <Check className="w-3 h-3 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
              <div className="my-1 border-t border-white/[0.08]" />
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  void exportOvl();
                }}
              >
                <span>Exportar Paquete .ovl...</span>
              </button>
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  void importOvl();
                }}
              >
                <span>Importar Paquete .ovl...</span>
              </button>
            </div>
          )}
        </div>

        {/* Editar */}
        <div className="relative">
          <button
            type="button"
            className={menuBtnClass("editar")}
            onClick={() => setOpenMenu(openMenu === "editar" ? null : "editar")}
            onMouseEnter={() => openMenu && setOpenMenu("editar")}
          >
            Editar
          </button>
          {openMenu === "editar" && (
            <div className={dropdownClass}>
              <button
                type="button"
                disabled={pastCount === 0}
                className={itemClass}
                onClick={() => {
                  closeAll();
                  undo();
                }}
              >
                <span>Deshacer</span>
                <span className="text-[10px] opacity-60">Ctrl+Z</span>
              </button>
              <button
                type="button"
                disabled={futureCount === 0}
                className={itemClass}
                onClick={() => {
                  closeAll();
                  redo();
                }}
              >
                <span>Rehacer</span>
                <span className="text-[10px] opacity-60">Ctrl+Y</span>
              </button>
              <div className="my-1 border-t border-white/[0.08]" />
              <button
                type="button"
                disabled={!selectedLayerId}
                className={itemClass}
                onClick={() => {
                  closeAll();
                  duplicateSelectedLayer();
                }}
              >
                <span>Duplicar Capa</span>
                <span className="text-[10px] opacity-60">Ctrl+D</span>
              </button>
              <button
                type="button"
                disabled={!selectedLayerId}
                className={itemClass}
                onClick={() => {
                  closeAll();
                  deleteSelectedLayer();
                }}
              >
                <span>Eliminar Capa</span>
                <span className="text-[10px] opacity-60">Del</span>
              </button>
            </div>
          )}
        </div>

        {/* Herramientas */}
        <div className="relative">
          <button
            type="button"
            className={menuBtnClass("herramientas")}
            onClick={() =>
              setOpenMenu(openMenu === "herramientas" ? null : "herramientas")
            }
            onMouseEnter={() => openMenu && setOpenMenu("herramientas")}
          >
            Herramientas
          </button>
          {openMenu === "herramientas" && (
            <div className={dropdownClass}>
              {(
                [
                  ["select", "Seleccionar", "V"],
                  ["text", "Texto", "T"],
                  ["image", "Imagen", ""],
                  ["video", "Video", ""],
                  ["icon", "Icono", "I"],
                  ["webcam", "Webcam", ""],
                  ["pan", "Mano (Pan)", "Espacio"],
                ] as const
              ).map(([toolId, label, shortcut]) => (
                <button
                  key={toolId}
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    closeAll();
                    setTool(toolId);
                  }}
                >
                  <span>{label}</span>
                  {shortcut && (
                    <span className="text-[10px] opacity-60">{shortcut}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Ventana */}
        <div className="relative">
          <button
            type="button"
            className={menuBtnClass("ventana")}
            onClick={() => setOpenMenu(openMenu === "ventana" ? null : "ventana")}
            onMouseEnter={() => openMenu && setOpenMenu("ventana")}
          >
            Ventana
          </button>
          {openMenu === "ventana" && (
            <div className={dropdownClass}>
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  togglePanel("sequencerOpen");
                }}
              >
                <span>Secuenciador GSAP</span>
                {panels.sequencerOpen && <Check className="w-3 h-3" />}
              </button>
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  togglePanel("leftDockOpen");
                }}
              >
                <span>Panel Escenas y Recursos</span>
                {panels.leftDockOpen && <Check className="w-3 h-3" />}
              </button>
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  togglePanel("rightDockOpen");
                }}
              >
                <span>Inspector y Capas</span>
                {panels.rightDockOpen && <Check className="w-3 h-3" />}
              </button>
              <div className="my-1 border-t border-white/[0.08]" />
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  resetPanels();
                }}
              >
                <span>Restablecer Espacio de Trabajo</span>
              </button>
            </div>
          )}
        </div>

        {/* Ayuda */}
        <div className="relative">
          <button
            type="button"
            className={menuBtnClass("ayuda")}
            onClick={() => setOpenMenu(openMenu === "ayuda" ? null : "ayuda")}
            onMouseEnter={() => openMenu && setOpenMenu("ayuda")}
          >
            Ayuda
          </button>
          {openMenu === "ayuda" && (
            <div className={dropdownClass}>
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  togglePanel("shortcutsModalOpen", true);
                }}
              >
                <span>Lista de Atajos de Teclado</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right: Active Project Switcher + Copy OBS URL */}
      <div className="flex items-center gap-1.5">
        <div className="relative">
          <button
            type="button"
            onClick={() => setProjectMenuOpen((v) => !v)}
            className="h-[22px] px-2 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-white/20 flex items-center gap-1.5 text-[11px] text-zinc-200 cursor-pointer"
          >
            <span className="max-w-[160px] truncate">
              {activeProject?.name ?? "Cargando..."}
            </span>
            {isDirty && (
              <span
                title="Cambios sin guardar"
                className="w-1.5 h-1.5 rounded-full bg-[#f97316]"
              />
            )}
            <ChevronDown className="w-3 h-3 text-zinc-400" />
          </button>
          {projectMenuOpen && (
            <div className="absolute right-0 top-[26px] z-50 min-w-[200px] rounded border border-white/[0.08] bg-[#121215] py-1 shadow-2xl">
              {projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={itemClass}
                  onClick={() => {
                    closeAll();
                    void switchProject(p.id);
                  }}
                >
                  <span className="truncate">{p.name}</span>
                  {p.id === activeProject?.id && <Check className="w-3 h-3" />}
                </button>
              ))}
              <div className="my-1 border-t border-white/[0.08]" />
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  closeAll();
                  togglePanel("newProjectModalOpen", true);
                }}
              >
                <span className="flex items-center gap-1.5">
                  <FolderPlus className="w-3 h-3" />
                  Crear Proyecto...
                </span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => void saveProject()}
          title="Guardar en SQLite (Ctrl+S)"
          className="h-[22px] px-2 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-white/20 text-zinc-200 text-[11px] flex items-center gap-1 cursor-pointer"
        >
          <Save className="w-3 h-3 text-zinc-400" />
          <span>Guardar</span>
        </button>

        <button
          type="button"
          onClick={() => void handleCopyObsUrl()}
          className="h-[22px] px-2.5 rounded bg-[#f97316] hover:bg-orange-600 text-zinc-950 font-semibold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Copy className="w-3 h-3" />
          <span>Copiar URL OBS</span>
        </button>
      </div>
    </header>
  );
}

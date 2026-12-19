import { useState, type FormEvent } from "react";
import { FolderPlus, Keyboard, X } from "lucide-react";
import { useStudioStore } from "../store/useStudioStore";
import { TemplateGalleryModal } from "./TemplateGalleryModal";

const SHORTCUTS = [
  ["Ctrl/Cmd + Z", "Deshacer última acción (hasta 30 pasos)"],
  ["Ctrl/Cmd + Shift + Z / Ctrl+Y", "Rehacer"],
  ["Ctrl/Cmd + S", "Guardar proyecto en SQLite"],
  ["Ctrl/Cmd + D", "Duplicar capa seleccionada (+20px)"],
  ["Delete / Backspace", "Eliminar capa seleccionada"],
  ["Flechas (↑ ↓ ← →)", "Mover capa 1px (Shift: 10px)"],
  ["Espacio (mantener) + Arrastrar", "Activar herramienta Mano (Pan)"],
  ["Ctrl/Cmd + + / - / 0", "Acercar, alejar y ajustar lienzo"],
  ["V / T / I", "Herramienta Seleccionar / Texto / Iconos"],
];

export function Modals() {
  const shortcutsOpen = useStudioStore((s) => s.panels.shortcutsModalOpen);
  const newProjectOpen = useStudioStore((s) => s.panels.newProjectModalOpen);
  const togglePanel = useStudioStore((s) => s.togglePanel);
  const createNewProject = useStudioStore((s) => s.createNewProject);

  const [projectName, setProjectName] = useState("");

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    const clean = projectName.trim() || "Nuevo Overlay";
    setProjectName("");
    void createNewProject(clean);
  };

  return (
    <>
      <TemplateGalleryModal />
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2"
          onClick={() => togglePanel("shortcutsModalOpen", false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded border border-white/[0.12] bg-[#121215] shadow-2xl overflow-hidden"
          >
            <div className="h-[30px] px-2.5 bg-[#16161a] border-b border-white/[0.08] flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                <Keyboard className="w-3.5 h-3.5 text-[#f97316]" />
                Atajos de Teclado Estilo Photoshop
              </span>
              <button
                type="button"
                onClick={() => togglePanel("shortcutsModalOpen", false)}
                className="w-5 h-5 rounded hover:bg-white/[0.08] text-zinc-400 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-2 divide-y divide-white/[0.06]">
              {SHORTCUTS.map(([keys, desc]) => (
                <div
                  key={keys}
                  className="py-1.5 flex items-center justify-between gap-2 text-[11px]"
                >
                  <span className="text-zinc-300">{desc}</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[#1c1c21] border border-white/[0.1] font-mono text-[10px] text-[#f97316] shrink-0">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {newProjectOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2"
          onClick={() => togglePanel("newProjectModalOpen", false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded border border-white/[0.12] bg-[#121215] shadow-2xl overflow-hidden"
          >
            <div className="h-[30px] px-2.5 bg-[#16161a] border-b border-white/[0.08] flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                <FolderPlus className="w-3.5 h-3.5 text-[#f97316]" />
                Crear Nuevo Proyecto
              </span>
              <button
                type="button"
                onClick={() => togglePanel("newProjectModalOpen", false)}
                className="w-5 h-5 rounded hover:bg-white/[0.08] text-zinc-400 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-2.5 space-y-2">
              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">
                  Nombre del proyecto
                </label>
                <input
                  autoFocus
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Ej. Stream Valorant 16:9"
                  className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-xs text-zinc-100 outline-none focus:border-[#f97316]"
                />
              </div>

              <div className="flex justify-end gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => togglePanel("newProjectModalOpen", false)}
                  className="h-7 px-2.5 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-7 px-3 rounded bg-[#f97316] hover:bg-orange-600 text-zinc-950 font-semibold text-[11px] cursor-pointer"
                >
                  Crear Proyecto
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

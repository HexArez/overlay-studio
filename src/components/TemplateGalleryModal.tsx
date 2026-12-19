import { useMemo, useState } from "react";
import { LayoutTemplate, Monitor, Smartphone, X } from "lucide-react";
import { useStudioStore } from "../store/useStudioStore";
import { sceneTemplates, type TemplateCategory, type TemplateFormat } from "../data/sceneTemplates";

type FormatFilter = "all" | TemplateFormat;
type CategoryFilter = "all" | TemplateCategory;

export function TemplateGalleryModal() {
  const open = useStudioStore((s) => s.panels.templateGalleryModalOpen);
  const togglePanel = useStudioStore((s) => s.togglePanel);
  const createSceneFromTemplate = useStudioStore((s) => s.createSceneFromTemplate);
  const [format, setFormat] = useState<FormatFilter>("all");
  const [category, setCategory] = useState<CategoryFilter>("all");

  const templates = useMemo(
    () =>
      sceneTemplates.filter(
        (template) =>
          (format === "all" || template.format === format) &&
          (category === "all" || template.category === category),
      ),
    [format, category],
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={() => togglePanel("templateGalleryModalOpen", false)}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-[820px] max-w-[calc(100vw-32px)] max-h-[calc(100vh-32px)] rounded border border-white/[0.12] bg-[#121215] shadow-2xl overflow-hidden"
      >
        <div className="h-[38px] px-3 bg-[#16161a] border-b border-white/[0.08] flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-100 flex items-center gap-2">
            <LayoutTemplate className="w-4 h-4 text-[#f97316]" />
            Galería de Plantillas de Escenas
          </span>
          <button
            type="button"
            onClick={() => togglePanel("templateGalleryModalOpen", false)}
            className="w-6 h-6 rounded hover:bg-white/[0.08] text-zinc-400 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 py-2 border-b border-white/[0.08] flex flex-wrap gap-2">
          {([
            ["all", "Todas"],
            ["horizontal", "Horizontal 16:9"],
            ["vertical", "Vertical 9:16"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFormat(value)}
              className={`h-7 px-2.5 rounded border text-[11px] flex items-center gap-1.5 ${
                format === value
                  ? "border-[#f97316]/70 bg-[#f97316] text-zinc-950 font-semibold"
                  : "border-white/[0.08] bg-[#1c1c21] text-zinc-300"
              }`}
            >
              {value === "horizontal" ? <Monitor className="w-3 h-3" /> : value === "vertical" ? <Smartphone className="w-3 h-3" /> : null}
              {label}
            </button>
          ))}
          <div className="ml-auto">
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as CategoryFilter)}
              className="h-7 rounded border border-white/[0.08] bg-[#1c1c21] px-2 text-[11px] text-zinc-200 outline-none"
            >
              <option value="all">Todas las categorías</option>
              <option value="Iniciando">Iniciando</option>
              <option value="Jugando">Jugando</option>
              <option value="Charlando">Charlando</option>
              <option value="Pausa">Pausa</option>
              <option value="Fin">Fin</option>
            </select>
          </div>
        </div>

        <div className="p-3 grid grid-cols-2 gap-2 max-h-[620px] overflow-y-auto">
          {templates.map((template) => (
            <div
              key={template.id}
              className="rounded border border-white/[0.08] bg-[#16161a] p-2 flex gap-2"
            >
              <div
                className={`shrink-0 rounded border border-white/[0.10] bg-gradient-to-br from-[#18181b] to-[#09090b] relative overflow-hidden ${
                  template.format === "horizontal" ? "w-[150px] h-[84px]" : "w-[78px] h-[139px]"
                }`}
              >
                <div className="absolute inset-[8%] rounded border border-[#f97316]/40" />
                {template.category === "Jugando" && (
                  <>
                    <div className="absolute left-[8%] bottom-[8%] w-[32%] h-[28%] rounded-sm border border-orange-400/60" />
                    <div className="absolute right-[8%] top-[8%] w-[16%] h-[8%] rounded bg-[#f97316]/40" />
                  </>
                )}
                {template.category === "Charlando" && (
                  <>
                    <div className="absolute left-[8%] top-[12%] bottom-[12%] w-[58%] rounded-sm border border-orange-400/60" />
                    <div className="absolute right-[7%] top-[12%] bottom-[12%] w-[25%] rounded-sm border border-white/10" />
                  </>
                )}
                {template.category === "Pausa" && (
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[28%] aspect-square rounded-full border-2 border-[#f97316]/70" />
                )}
                {(template.category === "Iniciando" || template.category === "Fin") && (
                  <div className="absolute left-[20%] right-[20%] top-[22%] h-[10%] rounded-sm bg-white/20" />
                )}
                <div className="absolute bottom-[6%] left-[8%] right-[8%] h-[7%] rounded-sm bg-[#f97316]/45" />
              </div>

              <div className="min-w-0 flex-1 flex flex-col">
                <div className="text-[12px] font-semibold text-zinc-100 truncate">{template.name}</div>
                <div className="mt-0.5 text-[10px] text-zinc-500">{template.category}</div>
                <div className="mt-1 text-[10px] leading-tight text-zinc-400 line-clamp-2">{template.description}</div>
                <div className="mt-auto flex items-end justify-between gap-2">
                  <span className="text-[9px] font-mono text-zinc-500">
                    {template.width}×{template.height}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      createSceneFromTemplate(template);
                      togglePanel("templateGalleryModalOpen", false);
                    }}
                    className="h-7 px-2.5 rounded bg-[#f97316] hover:bg-orange-600 text-zinc-950 text-[10px] font-semibold"
                  >
                    Usar Plantilla
                  </button>
                </div>
              </div>
            </div>
          ))}
          {templates.length === 0 && (
            <div className="col-span-2 py-16 text-center text-xs text-zinc-500">
              No hay plantillas con estos filtros.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

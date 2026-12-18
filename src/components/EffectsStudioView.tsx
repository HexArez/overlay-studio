import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { Copy, Plus, Save, Search, Sparkles, Trash2 } from "lucide-react";
import { compileLayerEffects } from "../lib/effectCompiler";
import { useStudioStore } from "../store/useStudioStore";
import type { CssEffect } from "../types/studio";
import { toast } from "sonner";
import CodeMirror, { type ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { css } from "@codemirror/lang-css";
import { color } from "@uiw/codemirror-extensions-color";
import { vscodeDark } from "@uiw/codemirror-theme-vscode";

const CATEGORY_OPTIONS = [
  { id: "all", label: "Todos" },
  { id: "appearance", label: "Apariencia" },
  { id: "motion", label: "Movimiento" },
  { id: "text", label: "Texto" },
  { id: "custom", label: "Personalizado" },
];

const NEW_EFFECT_TEMPLATE = `.target {
  box-shadow: 0 0 18px rgba(249, 115, 22, 0.75);
  animation: customGlow 2s ease-in-out infinite;
}

@keyframes customGlow {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.35); }
}`;

function normalizeHex(hex: string): string | null {
  const clean = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean
      .split("")
      .map((char) => char + char)
      .join("")
      .toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toLowerCase()}`;
  if (/^[0-9a-fA-F]{8}$/.test(clean)) return `#${clean.toLowerCase()}`;
  return null;
}

function hexToRgb(hex: string): [number, number, number, number] {
  const normalized = normalizeHex(hex) ?? "#000000";
  const value = normalized.slice(1);
  if (value.length === 8) {
    return [
      parseInt(value.slice(0, 2), 16),
      parseInt(value.slice(2, 4), 16),
      parseInt(value.slice(4, 6), 16),
      parseInt(value.slice(6, 8), 16) / 255,
    ];
  }
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
    1,
  ];
}

function rgbaToHex(r: number, g: number, b: number, alpha: number): string {
  const rgb = [r, g, b]
    .map((value) => Math.max(0, Math.min(255, value)).toString(16).padStart(2, "0"))
    .join("");
  if (alpha >= 0.999) return `#${rgb}`;
  const alphaByte = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `#${rgb}${alphaByte}`;
}

export function EffectsStudioView() {
  const cssEffects = useStudioStore((s) => s.cssEffects);
  const saveCssEffect = useStudioStore((s) => s.saveCssEffect);
  const deleteCssEffect = useStudioStore((s) => s.deleteCssEffect);

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    cssEffects[0]?.id ?? null
  );
  const [previewSample, setPreviewSample] = useState<"box" | "text" | "icon">(
    "box"
  );

  const [draftId, setDraftId] = useState("");
  const [draftName, setDraftName] = useState("");
  const [draftCategory, setDraftCategory] = useState("custom");
  const [draftCss, setDraftCss] = useState(NEW_EFFECT_TEMPLATE);
  const [draftBuiltin, setDraftBuiltin] = useState(false);
  const [helperHex, setHelperHex] = useState("#f97316");
  const [helperAlpha, setHelperAlpha] = useState(1);
  const cssEditorRef = useRef<ReactCodeMirrorRef>(null);

  const selectedEffect = useMemo(
    () => cssEffects.find((e) => e.id === selectedId) ?? null,
    [cssEffects, selectedId]
  );

  useEffect(() => {
    if (!selectedId && cssEffects.length > 0) {
      setSelectedId(cssEffects[0].id);
    }
  }, [cssEffects, selectedId]);

  useEffect(() => {
    if (selectedEffect) {
      setDraftId(selectedEffect.id);
      setDraftName(selectedEffect.name);
      setDraftCategory(selectedEffect.category);
      setDraftCss(selectedEffect.css_code);
      setDraftBuiltin(selectedEffect.is_builtin);
    }
  }, [selectedEffect]);

  const filteredEffects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cssEffects.filter((eff) => {
      if (categoryFilter !== "all" && eff.category !== categoryFilter) {
        return false;
      }
      if (q && !eff.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [cssEffects, categoryFilter, search]);

  const galleryCompiledCss = useMemo(() => {
    return filteredEffects
      .map((eff) => compileLayerEffects(`card-${eff.id}`, [eff]))
      .join("\n");
  }, [filteredEffects]);

  const workshopPreviewCss = useMemo(() => {
    const previewEffect: CssEffect = {
      id: draftId || "workshop",
      name: draftName || "Preview",
      category: draftCategory,
      css_code: draftCss,
      is_builtin: draftBuiltin,
    };
    return compileLayerEffects("workshop-preview", [previewEffect]);
  }, [draftId, draftName, draftCategory, draftCss, draftBuiltin]);

  const handleNewEffect = () => {
    const newId = `custom-${crypto.randomUUID().slice(0, 8)}`;
    setSelectedId(null);
    setDraftId(newId);
    setDraftName("Mi Efecto Personalizado");
    setDraftCategory("custom");
    setDraftCss(NEW_EFFECT_TEMPLATE);
    setDraftBuiltin(false);
  };

  const handleDuplicateAsCustom = () => {
    const newId = `custom-${crypto.randomUUID().slice(0, 8)}`;
    setSelectedId(null);
    setDraftId(newId);
    setDraftName(`${draftName || "Efecto"} (Copia)`);
    setDraftCategory("custom");
    setDraftBuiltin(false);
  };

  const handleSave = async () => {
    const id = draftId || `custom-${crypto.randomUUID().slice(0, 8)}`;
    const payload: CssEffect = {
      id,
      name: draftName.trim() || "Efecto sin nombre",
      category: draftCategory,
      css_code: draftCss,
      is_builtin: draftBuiltin,
    };
    await saveCssEffect(payload);
    setSelectedId(id);
  };

  const handleDelete = async () => {
    if (!draftId || draftBuiltin) return;
    await deleteCssEffect(draftId);
    setSelectedId(cssEffects[0]?.id ?? null);
  };

  const helperRgb = hexToRgb(helperHex);
  const helperRgba = `rgba(${helperRgb[0]}, ${helperRgb[1]}, ${helperRgb[2]}, ${helperAlpha.toFixed(2)})`;
  const helperHexResult = rgbaToHex(helperRgb[0], helperRgb[1], helperRgb[2], helperAlpha);

  const syncHelperFromSelection = () => {
    const view = cssEditorRef.current?.view;
    if (!view) return;
    const { from, to } = view.state.selection.main;
    if (from === to) return;
    const selected = view.state.doc.sliceString(from, to).trim();

    const hex = normalizeHex(selected);
    if (hex) {
      const rgb = hexToRgb(hex);
      setHelperHex(rgbaToHex(rgb[0], rgb[1], rgb[2], 1));
      setHelperAlpha(hex.length === 9 ? rgb[3] : 1);
      return;
    }

    const rgbaMatch = selected.match(
      /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0(?:\.\d+)?|1(?:\.0*)?|\.\d+))?\s*\)$/i
    );
    if (rgbaMatch) {
      const r = Math.max(0, Math.min(255, Number(rgbaMatch[1])));
      const g = Math.max(0, Math.min(255, Number(rgbaMatch[2])));
      const b = Math.max(0, Math.min(255, Number(rgbaMatch[3])));
      const alpha = rgbaMatch[4] === undefined ? 1 : Math.max(0, Math.min(1, Number(rgbaMatch[4])));
      setHelperHex(rgbaToHex(r, g, b, 1));
      setHelperAlpha(alpha);
    }
  };

  const insertHelperColor = async (kind: "hex" | "rgba") => {
    const value = kind === "hex" ? helperHexResult : helperRgba;
    const view = cssEditorRef.current?.view;
    if (view) {
      const { from, to } = view.state.selection.main;
      view.dispatch({
        changes: { from, to, insert: value },
        selection: { anchor: from + value.length },
      });
    } else {
      setDraftCss((current) => current + value);
    }

    await navigator.clipboard.writeText(value).catch(() => {});
    toast.success(`Color ${value} insertado`);
    requestAnimationFrame(() => cssEditorRef.current?.view?.focus());
  };

  return (
    <div className="flex-1 min-h-0 flex overflow-hidden bg-[#09090b]">
      <style id="effects-gallery-styles">{galleryCompiledCss}</style>
      <style id="effects-workshop-styles">{workshopPreviewCss}</style>

      {/* Left Column: Gallery */}
      <div className="w-[46%] min-w-[340px] border-r border-white/[0.08] bg-[#121215] flex flex-col overflow-hidden">
        <div className="h-[34px] shrink-0 px-2 border-b border-white/[0.08] bg-[#16161a] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
            <Sparkles className="w-3.5 h-3.5 text-[#f97316]" />
            <span>Colección de Efectos ({filteredEffects.length})</span>
          </div>
          <button
            type="button"
            onClick={handleNewEffect}
            className="h-7 px-2 rounded bg-[#f97316] hover:bg-orange-600 text-zinc-950 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo Efecto</span>
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="p-2 border-b border-white/[0.08] space-y-1.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar efectos por nombre..."
              className="h-7 w-full pl-7 pr-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316]"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer transition-colors ${
                  categoryFilter === cat.id
                    ? "bg-[#f97316] text-zinc-950"
                    : "bg-[#1c1c21] text-zinc-400 hover:text-zinc-200 border border-white/[0.06]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Animated Preview Cards */}
        <div className="flex-1 overflow-y-auto p-2 grid grid-cols-2 gap-2 content-start">
          {filteredEffects.map((eff) => {
            const active = eff.id === selectedId;
            return (
              <button
                key={eff.id}
                type="button"
                onClick={() => setSelectedId(eff.id)}
                className={`p-2 rounded border text-left flex flex-col gap-2 cursor-pointer transition-colors ${
                  active
                    ? "bg-[#1c1c21] border-[#f97316]"
                    : "bg-[#16161a] border-white/[0.08] hover:border-white/20"
                }`}
              >
                <div className="h-[68px] w-full rounded bg-[#09090b] border border-white/[0.06] flex items-center justify-center overflow-hidden">
                  <div
                    id={`layer-card-${eff.id}`}
                    className="relative px-3 py-1.5 rounded bg-[#1c1c21] border border-white/15 text-[11px] font-bold text-white"
                  >
                    {eff.category === "text" ? "CYBER" : "OVERLAY"}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-zinc-100 truncate">
                    {eff.name}
                  </span>
                  <span className="text-[9px] uppercase px-1 py-0.5 rounded bg-white/[0.06] text-zinc-400 shrink-0">
                    {eff.category}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Column: Live CSS Workshop */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-[#121215]">
        <div className="h-[34px] shrink-0 px-2 border-b border-white/[0.08] bg-[#16161a] flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-zinc-100">
            Taller CSS en Vivo (.target + @keyframes)
          </span>
          <div className="flex items-center gap-1.5">
            {draftBuiltin && (
              <button
                type="button"
                onClick={handleDuplicateAsCustom}
                className="h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-white/20 text-[11px] text-zinc-200 flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Duplicar</span>
              </button>
            )}
            {!draftBuiltin && draftId && (
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="h-7 px-2 rounded bg-[#1c1c21] border border-white/[0.08] hover:border-red-500/60 hover:text-red-400 text-[11px] text-zinc-200 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Eliminar</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSave()}
              className="h-7 px-2.5 rounded bg-[#f97316] hover:bg-orange-600 text-zinc-950 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar en SQLite</span>
            </button>
          </div>
        </div>

        {/* Metadata Inputs */}
        <div className="p-2 border-b border-white/[0.08] grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label className="text-[10px] text-zinc-400 block mb-0.5">
              Nombre del efecto
            </label>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316]"
            />
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 block mb-0.5">
              Categoría
            </label>
            <select
              value={draftCategory}
              onChange={(e) => setDraftCategory(e.target.value)}
              className="h-7 w-full px-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316]"
            >
              <option value="appearance">Apariencia</option>
              <option value="motion">Movimiento</option>
              <option value="text">Texto</option>
              <option value="custom">Personalizado</option>
            </select>
          </div>
        </div>

        {/* Live Preview Box */}
        <div className="h-[190px] shrink-0 border-b border-white/[0.08] studio-canvas-grid relative flex items-center justify-center p-4">
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-[#121215]/90 border border-white/[0.08] rounded p-0.5">
            {(
              [
                ["box", "Caja"],
                ["text", "Texto"],
                ["icon", "Icono"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPreviewSample(mode)}
                className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${
                  previewSample === mode
                    ? "bg-[#f97316] text-zinc-950 font-semibold"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            id="layer-workshop-preview"
            className="relative flex items-center justify-center rounded"
          >
            {previewSample === "box" && (
              <div className="px-6 py-4 rounded bg-[#1c1c21]/85 border border-white/15 text-sm font-bold text-white">
                OVERLAY STUDIO
              </div>
            )}
            {previewSample === "text" && (
              <div className="px-4 py-2 text-2xl font-extrabold tracking-wide text-white">
                NUEVO SEGUIDOR
              </div>
            )}
            {previewSample === "icon" && (
              <div className="p-3 rounded-lg">
                <Icon
                  icon="lucide:flame"
                  className="w-16 h-16 text-[#f97316]"
                />
              </div>
            )}
          </div>
        </div>

        {/* CSS Code Editor */}
        <div className="flex-1 min-h-0 flex flex-col p-2 gap-1">
          <div className="h-9 shrink-0 px-1.5 rounded border border-white/[0.10] bg-[#1c1c21] flex items-center gap-2">
            <input
              type="color"
              value={helperHex}
              onChange={(e) => setHelperHex(e.target.value)}
              title="Selector de color"
              className="w-6 h-6 p-0.5 rounded border border-white/[0.12] bg-[#09090b] cursor-pointer shrink-0"
            />
            <label className="flex items-center gap-1 text-[9px] text-zinc-400">
              Alpha
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(helperAlpha * 100)}
                onChange={(e) => setHelperAlpha(Number(e.target.value) / 100)}
                className="w-20 accent-[#f97316]"
              />
              <span className="w-8 font-mono text-zinc-300">{Math.round(helperAlpha * 100)}%</span>
            </label>
            <div
              title="Vista previa RGBA"
              className="w-7 h-7 rounded border border-white/[0.12] shrink-0"
              style={{
                backgroundImage:
                  "linear-gradient(45deg,#3f3f46 25%,transparent 25%),linear-gradient(-45deg,#3f3f46 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#3f3f46 75%),linear-gradient(-45deg,transparent 75%,#3f3f46 75%)",
                backgroundSize: "8px 8px",
                backgroundPosition: "0 0,0 4px,4px -4px,-4px 0",
              }}
            >
              <div className="w-full h-full rounded" style={{ background: helperRgba }} />
            </div>
            <button
              type="button"
              onClick={() => void insertHelperColor("hex")}
              className="h-6 max-w-[120px] px-2 rounded border border-white/[0.10] bg-[#09090b] text-[9px] font-mono text-zinc-200 hover:border-[#f97316] truncate"
              title="Insertar HEX y copiar"
            >
              + Insertar HEX {helperHexResult}
            </button>
            <button
              type="button"
              onClick={() => void insertHelperColor("rgba")}
              className="h-6 max-w-[180px] px-2 rounded border border-white/[0.10] bg-[#09090b] text-[9px] font-mono text-zinc-200 hover:border-[#f97316] truncate"
              title="Insertar RGBA y copiar"
            >
              + Insertar RGBA {helperRgba}
            </button>
          </div>
          <div className="flex items-center justify-between text-[10px] text-zinc-400">
            <span>
              Usa <code className="text-[#f97316]">.target</code> como selector de capa. El compilador evita colisiones de <code className="text-[#f97316]">@keyframes</code> automáticamente.
            </span>
          </div>
          <div className="flex-1 min-h-0 rounded border border-white/[0.08] overflow-hidden bg-[#09090b]">
            <CodeMirror
              ref={cssEditorRef}
              value={draftCss}
              height="100%"
              theme={vscodeDark}
              extensions={[css(), color]}
              onChange={(value) => setDraftCss(value)}
              onUpdate={syncHelperFromSelection}
              basicSetup={{
                lineNumbers: true,
                foldGutter: true,
                highlightActiveLine: true,
                highlightActiveLineGutter: true,
                bracketMatching: true,
                closeBrackets: true,
                autocompletion: true,
              }}
              style={{ height: "100%", fontSize: "12px" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

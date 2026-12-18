import { useMemo, useState } from "react";
import { Icon } from "@iconify/react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { initOfflineIcons, type IconCategory } from "../lib/initOfflineIcons";
import { useStudioStore } from "../store/useStudioStore";

const PAGE_SIZE = 80;

const CATEGORIES: { id: IconCategory; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "gaming", label: "Gaming" },
  { id: "brands", label: "Marcas" },
  { id: "ui", label: "Interfaz" },
  { id: "emoji", label: "Emojis" },
];

export function IconPickerPanel() {
  const catalog = useMemo(() => initOfflineIcons(), []);
  const addIconLayer = useStudioStore((s) => s.addIconLayer);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<IconCategory>("all");
  const [color, setColor] = useState("#f97316");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((entry) => {
      if (category !== "all" && entry.category !== category) return false;
      if (q && !entry.name.toLowerCase().includes(q) && !entry.prefix.includes(q)) {
        return false;
      }
      return true;
    });
  }, [catalog, category, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = useMemo(
    () => filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filtered, safePage]
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Search + Color Picker */}
      <div className="p-1.5 space-y-1.5 border-b border-white/[0.08] bg-[#121215]">
        <div className="flex items-center gap-1">
          <div className="relative flex-1">
            <Search className="w-3 h-3 text-zinc-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Buscar icono offline..."
              className="h-7 w-full pl-6 pr-2 rounded bg-[#1c1c21] border border-white/[0.08] text-[11px] text-zinc-100 outline-none focus:border-[#f97316]"
            />
          </div>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            title="Color de icono"
            className="h-7 w-7 p-0.5 rounded bg-[#1c1c21] border border-white/[0.08] cursor-pointer shrink-0"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                setPage(0);
              }}
              className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer transition-colors ${
                category === cat.id
                  ? "bg-[#f97316] text-zinc-950"
                  : "bg-[#1c1c21] text-zinc-400 hover:text-zinc-200 border border-white/[0.06]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* 80-item Grid */}
      <div className="flex-1 overflow-y-auto p-1.5">
        {pageItems.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center text-[11px] text-zinc-500 p-2">
            No se encontraron iconos para "{query}".
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-1">
            {pageItems.map((entry) => (
              <button
                key={entry.id}
                type="button"
                title={entry.id}
                onClick={() => addIconLayer(entry.id, color)}
                className="aspect-square rounded bg-[#1c1c21]/80 border border-white/[0.06] hover:border-[#f97316] hover:bg-[#1c1c21] flex items-center justify-center cursor-pointer transition-colors"
              >
                <Icon
                  icon={entry.id}
                  style={{ color: entry.category === "emoji" ? undefined : color }}
                  className="w-5 h-5"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="h-[26px] shrink-0 px-1.5 border-t border-white/[0.08] bg-[#16161a] flex items-center justify-between text-[10px] text-zinc-400">
        <span>{filtered.length.toLocaleString()} iconos</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="w-5 h-5 rounded bg-[#1c1c21] border border-white/[0.08] flex items-center justify-center disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
          <span className="font-mono min-w-[44px] text-center">
            {safePage + 1}/{totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            className="w-5 h-5 rounded bg-[#1c1c21] border border-white/[0.08] flex items-center justify-center disabled:opacity-30 cursor-pointer"
          >
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

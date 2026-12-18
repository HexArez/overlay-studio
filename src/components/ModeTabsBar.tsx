import {
  Bell,
  Clapperboard,
  LayoutGrid,
  Radio,
  Sparkles,
} from "lucide-react";
import { useStudioStore } from "../store/useStudioStore";
import type { EditorMode } from "../types/studio";

const TABS: { id: EditorMode; label: string; icon: typeof Clapperboard }[] = [
  { id: "scenes", label: "Escenas", icon: Clapperboard },
  { id: "alerts", label: "Alertas", icon: Bell },
  { id: "widgets", label: "Widgets", icon: LayoutGrid },
  { id: "effects", label: "Efectos", icon: Sparkles },
  { id: "live", label: "En Directo", icon: Radio },
];

export function ModeTabsBar() {
  const activeMode = useStudioStore((s) => s.activeMode);
  const setMode = useStudioStore((s) => s.setMode);

  return (
    <nav className="h-[32px] shrink-0 bg-[#121215] border-b border-white/[0.08] px-2 flex items-end gap-1">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeMode === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id)}
            className={`h-[26px] px-2.5 rounded-t border border-b-0 flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
              active
                ? "bg-[#1c1c21] border-white/[0.12] text-[#f97316]"
                : "bg-transparent border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

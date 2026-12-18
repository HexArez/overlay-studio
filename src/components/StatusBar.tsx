import { useStudioStore } from "../store/useStudioStore";

export function StatusBar() {
  const serverStatus = useStudioStore((s) => s.serverStatus);
  const scenes = useStudioStore((s) => s.scenes);
  const activeSceneId = useStudioStore((s) => s.activeSceneId);
  const cursorCoords = useStudioStore((s) => s.cursorCoords);
  const zoom = useStudioStore((s) => s.zoom);
  const activeTool = useStudioStore((s) => s.activeTool);
  const isDirty = useStudioStore((s) => s.isDirty);
  const isSaving = useStudioStore((s) => s.isSaving);

  const activeScene = scenes.find((s) => s.id === activeSceneId);

  return (
    <footer className="h-[24px] shrink-0 bg-[#121215] border-t border-white/[0.08] px-2 flex items-center justify-between text-[10px] text-zinc-400">
      <div className="flex items-center gap-3">
        {/* Axum server status */}
        <div className="flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full ${
              serverStatus.running
                ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]"
                : "bg-red-500"
            }`}
          />
          <span className="text-zinc-200 font-medium">
            Axum: {serverStatus.running ? "Activo" : "Inactivo"} :{serverStatus.port}
          </span>
        </div>

        <span className="text-white/15">|</span>

        {/* OBS WebSocket Clients */}
        <div className="flex items-center gap-1">
          <span>Clientes OBS:</span>
          <span className="font-mono font-semibold text-[#f97316]">
            {serverStatus.obs_clients}
          </span>
        </div>

        <span className="text-white/15">|</span>

        {/* Active Tool */}
        <div className="hidden sm:flex items-center gap-1">
          <span>Herramienta:</span>
          <span className="uppercase text-zinc-200">{activeTool}</span>
        </div>
      </div>

      <div className="flex items-center gap-3 font-mono">
        <span>
          {isSaving ? "Guardando..." : isDirty ? "Sin guardar" : "Guardado"}
        </span>
        <span className="text-white/15">|</span>
        <span>
          {activeScene ? `${activeScene.width}×${activeScene.height}` : "—"} ·{" "}
          {Math.round(zoom * 100)}%
        </span>
        <span className="text-white/15">|</span>
        <span className="min-w-[84px] text-right text-zinc-200">
          X:{cursorCoords.x} Y:{cursorCoords.y}
        </span>
      </div>
    </footer>
  );
}

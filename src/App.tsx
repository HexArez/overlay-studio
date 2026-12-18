import { useEffect } from "react";
import { Toaster } from "sonner";
import { CenterCanvas } from "./components/CenterCanvas";
import { ContextToolbar } from "./components/ContextToolbar";
import { EffectsStudioView } from "./components/EffectsStudioView";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { FloatingSequencer } from "./components/FloatingSequencer";
import { LeftDock } from "./components/LeftDock";
import { Modals } from "./components/Modals";
import {
  AlertsStudioView,
  LiveStudioView,
  WidgetsStudioView,
  ModePlaceholderViews,
} from "./components/ModePlaceholderViews";
import { ModeTabsBar } from "./components/ModeTabsBar";
import { RightDock } from "./components/RightDock";
import { StatusBar } from "./components/StatusBar";
import { TopMenuBar } from "./components/TopMenuBar";
import { useEditorShortcuts } from "./hooks/useEditorShortcuts";
import { initOfflineIcons } from "./lib/initOfflineIcons";
import { apiListenObsClients } from "./lib/tauri";
import { useStudioStore } from "./store/useStudioStore";

function StudioWorkspace() {
  useEditorShortcuts();

  const activeMode = useStudioStore((s) => s.activeMode);
  const initFromBackend = useStudioStore((s) => s.initFromBackend);
  const refreshServerStatus = useStudioStore((s) => s.refreshServerStatus);
  const setObsClientsCount = useStudioStore((s) => s.setObsClientsCount);

  useEffect(() => {
    initOfflineIcons();
    void initFromBackend();

    let unlisten: (() => void) | undefined;
    void apiListenObsClients((count) => {
      setObsClientsCount(count);
    }).then((fn) => {
      unlisten = fn;
    });

    const interval = window.setInterval(() => {
      void refreshServerStatus();
    }, 3000);

    return () => {
      if (unlisten) unlisten();
      window.clearInterval(interval);
    };
  }, [initFromBackend, refreshServerStatus, setObsClientsCount]);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col select-none bg-[#09090b] text-zinc-100">
      {/* Zone 1: Top Menu Bar (28px) */}
      <TopMenuBar />

      {/* Zone 2: Mode Tabs Bar (32px) */}
      <ModeTabsBar />

      {/* Zone 3: Contextual Toolbar (34px) */}
      {activeMode === "scenes" && <ContextToolbar />}

      {/* Main Middle Area (Zones 4, 5, 6) */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {activeMode === "scenes" ? (
          <>
            {/* Zone 4: Left Dock (42px tools + 220px scenes/resources) */}
            <LeftDock />

            {/* Zone 5: Central Canvas wrapped in its own ErrorBoundary */}
            <ErrorBoundary areaLabel="Lienzo Central">
              <CenterCanvas />
            </ErrorBoundary>

            {/* Zone 6: Right Dock (270px Inspector + Layers) */}
            <RightDock />

            {/* Zone 7: Floating Sequencer (react-rnd) */}
            <FloatingSequencer />
          </>
        ) : activeMode === "effects" ? (
          <EffectsStudioView />
        ) : activeMode === "alerts" ? (
          <AlertsStudioView />
        ) : activeMode === "live" ? (
          <LiveStudioView />
        ) : activeMode === "widgets" ? (
          <WidgetsStudioView />
        ) : (
          <ModePlaceholderViews mode={activeMode} />
        )}
      </div>

      {/* Zone 8: Bottom Status Bar (24px) */}
      <StatusBar />

      <Modals />
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#121215",
            border: "1px solid rgba(255,255,255,0.1)",
            color: "#f4f4f5",
            fontSize: "11px",
          },
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary areaLabel="Overlay Studio">
      <StudioWorkspace />
    </ErrorBoundary>
  );
}

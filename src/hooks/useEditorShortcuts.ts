import { useEffect, useRef } from "react";
import { useStudioStore } from "../store/useStudioStore";
import type { EditorTool } from "../types/studio";

function isInputFocused(): boolean {
  const active = document.activeElement;
  if (!active) return false;
  const tag = active.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") {
    return true;
  }
  return (active as HTMLElement).isContentEditable;
}

export function useEditorShortcuts() {
  const prevToolRef = useRef<EditorTool | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;

      // Allow Ctrl/Cmd+S even when focused inside inputs
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void useStudioStore.getState().saveProject();
        return;
      }

      if (isInputFocused()) return;

      const store = useStudioStore.getState();

      // Undo: Ctrl/Cmd + Z (without Shift)
      if (mod && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        store.undo();
        return;
      }

      // Redo: Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y
      if (
        (mod && e.shiftKey && e.key.toLowerCase() === "z") ||
        (mod && e.key.toLowerCase() === "y")
      ) {
        e.preventDefault();
        store.redo();
        return;
      }

      // Duplicate layer: Ctrl/Cmd + D
      if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        store.duplicateSelectedLayer();
        return;
      }

      // Zoom shortcuts: Ctrl/Cmd + +, -, 0
      if (mod && (e.key === "+" || e.key === "=")) {
        e.preventDefault();
        store.zoomIn();
        return;
      }
      if (mod && e.key === "-") {
        e.preventDefault();
        store.zoomOut();
        return;
      }
      if (mod && e.key === "0") {
        e.preventDefault();
        store.fitZoomToViewport();
        return;
      }

      // Delete / Backspace
      if (e.key === "Delete" || e.key === "Backspace") {
        if (store.selectedLayerId) {
          e.preventDefault();
          store.deleteSelectedLayer();
        }
        return;
      }

      // Arrow key nudging (1px, or 10px with Shift)
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        if (store.selectedLayerId) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const dx =
            e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
          const dy =
            e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
          store.nudgeSelectedLayer(dx, dy);
        }
        return;
      }

      // Hold Space for temporary Pan tool
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        if (store.activeTool !== "pan") {
          prevToolRef.current = store.activeTool;
          store.setTool("pan");
        }
        return;
      }

      // Single-key tool shortcuts (when no modifier held)
      if (!mod && !e.altKey) {
        const lower = e.key.toLowerCase();
        if (lower === "v") {
          store.setTool("select");
        } else if (lower === "t") {
          store.setTool("text");
        } else if (lower === "i") {
          store.setTool("icon");
        } else if (e.key === "Escape" && store.panels.shortcutsModalOpen) {
          store.togglePanel("shortcutsModalOpen", false);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" && prevToolRef.current !== null) {
        useStudioStore.getState().setTool(prevToolRef.current);
        prevToolRef.current = null;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);
}

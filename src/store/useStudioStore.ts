import { create } from "zustand";
import { toast } from "sonner";
import {
  getDefaultPropsJson,
  parseJsonSafe,
} from "../lib/layerProps";
import { parseAppliedEffectIds } from "../lib/effectCompiler";
import {
  apiDeleteAlert,
  apiExportOvl,
  apiImportOvl,
  apiCreateProject,
  apiDeleteCssEffect,
  apiGetServerStatus,
  apiImportAssetFromBrowserFile,
  apiImportLocalAsset,
  apiListLocalAssets,
  apiLoadInitialData,
  apiLoadProject,
  apiPickAndImportMedia,
  apiSaveCssEffect,
  apiSaveAlert,
  apiTriggerAlert,
  apiSaveProjectSnapshot,
  apiSyncSceneState,
} from "../lib/tauri";
import type {
  AssetInfo,
  AlertConfig,
  CssEffect,
  EditorMode,
  EditorTool,
  Layer,
  LayerAnimation,
  LayerType,
  Project,
  ProjectBundle,
  Scene,
  ServerStatus,
} from "../types/studio";
import type { SceneTemplate } from "../data/sceneTemplates";

const MAX_HISTORY = 30;

interface HistorySnapshot {
  scenes: Scene[];
  layers: Layer[];
  activeSceneId: string | null;
  selectedLayerId: string | null;
}

interface PanelVisibility {
  sequencerOpen: boolean;
  leftDockOpen: boolean;
  rightDockOpen: boolean;
  shortcutsModalOpen: boolean;
  newProjectModalOpen: boolean;
  templateGalleryModalOpen: boolean;
}

interface AddLayerOptions {
  customName?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  properties?: Record<string, unknown>;
}

interface StudioState {
  projects: Project[];
  activeProject: Project | null;
  scenes: Scene[];
  activeSceneId: string | null;
  layers: Layer[];
  selectedLayerId: string | null;

  activeMode: EditorMode;
  activeTool: EditorTool;
  zoom: number;
  pan: { x: number; y: number };
  snapping: boolean;
  cursorCoords: { x: number; y: number };
  viewportSize: { width: number; height: number };

  panels: PanelVisibility;
  assets: AssetInfo[];
  cssEffects: CssEffect[];
  alerts: AlertConfig[];
  serverStatus: ServerStatus;
  isDirty: boolean;
  isSaving: boolean;
  isLoading: boolean;

  sequencerPlaying: boolean;
  sequencerLoop: boolean;
  sequencerTime: number;
  sequencerDuration: number;

  past: HistorySnapshot[];
  future: HistorySnapshot[];

  initFromBackend: () => Promise<void>;
  refreshServerStatus: () => Promise<void>;
  setObsClientsCount: (count: number) => void;
  switchProject: (projectId: string) => Promise<void>;
  createNewProject: (name: string) => Promise<void>;
  saveProject: (silent?: boolean) => Promise<void>;
  exportOvl: () => Promise<void>;
  importOvl: () => Promise<void>;
  renameActiveProject: (name: string) => void;

  setMode: (mode: EditorMode) => void;
  setTool: (tool: EditorTool) => void;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setViewportSize: (width: number, height: number) => void;
  fitZoomToViewport: () => void;
  setPan: (x: number, y: number) => void;
  centerCanvas: () => void;
  toggleSnapping: () => void;
  setCursorCoords: (x: number, y: number) => void;
  togglePanel: (key: keyof PanelVisibility, force?: boolean) => void;
  resetPanels: () => void;

  selectScene: (sceneId: string) => void;
  createScene: () => void;
  createSceneFromTemplate: (template: SceneTemplate) => void;
  duplicateScene: (sceneId: string) => void;
  deleteScene: (sceneId: string) => void;
  renameScene: (sceneId: string, name: string) => void;
  setSceneResolution: (width: number, height: number) => void;

  recordHistorySnapshot: () => void;
  addLayer: (type: LayerType, options?: AddLayerOptions | string) => void;
  addIconLayer: (iconName: string, color: string) => void;
  addLayerFromAsset: (asset: AssetInfo, pos?: { x: number; y: number }) => void;
  selectLayer: (layerId: string | null) => void;
  updateLayer: (
    layerId: string,
    patch: Partial<Layer>,
    recordHistory?: boolean
  ) => void;
  updateLayerProperties: (
    layerId: string,
    propPatch: Record<string, unknown>,
    recordHistory?: boolean
  ) => void;
  updateLayerAnimation: (
    layerId: string,
    animation: LayerAnimation,
    recordHistory?: boolean
  ) => void;
  toggleLayerEffect: (layerId: string, effectId: string) => void;
  saveCssEffect: (effect: CssEffect) => Promise<void>;
  deleteCssEffect: (effectId: string) => Promise<void>;
  saveAlert: (alert: AlertConfig) => Promise<void>;
  deleteAlert: (alertId: string) => Promise<void>;
  triggerAlert: (alert: AlertConfig, user?: string, amount?: string, months?: string) => Promise<void>;
  duplicateSelectedLayer: () => void;
  deleteSelectedLayer: () => void;
  nudgeSelectedLayer: (dx: number, dy: number) => void;
  moveLayerZ: (layerId: string, direction: "up" | "down") => void;
  toggleLayerVisibility: (layerId: string) => void;
  toggleLayerLock: (layerId: string) => void;
  renameLayer: (layerId: string, name: string) => void;

  importAssetViaDialog: (
    filterKind: "image" | "video" | "any",
    targetLayerId?: string
  ) => Promise<AssetInfo | null>;
  importAssetFromPath: (
    sourcePath: string,
    addToCanvas?: boolean,
    pos?: { x: number; y: number }
  ) => Promise<void>;
  importAssetFromFile: (
    file: File,
    addToCanvas?: boolean,
    pos?: { x: number; y: number }
  ) => Promise<void>;

  setSequencerPlaying: (playing: boolean) => void;
  toggleSequencerLoop: () => void;
  setSequencerTime: (time: number) => void;
  setSequencerDuration: (duration: number) => void;

  undo: () => void;
  redo: () => void;
}

function makeSnapshot(state: StudioState): HistorySnapshot {
  return {
    scenes: structuredClone(state.scenes),
    layers: structuredClone(state.layers),
    activeSceneId: state.activeSceneId,
    selectedLayerId: state.selectedLayerId,
  };
}

function pushPast(state: StudioState): HistorySnapshot[] {
  const next = [...state.past, makeSnapshot(state)];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

function syncActiveSceneAsync(state: StudioState) {
  const activeScene = state.scenes.find((s) => s.id === state.activeSceneId);
  if (!activeScene) return;
  const sceneLayers = state.layers.filter((l) => l.scene_id === activeScene.id);
  void apiSyncSceneState(activeScene, sceneLayers);
}

function applyBundle(bundle: ProjectBundle): Partial<StudioState> {
  const firstSceneId = bundle.scenes[0]?.id ?? null;
  return {
    projects: bundle.projects,
    activeProject: bundle.active_project,
    scenes: bundle.scenes,
    activeSceneId: firstSceneId,
    layers: bundle.layers,
    cssEffects: bundle.css_effects,
    alerts: bundle.alerts,
    selectedLayerId: null,
    past: [],
    future: [],
    isDirty: false,
    isLoading: false,
  };
}

export const useStudioStore = create<StudioState>((set, get) => ({
  projects: [],
  activeProject: null,
  scenes: [],
  activeSceneId: null,
  layers: [],
  selectedLayerId: null,

  activeMode: "scenes",
  activeTool: "select",
  zoom: 0.45,
  pan: { x: 0, y: 0 },
  snapping: true,
  cursorCoords: { x: 0, y: 0 },
  viewportSize: { width: 900, height: 600 },

  panels: {
    sequencerOpen: false,
    leftDockOpen: true,
    rightDockOpen: true,
    shortcutsModalOpen: false,
    newProjectModalOpen: false,
    templateGalleryModalOpen: false,
  },
  assets: [],
  cssEffects: [],
  alerts: [],
  serverStatus: {
    running: false,
    port: 3456,
    url: "http://127.0.0.1:3456",
    obs_clients: 0,
  },
  isDirty: false,
  isSaving: false,
  isLoading: true,

  sequencerPlaying: false,
  sequencerLoop: true,
  sequencerTime: 0,
  sequencerDuration: 5,

  past: [],
  future: [],

  initFromBackend: async () => {
    set({ isLoading: true });
    try {
      const [bundle, status, assets] = await Promise.all([
        apiLoadInitialData(),
        apiGetServerStatus(),
        apiListLocalAssets(),
      ]);
      set({
        ...applyBundle(bundle),
        serverStatus: status,
        assets,
      });
      get().fitZoomToViewport();
    } catch (err) {
      set({ isLoading: false });
      toast.error(`Error cargando datos iniciales: ${String(err)}`);
    }
  },

  refreshServerStatus: async () => {
    const status = await apiGetServerStatus();
    set({ serverStatus: status });
  },

  setObsClientsCount: (count) => {
    set((state) => ({
      serverStatus: { ...state.serverStatus, obs_clients: count },
    }));
  },

  switchProject: async (projectId) => {
    set({ isLoading: true });
    try {
      const bundle = await apiLoadProject(projectId);
      set(applyBundle(bundle));
      get().fitZoomToViewport();
      toast.success(`Proyecto "${bundle.active_project.name}" cargado`);
    } catch (err) {
      set({ isLoading: false });
      toast.error(`No se pudo cargar el proyecto: ${String(err)}`);
    }
  },

  createNewProject: async (name) => {
    try {
      const bundle = await apiCreateProject(name);
      set({
        ...applyBundle(bundle),
        panels: { ...get().panels, newProjectModalOpen: false },
      });
      get().fitZoomToViewport();
      toast.success(`Proyecto "${bundle.active_project.name}" creado`);
    } catch (err) {
      toast.error(`Error al crear proyecto: ${String(err)}`);
    }
  },

  exportOvl: async () => {
    const projectId = get().activeProject?.id;
    if (!projectId) {
      toast.error("No hay un proyecto activo");
      return;
    }
    try {
      const destination = await apiExportOvl(projectId);
      if (destination) toast.success(`Proyecto exportado: ${destination}`);
    } catch (err) {
      toast.error(`Error exportando .ovl: ${String(err)}`);
    }
  },

  importOvl: async () => {
    try {
      const bundle = await apiImportOvl();
      if (!bundle) return;
      set(applyBundle(bundle));
      toast.success(`Proyecto "${bundle.active_project.name}" importado`);
    } catch (err) {
      toast.error(`Error importando .ovl: ${String(err)}`);
    }
  },

  saveProject: async (silent = false) => {
    const state = get();
    if (!state.activeProject || state.isSaving) return;
    set({ isSaving: true });
    try {
      const updatedAt = await apiSaveProjectSnapshot({
        project_id: state.activeProject.id,
        project_name: String(state.activeProject.name),
        scenes: state.scenes,
        layers: state.layers,
      });
      set((s) => ({
        isSaving: false,
        isDirty: false,
        activeProject: s.activeProject
          ? { ...s.activeProject, updated_at: updatedAt }
          : null,
        projects: s.projects.map((p) =>
          p.id === s.activeProject?.id
            ? { ...p, name: s.activeProject.name, updated_at: updatedAt }
            : p
        ),
      }));
      if (!silent) {
        toast.success("Proyecto guardado en SQLite");
      }
    } catch (err) {
      set({ isSaving: false });
      toast.error(`Error guardando proyecto: ${String(err)}`);
    }
  },

  renameActiveProject: (name) => {
    set((state) => ({
      activeProject: state.activeProject
        ? { ...state.activeProject, name }
        : null,
      isDirty: true,
    }));
  },

  setMode: (mode) => set({ activeMode: mode }),

  setTool: (tool) => set({ activeTool: tool }),

  setZoom: (zoom) => {
    const clamped = Math.min(3, Math.max(0.1, Number(zoom.toFixed(2))));
    set({ zoom: clamped });
  },

  zoomIn: () => get().setZoom(get().zoom + 0.1),

  zoomOut: () => get().setZoom(get().zoom - 0.1),

  setViewportSize: (width, height) => {
    set({ viewportSize: { width, height } });
  },

  fitZoomToViewport: () => {
    const state = get();
    const scene = state.scenes.find((s) => s.id === state.activeSceneId);
    if (!scene) return;
    const padX = 72;
    const padY = 72;
    const availW = Math.max(200, state.viewportSize.width - padX);
    const availH = Math.max(200, state.viewportSize.height - padY);
    const fit = Math.min(availW / scene.width, availH / scene.height, 1.5);
    set({
      zoom: Math.max(0.15, Number(fit.toFixed(2))),
      pan: { x: 0, y: 0 },
    });
  },

  setPan: (x, y) => set({ pan: { x, y } }),

  centerCanvas: () => {
    set({ pan: { x: 0, y: 0 } });
    get().fitZoomToViewport();
  },

  toggleSnapping: () => set((s) => ({ snapping: !s.snapping })),

  setCursorCoords: (x, y) => set({ cursorCoords: { x, y } }),

  togglePanel: (key, force) =>
    set((state) => ({
      panels: {
        ...state.panels,
        [key]: force !== undefined ? force : !state.panels[key],
      },
    })),

  resetPanels: () =>
    set({
      panels: {
        sequencerOpen: false,
        leftDockOpen: true,
        rightDockOpen: true,
        shortcutsModalOpen: false,
        newProjectModalOpen: false,
        templateGalleryModalOpen: false,
      },
    }),

  selectScene: (sceneId) => {
    set({ activeSceneId: sceneId, selectedLayerId: null });
    get().fitZoomToViewport();
  },

  createScene: () => {
    const state = get();
    if (!state.activeProject) return;
    const newScene: Scene = {
      id: crypto.randomUUID(),
      project_id: state.activeProject.id,
      name: `Escena ${state.scenes.length + 1}`,
      width: 1920,
      height: 1080,
    };
    set({
      past: pushPast(state),
      future: [],
      scenes: [...state.scenes, newScene],
      activeSceneId: newScene.id,
      selectedLayerId: null,
      isDirty: true,
    });
    get().fitZoomToViewport();
    syncActiveSceneAsync(get());
    toast.success(`Escena "${newScene.name}" creada`);
  },

  createSceneFromTemplate: (template) => {
    const state = get();
    if (!state.activeProject) {
      toast.error("No hay un proyecto activo");
      return;
    }

    const newScene: Scene = {
      id: crypto.randomUUID(),
      project_id: state.activeProject.id,
      name: template.name,
      width: template.width,
      height: template.height,
    };

    const newLayers: Layer[] = template.layers.map((spec, index) => {
      const id = crypto.randomUUID();
      const baseProps = JSON.parse(getDefaultPropsJson(spec.type)) as Record<string, unknown>;
      const mergedProps = spec.properties ? { ...baseProps, ...spec.properties } : baseProps;
      return {
        id,
        scene_id: newScene.id,
        type: spec.type,
        name: spec.name,
        x: spec.x - spec.width / 2,
        y: spec.y - spec.height / 2,
        width: spec.width,
        height: spec.height,
        rotation: 0,
        opacity: spec.opacity ?? 1,
        z_index: index,
        visible: true,
        locked: false,
        properties_json: JSON.stringify(mergedProps),
        applied_effect_ids_json: JSON.stringify(spec.effectIds ?? []),
        animation_json: spec.animation ? JSON.stringify(spec.animation) : "{}",
      };
    });

    set({
      past: pushPast(state),
      future: [],
      scenes: [...state.scenes, newScene],
      layers: [...state.layers, ...newLayers],
      activeSceneId: newScene.id,
      selectedLayerId: null,
      isDirty: true,
    });
    get().fitZoomToViewport();
    syncActiveSceneAsync(get());
    void get().saveProject(true);
    toast.success(`Plantilla "${template.name}" creada`);
  },

  duplicateScene: (sceneId) => {
    const state = get();
    const src = state.scenes.find((s) => s.id === sceneId);
    if (!src) return;
    const newSceneId = crypto.randomUUID();
    const clonedScene: Scene = {
      ...src,
      id: newSceneId,
      name: `${src.name} (Copia)`,
    };
    const clonedLayers = state.layers
      .filter((l) => l.scene_id === sceneId)
      .map((l) => ({
        ...structuredClone(l),
        id: crypto.randomUUID(),
        scene_id: newSceneId,
      }));
    set({
      past: pushPast(state),
      future: [],
      scenes: [...state.scenes, clonedScene],
      layers: [...state.layers, ...clonedLayers],
      activeSceneId: newSceneId,
      selectedLayerId: null,
      isDirty: true,
    });
    syncActiveSceneAsync(get());
    toast.success(`Escena "${clonedScene.name}" duplicada`);
  },

  deleteScene: (sceneId) => {
    const state = get();
    if (state.scenes.length <= 1) {
      toast.warning("Debe existir al menos una escena en el proyecto");
      return;
    }
    const nextScenes = state.scenes.filter((s) => s.id !== sceneId);
    const nextActiveId =
      state.activeSceneId === sceneId ? nextScenes[0]?.id ?? null : state.activeSceneId;
    set({
      past: pushPast(state),
      future: [],
      scenes: nextScenes,
      layers: state.layers.filter((l) => l.scene_id !== sceneId),
      activeSceneId: nextActiveId,
      selectedLayerId: null,
      isDirty: true,
    });
    get().fitZoomToViewport();
  },

  renameScene: (sceneId, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const state = get();
    set({
      past: pushPast(state),
      future: [],
      scenes: state.scenes.map((s) =>
        s.id === sceneId ? { ...s, name: trimmed } : s
      ),
      isDirty: true,
    });
    syncActiveSceneAsync(get());
  },

  setSceneResolution: (width, height) => {
    const state = get();
    if (!state.activeSceneId) return;
    const cleanW = Math.max(120, Math.min(7680, Math.round(width)));
    const cleanH = Math.max(120, Math.min(4320, Math.round(height)));
    set({
      past: pushPast(state),
      future: [],
      scenes: state.scenes.map((s) =>
        s.id === state.activeSceneId
          ? { ...s, width: cleanW, height: cleanH }
          : s
      ),
      isDirty: true,
    });
    get().fitZoomToViewport();
    syncActiveSceneAsync(get());
  },

  recordHistorySnapshot: () => {
    const state = get();
    set({
      past: pushPast(state),
      future: [],
    });
  },

  addLayer: (type, options) => {
    const state = get();
    if (!state.activeSceneId) return;

    const opts: AddLayerOptions =
      typeof options === "string" ? { customName: options } : options ?? {};

    const sceneLayers = state.layers.filter(
      (l) => l.scene_id === state.activeSceneId
    );
    const maxZ = sceneLayers.reduce((m, l) => Math.max(m, l.z_index), 0);
    const typeNames: Record<LayerType, string> = {
      text: "Texto",
      image: "Imagen",
      video: "Video",
      icon: "Icono",
      webcam: "Webcam",
      widget: "Widget",
    };
    const defaultSize: Record<LayerType, { w: number; h: number }> = {
      text: { w: 460, h: 100 },
      image: { w: 420, h: 320 },
      video: { w: 640, h: 360 },
      icon: { w: 140, h: 140 },
      webcam: { w: 480, h: 270 },
      widget: { w: 520, h: 140 },
    };
    const scene = state.scenes.find((s) => s.id === state.activeSceneId);
    const w = opts.width ?? defaultSize[type].w;
    const h = opts.height ?? defaultSize[type].h;
    const defaultX = scene ? Math.round((scene.width - w) / 2) : 120;
    const defaultY = scene ? Math.round((scene.height - h) / 2) : 120;

    const baseProps = JSON.parse(getDefaultPropsJson(type)) as Record<
      string,
      unknown
    >;
    const mergedProps = opts.properties
      ? { ...baseProps, ...opts.properties }
      : baseProps;

    const newLayer: Layer = {
      id: crypto.randomUUID(),
      scene_id: state.activeSceneId,
      type,
      name: opts.customName ?? `${typeNames[type]} ${sceneLayers.length + 1}`,
      x: opts.x !== undefined ? Math.round(opts.x - w / 2) : defaultX,
      y: opts.y !== undefined ? Math.round(opts.y - h / 2) : defaultY,
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      z_index: maxZ + 1,
      visible: true,
      locked: false,
      properties_json: JSON.stringify(mergedProps),
      applied_effect_ids_json: "[]",
      animation_json: "{}",
    };

    set({
      past: pushPast(state),
      future: [],
      layers: [...state.layers, newLayer],
      selectedLayerId: newLayer.id,
      activeTool: "select",
      isDirty: true,
    });
    syncActiveSceneAsync(get());
  },

  addLayerFromAsset: (asset, pos) => {
    const layerType: LayerType = asset.kind === "video" ? "video" : "image";
    get().addLayer(layerType, {
      customName: asset.original_name,
      x: pos?.x,
      y: pos?.y,
      properties: {
        src: asset.url,
        assetFilename: asset.filename,
        objectFit: "contain",
        ...(layerType === "video" ? { loop: true, muted: true } : {}),
      },
    });
  },

  addIconLayer: (iconName, color) => {
    const shortName = iconName.split(":")[1] || iconName;
    get().addLayer("icon", {
      customName: shortName,
      width: 140,
      height: 140,
      properties: {
        iconName,
        color,
      },
    });
  },

  selectLayer: (layerId) => set({ selectedLayerId: layerId }),

  updateLayer: (layerId, patch, recordHistory = true) => {
    const state = get();
    const target = state.layers.find((l) => l.id === layerId);
    if (!target) return;
    set({
      past: recordHistory ? pushPast(state) : state.past,
      future: recordHistory ? [] : state.future,
      layers: state.layers.map((l) =>
        l.id === layerId
          ? {
              ...l,
              ...patch,
              opacity:
                patch.opacity !== undefined
                  ? Math.max(0, Math.min(1, patch.opacity))
                  : l.opacity,
            }
          : l
      ),
      isDirty: true,
    });
    syncActiveSceneAsync(get());
  },

  updateLayerProperties: (layerId, propPatch, recordHistory = true) => {
    const state = get();
    const target = state.layers.find((l) => l.id === layerId);
    if (!target) return;
    const current = parseJsonSafe<Record<string, unknown>>(
      target.properties_json,
      {}
    );
    const nextJson = JSON.stringify({ ...current, ...propPatch });
    get().updateLayer(layerId, { properties_json: nextJson }, recordHistory);
  },

  updateLayerAnimation: (layerId, animation, recordHistory = true) => {
    get().updateLayer(
      layerId,
      { animation_json: JSON.stringify(animation) },
      recordHistory
    );
  },

  toggleLayerEffect: (layerId, effectId) => {
    const state = get();
    const target = state.layers.find((l) => l.id === layerId);
    if (!target) return;
    const currentIds = parseAppliedEffectIds(target.applied_effect_ids_json);
    const exists = currentIds.includes(effectId);
    const nextIds = exists
      ? currentIds.filter((id) => id !== effectId)
      : [...currentIds, effectId];
    get().updateLayer(
      layerId,
      { applied_effect_ids_json: JSON.stringify(nextIds) },
      true
    );
  },

  saveCssEffect: async (effect) => {
    try {
      const updated = await apiSaveCssEffect(effect);
      set((s) => {
        const merged =
          updated.length > 0 && updated.some((e) => e.id === effect.id)
            ? updated
            : [
                ...s.cssEffects.filter((e) => e.id !== effect.id),
                effect,
              ];
        return { cssEffects: merged };
      });
      toast.success(`Efecto "${effect.name}" guardado`);
    } catch (err) {
      toast.error(`Error guardando efecto: ${String(err)}`);
    }
  },

  saveAlert: async (alert) => {
    try {
      const saved = await apiSaveAlert(alert);
      set((state) => ({
        alerts: [
          ...state.alerts.filter((item) => item.id !== saved.id),
          saved,
        ],
        isDirty: true,
      }));
      toast.success(`Alerta "${alert.event_type}" guardada`);
    } catch (err) {
      toast.error(`Error guardando alerta: ${String(err)}`);
    }
  },

  deleteAlert: async (alertId) => {
    try {
      await apiDeleteAlert(alertId);
      set((state) => ({
        alerts: state.alerts.filter((item) => item.id !== alertId),
      }));
      toast.success("Alerta eliminada");
    } catch (err) {
      toast.error(`Error eliminando alerta: ${String(err)}`);
    }
  },

  triggerAlert: async (alert, user, amount, months) => {
    try {
      const activeSceneId = get().activeSceneId;
      if (!activeSceneId) {
        toast.error("Selecciona una escena antes de probar una alerta");
        return;
      }
      await apiTriggerAlert(activeSceneId, alert, user, amount, months);
      toast.success(`Alerta ${alert.event_type} enviada a la cola`);
    } catch (err) {
      toast.error(`Error disparando alerta: ${String(err)}`);
    }
  },

  deleteCssEffect: async (effectId) => {
    try {
      const updated = await apiDeleteCssEffect(effectId);
      set((s) => ({
        cssEffects:
          updated.length > 0
            ? updated
            : s.cssEffects.filter((e) => e.id !== effectId),
        layers: s.layers.map((l) => {
          const ids = parseAppliedEffectIds(l.applied_effect_ids_json);
          if (!ids.includes(effectId)) return l;
          return {
            ...l,
            applied_effect_ids_json: JSON.stringify(
              ids.filter((id) => id !== effectId)
            ),
          };
        }),
      }));
      toast.success("Efecto eliminado");
    } catch (err) {
      toast.error(`Error eliminando efecto: ${String(err)}`);
    }
  },

  duplicateSelectedLayer: () => {
    const state = get();
    if (!state.selectedLayerId) return;
    const src = state.layers.find((l) => l.id === state.selectedLayerId);
    if (!src) return;
    const sceneLayers = state.layers.filter((l) => l.scene_id === src.scene_id);
    const maxZ = sceneLayers.reduce((m, l) => Math.max(m, l.z_index), 0);
    const clone: Layer = {
      ...structuredClone(src),
      id: crypto.randomUUID(),
      name: `${src.name} (Copia)`,
      x: src.x + 20,
      y: src.y + 20,
      z_index: maxZ + 1,
    };
    set({
      past: pushPast(state),
      future: [],
      layers: [...state.layers, clone],
      selectedLayerId: clone.id,
      isDirty: true,
    });
    syncActiveSceneAsync(get());
  },

  deleteSelectedLayer: () => {
    const state = get();
    if (!state.selectedLayerId) return;
    const target = state.layers.find((l) => l.id === state.selectedLayerId);
    if (!target) return;
    if (target.locked) {
      toast.warning(`La capa "${target.name}" está bloqueada`);
      return;
    }
    set({
      past: pushPast(state),
      future: [],
      layers: state.layers.filter((l) => l.id !== target.id),
      selectedLayerId: null,
      isDirty: true,
    });
    syncActiveSceneAsync(get());
  },

  nudgeSelectedLayer: (dx, dy) => {
    const state = get();
    if (!state.selectedLayerId) return;
    const target = state.layers.find((l) => l.id === state.selectedLayerId);
    if (!target || target.locked) return;
    get().updateLayer(target.id, { x: target.x + dx, y: target.y + dy }, true);
  },

  moveLayerZ: (layerId, direction) => {
    const state = get();
    const target = state.layers.find((l) => l.id === layerId);
    if (!target) return;
    const sceneLayers = state.layers
      .filter((l) => l.scene_id === target.scene_id)
      .sort((a, b) => a.z_index - b.z_index);
    const idx = sceneLayers.findIndex((l) => l.id === layerId);
    const swapIdx = direction === "up" ? idx + 1 : idx - 1;
    if (swapIdx < 0 || swapIdx >= sceneLayers.length) return;

    const other = sceneLayers[swapIdx];
    const targetZ = target.z_index;
    const otherZ = other.z_index;

    set({
      past: pushPast(state),
      future: [],
      layers: state.layers.map((l) => {
        if (l.id === target.id) return { ...l, z_index: otherZ };
        if (l.id === other.id) return { ...l, z_index: targetZ };
        return l;
      }),
      isDirty: true,
    });
    syncActiveSceneAsync(get());
  },

  toggleLayerVisibility: (layerId) => {
    const target = get().layers.find((l) => l.id === layerId);
    if (!target) return;
    get().updateLayer(layerId, { visible: !target.visible }, true);
  },

  toggleLayerLock: (layerId) => {
    const target = get().layers.find((l) => l.id === layerId);
    if (!target) return;
    get().updateLayer(layerId, { locked: !target.locked }, true);
  },

  renameLayer: (layerId, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    get().updateLayer(layerId, { name: trimmed }, true);
  },

  importAssetViaDialog: async (filterKind, targetLayerId) => {
    try {
      const asset = await apiPickAndImportMedia(filterKind);
      if (!asset) return null;
      set((s) => ({
        assets: [...s.assets, asset],
      }));
      if (targetLayerId) {
        get().updateLayerProperties(targetLayerId, {
          src: asset.url,
          assetFilename: asset.filename,
        });
      }
      toast.success(`Recurso "${asset.original_name}" importado`);
      return asset;
    } catch (err) {
      toast.error(`Error importando recurso: ${String(err)}`);
      return null;
    }
  },

  importAssetFromPath: async (sourcePath, addToCanvas = true, pos) => {
    try {
      const asset = await apiImportLocalAsset(sourcePath);
      set((s) => ({ assets: [...s.assets, asset] }));
      if (addToCanvas && (asset.kind === "image" || asset.kind === "video")) {
        get().addLayerFromAsset(asset, pos);
      }
      toast.success(`"${asset.original_name}" añadido`);
    } catch (err) {
      toast.error(`Error al importar archivo: ${String(err)}`);
    }
  },

  importAssetFromFile: async (file, addToCanvas = true, pos) => {
    try {
      const asset = await apiImportAssetFromBrowserFile(file);
      set((s) => ({ assets: [...s.assets, asset] }));
      if (addToCanvas && (asset.kind === "image" || asset.kind === "video")) {
        get().addLayerFromAsset(asset, pos);
      }
      toast.success(`"${asset.original_name}" importado`);
    } catch (err) {
      toast.error(`Error al importar archivo: ${String(err)}`);
    }
  },

  setSequencerPlaying: (playing) => set({ sequencerPlaying: playing }),
  toggleSequencerLoop: () =>
    set((s) => ({ sequencerLoop: !s.sequencerLoop })),
  setSequencerTime: (time) =>
    set((s) => ({
      sequencerTime: Math.max(0, Math.min(s.sequencerDuration, time)),
    })),
  setSequencerDuration: (duration) =>
    set((s) => ({
      sequencerDuration: Math.max(0.1, duration),
      sequencerTime: Math.min(s.sequencerTime, Math.max(0.1, duration)),
    })),

  undo: () => {
    const state = get();
    if (state.past.length === 0) return;
    const previous = state.past[state.past.length - 1];
    const current = makeSnapshot(state);
    set({
      past: state.past.slice(0, -1),
      future: [current, ...state.future].slice(0, MAX_HISTORY),
      scenes: previous.scenes,
      layers: previous.layers,
      activeSceneId: previous.activeSceneId,
      selectedLayerId: previous.selectedLayerId,
      isDirty: true,
    });
    syncActiveSceneAsync(get());
  },

  redo: () => {
    const state = get();
    if (state.future.length === 0) return;
    const next = state.future[0];
    const current = makeSnapshot(state);
    set({
      past: [...state.past, current].slice(-MAX_HISTORY),
      future: state.future.slice(1),
      scenes: next.scenes,
      layers: next.layers,
      activeSceneId: next.activeSceneId,
      selectedLayerId: next.selectedLayerId,
      isDirty: true,
    });
    syncActiveSceneAsync(get());
  },
}));

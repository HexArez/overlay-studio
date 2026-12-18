import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import {
  open as openNativeDialog,
  save as saveNativeDialog,
} from "@tauri-apps/plugin-dialog";
import type {
  AlertConfig,
  AssetInfo,
  CssEffect,
  Layer,
  ProjectBundle,
  SaveProjectPayload,
  Scene,
  ServerStatus,
} from "../types/studio";

export function isTauriEnv(): boolean {
  return (
    typeof window !== "undefined" &&
    "__TAURI_INTERNALS__" in (window as unknown as Record<string, unknown>)
  );
}

const FALLBACK_PROJECT_ID = "00000000-0000-4000-8000-000000000001";
const FALLBACK_SCENE_ID = "00000000-0000-4000-8000-000000000002";

const fallbackBundle: ProjectBundle = {
  projects: [
    {
      id: FALLBACK_PROJECT_ID,
      name: "Proyecto Principal",
      thumbnail: "",
      updated_at: new Date().toISOString(),
    },
  ],
  active_project: {
    id: FALLBACK_PROJECT_ID,
    name: "Proyecto Principal",
    thumbnail: "",
    updated_at: new Date().toISOString(),
  },
  scenes: [
    {
      id: FALLBACK_SCENE_ID,
      project_id: FALLBACK_PROJECT_ID,
      name: "Escena Principal",
      width: 1920,
      height: 1080,
    },
  ],
  layers: [],
  css_effects: [],
  alerts: [],
};

export async function apiGetServerStatus(): Promise<ServerStatus> {
  if (isTauriEnv()) {
    return invoke<ServerStatus>("get_server_status");
  }
  try {
    const res = await fetch("http://127.0.0.1:3456/health");
    if (res.ok) {
      const data = await res.json();
      return {
        running: true,
        port: data.port ?? 3456,
        url: "http://127.0.0.1:3456",
        obs_clients: data.obs_clients ?? 0,
      };
    }
  } catch {
    // Ignore when running Vite standalone
  }
  return {
    running: false,
    port: 3456,
    url: "http://127.0.0.1:3456",
    obs_clients: 0,
  };
}

export async function apiLoadInitialData(): Promise<ProjectBundle> {
  if (isTauriEnv()) {
    return invoke<ProjectBundle>("load_initial_data");
  }
  return structuredClone(fallbackBundle);
}

export async function apiLoadProject(projectId: string): Promise<ProjectBundle> {
  if (isTauriEnv()) {
    return invoke<ProjectBundle>("load_project", { projectId });
  }
  return structuredClone(fallbackBundle);
}

export async function apiCreateProject(name: string): Promise<ProjectBundle> {
  if (isTauriEnv()) {
    return invoke<ProjectBundle>("create_project", { name });
  }
  const newId = crypto.randomUUID();
  const sceneId = crypto.randomUUID();
  const proj = {
    id: newId,
    name: name || "Nuevo Proyecto",
    thumbnail: "",
    updated_at: new Date().toISOString(),
  };
  return {
    projects: [proj, ...fallbackBundle.projects],
    active_project: proj,
    scenes: [
      {
        id: sceneId,
        project_id: newId,
        name: "Escena Principal",
        width: 1920,
        height: 1080,
      },
    ],
    layers: [],
    css_effects: [],
    alerts: [],
  };
}

export async function apiSaveProjectSnapshot(
  payload: SaveProjectPayload
): Promise<string> {
  if (isTauriEnv()) {
    return invoke<string>("save_project_snapshot", { payload });
  }
  return new Date().toISOString();
}

export async function apiSyncSceneState(
  scene: Scene,
  layers: Layer[]
): Promise<void> {
  if (isTauriEnv()) {
    return invoke<void>("sync_scene_state", { scene, layers });
  }
}

export async function apiListenObsClients(
  cb: (count: number) => void
): Promise<UnlistenFn> {
  if (isTauriEnv()) {
    return listen<number>("obs-clients-changed", (event) => {
      cb(event.payload);
    });
  }
  return () => {};
}

export async function apiListLocalAssets(): Promise<AssetInfo[]> {
  if (isTauriEnv()) {
    return invoke<AssetInfo[]>("list_local_assets");
  }
  return [];
}

export async function apiImportLocalAsset(
  sourcePath: string
): Promise<AssetInfo> {
  if (isTauriEnv()) {
    return invoke<AssetInfo>("import_local_asset", { sourcePath });
  }
  throw new Error("Importación por ruta disponible solo en escritorio Tauri");
}

export async function apiImportAssetFromBrowserFile(
  file: File
): Promise<AssetInfo> {
  if (isTauriEnv()) {
    const buffer = await file.arrayBuffer();
    const bytes = Array.from(new Uint8Array(buffer));
    return invoke<AssetInfo>("import_asset_bytes", {
      name: file.name,
      bytes,
    });
  }
  const blobUrl = URL.createObjectURL(file);
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const kind = ["mp4", "webm", "mov"].includes(ext) ? "video" : "image";
  return {
    filename: file.name,
    original_name: file.name,
    url: blobUrl,
    kind,
    size_bytes: file.size,
  };
}

export async function apiPickAndImportMedia(
  filterKind: "image" | "video" | "any"
): Promise<AssetInfo | null> {
  if (isTauriEnv()) {
    const filters =
      filterKind === "image"
        ? [{ name: "Imágenes", extensions: ["png", "jpg", "jpeg", "webp", "gif", "svg"] }]
        : filterKind === "video"
        ? [{ name: "Videos", extensions: ["webm", "mp4", "mov"] }]
        : [
            {
              name: "Multimedia",
              extensions: ["png", "jpg", "jpeg", "webp", "gif", "svg", "webm", "mp4", "mov"],
            },
          ];

    const selected = await openNativeDialog({
      multiple: false,
      directory: false,
      filters,
    });

    if (!selected || Array.isArray(selected)) return null;
    return apiImportLocalAsset(selected);
  }

  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept =
      filterKind === "image"
        ? "image/*"
        : filterKind === "video"
        ? "video/*"
        : "image/*,video/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const asset = await apiImportAssetFromBrowserFile(file);
      resolve(asset);
    };
    input.click();
  });
}

export async function apiSaveCssEffect(effect: CssEffect): Promise<CssEffect[]> {
  if (isTauriEnv()) {
    return invoke<CssEffect[]>("save_css_effect", { effect });
  }
  return [effect];
}

export async function apiDeleteCssEffect(
  effectId: string
): Promise<CssEffect[]> {
  if (isTauriEnv()) {
    return invoke<CssEffect[]>("delete_css_effect", { effectId });
  }
  return [];
}

export async function apiSaveAlert(alert: AlertConfig): Promise<AlertConfig> {
  if (isTauriEnv()) return invoke<AlertConfig>("save_alert", { alert });
  return alert;
}

export async function apiDeleteAlert(alertId: string): Promise<void> {
  if (isTauriEnv()) return invoke<void>("delete_alert", { alertId });
}

export async function apiTriggerAlert(
  sceneId: string,
  alert: AlertConfig,
  user?: string,
  amount?: string,
  months?: string
): Promise<void> {
  if (isTauriEnv()) {
    return invoke<void>("trigger_alert", {
      sceneId,
      alert,
      user,
      amount,
      months,
    });
  }
}

export async function apiPlaySound(
  sceneId: string,
  url: string,
  volume = 0.8
): Promise<void> {
  if (isTauriEnv()) {
    return invoke<void>("play_sound", { sceneId, url, volume });
  }
  const audio = new Audio(url);
  audio.volume = volume;
  await audio.play();
}

export async function apiSetLiveTimer(
  sceneId: string,
  seconds: number,
  running: boolean
): Promise<void> {
  if (isTauriEnv()) {
    return invoke<void>("set_live_timer", { sceneId, seconds, running });
  }
}

export async function apiHideCountdown(sceneId: string): Promise<void> {
  if (isTauriEnv()) {
    return invoke<void>("hide_countdown", { sceneId });
  }
}

export async function apiExportOvl(projectId: string): Promise<string | null> {
  if (!isTauriEnv()) return null;
  const destination = await saveNativeDialog({
    title: "Exportar proyecto .ovl",
    defaultPath: "overlay-project.ovl",
    filters: [{ name: "Paquete Overlay Studio", extensions: ["ovl"] }],
  });
  if (!destination) return null;
  return invoke<string>("export_ovl", { projectId, destination });
}

export async function apiImportOvl(): Promise<ProjectBundle | null> {
  if (!isTauriEnv()) return null;
  const source = await openNativeDialog({
    title: "Importar proyecto .ovl",
    multiple: false,
    filters: [{ name: "Paquete Overlay Studio", extensions: ["ovl"] }],
  });
  if (typeof source !== "string") return null;
  return invoke<ProjectBundle>("import_ovl", { source });
}

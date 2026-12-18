use crate::db;
use crate::models::{
    AlertConfig, AlertPayload, AssetInfo, CssEffect, Layer, ProjectBundle, SaveProjectPayload,
    Scene, ServerStatus, SharedState,
};
use crate::server::SERVER_PORT;
use serde_json::json;
use std::path::Path;
use std::sync::atomic::Ordering;
use std::time::Duration;
use tauri::State;
use uuid::Uuid;
use serde_json::Value;
use std::fs::File;
use std::io::{Read, Write};

async fn hydrate_runtime_cache(state: &SharedState, scenes: &[Scene], layers: &[Layer]) {
    {
        let mut scene_map = state.scenes.write().await;
        for scene in scenes {
            scene_map.insert(scene.id.clone(), scene.clone());
        }
    }
    {
        let mut layer_map = state.layers_by_scene.write().await;
        for scene in scenes {
            let scene_layers: Vec<Layer> = layers
                .iter()
                .filter(|l| l.scene_id == scene.id)
                .cloned()
                .collect();
            layer_map.insert(scene.id.clone(), scene_layers);
        }
    }
}

fn sanitize_filename(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect();
    if cleaned.is_empty() {
        "asset.bin".to_string()
    } else {
        cleaned
    }
}

fn detect_asset_kind(filename: &str) -> &'static str {
    let ext = Path::new(filename)
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_lowercase())
        .unwrap_or_default();
    match ext.as_str() {
        "mp4" | "webm" | "mov" | "mkv" => "video",
        "mp3" | "wav" | "ogg" | "m4a" => "audio",
        _ => "image",
    }
}

#[tauri::command]
pub async fn get_server_status(state: State<'_, SharedState>) -> Result<ServerStatus, String> {
    Ok(ServerStatus {
        running: state.server_running.load(Ordering::SeqCst),
        port: SERVER_PORT,
        url: format!("http://127.0.0.1:{SERVER_PORT}"),
        obs_clients: state.obs_clients.load(Ordering::SeqCst),
    })
}

#[tauri::command]
pub async fn load_initial_data(state: State<'_, SharedState>) -> Result<ProjectBundle, String> {
    let bundle = db::load_initial_bundle(&state.db_path)?;
    *state.active_project_id.write().await = bundle.active_project.id.clone();
    hydrate_runtime_cache(&state, &bundle.scenes, &bundle.layers).await;
    Ok(bundle)
}

#[tauri::command]
pub async fn load_project(
    project_id: String,
    state: State<'_, SharedState>,
) -> Result<ProjectBundle, String> {
    let bundle = db::load_project_bundle(&state.db_path, &project_id)?;
    *state.active_project_id.write().await = bundle.active_project.id.clone();
    hydrate_runtime_cache(&state, &bundle.scenes, &bundle.layers).await;
    Ok(bundle)
}

#[tauri::command]
pub async fn create_project(
    name: String,
    state: State<'_, SharedState>,
) -> Result<ProjectBundle, String> {
    let bundle = db::create_project_in_db(&state.db_path, &name)?;
    *state.active_project_id.write().await = bundle.active_project.id.clone();
    hydrate_runtime_cache(&state, &bundle.scenes, &bundle.layers).await;
    Ok(bundle)
}

#[tauri::command]
pub async fn save_project_snapshot(
    payload: SaveProjectPayload,
    state: State<'_, SharedState>,
) -> Result<String, String> {
    {
        let mut tasks = state.debounce_tasks.lock().await;
        for scene in &payload.scenes {
            if let Some(handle) = tasks.remove(&scene.id) {
                handle.abort();
            }
        }
    }

    let updated_at = db::save_project_snapshot_in_db(&state.db_path, &payload)?;
    hydrate_runtime_cache(&state, &payload.scenes, &payload.layers).await;

    for scene in &payload.scenes {
        let scene_layers: Vec<Layer> = payload
            .layers
            .iter()
            .filter(|l| l.scene_id == scene.id)
            .cloned()
            .collect();
        let msg = json!({
            "type": "scene_updated",
            "scene_id": scene.id,
            "scene": scene,
            "layers_count": scene_layers.len(),
            "layers": scene_layers,
        })
        .to_string();
        let _ = state.ws_tx.send(msg);
        let upper_msg = json!({
            "type": "SCENE_UPDATED",
            "scene_id": scene.id,
            "scene": scene,
            "layers": scene_layers,
        })
        .to_string();
        let _ = state.ws_tx.send(upper_msg);
        let upper_msg = json!({
            "type": "SCENE_UPDATED",
            "scene_id": scene.id,
            "scene": scene,
            "layers": scene_layers,
        }).to_string();
        let _ = state.ws_tx.send(upper_msg);
    }

    Ok(updated_at)
}

#[tauri::command]
pub async fn sync_scene_state(
    scene: Scene,
    layers: Vec<Layer>,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    {
        let mut scene_map = state.scenes.write().await;
        scene_map.insert(scene.id.clone(), scene.clone());
    }
    {
        let mut layer_map = state.layers_by_scene.write().await;
        layer_map.insert(scene.id.clone(), layers.clone());
    }

    let msg = json!({
        "type": "scene_updated",
        "scene_id": scene.id,
        "scene": scene,
        "layers_count": layers.len(),
        "layers": layers
    })
    .to_string();
    let _ = state.ws_tx.send(msg);

    // 500ms debounced persistence into SQLite so 60fps dragging never saturates disk
    let scene_id = scene.id.clone();
    let db_path = state.db_path.clone();
    let scene_clone = scene;
    let layers_clone = layers;

    let mut tasks = state.debounce_tasks.lock().await;
    if let Some(prev) = tasks.remove(&scene_id) {
        prev.abort();
    }

    let handle = tokio::spawn(async move {
        tokio::time::sleep(Duration::from_millis(500)).await;
        let _ = tokio::task::spawn_blocking(move || {
            if let Err(err) = db::upsert_scene_and_layers(&db_path, &scene_clone, &layers_clone) {
                eprintln!("Error en persistencia debounced SQLite: {err}");
            }
        })
        .await;
    });

    tasks.insert(scene_id, handle);

    Ok(())
}

fn rewrite_asset_urls(value: &mut Value, replacements: &[(String, String)]) {
    match value {
        Value::String(text) => {
            for (old, new) in replacements {
                *text = text.replace(old, new);
            }
        }
        Value::Array(items) => {
            for item in items {
                rewrite_asset_urls(item, replacements);
            }
        }
        Value::Object(map) => {
            for item in map.values_mut() {
                rewrite_asset_urls(item, replacements);
            }
        }
        _ => {}
    }
}

#[tauri::command]
pub async fn export_ovl(
    project_id: String,
    destination: String,
    state: State<'_, SharedState>,
) -> Result<String, String> {
    let bundle = db::load_project_bundle(&state.db_path, &project_id)?;
    let mut value = serde_json::to_value(&bundle).map_err(|e| e.to_string())?;
    let serialized = value.to_string();
    let mut filenames = Vec::<String>::new();
    if let Ok(entries) = std::fs::read_dir(&state.assets_dir) {
        for entry in entries.flatten() {
            if let Some(filename) = entry.file_name().to_str() {
                if serialized.contains(filename) {
                    filenames.push(filename.to_string());
                }
            }
        }
    }

    let mut replacements = Vec::new();
    for filename in &filenames {
        replacements.push((
            format!("http://127.0.0.1:{SERVER_PORT}/assets/{filename}"),
            format!("assets/{filename}"),
        ));
        replacements.push((
            format!("http://localhost:{SERVER_PORT}/assets/{filename}"),
            format!("assets/{filename}"),
        ));
    }
    rewrite_asset_urls(&mut value, &replacements);

    let file = File::create(&destination).map_err(|e| format!("Error creando .ovl: {e}"))?;
    let mut zip = zip::ZipWriter::new(file);
    let options = zip::write::SimpleFileOptions::default()
        .compression_method(zip::CompressionMethod::Deflated);
    zip.start_file("project.json", options)
        .map_err(|e| format!("Error escribiendo project.json: {e}"))?;
    zip.write_all(
        serde_json::to_string_pretty(&value)
            .map_err(|e| e.to_string())?
            .as_bytes(),
    )
    .map_err(|e| format!("Error escribiendo project.json: {e}"))?;

    for filename in filenames {
        let source = state.assets_dir.join(&filename);
        if !source.is_file() {
            continue;
        }
        zip.start_file(format!("assets/{filename}"), options)
            .map_err(|e| format!("Error añadiendo asset: {e}"))?;
        let mut input = File::open(source).map_err(|e| e.to_string())?;
        std::io::copy(&mut input, &mut zip).map_err(|e| e.to_string())?;
    }
    zip.finish().map_err(|e| format!("Error finalizando .ovl: {e}"))?;
    Ok(destination)
}

fn sanitize_import_filename(name: &str) -> String {
    name.chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect()
}

#[tauri::command]
pub async fn import_ovl(
    source: String,
    state: State<'_, SharedState>,
) -> Result<ProjectBundle, String> {
    let file = File::open(&source).map_err(|e| format!("Error abriendo .ovl: {e}"))?;
    let mut archive =
        zip::ZipArchive::new(file).map_err(|e| format!("ZIP inválido: {e}"))?;

    let mut project_json = String::new();
    let mut project_entry = archive
        .by_name("project.json")
        .map_err(|e| format!("No existe project.json: {e}"))?;
    project_entry
        .read_to_string(&mut project_json)
        .map_err(|e| e.to_string())?;
    drop(project_entry);

    let mut bundle: ProjectBundle =
        serde_json::from_str(&project_json).map_err(|e| format!("project.json inválido: {e}"))?;

    let mut replacements = Vec::<(String, String)>::new();
    let names: Vec<String> = (0..archive.len())
        .filter_map(|index| {
            let entry = archive.by_index(index).ok()?;
            let name = entry.name().to_string();
            if name.starts_with("assets/") && !entry.is_dir() {
                Some(name.trim_start_matches("assets/").to_string())
            } else {
                None
            }
        })
        .collect();

    for old_name in names {
        let mut entry = archive
            .by_name(&format!("assets/{old_name}"))
            .map_err(|e| e.to_string())?;
        let safe_name = sanitize_import_filename(&old_name);
        let new_name = format!("{}_{}", &Uuid::new_v4().to_string()[..8], safe_name);
        let dest = state.assets_dir.join(&new_name);
        let mut bytes = Vec::new();
        entry.read_to_end(&mut bytes).map_err(|e| e.to_string())?;
        std::fs::write(dest, bytes).map_err(|e| e.to_string())?;
        replacements.push((
            format!("assets/{old_name}"),
            format!("http://127.0.0.1:{SERVER_PORT}/assets/{new_name}"),
        ));
    }

    let mut value = serde_json::to_value(&bundle).map_err(|e| e.to_string())?;
    rewrite_asset_urls(&mut value, &replacements);
    bundle = serde_json::from_value(value).map_err(|e| e.to_string())?;
    let imported = db::import_project_bundle(&state.db_path, bundle)?;
    *state.active_project_id.write().await = imported.active_project.id.clone();
    hydrate_runtime_cache(&state, &imported.scenes, &imported.layers).await;
    Ok(imported)
}

#[tauri::command]
pub async fn import_local_asset(
    source_path: String,
    state: State<'_, SharedState>,
) -> Result<AssetInfo, String> {
    let src = Path::new(&source_path);
    if !src.exists() {
        return Err(format!("El archivo no existe: {source_path}"));
    }

    let original_name = src
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("recurso")
        .to_string();
    let safe_name = sanitize_filename(&original_name);
    let unique_filename = format!("{}_{}", &Uuid::new_v4().to_string()[..8], safe_name);
    let dest_path = state.assets_dir.join(&unique_filename);

    tokio::fs::copy(src, &dest_path)
        .await
        .map_err(|e| format!("Error copiando archivo a assets: {e}"))?;

    let meta = tokio::fs::metadata(&dest_path)
        .await
        .map_err(|e| format!("Error leyendo metadatos del recurso: {e}"))?;

    Ok(AssetInfo {
        filename: unique_filename.clone(),
        original_name,
        url: format!("http://127.0.0.1:{SERVER_PORT}/assets/{unique_filename}"),
        kind: detect_asset_kind(&unique_filename).to_string(),
        size_bytes: meta.len(),
    })
}

#[tauri::command]
pub async fn import_asset_bytes(
    name: String,
    bytes: Vec<u8>,
    state: State<'_, SharedState>,
) -> Result<AssetInfo, String> {
    let safe_name = sanitize_filename(&name);
    let unique_filename = format!("{}_{}", &Uuid::new_v4().to_string()[..8], safe_name);
    let dest_path = state.assets_dir.join(&unique_filename);

    tokio::fs::write(&dest_path, &bytes)
        .await
        .map_err(|e| format!("Error escribiendo recurso en assets: {e}"))?;

    Ok(AssetInfo {
        filename: unique_filename.clone(),
        original_name: name,
        url: format!("http://127.0.0.1:{SERVER_PORT}/assets/{unique_filename}"),
        kind: detect_asset_kind(&unique_filename).to_string(),
        size_bytes: bytes.len() as u64,
    })
}

#[tauri::command]
pub async fn list_local_assets(state: State<'_, SharedState>) -> Result<Vec<AssetInfo>, String> {
    let mut assets = Vec::new();
    let mut entries = tokio::fs::read_dir(&state.assets_dir)
        .await
        .map_err(|e| format!("Error leyendo carpeta assets: {e}"))?;

    while let Some(entry) = entries
        .next_entry()
        .await
        .map_err(|e| format!("Error iterando carpeta assets: {e}"))?
    {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let filename = match path.file_name().and_then(|n| n.to_str()) {
            Some(f) => f.to_string(),
            None => continue,
        };
        let original_name = filename
            .split_once('_')
            .map(|(_, rest)| rest.to_string())
            .unwrap_or_else(|| filename.clone());
        let size_bytes = entry.metadata().await.map(|m| m.len()).unwrap_or(0);

        assets.push(AssetInfo {
            filename: filename.clone(),
            original_name,
            url: format!("http://127.0.0.1:{SERVER_PORT}/assets/{filename}"),
            kind: detect_asset_kind(&filename).to_string(),
            size_bytes,
        });
    }

    assets.sort_by(|a, b| a.original_name.cmp(&b.original_name));
    Ok(assets)
}

#[tauri::command]
pub async fn save_css_effect(
    effect: CssEffect,
    state: State<'_, SharedState>,
) -> Result<Vec<CssEffect>, String> {
    db::upsert_css_effect(&state.db_path, &effect)?;
    let all_effects = db::list_all_css_effects(&state.db_path)?;
    {
        let mut guard = state.css_effects.write().await;
        *guard = all_effects.clone();
    }
    let msg = json!({
        "type": "effects_updated",
        "effects": all_effects,
    })
    .to_string();
    let _ = state.ws_tx.send(msg);
    Ok(all_effects)
}

#[tauri::command]
pub async fn delete_css_effect(
    effect_id: String,
    state: State<'_, SharedState>,
) -> Result<Vec<CssEffect>, String> {
    db::delete_css_effect(&state.db_path, &effect_id)?;
    let all_effects = db::list_all_css_effects(&state.db_path)?;
    {
        let mut guard = state.css_effects.write().await;
        *guard = all_effects.clone();
    }
    let msg = json!({
        "type": "effects_updated",
        "effects": all_effects,
    })
    .to_string();
    let _ = state.ws_tx.send(msg);
    Ok(all_effects)
}

#[tauri::command]
pub async fn save_alert(
    alert: AlertConfig,
    state: State<'_, SharedState>,
) -> Result<AlertConfig, String> {
    db::upsert_alert(&state.db_path, &alert)?;
    Ok(alert)
}

#[tauri::command]
pub async fn delete_alert(
    alert_id: String,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    db::delete_alert(&state.db_path, &alert_id)
}

#[tauri::command]
pub async fn play_sound(
    scene_id: String,
    url: String,
    volume: Option<f64>,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    let msg = json!({
        "type": "PLAY_SOUND",
        "scene_id": scene_id,
        "url": url,
        "volume": volume.unwrap_or(0.8).clamp(0.0, 1.0),
    })
    .to_string();
    let _ = state.ws_tx.send(msg);
    Ok(())
}

#[tauri::command]
pub async fn set_live_timer(
    scene_id: String,
    seconds: i64,
    running: bool,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    let msg = json!({
        "type": "LIVE_TIMER",
        "scene_id": scene_id,
        "seconds": seconds,
        "running": running,
    })
    .to_string();
    let _ = state.ws_tx.send(msg);
    Ok(())
}

#[tauri::command]
pub async fn hide_countdown(
    scene_id: String,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    let msg = json!({
        "type": "HIDE_COUNTDOWN",
        "scene_id": scene_id,
    })
    .to_string();
    let _ = state.ws_tx.send(msg);
    Ok(())
}

#[tauri::command]
pub async fn trigger_alert(
    scene_id: String,
    alert: AlertConfig,
    user: Option<String>,
    amount: Option<String>,
    months: Option<String>,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    let payload = AlertPayload {
        scene_id,
        config: alert,
        user: user.unwrap_or_else(|| "Usuario".to_string()),
        amount,
        months,
    };

    {
        let mut queue = state.alert_queue.lock().await;
        queue.push_back(payload);
    }

    if state
        .alert_worker_running
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_ok()
    {
        let worker_state = state.inner().clone();
        tokio::spawn(async move {
            loop {
                let payload = {
                    let mut queue = worker_state.alert_queue.lock().await;
                    queue.pop_front()
                };

                let Some(payload) = payload else {
                    worker_state
                        .alert_worker_running
                        .store(false, Ordering::SeqCst);
                    break;
                };

                let duration_ms = payload.config.duration.max(1) as u64 * 1000;
                let msg = json!({
                    "type": "TRIGGER_ALERT",
                    "scene_id": payload.scene_id,
                    "alert": payload.config,
                    "user": payload.user,
                    "amount": payload.amount,
                    "months": payload.months,
                })
                .to_string();
                let _ = worker_state.ws_tx.send(msg);
                tokio::time::sleep(Duration::from_millis(duration_ms + 500)).await;
            }
        });
    }

    Ok(())
}

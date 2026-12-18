use crate::db;
use crate::models::{AlertConfig, AlertPayload, CssEffect, Layer, Scene, SharedState};
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Path, Query, State,
    },
    http::{header, StatusCode},
    response::{Html, IntoResponse, Response},
    routing::get,
    Json, Router,
};
use futures_util::{SinkExt, StreamExt};
use serde_json::json;
use std::sync::atomic::Ordering;
use tauri::Emitter;
use tower_http::cors::CorsLayer;
use serde::Deserialize;

pub const SERVER_PORT: u16 = 3456;

#[derive(Debug, Deserialize, Default)]
struct ExternalAlertRequest {
    event_type: Option<String>,
    user: Option<String>,
    amount: Option<String>,
    months: Option<String>,
    message: Option<String>,
}

async fn resolve_external_alert_scene(state: &SharedState) -> Option<Scene> {
    let project_id = state.active_project_id.read().await.clone();
    let scenes = state.scenes.read().await.clone();
    scenes
        .values()
        .find(|scene| project_id.is_empty() || scene.project_id == project_id)
        .cloned()
        .or_else(|| scenes.values().next().cloned())
}

async fn queue_external_alert(
    state: SharedState,
    request: ExternalAlertRequest,
) -> Result<(), (StatusCode, Json<serde_json::Value>)> {
    let event_type = request
        .event_type
        .unwrap_or_default()
        .trim()
        .to_lowercase();
    if event_type.is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(json!({"status":"error","error":"event_type requerido"})),
        ));
    }

    let project_id = state.active_project_id.read().await.clone();
    let project_id = if project_id.is_empty() {
        db::load_initial_bundle(&state.db_path)
            .ok()
            .map(|bundle| bundle.active_project.id)
            .unwrap_or_default()
    } else {
        project_id
    };
    if project_id.is_empty() {
        return Err((
            StatusCode::NOT_FOUND,
            Json(json!({"status":"error","error":"Proyecto activo no encontrado"})),
        ));
    }

    let mut alert =
        db::get_alert_for_project_event(&state.db_path, &project_id, &event_type)
            .map_err(|error| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({"status":"error","error":error})),
                )
            })?
            .unwrap_or_else(|| {
                let message_template = match event_type.as_str() {
                    "sub" => "¡Gracias {user} por suscribirte {months} meses!",
                    "donation" => "¡Gracias {user} por la donación de {amount}!",
                    "raid" => "¡Bienvenidos raiders de {user}!",
                    _ => "¡Gracias {user} por seguir el canal!",
                };
                AlertConfig {
                    id: format!("external-default-{event_type}"),
                    project_id: project_id.clone(),
                    event_type: event_type.clone(),
                    media_url: String::new(),
                    audio_url: String::new(),
                    volume: 0.8,
                    duration: 5,
                    message_template: message_template.to_string(),
                    styles_json: json!({
                        "textColor":"#ffffff",
                        "accentColor":"#f97316",
                        "textSize":42,
                        "entry":"bounce",
                        "enabled":true
                    })
                    .to_string(),
                }
            });

    let scene = resolve_external_alert_scene(&state).await.ok_or_else(|| {
        (
            StatusCode::NOT_FOUND,
            Json(json!({"status":"error","error":"Escena activa no encontrada"})),
        )
    })?;

    let user = request.user.unwrap_or_else(|| "Usuario".to_string());
    let amount = request.amount.unwrap_or_else(|| "".to_string());
    let months = request.months.unwrap_or_else(|| "".to_string());
    let template = request
        .message
        .unwrap_or_else(|| alert.message_template.clone());
    alert.message_template = template
        .replace("{user}", &user)
        .replace("{amount}", &amount)
        .replace("{months}", &months);

    let payload = AlertPayload {
        scene_id: scene.id,
        config: alert,
        user,
        amount: if amount.is_empty() { None } else { Some(amount) },
        months: if months.is_empty() { None } else { Some(months) },
    };
    state.alert_queue.lock().await.push_back(payload.clone());

    if state
        .alert_worker_running
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_ok()
    {
        tokio::spawn(async move {
            loop {
                let payload = state.alert_queue.lock().await.pop_front();
                let Some(payload) = payload else {
                    state.alert_worker_running.store(false, Ordering::SeqCst);
                    break;
                };
                let duration_ms = payload.config.duration.max(1) as u64 * 1000;
                let msg = json!({
                    "type":"TRIGGER_ALERT",
                    "scene_id":payload.scene_id,
                    "alert":payload.config,
                    "user":payload.user,
                    "amount":payload.amount,
                    "months":payload.months
                })
                .to_string();
                let _ = state.ws_tx.send(msg);
                tokio::time::sleep(std::time::Duration::from_millis(duration_ms + 500)).await;
            }
        });
    }

    Ok(())
}

async fn trigger_alert_post(
    State(state): State<SharedState>,
    Json(request): Json<ExternalAlertRequest>,
) -> impl IntoResponse {
    match queue_external_alert(state, request).await {
        Ok(_) => (StatusCode::OK, Json(json!({"status":"queued"}))).into_response(),
        Err((status, body)) => (status, body).into_response(),
    }
}

async fn trigger_alert_get(
    State(state): State<SharedState>,
    Query(request): Query<ExternalAlertRequest>,
) -> impl IntoResponse {
    match queue_external_alert(state, request).await {
        Ok(_) => (StatusCode::OK, Json(json!({"status":"queued"}))).into_response(),
        Err((status, body)) => (status, body).into_response(),
    }
}

struct WsClientGuard {
    state: SharedState,
}

impl WsClientGuard {
    async fn new(state: SharedState) -> Self {
        let count = state.obs_clients.fetch_add(1, Ordering::SeqCst) + 1;
        emit_clients_count(&state, count).await;
        Self { state }
    }
}

impl Drop for WsClientGuard {
    fn drop(&mut self) {
        let prev = self.state.obs_clients.fetch_sub(1, Ordering::SeqCst);
        let new_count = prev.saturating_sub(1);
        let state_clone = self.state.clone();
        tokio::spawn(async move {
            emit_clients_count(&state_clone, new_count).await;
        });
    }
}

async fn emit_clients_count(state: &SharedState, count: usize) {
    let guard = state.app_handle.read().await;
    if let Some(handle) = guard.as_ref() {
        let _ = handle.emit("obs-clients-changed", count);
    }
}

pub fn spawn_server(state: SharedState) {
    std::thread::spawn(move || {
        let rt = tokio::runtime::Builder::new_multi_thread()
            .enable_all()
            .build()
            .expect("No se pudo iniciar el runtime Tokio para Axum");

        rt.block_on(async move {
            let app = Router::new()
                .route("/health", get(health_handler))
                .route("/ws", get(ws_handler))
                .route("/api/scene/{scene_id}", get(scene_json_handler))
                .route("/api/trigger-alert", get(trigger_alert_get).post(trigger_alert_post))
                .route("/overlay/{scene_id}", get(overlay_handler))
                .route("/assets/{filename}", get(asset_handler))
                .route("/vendor/obs-iconify.js", get(obs_iconify_handler))
                .route("/vendor/obs-gsap.js", get(obs_gsap_handler))
                .layer(CorsLayer::permissive())
                .with_state(state.clone());

            // Also listen on IPv6 loopback [::1]:3456 if available so both localhost & 127.0.0.1 respond instantly
            let app_v6 = app.clone();
            tokio::spawn(async move {
                if let Ok(listener_v6) =
                    tokio::net::TcpListener::bind(format!("[::1]:{SERVER_PORT}")).await
                {
                    let _ = axum::serve(listener_v6, app_v6).await;
                }
            });

            let addr = format!("127.0.0.1:{SERVER_PORT}");
            match tokio::net::TcpListener::bind(&addr).await {
                Ok(listener) => {
                    state.server_running.store(true, Ordering::SeqCst);
                    if let Err(err) = axum::serve(listener, app).await {
                        eprintln!("Axum server error: {err}");
                        state.server_running.store(false, Ordering::SeqCst);
                    }
                }
                Err(err) => {
                    eprintln!("No se pudo enlazar Axum en {addr}: {err}");
                    state.server_running.store(false, Ordering::SeqCst);
                }
            }
        });
    });
}

async fn health_handler(State(state): State<SharedState>) -> impl IntoResponse {
    let obs_clients = state.obs_clients.load(Ordering::SeqCst);
    Json(json!({
        "status": "ok",
        "port": SERVER_PORT,
        "obs_clients": obs_clients
    }))
}

async fn resolve_scene_and_layers(
    state: &SharedState,
    scene_id: &str,
) -> Option<(Scene, Vec<Layer>)> {
    let scene_opt = {
        let map = state.scenes.read().await;
        map.get(scene_id).cloned()
    };

    let scene = match scene_opt {
        Some(s) => s,
        None => db::get_scene_by_id(&state.db_path, scene_id).ok().flatten()?,
    };

    let layers_opt = {
        let map = state.layers_by_scene.read().await;
        map.get(scene_id).cloned()
    };

    let layers = match layers_opt {
        Some(l) => l,
        None => db::get_layers_for_scene(&state.db_path, scene_id).unwrap_or_default(),
    };

    Some((scene, layers))
}

async fn resolve_effects(state: &SharedState) -> Vec<CssEffect> {
    let cached = {
        let guard = state.css_effects.read().await;
        guard.clone()
    };
    if !cached.is_empty() {
        return cached;
    }
    db::list_all_css_effects(&state.db_path).unwrap_or_default()
}

async fn scene_json_handler(
    Path(scene_id): Path<String>,
    State(state): State<SharedState>,
) -> impl IntoResponse {
    match resolve_scene_and_layers(&state, &scene_id).await {
        Some((scene, layers)) => {
            let effects = resolve_effects(&state).await;
            (
                StatusCode::OK,
                Json(json!({
                    "scene": scene,
                    "layers": layers,
                    "effects": effects
                })),
            )
                .into_response()
        }
        None => (
            StatusCode::NOT_FOUND,
            Json(json!({ "error": "Escena no encontrada" })),
        )
            .into_response(),
    }
}

async fn ws_handler(ws: WebSocketUpgrade, State(state): State<SharedState>) -> Response {
    ws.on_upgrade(move |socket| handle_ws_socket(socket, state))
}

async fn handle_ws_socket(socket: WebSocket, state: SharedState) {
    let _guard = WsClientGuard::new(state.clone()).await;
    let (mut sender, mut receiver) = socket.split();
    let mut rx = state.ws_tx.subscribe();

    let welcome = json!({
        "type": "connected",
        "port": SERVER_PORT,
        "obs_clients": state.obs_clients.load(Ordering::SeqCst)
    })
    .to_string();
    if sender.send(Message::Text(welcome.into())).await.is_err() {
        return;
    }

    loop {
        tokio::select! {
            msg = rx.recv() => {
                match msg {
                    Ok(payload) => {
                        if sender.send(Message::Text(payload.into())).await.is_err() {
                            break;
                        }
                    }
                    Err(tokio::sync::broadcast::error::RecvError::Lagged(_)) => continue,
                    Err(tokio::sync::broadcast::error::RecvError::Closed) => break,
                }
            }
            incoming = receiver.next() => {
                match incoming {
                    Some(Ok(Message::Ping(bytes))) => {
                        if sender.send(Message::Pong(bytes)).await.is_err() {
                            break;
                        }
                    }
                    Some(Ok(Message::Close(_))) | None => break,
                    Some(Err(_)) => break,
                    _ => {}
                }
            }
        }
    }
}

fn escape_html(input: &str) -> String {
    input
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&#39;")
}

fn safe_inline_json<T: serde::Serialize>(value: &T) -> String {
    serde_json::to_string(value)
        .unwrap_or_else(|_| "null".to_string())
        .replace("</", "<\\/")
}

const OVERLAY_TEMPLATE: &str = include_str!("overlay_template.html");
const OBS_ICONIFY_BUNDLE: &[u8] = include_bytes!("../vendor/obs-iconify.js");
const OBS_GSAP_BUNDLE: &[u8] = include_bytes!("../vendor/obs-gsap.js");

async fn obs_iconify_handler() -> impl IntoResponse {
    (
        [
            (header::CONTENT_TYPE, "application/javascript; charset=utf-8"),
            (header::CACHE_CONTROL, "public, max-age=3600"),
        ],
        OBS_ICONIFY_BUNDLE,
    )
}

async fn obs_gsap_handler() -> impl IntoResponse {
    (
        [
            (header::CONTENT_TYPE, "application/javascript; charset=utf-8"),
            (header::CACHE_CONTROL, "public, max-age=3600"),
        ],
        OBS_GSAP_BUNDLE,
    )
}

async fn overlay_handler(
    Path(scene_id): Path<String>,
    State(state): State<SharedState>,
) -> impl IntoResponse {
    match resolve_scene_and_layers(&state, &scene_id).await {
        Some((scene, layers)) => {
            let effects = resolve_effects(&state).await;
            let safe_name = escape_html(&scene.name);
            let scene_json = safe_inline_json(&scene);
            let layers_json = safe_inline_json(&layers);
            let effects_json = safe_inline_json(&effects);
            let scene_id_json = safe_inline_json(&scene.id);

            let html = OVERLAY_TEMPLATE
                .replace("__SCENE_NAME__", &safe_name)
                .replace("__WIDTH__", &scene.width.to_string())
                .replace("__HEIGHT__", &scene.height.to_string())
                .replace("__SCENE_ID_JSON__", &scene_id_json)
                .replace("__SCENE_JSON__", &scene_json)
                .replace("__LAYERS_JSON__", &layers_json)
                .replace("__EFFECTS_JSON__", &effects_json);

            (StatusCode::OK, Html(html)).into_response()
        }
        None => (
            StatusCode::NOT_FOUND,
            Html(format!(
                "<!doctype html><html><body style='background:#09090b;color:#f4f4f5;font-family:sans-serif;padding:24px;'><h2>Escena no encontrada</h2><p>ID: {}</p></body></html>",
                escape_html(&scene_id)
            )),
        )
            .into_response(),
    }
}

async fn asset_handler(
    Path(filename): Path<String>,
    State(state): State<SharedState>,
) -> impl IntoResponse {
    if filename.contains("..") || filename.contains('/') || filename.contains('\\') {
        return (StatusCode::BAD_REQUEST, "Nombre de archivo inválido").into_response();
    }

    let file_path = state.assets_dir.join(&filename);
    match tokio::fs::read(&file_path).await {
        Ok(bytes) => {
            let mime = match file_path
                .extension()
                .and_then(|e| e.to_str())
                .map(|s| s.to_lowercase())
                .as_deref()
            {
                Some("png") => "image/png",
                Some("jpg") | Some("jpeg") => "image/jpeg",
                Some("gif") => "image/gif",
                Some("webp") => "image/webp",
                Some("svg") => "image/svg+xml",
                Some("mp4") => "video/mp4",
                Some("webm") => "video/webm",
                Some("mov") => "video/quicktime",
                Some("mp3") => "audio/mpeg",
                Some("wav") => "audio/wav",
                Some("ogg") => "audio/ogg",
                _ => "application/octet-stream",
            };
            ([(header::CONTENT_TYPE, mime)], bytes).into_response()
        }
        Err(_) => (StatusCode::NOT_FOUND, "Recurso no encontrado").into_response(),
    }
}

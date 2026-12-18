use serde::{Deserialize, Serialize};
use std::collections::{HashMap, VecDeque};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicUsize};
use std::sync::Arc;
use tokio::sync::{broadcast, Mutex, RwLock};
use tokio::task::JoinHandle;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    pub id: String,
    pub name: String,
    pub thumbnail: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Scene {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub width: i64,
    pub height: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Layer {
    pub id: String,
    pub scene_id: String,
    #[serde(rename = "type")]
    pub layer_type: String,
    pub name: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub rotation: f64,
    pub opacity: f64,
    pub z_index: i64,
    pub visible: bool,
    pub locked: bool,
    pub properties_json: String,
    pub applied_effect_ids_json: String,
    pub animation_json: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CssEffect {
    pub id: String,
    pub name: String,
    pub category: String,
    pub css_code: String,
    pub is_builtin: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AlertConfig {
    pub id: String,
    pub project_id: String,
    pub event_type: String,
    pub media_url: String,
    pub audio_url: String,
    pub volume: f64,
    pub duration: i64,
    pub message_template: String,
    pub styles_json: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectBundle {
    pub projects: Vec<Project>,
    pub active_project: Project,
    pub scenes: Vec<Scene>,
    pub layers: Vec<Layer>,
    pub css_effects: Vec<CssEffect>,
    pub alerts: Vec<AlertConfig>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SaveProjectPayload {
    pub project_id: String,
    pub project_name: String,
    pub scenes: Vec<Scene>,
    pub layers: Vec<Layer>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServerStatus {
    pub running: bool,
    pub port: u16,
    pub url: String,
    pub obs_clients: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AlertPayload {
    pub scene_id: String,
    pub config: AlertConfig,
    pub user: String,
    pub amount: Option<String>,
    pub months: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssetInfo {
    pub filename: String,
    pub original_name: String,
    pub url: String,
    pub kind: String,
    pub size_bytes: u64,
}

pub struct RuntimeState {
    pub db_path: PathBuf,
    pub assets_dir: PathBuf,
    pub scenes: RwLock<HashMap<String, Scene>>,
    pub layers_by_scene: RwLock<HashMap<String, Vec<Layer>>>,
    pub css_effects: RwLock<Vec<CssEffect>>,
    pub obs_clients: AtomicUsize,
    pub server_running: AtomicBool,
    pub ws_tx: broadcast::Sender<String>,
    pub app_handle: RwLock<Option<tauri::AppHandle>>,
    pub debounce_tasks: Mutex<HashMap<String, JoinHandle<()>>>,
    pub alert_queue: Mutex<VecDeque<AlertPayload>>,
    pub alert_worker_running: AtomicBool,
    pub active_project_id: RwLock<String>,
}

pub type SharedState = Arc<RuntimeState>;

impl RuntimeState {
    pub fn new(db_path: PathBuf, assets_dir: PathBuf) -> Self {
        let (ws_tx, _) = broadcast::channel(256);
        Self {
            db_path,
            assets_dir,
            scenes: RwLock::new(HashMap::new()),
            layers_by_scene: RwLock::new(HashMap::new()),
            css_effects: RwLock::new(Vec::new()),
            obs_clients: AtomicUsize::new(0),
            server_running: AtomicBool::new(false),
            ws_tx,
            app_handle: RwLock::new(None),
            debounce_tasks: Mutex::new(HashMap::new()),
            alert_queue: Mutex::new(VecDeque::new()),
            alert_worker_running: AtomicBool::new(false),
            active_project_id: RwLock::new(String::new()),
        }
    }
}

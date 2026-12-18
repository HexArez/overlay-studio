use crate::models::{AlertConfig, CssEffect, Layer, Project, ProjectBundle, SaveProjectPayload, Scene};
use chrono::Utc;
use rusqlite::{params, Connection};
use std::path::Path;
use uuid::Uuid;

fn open_conn(db_path: &Path) -> Result<Connection, String> {
    let conn = Connection::open(db_path).map_err(|e| format!("Error abriendo SQLite: {e}"))?;
    conn.execute_batch("PRAGMA foreign_keys = ON;")
        .map_err(|e| format!("Error configurando foreign_keys: {e}"))?;
    Ok(conn)
}

pub fn init_db(db_path: &Path) -> Result<(), String> {
    let conn = open_conn(db_path)?;

    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            thumbnail TEXT NOT NULL DEFAULT '',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS scenes (
            id TEXT PRIMARY KEY,
            project_id TEXT NOT NULL,
            name TEXT NOT NULL,
            width INTEGER NOT NULL DEFAULT 1920,
            height INTEGER NOT NULL DEFAULT 1080,
            FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS layers (
            id TEXT PRIMARY KEY,
            scene_id TEXT NOT NULL,
            type TEXT NOT NULL,
            name TEXT NOT NULL,
            x REAL NOT NULL DEFAULT 0,
            y REAL NOT NULL DEFAULT 0,
            width REAL NOT NULL DEFAULT 200,
            height REAL NOT NULL DEFAULT 200,
            rotation REAL NOT NULL DEFAULT 0,
            opacity REAL NOT NULL DEFAULT 1,
            z_index INTEGER NOT NULL DEFAULT 0,
            visible INTEGER NOT NULL DEFAULT 1,
            locked INTEGER NOT NULL DEFAULT 0,
            properties_json TEXT NOT NULL DEFAULT '{}',
            applied_effect_ids_json TEXT NOT NULL DEFAULT '[]',
            animation_json TEXT NOT NULL DEFAULT '{}',
            FOREIGN KEY (scene_id) REFERENCES scenes(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS css_effects (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            css_code TEXT NOT NULL,
            is_builtin INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS alerts (
            id TEXT PRIMARY KEY,
            project_id TEXT NOT NULL,
            event_type TEXT NOT NULL,
            media_url TEXT NOT NULL DEFAULT '',
            audio_url TEXT NOT NULL DEFAULT '',
            volume REAL NOT NULL DEFAULT 0.8,
            duration INTEGER NOT NULL DEFAULT 5000,
            message_template TEXT NOT NULL DEFAULT '',
            styles_json TEXT NOT NULL DEFAULT '{}',
            FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        );
        ",
    )
    .map_err(|e| format!("Error creando esquema SQLite: {e}"))?;

    let project_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM projects", [], |row| row.get(0))
        .map_err(|e| format!("Error contando proyectos: {e}"))?;

    if project_count == 0 {
        let project_id = Uuid::new_v4().to_string();
        let scene_id = Uuid::new_v4().to_string();
        let now = Utc::now().to_rfc3339();

        conn.execute(
            "INSERT INTO projects (id, name, thumbnail, updated_at) VALUES (?1, ?2, ?3, ?4)",
            params![project_id, "Proyecto Principal", "", now],
        )
        .map_err(|e| format!("Error insertando proyecto por defecto: {e}"))?;

        conn.execute(
            "INSERT INTO scenes (id, project_id, name, width, height) VALUES (?1, ?2, ?3, ?4, ?5)",
            params![scene_id, project_id, "Escena Principal", 1920, 1080],
        )
        .map_err(|e| format!("Error insertando escena por defecto: {e}"))?;
    }

    seed_builtin_css_effects(&conn)?;

    Ok(())
}

fn seed_builtin_css_effects(conn: &Connection) -> Result<(), String> {
    let effects_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM css_effects", [], |row| row.get(0))
        .map_err(|e| format!("Error contando css_effects: {e}"))?;

    if effects_count > 0 {
        return Ok(());
    }

    let builtins: [(&str, &str, &str, &str); 8] = [
        (
            "builtin-neon-orange",
            "Neón Naranja Pulsante",
            "appearance",
            ".target {\n  box-shadow: 0 0 12px rgba(249, 115, 22, 0.7), 0 0 28px rgba(249, 115, 22, 0.35);\n  filter: drop-shadow(0 0 8px rgba(249, 115, 22, 0.75));\n  animation: neonPulse 2.2s ease-in-out infinite;\n}\n@keyframes neonPulse {\n  0%, 100% {\n    box-shadow: 0 0 10px rgba(249, 115, 22, 0.6), 0 0 24px rgba(249, 115, 22, 0.3);\n    filter: drop-shadow(0 0 6px rgba(249, 115, 22, 0.65));\n  }\n  50% {\n    box-shadow: 0 0 22px rgba(249, 115, 22, 0.95), 0 0 48px rgba(249, 115, 22, 0.6);\n    filter: drop-shadow(0 0 16px rgba(249, 115, 22, 0.95));\n  }\n}",
        ),
        (
            "builtin-soft-float",
            "Flotación Suave",
            "motion",
            ".target {\n  animation: softFloat 3.2s ease-in-out infinite;\n}\n@keyframes softFloat {\n  0%, 100% { translate: 0px 0px; }\n  50% { translate: 0px -12px; }\n}",
        ),
        (
            "builtin-dynamic-heartbeat",
            "Latido Dinámico",
            "motion",
            ".target {\n  animation: dynamicHeartbeat 1.5s ease-in-out infinite;\n}\n@keyframes dynamicHeartbeat {\n  0%, 100% { scale: 1; }\n  14% { scale: 1.07; }\n  28% { scale: 1; }\n  42% { scale: 1.05; }\n  70% { scale: 1; }\n}",
        ),
        (
            "builtin-gold-metallic",
            "Reflejo Metálico Dorado",
            "appearance",
            ".target {\n  border: 2px solid rgba(250, 204, 21, 0.75);\n  box-shadow: 0 0 16px rgba(234, 179, 8, 0.35);\n}\n.target::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  pointer-events: none;\n  background: linear-gradient(120deg, transparent 25%, rgba(254, 240, 138, 0.55) 50%, transparent 75%);\n  background-size: 220% 100%;\n  animation: goldShimmer 2.8s linear infinite;\n}\n@keyframes goldShimmer {\n  0% { background-position: 200% 0; }\n  100% { background-position: -200% 0; }\n}",
        ),
        (
            "builtin-cyberpunk-glitch",
            "Glitch Cyberpunk",
            "text",
            ".target {\n  animation: cyberGlitch 2.4s steps(2, end) infinite;\n}\n@keyframes cyberGlitch {\n  0%, 88%, 100% {\n    text-shadow: 2px 0 #06b6d4, -2px 0 #ec4899;\n    translate: 0px 0px;\n  }\n  90% {\n    text-shadow: -4px 1px #06b6d4, 4px -1px #ec4899;\n    translate: -2px 1px;\n  }\n  94% {\n    text-shadow: 4px -1px #06b6d4, -4px 2px #ec4899;\n    translate: 2px -1px;\n  }\n  97% {\n    text-shadow: -2px 0 #06b6d4, 2px 0 #ec4899;\n    translate: 0px 0px;\n  }\n}",
        ),
        (
            "builtin-liquid-rgb",
            "Degradado Líquido RGB",
            "appearance",
            ".target {\n  background: linear-gradient(125deg, #f97316, #ec4899, #8b5cf6, #06b6d4, #22c55e, #f97316);\n  background-size: 350% 350%;\n  animation: liquidRgb 6s ease infinite;\n}\n@keyframes liquidRgb {\n  0% { background-position: 0% 50%; }\n  50% { background-position: 100% 50%; }\n  100% { background-position: 0% 50%; }\n}",
        ),
        (
            "builtin-frosted-glass",
            "Cristal Esmerilado (Glass)",
            "appearance",
            ".target {\n  background: rgba(24, 24, 27, 0.42);\n  backdrop-filter: blur(10px);\n  -webkit-backdrop-filter: blur(10px);\n  border: 1px solid rgba(255, 255, 255, 0.22);\n  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.35);\n}",
        ),
        (
            "builtin-rainbow-hue",
            "Arcoíris Hue-Rotate",
            "appearance",
            ".target {\n  animation: rainbowHue 4.5s linear infinite;\n}\n@keyframes rainbowHue {\n  0% { filter: hue-rotate(0deg); }\n  100% { filter: hue-rotate(360deg); }\n}",
        ),
    ];

    for (id, name, category, css_code) in builtins {
        conn.execute(
            "INSERT INTO css_effects (id, name, category, css_code, is_builtin) VALUES (?1, ?2, ?3, ?4, 1)",
            params![id, name, category, css_code],
        )
        .map_err(|e| format!("Error insertando efecto CSS {id}: {e}"))?;
    }

    Ok(())
}

pub fn list_all_css_effects(db_path: &Path) -> Result<Vec<CssEffect>, String> {
    let conn = open_conn(db_path)?;
    let mut stmt = conn
        .prepare("SELECT id, name, category, css_code, is_builtin FROM css_effects ORDER BY is_builtin DESC, name ASC")
        .map_err(|e| format!("Error preparando list_all_css_effects: {e}"))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(CssEffect {
                id: row.get(0)?,
                name: row.get(1)?,
                category: row.get(2)?,
                css_code: row.get(3)?,
                is_builtin: row.get::<_, i64>(4)? != 0,
            })
        })
        .map_err(|e| format!("Error consultando css_effects: {e}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error leyendo css_effects: {e}"))
}

pub fn upsert_css_effect(db_path: &Path, effect: &CssEffect) -> Result<(), String> {
    let conn = open_conn(db_path)?;
    conn.execute(
        "INSERT INTO css_effects (id, name, category, css_code, is_builtin)
         VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            category = excluded.category,
            css_code = excluded.css_code",
        params![
            effect.id,
            effect.name,
            effect.category,
            effect.css_code,
            if effect.is_builtin { 1 } else { 0 }
        ],
    )
    .map_err(|e| format!("Error guardando efecto CSS: {e}"))?;
    Ok(())
}

pub fn delete_css_effect(db_path: &Path, effect_id: &str) -> Result<(), String> {
    let conn = open_conn(db_path)?;
    conn.execute(
        "DELETE FROM css_effects WHERE id = ?1 AND is_builtin = 0",
        params![effect_id],
    )
    .map_err(|e| format!("Error eliminando efecto CSS: {e}"))?;
    Ok(())
}

pub fn upsert_alert(db_path: &Path, alert: &crate::models::AlertConfig) -> Result<(), String> {
    let conn = open_conn(db_path)?;
    conn.execute(
        "INSERT INTO alerts (id, project_id, event_type, media_url, audio_url, volume, duration, message_template, styles_json)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
         ON CONFLICT(id) DO UPDATE SET
            event_type = excluded.event_type,
            media_url = excluded.media_url,
            audio_url = excluded.audio_url,
            volume = excluded.volume,
            duration = excluded.duration,
            message_template = excluded.message_template,
            styles_json = excluded.styles_json",
        params![
            alert.id,
            alert.project_id,
            alert.event_type,
            alert.media_url,
            alert.audio_url,
            alert.volume,
            alert.duration,
            alert.message_template,
            alert.styles_json
        ],
    )
    .map_err(|e| format!("Error guardando alerta: {e}"))?;
    Ok(())
}

pub fn delete_alert(db_path: &Path, alert_id: &str) -> Result<(), String> {
    let conn = open_conn(db_path)?;
    conn.execute("DELETE FROM alerts WHERE id = ?1", params![alert_id])
        .map_err(|e| format!("Error eliminando alerta: {e}"))?;
    Ok(())
}

pub fn get_alert_for_project_event(
    db_path: &Path,
    project_id: &str,
    event_type: &str,
) -> Result<Option<crate::models::AlertConfig>, String> {
    let conn = open_conn(db_path)?;
    let mut stmt = conn
        .prepare(
            "SELECT id, project_id, event_type, media_url, audio_url, volume, duration, message_template, styles_json
             FROM alerts WHERE project_id = ?1 AND event_type = ?2 LIMIT 1",
        )
        .map_err(|e| format!("Error preparando alerta externa: {e}"))?;
    let mut rows = stmt
        .query_map(params![project_id, event_type], |row| {
            Ok(crate::models::AlertConfig {
                id: row.get(0)?,
                project_id: row.get(1)?,
                event_type: row.get(2)?,
                media_url: row.get(3)?,
                audio_url: row.get(4)?,
                volume: row.get(5)?,
                duration: row.get(6)?,
                message_template: row.get(7)?,
                styles_json: row.get(8)?,
            })
        })
        .map_err(|e| format!("Error consultando alerta externa: {e}"))?;
    match rows.next() {
        Some(Ok(alert)) => Ok(Some(alert)),
        Some(Err(err)) => Err(format!("Error leyendo alerta externa: {err}")),
        None => Ok(None),
    }
}

pub fn import_project_bundle(db_path: &Path, mut bundle: crate::models::ProjectBundle) -> Result<crate::models::ProjectBundle, String> {
    let conn = open_conn(db_path)?;
    let now = Utc::now().to_rfc3339();
    let old_project_id = bundle.active_project.id.clone();
    let new_project_id = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO projects (id, name, thumbnail, updated_at) VALUES (?1, ?2, ?3, ?4)",
        params![new_project_id, format!("{} (Importado)", bundle.active_project.name), bundle.active_project.thumbnail, now],
    )
    .map_err(|e| format!("Error creando proyecto importado: {e}"))?;

    for project in &mut bundle.projects {
        if project.id == old_project_id {
            project.id = new_project_id.clone();
            project.name = format!("{} (Importado)", project.name);
            project.updated_at = now.clone();
        }
    }
    bundle.active_project.id = new_project_id.clone();
    bundle.active_project.name = format!("{} (Importado)", bundle.active_project.name);
    bundle.active_project.updated_at = now.clone();

    let mut scene_ids = std::collections::HashMap::<String, String>::new();
    for scene in &mut bundle.scenes {
        let new_scene_id = Uuid::new_v4().to_string();
        scene_ids.insert(scene.id.clone(), new_scene_id.clone());
        scene.id = new_scene_id.clone();
        scene.project_id = new_project_id.clone();
        conn.execute(
            "INSERT INTO scenes (id, project_id, name, width, height) VALUES (?1, ?2, ?3, ?4, ?5)",
            params![scene.id, scene.project_id, scene.name, scene.width, scene.height],
        )
        .map_err(|e| format!("Error importando escena: {e}"))?;
    }

    for layer in &mut bundle.layers {
        let new_layer_id = Uuid::new_v4().to_string();
        layer.id = new_layer_id.clone();
        if let Some(scene_id) = scene_ids.get(&layer.scene_id) {
            layer.scene_id = scene_id.clone();
        }
        conn.execute(
            "INSERT INTO layers (id, scene_id, type, name, x, y, width, height, rotation, opacity, z_index, visible, locked, properties_json, applied_effect_ids_json, animation_json)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)",
            params![
                layer.id,
                layer.scene_id,
                layer.layer_type,
                layer.name,
                layer.x,
                layer.y,
                layer.width,
                layer.height,
                layer.rotation,
                layer.opacity.clamp(0.0, 1.0),
                layer.z_index,
                layer.visible as i64,
                layer.locked as i64,
                if layer.properties_json.trim().is_empty() { "{}" } else { &layer.properties_json },
                if layer.applied_effect_ids_json.trim().is_empty() { "[]" } else { &layer.applied_effect_ids_json },
                if layer.animation_json.trim().is_empty() { "{}" } else { &layer.animation_json }
            ],
        )
        .map_err(|e| format!("Error importando capa: {e}"))?;
    }

    for effect in &bundle.css_effects {
        conn.execute(
            "INSERT INTO css_effects (id, name, category, css_code, is_builtin) VALUES (?1, ?2, ?3, ?4, ?5)
             ON CONFLICT(id) DO UPDATE SET name = excluded.name, category = excluded.category, css_code = excluded.css_code",
            params![effect.id, effect.name, effect.category, effect.css_code, effect.is_builtin as i64],
        )
        .map_err(|e| format!("Error importando efecto CSS: {e}"))?;
    }

    for alert in &mut bundle.alerts {
        alert.id = Uuid::new_v4().to_string();
        alert.project_id = new_project_id.clone();
        conn.execute(
            "INSERT INTO alerts (id, project_id, event_type, media_url, audio_url, volume, duration, message_template, styles_json)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![alert.id, alert.project_id, alert.event_type, alert.media_url, alert.audio_url, alert.volume, alert.duration, alert.message_template, alert.styles_json],
        )
        .map_err(|e| format!("Error importando alerta: {e}"))?;
    }

    Ok(bundle)
}

pub fn list_projects(conn: &Connection) -> Result<Vec<Project>, String> {
    let mut stmt = conn
        .prepare("SELECT id, name, thumbnail, updated_at FROM projects ORDER BY updated_at DESC")
        .map_err(|e| format!("Error preparando list_projects: {e}"))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Project {
                id: row.get(0)?,
                name: row.get(1)?,
                thumbnail: row.get(2)?,
                updated_at: row.get(3)?,
            })
        })
        .map_err(|e| format!("Error consultando projects: {e}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error leyendo projects: {e}"))
}

pub fn list_all_scenes(db_path: &Path) -> Result<Vec<Scene>, String> {
    let conn = open_conn(db_path)?;
    let mut stmt = conn
        .prepare("SELECT id, project_id, name, width, height FROM scenes")
        .map_err(|e| format!("Error preparando list_all_scenes: {e}"))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Scene {
                id: row.get(0)?,
                project_id: row.get(1)?,
                name: row.get(2)?,
                width: row.get(3)?,
                height: row.get(4)?,
            })
        })
        .map_err(|e| format!("Error consultando scenes: {e}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error leyendo scenes: {e}"))
}

pub fn list_all_layers(db_path: &Path) -> Result<Vec<Layer>, String> {
    let conn = open_conn(db_path)?;
    let mut stmt = conn
        .prepare(
            "SELECT id, scene_id, type, name, x, y, width, height, rotation, opacity, z_index, visible, locked, properties_json, applied_effect_ids_json, animation_json
             FROM layers ORDER BY z_index ASC",
        )
        .map_err(|e| format!("Error preparando list_all_layers: {e}"))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Layer {
                id: row.get(0)?,
                scene_id: row.get(1)?,
                layer_type: row.get(2)?,
                name: row.get(3)?,
                x: row.get(4)?,
                y: row.get(5)?,
                width: row.get(6)?,
                height: row.get(7)?,
                rotation: row.get(8)?,
                opacity: row.get(9)?,
                z_index: row.get(10)?,
                visible: row.get::<_, i64>(11)? != 0,
                locked: row.get::<_, i64>(12)? != 0,
                properties_json: row.get(13)?,
                applied_effect_ids_json: row.get(14)?,
                animation_json: row.get(15)?,
            })
        })
        .map_err(|e| format!("Error consultando layers: {e}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error leyendo layers: {e}"))
}

fn load_bundle_with_conn(conn: &Connection, project_id: &str) -> Result<ProjectBundle, String> {
    let projects = list_projects(conn)?;
    let active_project = projects
        .iter()
        .find(|p| p.id == project_id)
        .cloned()
        .or_else(|| projects.first().cloned())
        .ok_or_else(|| "No hay proyectos disponibles en la base de datos".to_string())?;

    let mut scene_stmt = conn
        .prepare("SELECT id, project_id, name, width, height FROM scenes WHERE project_id = ?1")
        .map_err(|e| format!("Error preparando scenes: {e}"))?;
    let scenes = scene_stmt
        .query_map(params![active_project.id], |row| {
            Ok(Scene {
                id: row.get(0)?,
                project_id: row.get(1)?,
                name: row.get(2)?,
                width: row.get(3)?,
                height: row.get(4)?,
            })
        })
        .map_err(|e| format!("Error consultando scenes: {e}"))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error leyendo scenes: {e}"))?;

    let mut layer_stmt = conn
        .prepare(
            "SELECT l.id, l.scene_id, l.type, l.name, l.x, l.y, l.width, l.height, l.rotation, l.opacity, l.z_index, l.visible, l.locked, l.properties_json, l.applied_effect_ids_json, l.animation_json
             FROM layers l
             INNER JOIN scenes s ON s.id = l.scene_id
             WHERE s.project_id = ?1
             ORDER BY l.z_index ASC",
        )
        .map_err(|e| format!("Error preparando layers: {e}"))?;
    let layers = layer_stmt
        .query_map(params![active_project.id], |row| {
            Ok(Layer {
                id: row.get(0)?,
                scene_id: row.get(1)?,
                layer_type: row.get(2)?,
                name: row.get(3)?,
                x: row.get(4)?,
                y: row.get(5)?,
                width: row.get(6)?,
                height: row.get(7)?,
                rotation: row.get(8)?,
                opacity: row.get(9)?,
                z_index: row.get(10)?,
                visible: row.get::<_, i64>(11)? != 0,
                locked: row.get::<_, i64>(12)? != 0,
                properties_json: row.get(13)?,
                applied_effect_ids_json: row.get(14)?,
                animation_json: row.get(15)?,
            })
        })
        .map_err(|e| format!("Error consultando layers: {e}"))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error leyendo layers: {e}"))?;

    let mut effect_stmt = conn
        .prepare("SELECT id, name, category, css_code, is_builtin FROM css_effects")
        .map_err(|e| format!("Error preparando css_effects: {e}"))?;
    let css_effects = effect_stmt
        .query_map([], |row| {
            Ok(CssEffect {
                id: row.get(0)?,
                name: row.get(1)?,
                category: row.get(2)?,
                css_code: row.get(3)?,
                is_builtin: row.get::<_, i64>(4)? != 0,
            })
        })
        .map_err(|e| format!("Error consultando css_effects: {e}"))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error leyendo css_effects: {e}"))?;

    let mut alert_stmt = conn
        .prepare(
            "SELECT id, project_id, event_type, media_url, audio_url, volume, duration, message_template, styles_json
             FROM alerts WHERE project_id = ?1",
        )
        .map_err(|e| format!("Error preparando alerts: {e}"))?;
    let alerts = alert_stmt
        .query_map(params![active_project.id], |row| {
            Ok(AlertConfig {
                id: row.get(0)?,
                project_id: row.get(1)?,
                event_type: row.get(2)?,
                media_url: row.get(3)?,
                audio_url: row.get(4)?,
                volume: row.get(5)?,
                duration: row.get(6)?,
                message_template: row.get(7)?,
                styles_json: row.get(8)?,
            })
        })
        .map_err(|e| format!("Error consultando alerts: {e}"))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error leyendo alerts: {e}"))?;

    Ok(ProjectBundle {
        projects,
        active_project,
        scenes,
        layers,
        css_effects,
        alerts,
    })
}

pub fn load_initial_bundle(db_path: &Path) -> Result<ProjectBundle, String> {
    let conn = open_conn(db_path)?;
    let first_id: String = conn
        .query_row(
            "SELECT id FROM projects ORDER BY updated_at DESC LIMIT 1",
            [],
            |row| row.get(0),
        )
        .map_err(|e| format!("Error obteniendo proyecto inicial: {e}"))?;
    load_bundle_with_conn(&conn, &first_id)
}

pub fn load_project_bundle(db_path: &Path, project_id: &str) -> Result<ProjectBundle, String> {
    let conn = open_conn(db_path)?;
    load_bundle_with_conn(&conn, project_id)
}

pub fn create_project_in_db(db_path: &Path, name: &str) -> Result<ProjectBundle, String> {
    let mut conn = open_conn(db_path)?;
    let tx = conn
        .transaction()
        .map_err(|e| format!("Error iniciando transacción create_project: {e}"))?;

    let project_id = Uuid::new_v4().to_string();
    let scene_id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    let clean_name = if name.trim().is_empty() {
        "Nuevo Proyecto"
    } else {
        name.trim()
    };

    tx.execute(
        "INSERT INTO projects (id, name, thumbnail, updated_at) VALUES (?1, ?2, ?3, ?4)",
        params![project_id, clean_name, "", now],
    )
    .map_err(|e| format!("Error insertando proyecto: {e}"))?;

    tx.execute(
        "INSERT INTO scenes (id, project_id, name, width, height) VALUES (?1, ?2, ?3, ?4, ?5)",
        params![scene_id, project_id, "Escena Principal", 1920, 1080],
    )
    .map_err(|e| format!("Error insertando escena inicial: {e}"))?;

    tx.commit()
        .map_err(|e| format!("Error confirmando transacción create_project: {e}"))?;

    load_bundle_with_conn(&conn, &project_id)
}

pub fn save_project_snapshot_in_db(
    db_path: &Path,
    payload: &SaveProjectPayload,
) -> Result<String, String> {
    let mut conn = open_conn(db_path)?;
    let tx = conn
        .transaction()
        .map_err(|e| format!("Error iniciando transacción save_project: {e}"))?;

    let now = Utc::now().to_rfc3339();
    tx.execute(
        "UPDATE projects SET name = ?1, updated_at = ?2 WHERE id = ?3",
        params![payload.project_name, now, payload.project_id],
    )
    .map_err(|e| format!("Error actualizando proyecto: {e}"))?;

    // Replace project scenes and layers cleanly via cascade delete on scenes
    tx.execute(
        "DELETE FROM scenes WHERE project_id = ?1",
        params![payload.project_id],
    )
    .map_err(|e| format!("Error limpiando escenas anteriores: {e}"))?;

    for scene in &payload.scenes {
        tx.execute(
            "INSERT INTO scenes (id, project_id, name, width, height) VALUES (?1, ?2, ?3, ?4, ?5)",
            params![
                scene.id,
                payload.project_id,
                scene.name,
                scene.width.max(64),
                scene.height.max(64)
            ],
        )
        .map_err(|e| format!("Error guardando escena {}: {e}", scene.id))?;
    }

    for layer in &payload.layers {
        let props = if layer.properties_json.trim().is_empty() {
            "{}"
        } else {
            &layer.properties_json
        };
        let effects = if layer.applied_effect_ids_json.trim().is_empty() {
            "[]"
        } else {
            &layer.applied_effect_ids_json
        };
        let anim = if layer.animation_json.trim().is_empty() {
            "{}"
        } else {
            &layer.animation_json
        };

        tx.execute(
            "INSERT INTO layers (id, scene_id, type, name, x, y, width, height, rotation, opacity, z_index, visible, locked, properties_json, applied_effect_ids_json, animation_json)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)",
            params![
                layer.id,
                layer.scene_id,
                layer.layer_type,
                layer.name,
                layer.x,
                layer.y,
                layer.width,
                layer.height,
                layer.rotation,
                layer.opacity.clamp(0.0, 1.0),
                layer.z_index,
                if layer.visible { 1 } else { 0 },
                if layer.locked { 1 } else { 0 },
                props,
                effects,
                anim
            ],
        )
        .map_err(|e| format!("Error guardando capa {}: {e}", layer.id))?;
    }

    tx.commit()
        .map_err(|e| format!("Error confirmando guardado SQLite: {e}"))?;

    Ok(now)
}

pub fn get_scene_by_id(db_path: &Path, scene_id: &str) -> Result<Option<Scene>, String> {
    let conn = open_conn(db_path)?;
    let mut stmt = conn
        .prepare("SELECT id, project_id, name, width, height FROM scenes WHERE id = ?1")
        .map_err(|e| format!("Error preparando get_scene_by_id: {e}"))?;
    let mut rows = stmt
        .query_map(params![scene_id], |row| {
            Ok(Scene {
                id: row.get(0)?,
                project_id: row.get(1)?,
                name: row.get(2)?,
                width: row.get(3)?,
                height: row.get(4)?,
            })
        })
        .map_err(|e| format!("Error consultando escena: {e}"))?;

    match rows.next() {
        Some(Ok(scene)) => Ok(Some(scene)),
        Some(Err(e)) => Err(format!("Error leyendo escena: {e}")),
        None => Ok(None),
    }
}

pub fn get_layers_for_scene(db_path: &Path, scene_id: &str) -> Result<Vec<Layer>, String> {
    let conn = open_conn(db_path)?;
    let mut stmt = conn
        .prepare(
            "SELECT id, scene_id, type, name, x, y, width, height, rotation, opacity, z_index, visible, locked, properties_json, applied_effect_ids_json, animation_json
             FROM layers WHERE scene_id = ?1 ORDER BY z_index ASC",
        )
        .map_err(|e| format!("Error preparando get_layers_for_scene: {e}"))?;
    let rows = stmt
        .query_map(params![scene_id], |row| {
            Ok(Layer {
                id: row.get(0)?,
                scene_id: row.get(1)?,
                layer_type: row.get(2)?,
                name: row.get(3)?,
                x: row.get(4)?,
                y: row.get(5)?,
                width: row.get(6)?,
                height: row.get(7)?,
                rotation: row.get(8)?,
                opacity: row.get(9)?,
                z_index: row.get(10)?,
                visible: row.get::<_, i64>(11)? != 0,
                locked: row.get::<_, i64>(12)? != 0,
                properties_json: row.get(13)?,
                applied_effect_ids_json: row.get(14)?,
                animation_json: row.get(15)?,
            })
        })
        .map_err(|e| format!("Error consultando layers de escena: {e}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error leyendo layers de escena: {e}"))
}

pub fn upsert_scene_and_layers(
    db_path: &Path,
    scene: &Scene,
    layers: &[Layer],
) -> Result<(), String> {
    let mut conn = open_conn(db_path)?;
    let tx = conn
        .transaction()
        .map_err(|e| format!("Error iniciando transacción upsert_scene: {e}"))?;

    let now = Utc::now().to_rfc3339();
    tx.execute(
        "UPDATE projects SET updated_at = ?1 WHERE id = ?2",
        params![now, scene.project_id],
    )
    .map_err(|e| format!("Error actualizando timestamp proyecto: {e}"))?;

    tx.execute(
        "INSERT INTO scenes (id, project_id, name, width, height)
         VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            width = excluded.width,
            height = excluded.height",
        params![
            scene.id,
            scene.project_id,
            scene.name,
            scene.width.max(64),
            scene.height.max(64)
        ],
    )
    .map_err(|e| format!("Error haciendo upsert de escena: {e}"))?;

    tx.execute("DELETE FROM layers WHERE scene_id = ?1", params![scene.id])
        .map_err(|e| format!("Error limpiando layers de escena: {e}"))?;

    for layer in layers {
        let props = if layer.properties_json.trim().is_empty() {
            "{}"
        } else {
            &layer.properties_json
        };
        let effects = if layer.applied_effect_ids_json.trim().is_empty() {
            "[]"
        } else {
            &layer.applied_effect_ids_json
        };
        let anim = if layer.animation_json.trim().is_empty() {
            "{}"
        } else {
            &layer.animation_json
        };

        tx.execute(
            "INSERT INTO layers (id, scene_id, type, name, x, y, width, height, rotation, opacity, z_index, visible, locked, properties_json, applied_effect_ids_json, animation_json)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)",
            params![
                layer.id,
                scene.id,
                layer.layer_type,
                layer.name,
                layer.x,
                layer.y,
                layer.width,
                layer.height,
                layer.rotation,
                layer.opacity.clamp(0.0, 1.0),
                layer.z_index,
                if layer.visible { 1 } else { 0 },
                if layer.locked { 1 } else { 0 },
                props,
                effects,
                anim
            ],
        )
        .map_err(|e| format!("Error guardando layer {}: {e}", layer.id))?;
    }

    tx.commit()
        .map_err(|e| format!("Error confirmando upsert_scene: {e}"))?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn test_init_db_creates_tables_and_default_project() {
        let temp_dir = std::env::temp_dir().join(format!("ovl_test_{}", Uuid::new_v4()));
        fs::create_dir_all(&temp_dir).unwrap();
        let db_path = temp_dir.join("test.db");

        init_db(&db_path).expect("init_db debería crear esquema y proyecto por defecto");
        let bundle = load_initial_bundle(&db_path).expect("load_initial_bundle debería cargar datos");

        assert_eq!(bundle.projects.len(), 1);
        assert_eq!(bundle.active_project.name, "Proyecto Principal");
        assert_eq!(bundle.scenes.len(), 1);
        assert_eq!(bundle.scenes[0].name, "Escena Principal");
        assert_eq!(bundle.scenes[0].width, 1920);
        assert_eq!(bundle.scenes[0].height, 1080);
        assert_eq!(bundle.css_effects.len(), 8);

        let conn = open_conn(&db_path).unwrap();
        let tables_count: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('projects','scenes','layers','css_effects','alerts')",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(tables_count, 5);

        // Verify upsert_scene_and_layers persists layer data accurately
        let layer = Layer {
            id: Uuid::new_v4().to_string(),
            scene_id: bundle.scenes[0].id.clone(),
            layer_type: "text".into(),
            name: "Título".into(),
            x: 100.0,
            y: 200.0,
            width: 400.0,
            height: 80.0,
            rotation: 15.0,
            opacity: 0.9,
            z_index: 1,
            visible: true,
            locked: false,
            properties_json: r#"{"text":"Hola OBS"}"#.into(),
            applied_effect_ids_json: "[]".into(),
            animation_json: "{}".into(),
        };
        upsert_scene_and_layers(&db_path, &bundle.scenes[0], &[layer.clone()]).unwrap();
        let loaded_layers = get_layers_for_scene(&db_path, &bundle.scenes[0].id).unwrap();
        assert_eq!(loaded_layers.len(), 1);
        assert_eq!(loaded_layers[0].name, "Título");
        assert_eq!(loaded_layers[0].rotation, 15.0);

        let _ = fs::remove_dir_all(&temp_dir);
    }
}

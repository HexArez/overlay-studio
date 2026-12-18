mod commands;
mod db;
mod models;
mod server;

use models::RuntimeState;
use std::fs;
use std::sync::Arc;
use tauri::Manager;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::WindowEvent;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .expect("No se pudo resolver app_data_dir");
            fs::create_dir_all(&app_data_dir)
                .expect("No se pudo crear el directorio app_data_dir");

            let assets_dir = app_data_dir.join("assets");
            fs::create_dir_all(&assets_dir)
                .expect("No se pudo crear el directorio assets");

            let db_path = app_data_dir.join("overlay_studio.db");
            db::init_db(&db_path).expect("No se pudo inicializar SQLite");

            let shared_state = Arc::new(RuntimeState::new(db_path.clone(), assets_dir));

            // Preload all scenes, layers, and CSS effects into memory before Axum starts accepting requests
            if let Ok(all_scenes) = db::list_all_scenes(&db_path) {
                let all_layers = db::list_all_layers(&db_path).unwrap_or_default();
                let mut scene_map = shared_state.scenes.blocking_write();
                let mut layer_map = shared_state.layers_by_scene.blocking_write();
                for scene in all_scenes {
                    let s_layers = all_layers
                        .iter()
                        .filter(|l| l.scene_id == scene.id)
                        .cloned()
                        .collect();
                    layer_map.insert(scene.id.clone(), s_layers);
                    scene_map.insert(scene.id.clone(), scene);
                }
            }
            if let Ok(all_effects) = db::list_all_css_effects(&db_path) {
                let mut effects_guard = shared_state.css_effects.blocking_write();
                *effects_guard = all_effects;
            }
            if let Ok(initial_bundle) = db::load_initial_bundle(&db_path) {
                let mut project_guard = shared_state.active_project_id.blocking_write();
                *project_guard = initial_bundle.active_project.id;
            }

            {
                let mut handle_guard = shared_state.app_handle.blocking_write();
                *handle_guard = Some(app.handle().clone());
            }

            server::spawn_server(shared_state.clone());
            app.manage(shared_state);

            let open_item = MenuItem::with_id(app, "open", "Abrir Estudio", true, None::<&str>)
                .map_err(|e| e.to_string())?;
            let status_item = MenuItem::with_id(app, "status", "Servidor :3456 Activo", false, None::<&str>)
                .map_err(|e| e.to_string())?;
            let quit_item = MenuItem::with_id(app, "quit", "Salir completamente", true, None::<&str>)
                .map_err(|e| e.to_string())?;
            let tray_menu = Menu::with_items(app, &[&open_item, &status_item, &quit_item])
                .map_err(|e| e.to_string())?;
            let tray_icon = app.default_window_icon()
                .ok_or_else(|| "No se pudo cargar el icono predeterminado de la ventana".to_string())?
                .clone();
            let tray = TrayIconBuilder::with_id("overlay-studio-tray")
                .icon(tray_icon)
                .tooltip("Overlay Studio")
                .menu(&tray_menu)
                .show_menu_on_left_click(true)
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        if let Some(window) = tray.app_handle().get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                })
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .build(app)
                .map_err(|e| e.to_string())?;
            let _ = tray;

            if let Some(window) = app.get_webview_window("main") {
                let close_window = window.clone();
                close_window.clone().on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        let _ = close_window.hide();
                    }
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_server_status,
            commands::load_initial_data,
            commands::load_project,
            commands::create_project,
            commands::save_project_snapshot,
            commands::sync_scene_state,
            commands::import_local_asset,
            commands::import_asset_bytes,
            commands::list_local_assets,
            commands::save_css_effect,
            commands::delete_css_effect,
            commands::save_alert,
            commands::delete_alert,
            commands::trigger_alert,
            commands::play_sound,
            commands::set_live_timer,
            commands::hide_countdown,
            commands::export_ovl,
            commands::import_ovl,
        ])
        .run(tauri::generate_context!())
        .expect("Error ejecutando la aplicación Tauri");
}

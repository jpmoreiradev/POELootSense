mod commands;
mod error;
mod ggg;
mod keyring_store;
mod priceclient;
mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState::default())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::validate_session,
            commands::restore_session,
            commands::get_current_profile,
            commands::disconnect,
            commands::list_leagues,
            commands::set_league,
            commands::fetch_item_price,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

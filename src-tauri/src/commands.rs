use crate::error::AppResult;
use crate::ggg::{GggClient, League, Profile};
use crate::keyring_store;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn validate_session(
    poesessid: String,
    state: State<'_, AppState>,
) -> AppResult<Profile> {
    let client = GggClient::new(poesessid.clone())?;
    let profile = client.fetch_profile().await?;
    keyring_store::save_poesessid(&poesessid)?;
    state.set_session(poesessid, profile.clone()).await;
    Ok(profile)
}

#[tauri::command]
pub async fn restore_session(state: State<'_, AppState>) -> AppResult<Option<Profile>> {
    let Some(poesessid) = keyring_store::load_poesessid()? else {
        return Ok(None);
    };
    let client = GggClient::new(poesessid.clone())?;
    match client.fetch_profile().await {
        Ok(profile) => {
            state.set_session(poesessid, profile.clone()).await;
            Ok(Some(profile))
        }
        Err(_) => {
            keyring_store::delete_poesessid()?;
            Ok(None)
        }
    }
}

#[tauri::command]
pub async fn get_current_profile(state: State<'_, AppState>) -> AppResult<Option<Profile>> {
    Ok(state.profile().await)
}

#[tauri::command]
pub async fn disconnect(state: State<'_, AppState>) -> AppResult<()> {
    keyring_store::delete_poesessid()?;
    state.clear().await;
    Ok(())
}

#[tauri::command]
pub async fn list_leagues(state: State<'_, AppState>) -> AppResult<Vec<League>> {
    let poesessid = state
        .poesessid()
        .await
        .ok_or(crate::error::AppError::NotConnected)?;
    let client = GggClient::new(poesessid)?;
    client.fetch_leagues().await
}

#[tauri::command]
pub async fn set_league(league: String, state: State<'_, AppState>) -> AppResult<()> {
    state.set_league(league).await;
    Ok(())
}

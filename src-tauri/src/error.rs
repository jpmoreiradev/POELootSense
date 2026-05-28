use serde::Serialize;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum AppError {
    #[error("HTTP request failed: {0}")]
    Http(#[from] reqwest::Error),

    #[error("GGG API returned status {status}: {body}")]
    GggApi { status: u16, body: String },

    #[error("Invalid POESESSID — re-login at pathofexile.com and copy the cookie value")]
    Unauthorized,

    #[error("Not connected — set POESESSID first")]
    NotConnected,

    #[error("Price lookup failed: {0}")]
    PriceLookup(String),

    #[error("Keyring error: {0}")]
    Keyring(#[from] keyring::Error),

    #[error("{0}")]
    Other(String),
}

pub type AppResult<T> = Result<T, AppError>;

impl Serialize for AppError {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.to_string())
    }
}

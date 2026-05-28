use crate::ggg::Profile;
use tokio::sync::RwLock;
use tokio::time::Instant;

#[derive(Default)]
pub struct AppState {
    inner: RwLock<Inner>,
}

#[derive(Default)]
struct Inner {
    poesessid: Option<String>,
    profile: Option<Profile>,
    selected_league: Option<String>,
    rate_limit_remaining: u8,
    rate_limit_reset_at: Option<Instant>,
}

impl AppState {
    pub async fn set_session(&self, poesessid: String, profile: Profile) {
        let mut inner = self.inner.write().await;
        inner.poesessid = Some(poesessid);
        inner.profile = Some(profile);
    }

    pub async fn profile(&self) -> Option<Profile> {
        self.inner.read().await.profile.clone()
    }

    #[allow(dead_code)]
    pub async fn poesessid(&self) -> Option<String> {
        self.inner.read().await.poesessid.clone()
    }

    pub async fn clear(&self) {
        let mut inner = self.inner.write().await;
        inner.poesessid = None;
        inner.profile = None;
    }

    pub async fn rate_limit_state(&self) -> (u8, Option<Instant>) {
        let inner = self.inner.read().await;
        (inner.rate_limit_remaining, inner.rate_limit_reset_at)
    }

    pub async fn update_rate_limit(&self, remaining: u8, reset_at: Option<Instant>) {
        let mut inner = self.inner.write().await;
        inner.rate_limit_remaining = remaining;
        inner.rate_limit_reset_at = reset_at;
    }

    pub async fn set_league(&self, league: String) {
        let mut inner = self.inner.write().await;
        inner.selected_league = Some(league);
    }

    #[allow(dead_code)]
    pub async fn selected_league(&self) -> Option<String> {
        self.inner.read().await.selected_league.clone()
    }
}

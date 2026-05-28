use crate::ggg::Profile;
use std::collections::HashMap;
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
    price_cache: HashMap<String, (f64, Instant)>,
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

    pub async fn get_cached_price(&self, item_name: &str) -> Option<f64> {
        let inner = self.inner.read().await;
        inner
            .price_cache
            .get(item_name)
            .map(|(price, _)| *price)
    }

    pub async fn cache_price(&self, name: String, price: f64) {
        let mut inner = self.inner.write().await;
        inner
            .price_cache
            .insert(name, (price, Instant::now()));
    }

    pub async fn is_price_expired(&self, item_name: &str, ttl_secs: u64) -> bool {
        let inner = self.inner.read().await;
        match inner.price_cache.get(item_name) {
            Some((_, cached_at)) => {
                let elapsed = Instant::now() - *cached_at;
                elapsed > std::time::Duration::from_secs(ttl_secs)
            }
            None => true,
        }
    }
}

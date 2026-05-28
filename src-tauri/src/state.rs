use crate::ggg::Profile;
use tokio::sync::RwLock;

#[derive(Default)]
pub struct AppState {
    inner: RwLock<Inner>,
}

#[derive(Default)]
struct Inner {
    poesessid: Option<String>,
    profile: Option<Profile>,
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
}

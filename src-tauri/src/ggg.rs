use crate::error::{AppError, AppResult};
use reqwest::header::{HeaderMap, HeaderValue, COOKIE, USER_AGENT};
use reqwest::Client;
use serde::{Deserialize, Serialize};

const BASE_URL: &str = "https://www.pathofexile.com";
const UA: &str = concat!(
    "POELootSense/",
    env!("CARGO_PKG_VERSION"),
    " (contact: github.com/jpedro/POELootSense)",
);

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Profile {
    pub name: String,
    #[serde(default)]
    pub uuid: Option<String>,
    #[serde(default)]
    pub realm: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct League {
    pub id: String,
    #[serde(default)]
    pub realm: Option<String>,
    #[serde(default)]
    pub description: Option<String>,
    #[serde(default, rename = "startAt")]
    pub start_at: Option<String>,
    #[serde(default, rename = "endAt")]
    pub end_at: Option<String>,
}


pub struct GggClient {
    http: Client,
    poesessid: String,
}

impl GggClient {
    pub fn new(poesessid: impl Into<String>) -> AppResult<Self> {
        let http = Client::builder()
            .user_agent(UA)
            .timeout(std::time::Duration::from_secs(20))
            .build()?;
        Ok(Self {
            http,
            poesessid: poesessid.into(),
        })
    }

    fn auth_headers(&self) -> AppResult<HeaderMap> {
        let mut headers = HeaderMap::new();
        let cookie = format!("POESESSID={}", self.poesessid);
        headers.insert(
            COOKIE,
            HeaderValue::from_str(&cookie).map_err(|e| AppError::Other(e.to_string()))?,
        );
        headers.insert(USER_AGENT, HeaderValue::from_static(UA));
        Ok(headers)
    }

    async fn get_json<T: for<'de> Deserialize<'de>>(&self, path: &str) -> AppResult<T> {
        let url = format!("{BASE_URL}{path}");
        let resp = self
            .http
            .get(&url)
            .headers(self.auth_headers()?)
            .send()
            .await?;

        let status = resp.status();
        if status == reqwest::StatusCode::UNAUTHORIZED || status == reqwest::StatusCode::FORBIDDEN {
            return Err(AppError::Unauthorized);
        }
        if !status.is_success() {
            let body = resp.text().await.unwrap_or_default();
            return Err(AppError::GggApi {
                status: status.as_u16(),
                body,
            });
        }

        resp.json::<T>().await.map_err(Into::into)
    }

    pub async fn fetch_profile(&self) -> AppResult<Profile> {
        self.get_json("/api/profile").await
    }

    pub async fn fetch_leagues(&self) -> AppResult<Vec<League>> {
        self.get_json("/api/leagues?realm=poe2&type=main").await
    }
}

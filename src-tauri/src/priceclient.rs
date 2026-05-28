use crate::error::{AppError, AppResult};
use reqwest::Client;
use serde::{Deserialize, Serialize};

const POE2SCOUT_BASE: &str = "https://poe2scout.com/api";

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct PriceData {
    pub name: String,
    pub price_in_divines: f64,
    pub currency: String,
}

#[derive(Debug, Deserialize)]
struct PriceSearchResponse {
    hits: Vec<PriceHit>,
}

#[derive(Debug, Deserialize)]
struct PriceHit {
    name: String,
    #[serde(default)]
    listing: Option<PriceListing>,
}

#[derive(Debug, Deserialize)]
struct PriceListing {
    #[serde(default)]
    price: Option<PriceAmount>,
}

#[derive(Debug, Deserialize)]
struct PriceAmount {
    #[serde(default)]
    amount: Option<f64>,
    #[serde(default)]
    currency: Option<String>,
}

pub struct PriceClient {
    http: Client,
}

impl PriceClient {
    pub fn new() -> AppResult<Self> {
        let http = Client::builder()
            .timeout(std::time::Duration::from_secs(10))
            .build()?;
        Ok(Self { http })
    }

    pub async fn fetch_price(&self, item_name: &str) -> AppResult<f64> {
        if item_name.is_empty() {
            return Err(AppError::PriceLookup("Item name cannot be empty".to_string()));
        }

        let url = format!("{POE2SCOUT_BASE}/search?q={}&realm=poe2", item_name);
        log::info!("Fetching price for item: {}", item_name);

        let resp = self.http.get(&url).send().await.map_err(|e| {
            log::error!("Price request failed: {}", e);
            AppError::Http(e)
        })?;

        let status = resp.status();
        if !status.is_success() {
            let body = resp.text().await.unwrap_or_default();
            log::error!("Price API returned status {}: {}", status.as_u16(), body);
            return Err(AppError::PriceLookup(format!(
                "API returned status {}",
                status.as_u16()
            )));
        }

        let search_resp: PriceSearchResponse = resp.json().await.map_err(|e| {
            log::error!("Failed to parse price response: {}", e);
            AppError::PriceLookup(format!("Invalid response format: {}", e))
        })?;

        if search_resp.hits.is_empty() {
            log::warn!("No price data found for item: {}", item_name);
            return Err(AppError::PriceLookup(format!(
                "Item '{}' not found in poe2scout database",
                item_name
            )));
        }

        let first_hit = &search_resp.hits[0];
        let price = first_hit
            .listing
            .as_ref()
            .and_then(|l| l.price.as_ref())
            .and_then(|p| p.amount)
            .ok_or_else(|| {
                log::warn!("Price data incomplete for item: {}", item_name);
                AppError::PriceLookup(format!(
                    "Price data incomplete for '{}'",
                    item_name
                ))
            })?;

        log::info!(
            "Fetched price for '{}': {} divines",
            item_name,
            price
        );
        Ok(price)
    }
}

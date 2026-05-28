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

        log::info!("Fetching price for item: {}", item_name);

        let price = match self.fetch_from_poe2scout(item_name).await {
            Ok(p) => p,
            Err(e) => {
                log::warn!("poe2scout failed ({}), trying poe.ninja...", e);
                self.fetch_from_poe_ninja(item_name).await?
            }
        };

        log::info!(
            "Fetched price for '{}': {} divines",
            item_name,
            price
        );
        Ok(price)
    }

    async fn fetch_from_poe2scout(&self, item_name: &str) -> AppResult<f64> {
        let url = format!("{POE2SCOUT_BASE}/search?q={}&realm=poe2", item_name);

        let resp = self.http.get(&url).send().await.map_err(|e| {
            AppError::PriceLookup(format!("Network error: {}", e))
        })?;

        let status = resp.status();
        if !status.is_success() {
            return Err(AppError::PriceLookup(format!(
                "poe2scout returned {}",
                status.as_u16()
            )));
        }

        let search_resp: PriceSearchResponse = resp.json().await.map_err(|e| {
            AppError::PriceLookup(format!("Parse error: {}", e))
        })?;

        if search_resp.hits.is_empty() {
            return Err(AppError::PriceLookup(format!(
                "Item '{}' not found",
                item_name
            )));
        }

        let first_hit = &search_resp.hits[0];
        first_hit
            .listing
            .as_ref()
            .and_then(|l| l.price.as_ref())
            .and_then(|p| p.amount)
            .ok_or_else(|| {
                AppError::PriceLookup("Price data incomplete".to_string())
            })
    }

    async fn fetch_from_poe_ninja(&self, item_name: &str) -> AppResult<f64> {
        let url = format!(
            "https://poe.ninja/api/data/ItemOverview?type=UniqueWeapon&league=POE2_SOFTCORE"
        );

        let resp = self.http.get(&url).send().await.map_err(|e| {
            AppError::PriceLookup(format!("Network error: {}", e))
        })?;

        let status = resp.status();
        if !status.is_success() {
            return Err(AppError::PriceLookup(format!(
                "poe.ninja returned {}",
                status.as_u16()
            )));
        }

        let body: serde_json::Value = resp.json().await.map_err(|e| {
            AppError::PriceLookup(format!("Parse error: {}", e))
        })?;

        if let Some(lines) = body.get("lines").and_then(|v| v.as_array()) {
            for line in lines {
                if let Some(name) = line.get("name").and_then(|v| v.as_str()) {
                    if name.to_lowercase().contains(&item_name.to_lowercase()) {
                        if let Some(price_obj) = line.get("chaosValue").and_then(|v| v.as_f64()) {
                            let divine_value = price_obj / 230.0;
                            return Ok(divine_value);
                        }
                    }
                }
            }
        }

        Err(AppError::PriceLookup(format!(
            "Item '{}' not found in poe.ninja",
            item_name
        )))
    }
}

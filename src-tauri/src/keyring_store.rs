use crate::error::AppResult;
use keyring::Entry;

const SERVICE: &str = "POELootSense";
const USER: &str = "default";

fn entry() -> AppResult<Entry> {
    Entry::new(SERVICE, USER).map_err(Into::into)
}

pub fn save_poesessid(value: &str) -> AppResult<()> {
    entry()?.set_password(value)?;
    Ok(())
}

pub fn load_poesessid() -> AppResult<Option<String>> {
    match entry()?.get_password() {
        Ok(v) => Ok(Some(v)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.into()),
    }
}

pub fn delete_poesessid() -> AppResult<()> {
    match entry()?.delete_credential() {
        Ok(()) => Ok(()),
        Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.into()),
    }
}

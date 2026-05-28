import { invoke } from '@tauri-apps/api/core'

export type Profile = {
  name: string
  uuid?: string | null
  realm?: string | null
}

export type League = {
  id: string
  realm?: string | null
  description?: string | null
  startAt?: string | null
  endAt?: string | null
}

export async function validateSession(poesessid: string): Promise<Profile> {
  return invoke<Profile>('validate_session', { poesessid })
}

export async function restoreSession(): Promise<Profile | null> {
  return invoke<Profile | null>('restore_session')
}

export async function getCurrentProfile(): Promise<Profile | null> {
  return invoke<Profile | null>('get_current_profile')
}

export async function disconnect(): Promise<void> {
  return invoke('disconnect')
}

export async function listLeagues(): Promise<League[]> {
  return invoke<League[]>('list_leagues')
}

export async function setLeague(league: string): Promise<void> {
  return invoke('set_league', { league })
}

export async function fetchItemPrice(itemName: string): Promise<number> {
  return invoke<number>('fetch_item_price', { itemName })
}

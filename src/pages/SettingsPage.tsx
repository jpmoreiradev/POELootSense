import { useEffect, useState } from 'react'
import { openUrl } from '@tauri-apps/plugin-opener'
import {
  disconnect,
  listLeagues,
  restoreSession,
  validateSession,
  type League,
  type Profile,
} from '../lib/ggg'

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; profile: Profile }
  | { kind: 'error'; message: string }

export default function SettingsPage() {
  const [poesessid, setPoesessid] = useState('')
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [leagues, setLeagues] = useState<League[]>([])
  const [selectedLeague, setSelectedLeague] = useState<string>('')
  const [leaguesLoading, setLeaguesLoading] = useState(false)

  useEffect(() => {
    let retries = 0
    const tryRestore = async () => {
      try {
        const p = await restoreSession()
        if (p) setStatus({ kind: 'ok', profile: p })
      } catch (e) {
        if (String(e).includes('undefined') && retries < 3) {
          retries++
          setTimeout(tryRestore, 500)
        }
      }
    }
    tryRestore()
  }, [])

  useEffect(() => {
    if (status.kind !== 'ok') return
    setLeaguesLoading(true)
    listLeagues()
      .then((ls) => {
        setLeagues(ls)
        if (ls.length > 0 && !selectedLeague) setSelectedLeague(ls[0].id)
      })
      .catch((e) => console.error('listLeagues', e))
      .finally(() => setLeaguesLoading(false))
  }, [status.kind])

  async function handleTest() {
    if (!poesessid.trim()) {
      setStatus({ kind: 'error', message: 'Paste your POESESSID first' })
      return
    }
    setStatus({ kind: 'loading' })
    try {
      const profile = await validateSession(poesessid.trim())
      setStatus({ kind: 'ok', profile })
      setPoesessid('')
    } catch (e) {
      setStatus({ kind: 'error', message: String(e) })
    }
  }

  async function handleDisconnect() {
    await disconnect()
    setPoesessid('')
    setLeagues([])
    setSelectedLeague('')
    setStatus({ kind: 'idle' })
  }

  function openPoeSite() {
    openUrl('https://www.pathofexile.com/my-account')
  }

  const connected = status.kind === 'ok'

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-semibold mb-2">Settings</h2>
        <p className="text-text-dim">Connect to the GGG API.</p>
      </div>

      <div className="bg-surface border border-border rounded-lg p-5 space-y-5">
        <div>
          <h3 className="text-sm font-semibold mb-3">How to get your POESESSID</h3>
          <ol className="text-sm text-text-dim space-y-2 list-decimal list-inside">
            <li>
              Click{' '}
              <button
                onClick={openPoeSite}
                className="text-accent hover:text-accent-hover underline"
              >
                open pathofexile.com
              </button>{' '}
              and log in if you haven't already
            </li>
            <li>
              Press <kbd className="px-1.5 py-0.5 bg-surface-2 border border-border rounded text-xs">F12</kbd> to open DevTools
            </li>
            <li>
              Go to <span className="text-text">Application</span> → <span className="text-text">Cookies</span> → <span className="text-text">https://www.pathofexile.com</span>
            </li>
            <li>
              Copy the <span className="text-text">Value</span> of the <code className="px-1 text-accent">POESESSID</code> row
            </li>
          </ol>
        </div>

        {!connected && (
          <>
            <div className="border-t border-border pt-5">
              <label className="block text-sm font-medium mb-2">POESESSID</label>
              <input
                type="password"
                value={poesessid}
                onChange={(e) => setPoesessid(e.target.value)}
                placeholder="paste here (e.g. 1a2b3c4d…)"
                className="w-full px-3 py-2 bg-surface-2 border border-border rounded-md text-sm font-mono focus:outline-none focus:border-accent"
                spellCheck={false}
                autoComplete="off"
              />
            </div>

            <button
              onClick={handleTest}
              disabled={status.kind === 'loading'}
              className="w-full px-4 py-3 bg-accent hover:bg-accent/90 text-white font-semibold rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {status.kind === 'loading' ? (
                <>
                  <span className="inline-block animate-spin mr-2">⟳</span>
                  Testing…
                </>
              ) : (
                'Test connection'
              )}
            </button>
          </>
        )}

        {connected && (
          <div className="border-t border-border pt-5 space-y-3">
            <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-md text-sm flex items-center justify-between">
              <span>
                <span className="text-green-400">✓</span> Connected as{' '}
                <span className="font-semibold text-accent">{status.profile.name}</span>
                {status.profile.realm && (
                  <span className="text-text-dim"> · realm: {status.profile.realm}</span>
                )}
              </span>
              <button
                onClick={handleDisconnect}
                className="px-3 py-1 bg-surface-2 border border-border rounded-md text-xs hover:bg-surface transition-colors"
              >
                Disconnect
              </button>
            </div>
            <p className="text-xs text-text-dim">
              POESESSID saved in your system keyring — no need to paste again.
            </p>
          </div>
        )}

        {status.kind === 'error' && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-md text-sm text-red-400">
            {status.message}
          </div>
        )}
      </div>

      {connected && (
        <div className="bg-surface border border-border rounded-lg p-5">
          <h3 className="text-sm font-semibold mb-4">Active league</h3>
          {leaguesLoading ? (
            <p className="text-sm text-text-dim">Loading POE2 leagues…</p>
          ) : leagues.length === 0 ? (
            <p className="text-sm text-text-dim">No leagues returned by the API.</p>
          ) : (
            <div className="relative">
              <select
                value={selectedLeague}
                onChange={(e) => setSelectedLeague(e.target.value)}
                className="w-full px-4 py-3 bg-surface-2 border border-border rounded appearance-none cursor-pointer hover:border-accent/50 focus:outline-none focus:border-accent transition text-sm"
              >
                {leagues.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.id}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-text-dim">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="text-xs text-text-dim">
        ℹ️ Official OAuth in progress (see <code>docs/ggg-oauth-application.md</code>).
        POESESSID is the interim method.
      </div>
    </div>
  )
}

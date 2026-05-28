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
    restoreSession()
      .then((p) => {
        if (p) setStatus({ kind: 'ok', profile: p })
      })
      .catch(() => {})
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
      setStatus({ kind: 'error', message: 'Cole o valor do POESESSID antes' })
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
        <p className="text-text-dim">Conexão com a API do GGG.</p>
      </div>

      <div className="bg-surface border border-border rounded-lg p-5 space-y-5">
        <div>
          <h3 className="text-sm font-semibold mb-3">Como pegar seu POESESSID</h3>
          <ol className="text-sm text-text-dim space-y-2 list-decimal list-inside">
            <li>
              Clique em{' '}
              <button
                onClick={openPoeSite}
                className="text-accent hover:text-accent-hover underline"
              >
                abrir pathofexile.com
              </button>{' '}
              e faça login se ainda não estiver
            </li>
            <li>
              Aperte <kbd className="px-1.5 py-0.5 bg-surface-2 border border-border rounded text-xs">F12</kbd> pra abrir DevTools
            </li>
            <li>
              Vá em <span className="text-text">Application</span> → <span className="text-text">Cookies</span> → <span className="text-text">https://www.pathofexile.com</span>
            </li>
            <li>
              Copie o <span className="text-text">Value</span> da linha <code className="px-1 text-accent">POESESSID</code>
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
                placeholder="cole aqui (ex: 1a2b3c4d…)"
                className="w-full px-3 py-2 bg-surface-2 border border-border rounded-md text-sm font-mono focus:outline-none focus:border-accent"
                spellCheck={false}
                autoComplete="off"
              />
            </div>

            <button
              onClick={handleTest}
              disabled={status.kind === 'loading'}
              className="px-4 py-2 bg-accent text-bg font-medium rounded-md hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {status.kind === 'loading' ? 'Testando…' : 'Testar conexão'}
            </button>
          </>
        )}

        {connected && (
          <div className="border-t border-border pt-5 space-y-3">
            <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-md text-sm flex items-center justify-between">
              <span>
                <span className="text-green-400">✓</span> Conectado como{' '}
                <span className="font-semibold text-accent">{status.profile.name}</span>
                {status.profile.realm && (
                  <span className="text-text-dim"> · realm: {status.profile.realm}</span>
                )}
              </span>
              <button
                onClick={handleDisconnect}
                className="px-3 py-1 bg-surface-2 border border-border rounded-md text-xs hover:bg-surface transition-colors"
              >
                Desconectar
              </button>
            </div>
            <p className="text-xs text-text-dim">
              POESESSID salvo no keyring do sistema — sem precisar colar de novo.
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
          <h3 className="text-sm font-semibold mb-3">Liga ativa</h3>
          {leaguesLoading ? (
            <p className="text-sm text-text-dim">Carregando ligas POE2…</p>
          ) : leagues.length === 0 ? (
            <p className="text-sm text-text-dim">Nenhuma liga retornada pela API.</p>
          ) : (
            <select
              value={selectedLeague}
              onChange={(e) => setSelectedLeague(e.target.value)}
              className="w-full px-3 py-2 bg-surface-2 border border-border rounded-md text-sm focus:outline-none focus:border-accent"
            >
              {leagues.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.id}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      <div className="text-xs text-text-dim">
        ℹ️ OAuth oficial em andamento (ver <code>docs/ggg-oauth-application.md</code>).
        POESESSID é o método interino.
      </div>
    </div>
  )
}

import { useState, useEffect } from 'react'
import { getCurrentProfile } from '../lib/ggg'
import type { Profile } from '../lib/ggg'

export default function StashPage() {
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    loadProfile()
  }, [])

  const loadProfile = async () => {
    try {
      const prof = await getCurrentProfile()
      setProfile(prof)
    } catch (e) {
      const err = String(e)
      if (err.includes('undefined')) {
        setTimeout(loadProfile, 500)
        return
      }
    }
  }

  if (!profile) {
    return (
      <div className="max-w-3xl">
        <h2 className="text-2xl font-semibold mb-4">Stash</h2>
        <p className="text-text-dim">Connect first in Settings to access your stash.</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl">
      <h2 className="text-2xl font-semibold mb-4">Stash — {profile.name}</h2>

      <div className="mb-6 p-4 bg-blue-900/30 border border-blue-600 text-blue-200 rounded">
        <p className="font-semibold mb-2">Coming in Phase 2 (with OAuth)</p>
        <p className="text-sm">
          Stash tab access is temporarily unavailable with POESESSID. This feature will be enabled once Grinding Gear Games approves our OAuth application.
        </p>
      </div>
    </div>
  )
}

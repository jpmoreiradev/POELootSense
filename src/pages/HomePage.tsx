import { useState } from 'react'
import { fetchItemPrice } from '../lib/ggg'

export default function HomePage() {
  const [itemName, setItemName] = useState('')
  const [price, setPrice] = useState<number | null>(null)
  const [priceState, setPriceState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [priceError, setPriceError] = useState('')

  const lookupPrice = async () => {
    setPriceState('loading')
    setPriceError('')
    try {
      const p = await fetchItemPrice(itemName)
      setPrice(p)
      setPriceState('idle')
    } catch (e) {
      setPriceError(`Failed: ${e instanceof Error ? e.message : String(e)}`)
      setPriceState('error')
    }
  }

  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-semibold mb-2">Welcome</h2>
      <p className="text-text-dim mb-6">
        Loot tracker for Path of Exile 2 — version 0.5.
      </p>

      <div className="space-y-4">
        <div className="bg-surface border border-border rounded-lg p-6">
          <h3 className="text-sm font-semibold mb-3">Quick start</h3>
          <ol className="text-sm text-text-dim space-y-2 list-decimal list-inside">
            <li>Go to <span className="text-accent">Settings</span> and connect your GGG account with POESESSID</li>
            <li>Go to <span className="text-accent">Stash</span> to see your stash tabs</li>
            <li>Coming soon: snapshot your tabs and track new drops</li>
          </ol>
        </div>

        <div className="bg-surface border border-border rounded-lg p-6">
          <h3 className="text-sm font-semibold mb-3">Price Lookup (Testing)</h3>
          <p className="text-xs text-text-dim mb-3">
            Try looking up item prices from poe2scout.com. Examples: "Divine Orb", "Chaos Orb", or unique item names.
          </p>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Item name..."
              disabled={priceState === 'loading'}
              className="flex-1 px-3 py-2 bg-surface-2 text-text border border-border rounded text-sm placeholder-text-dim focus:outline-none focus:border-accent transition"
              onKeyDown={(e) => e.key === 'Enter' && lookupPrice()}
            />
            <button
              onClick={lookupPrice}
              disabled={priceState === 'loading' || !itemName.trim()}
              className="px-4 py-2 bg-accent hover:bg-accent/90 text-white font-semibold text-sm rounded transition disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {priceState === 'loading' ? (
                <>
                  <span className="inline-block animate-spin mr-1">⟳</span>
                  Loading...
                </>
              ) : (
                'Look up'
              )}
            </button>
          </div>

          {priceError && (
            <div className="mb-3 p-2 bg-red-900/30 border border-red-600 text-red-200 rounded text-xs">
              {priceError}
            </div>
          )}

          {price !== null && priceState !== 'error' && (
            <div className="p-2 bg-green-900/30 border border-green-600 text-green-200 rounded text-xs">
              <span className="font-semibold">{itemName}</span>: {price.toFixed(2)} divine orbs
            </div>
          )}
        </div>

        <div className="bg-surface border border-accent/20 rounded-lg p-6">
          <h3 className="text-sm font-semibold mb-2">About</h3>
          <p className="text-xs text-text-dim">
            POELootSense tracks your Path of Exile 2 loot drops, calculates divines per hour by map,
            and helps you optimize your farming. Your data stays on your machine — nothing is uploaded.
          </p>
        </div>
      </div>
    </div>
  )
}

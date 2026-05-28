export default function HomePage() {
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

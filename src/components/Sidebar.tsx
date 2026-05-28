export type Page = 'home' | 'stash' | 'settings'

type NavItem = { id: Page; label: string; icon: string }

const items: NavItem[] = [
  { id: 'home', label: 'Início', icon: '🏠' },
  { id: 'stash', label: 'Stash', icon: '📦' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
]

type Props = {
  current: Page
  onChange: (p: Page) => void
}

export default function Sidebar({ current, onChange }: Props) {
  return (
    <aside className="w-56 bg-surface border-r border-border flex flex-col">
      <div className="px-5 py-6 border-b border-border">
        <h1 className="text-lg font-semibold text-accent">POELootSense</h1>
        <p className="text-xs text-text-dim mt-1">PoE2 Loot Tracker</p>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onChange(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
              current === item.id
                ? 'bg-surface-2 text-accent'
                : 'text-text-dim hover:bg-surface-2 hover:text-text'
            }`}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="p-3 text-xs text-text-dim border-t border-border">
        v0.1.0 · disconnected
      </div>
    </aside>
  )
}

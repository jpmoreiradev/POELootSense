import { useState } from 'react'
import Sidebar, { type Page } from './components/Sidebar'
import HomePage from './pages/HomePage'
import StashPage from './pages/StashPage'
import SettingsPage from './pages/SettingsPage'

function App() {
  const [page, setPage] = useState<Page>('home')

  return (
    <div className="flex h-screen bg-bg text-text">
      <Sidebar current={page} onChange={setPage} />
      <main className="flex-1 overflow-auto p-8">
        {page === 'home' && <HomePage />}
        {page === 'stash' && <StashPage />}
        {page === 'settings' && <SettingsPage />}
      </main>
    </div>
  )
}

export default App

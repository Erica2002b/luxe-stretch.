import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import { useEffect } from 'react'
import { Home } from './pages/Home'
import { Setup } from './pages/Setup'
import { MyRoutine } from './pages/MyRoutine'
import { Play } from './pages/Play'
import { History } from './pages/History'
import { Backup } from './pages/Backup'
import { SettingsPage } from './pages/Settings'
import { Planner } from './pages/Planner'
import { ProgressPage } from './pages/Progress'
import { Library } from './pages/Library'
import { Archive } from './pages/Archive'
import { migrateIfNeeded } from './lib/storage'

function HomeWithToast() {
  const [params, setParams] = useSearchParams()
  const showRest = params.get('rest') === '1'

  useEffect(() => {
    if (!showRest) return
    const t = window.setTimeout(() => {
      const next = new URLSearchParams(params)
      next.delete('rest')
      setParams(next, { replace: true })
    }, 3500)
    return () => window.clearTimeout(t)
  }, [showRest, params, setParams])

  return (
    <>
      {showRest ? (
        <div
          className="banner banner-resume"
          style={{
            position: 'fixed',
            left: '50%',
            top: '0.75rem',
            transform: 'translateX(-50%)',
            zIndex: 20,
            width: 'min(92vw, 28rem)',
          }}
        >
          Rest day saved. No stretching logged for today.
        </div>
      ) : null}
      <Home />
    </>
  )
}

export default function App() {
  useEffect(() => {
    migrateIfNeeded()
  }, [])

  return (
    <Routes>
      <Route path="/" element={<HomeWithToast />} />
      <Route path="/setup" element={<Setup />} />
      <Route path="/my-routine" element={<MyRoutine />} />
      <Route path="/play" element={<Play />} />
      <Route path="/history" element={<History />} />
      <Route path="/backup" element={<Backup />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/planner" element={<Planner />} />
      <Route path="/progress" element={<ProgressPage />} />
      <Route path="/library" element={<Library />} />
      <Route path="/archive" element={<Archive />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

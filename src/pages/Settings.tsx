import { Link } from 'react-router-dom'
import { useState, type CSSProperties } from 'react'
import { defaultSettings, loadSettings, saveSettings, type Settings } from '../lib/storage'
import { principlesDisclaimer } from '../data/principles'

export function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings())

  function update(patch: Partial<Settings>) {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveSettings(next)
  }

  return (
    <main className="app-shell">
      <Link to="/" className="muted">
        Luxe Stretch
      </Link>
      <h1 className="font-display" style={{ margin: 0, fontSize: '2.4rem', lineHeight: 1 }}>
        Settings
      </h1>

      <label className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <span>
          <strong>Left side first</strong>
          <span className="muted" style={{ display: 'block', fontSize: '0.92rem' }}>
            Progress left and right independently either way.
          </span>
        </span>
        <input
          type="checkbox"
          checked={settings.leftFirst}
          onChange={(e) => update({ leftFirst: e.target.checked })}
          style={{ width: '1.25rem', height: '1.25rem' }}
        />
      </label>

      <label className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <span>
          <strong>Get-set countdown</strong>
          <span className="muted" style={{ display: 'block', fontSize: '0.92rem' }}>
            Preparation count before each timed hold.
          </span>
        </span>
        <select
          value={settings.getSet}
          onChange={(e) => update({ getSet: Number(e.target.value) as Settings['getSet'] })}
          style={selectStyle}
        >
          <option value={0}>Off</option>
          <option value={3}>3 s</option>
          <option value={5}>5 s</option>
          <option value={10}>10 s</option>
        </select>
      </label>

      <label className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <span>
          <strong>Transition pause</strong>
          <span className="muted" style={{ display: 'block', fontSize: '0.92rem' }}>
            Used in duration estimates between movements.
          </span>
        </span>
        <select
          value={settings.transitionSec}
          onChange={(e) => update({ transitionSec: Number(e.target.value) as Settings['transitionSec'] })}
          style={selectStyle}
        >
          <option value={3}>3 s</option>
          <option value={5}>5 s</option>
          <option value={8}>8 s</option>
        </select>
      </label>

      <label className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <span>
          <strong>Voice prompts & commands</strong>
          <span className="muted" style={{ display: 'block', fontSize: '0.92rem' }}>
            Hands-free start/pause/next/skip when the browser supports speech recognition.
          </span>
        </span>
        <input
          type="checkbox"
          checked={settings.voiceEnabled}
          onChange={(e) => update({ voiceEnabled: e.target.checked })}
          style={{ width: '1.25rem', height: '1.25rem' }}
        />
      </label>

      <label className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <span>
          <strong>Spoken form cues</strong>
          <span className="muted" style={{ display: 'block', fontSize: '0.92rem' }}>
            Full coaching, name and side only, or silence. Commands still work.
          </span>
        </span>
        <select
          value={settings.spokenCues}
          disabled={!settings.voiceEnabled}
          onChange={(e) => update({ spokenCues: e.target.value as Settings['spokenCues'] })}
          style={selectStyle}
        >
          <option value="full">Full</option>
          <option value="minimal">Minimal</option>
          <option value="off">Off</option>
        </select>
      </label>

      <label className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <span>
          <strong>Paced rep mode</strong>
          <span className="muted" style={{ display: 'block', fontSize: '0.92rem' }}>
            Reserved for future auto-paced reps. Off means you confirm Done for reps.
          </span>
        </span>
        <input
          type="checkbox"
          checked={settings.pacedReps}
          onChange={(e) => update({ pacedReps: e.target.checked })}
          style={{ width: '1.25rem', height: '1.25rem' }}
        />
      </label>

      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          setSettings(defaultSettings)
          saveSettings(defaultSettings)
        }}
      >
        Reset settings
      </button>

      <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
        {principlesDisclaimer}
      </p>
    </main>
  )
}

const selectStyle: CSSProperties = {
  minHeight: '2.75rem',
  borderRadius: '0.75rem',
  border: '1px solid var(--line)',
  background: 'var(--paper)',
  padding: '0 0.6rem',
}

import { Link } from 'react-router-dom'
import { useState } from 'react'
import {
  backupLegacyData,
  exportBackup,
  importBackup,
  markBackupNow,
  type BackupPayload,
} from '../lib/storage'

export function Backup() {
  const [message, setMessage] = useState('')

  function download() {
    backupLegacyData()
    const payload = exportBackup()
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const stamp = new Date().toISOString().slice(0, 10)
    a.href = url
    a.download = `luxe-stretch-v3-backup-${stamp}.json`
    a.click()
    URL.revokeObjectURL(url)
    markBackupNow()
    setMessage('V3 backup downloaded, including any pre-migration snapshot found on this device.')
  }

  async function onFile(file: File | null) {
    if (!file) return
    try {
      const text = await file.text()
      const payload = JSON.parse(text) as BackupPayload
      importBackup(payload)
      setMessage('Backup restored on this device.')
    } catch {
      setMessage('Could not read that backup file. V3 backups use version: 3.')
    }
  }

  return (
    <main className="app-shell">
      <Link to="/" className="muted">
        Luxe Stretch
      </Link>
      <h1 className="font-display" style={{ margin: 0, fontSize: '2.4rem', lineHeight: 1 }}>
        Backup
      </h1>
      <p style={{ margin: 0 }}>
        History, settings, baselines, and measurements stay on this device. Export before clearing data or switching browsers.
      </p>
      <button type="button" className="btn btn-primary" style={{ width: '100%', minHeight: '3.2rem' }} onClick={download}>
        Download V3 backup
      </button>
      <label className="btn btn-secondary" style={{ width: '100%', minHeight: '3.2rem' }}>
        Restore backup
        <input
          className="sr-only"
          type="file"
          accept="application/json,.json"
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
      </label>
      {message ? <p className="card" style={{ margin: 0 }}>{message}</p> : null}
    </main>
  )
}

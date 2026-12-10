'use client'

import { useState, type FormEvent } from 'react'
import { openCaja } from '@/lib/ecolimpieza/mutations'

export function CajaOpenForm({ profileId }: { profileId: string }) {
  const [monto, setMonto] = useState('0')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const montoApertura = Number(monto)
    if (monto.trim() === '' || !Number.isFinite(montoApertura) || montoApertura < 0) {
      setError('El monto de apertura debe ser 0 o más.')
      return
    }
    setSaving(true)
    try {
      await openCaja({ profileId, montoApertura })
    } catch {
      setError('No se pudo abrir la caja. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel form-panel" aria-labelledby="abrir-caja-title">
      <form onSubmit={handleSubmit}>
        <div className="panel-title">
          <h2 id="abrir-caja-title">Abrir caja del día</h2>
        </div>
        <p className="muted-note">No hay una caja abierta. Registra el efectivo con el que inicia el día.</p>
        <div className="form-grid" style={{ marginTop: 14 }}>
          <label className="form-field">
            Monto de apertura
            <input
              type="number"
              min="0"
              step="1"
              className="eco-input"
              value={monto}
              onChange={(event) => setMonto(event.target.value)}
              required
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? 'Abriendo…' : 'Abrir caja'}
          </button>
        </div>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
      </form>
    </section>
  )
}

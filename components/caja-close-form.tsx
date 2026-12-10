'use client'

import { useState } from 'react'
import { closeCaja } from '@/lib/ecolimpieza/mutations'
import type { CajaSesion } from '@/lib/ecolimpieza/types'
import { formatCurrency } from '@/lib/ecolimpieza/units'

export function CajaCloseForm({ caja, efectivoEsperado, profileId }: { caja: CajaSesion; efectivoEsperado: number; profileId: string }) {
  const [contado, setContado] = useState('')
  const [observaciones, setObservaciones] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const contadoNumero = Number(contado)
  const contadoValido = contado.trim() !== '' && Number.isFinite(contadoNumero) && contadoNumero >= 0

  async function handleClose(definitivo: boolean) {
    setError('')
    if (!contadoValido) {
      setError('Ingresa el efectivo contado (0 o más).')
      return
    }
    setSaving(true)
    try {
      await closeCaja({
        cajaId: caja.id,
        definitivo,
        efectivoContado: contadoNumero,
        diferencia: contadoNumero - efectivoEsperado,
        observaciones: observaciones.trim() || null,
        profileId,
      })
    } catch (caught) {
      const knownMessage = caught instanceof Error && caught.message.startsWith('La caja ya')
      setError(knownMessage ? caught.message : 'No se pudo registrar el cierre. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel" aria-labelledby="cierre-title">
      <div className="panel-title">
        <h2 id="cierre-title">Cierre de caja</h2>
      </div>
      <div className="form-grid">
        <label className="form-field">
          Efectivo contado
          <input
            type="number"
            min="0"
            step="1"
            className="eco-input"
            value={contado}
            onChange={(event) => setContado(event.target.value)}
          />
        </label>
        <label className="form-field">
          Observaciones (entrega de turno)
          <input className="eco-input" value={observaciones} onChange={(event) => setObservaciones(event.target.value)} />
        </label>
      </div>
      <p className="muted-note" style={{ marginTop: 12 }}>
        Diferencia: {contadoValido ? formatCurrency(contadoNumero - efectivoEsperado) : '—'}
      </p>
      <div className="form-actions">
        <button type="button" className="ghost-btn" disabled={saving} onClick={() => handleClose(false)}>
          Cierre informativo
        </button>
        <button type="button" className="primary-btn" disabled={saving} onClick={() => handleClose(true)}>
          Cierre definitivo
        </button>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  )
}

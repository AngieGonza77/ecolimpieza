'use client'

import { useState } from 'react'
import { formatActivityDate } from '@/lib/ecolimpieza/dates'
import { deleteGasto } from '@/lib/ecolimpieza/mutations'
import type { Gasto } from '@/lib/ecolimpieza/types'
import { formatCurrency } from '@/lib/ecolimpieza/units'

export function GastoList({ gastos, isJefa }: { gastos: Gasto[]; isJefa: boolean }) {
  if (gastos.length === 0) {
    return <p className="muted-note">Aún no hay gastos registrados en esta caja.</p>
  }

  return (
    <ul className="activity-list">
      {gastos.map((gasto) => (
        <GastoItem key={gasto.id} gasto={gasto} isJefa={isJefa} />
      ))}
    </ul>
  )
}

function GastoItem({ gasto, isJefa }: { gasto: Gasto; isJefa: boolean }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setError('')
    setDeleting(true)
    try {
      await deleteGasto({ gastoId: gasto.id, motivo: 'Gasto eliminado por jefa' })
    } catch {
      setError('No se pudo eliminar el gasto. Intenta de nuevo.')
    } finally {
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <li className="activity-item venta-item">
      <div className="venta-item-row">
        <div>
          <b>{gasto.concepto}</b>
          <small>{formatActivityDate(gasto.created_at)}</small>
          {gasto.comprobante_url && (
            <a href={gasto.comprobante_url} target="_blank" rel="noopener noreferrer" className="recibo-link">
              Ver recibo
            </a>
          )}
          {error && (
            <small role="alert" className="form-error">
              {error}
            </small>
          )}
        </div>
        <div className="activity-side">
          <strong>−{formatCurrency(gasto.valor)}</strong>
          {isJefa &&
            (confirming ? (
              <div className="product-actions">
                <button type="button" className="primary-btn" disabled={deleting} onClick={handleDelete}>
                  {deleting ? 'Eliminando…' : 'Confirmar'}
                </button>
                <button type="button" className="ghost-btn" disabled={deleting} onClick={() => setConfirming(false)}>
                  Cancelar
                </button>
              </div>
            ) : (
              <button type="button" className="ghost-btn" onClick={() => setConfirming(true)}>
                Eliminar
              </button>
            ))}
        </div>
      </div>
    </li>
  )
}

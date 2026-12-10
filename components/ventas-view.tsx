'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { VentaComprobanteById } from '@/components/venta-comprobante'
import { formatActivityDate } from '@/lib/ecolimpieza/dates'
import { VENTAS_KEY, fetchVentasData, type VentaListItem } from '@/lib/ecolimpieza/data'
import { deleteVenta } from '@/lib/ecolimpieza/mutations'
import type { Profile } from '@/lib/ecolimpieza/types'
import { formatCurrency } from '@/lib/ecolimpieza/units'

export function VentasView({ profile }: { profile: Profile }) {
  const isJefa = profile.rol === 'jefa'
  const { data, error, mutate } = useSWR(`${VENTAS_KEY}:${profile.id}`, () => fetchVentasData(profile.id, isJefa))
  const [openVentaId, setOpenVentaId] = useState<string | null>(null)

  return (
    <section className="panel" aria-labelledby="mis-ventas-title">
      <div className="panel-title">
        <h2 id="mis-ventas-title">{isJefa ? 'Ventas registradas' : 'Mis ventas'}</h2>
        {data && <span>{data.ventas.length} ventas</span>}
      </div>
      {error && (
        <p role="alert" className="form-error">
          No pudimos cargar las ventas. Intenta de nuevo.
        </p>
      )}
      {!data && !error && <p className="muted-note">Cargando ventas…</p>}
      {data && data.ventas.length === 0 && <p className="muted-note">Aún no hay ventas registradas.</p>}
      {data && data.ventas.length > 0 && (
        <ul className="activity-list">
          {data.ventas.map((venta) => (
            <VentaItem
              key={venta.id}
              venta={venta}
              vendedora={isJefa ? data.nombres[venta.vendedora_id] : undefined}
              isJefa={isJefa}
              isOpen={openVentaId === venta.id}
              onToggle={() => setOpenVentaId((current) => (current === venta.id ? null : venta.id))}
              onDeleted={() => {
                setOpenVentaId(null)
                mutate()
              }}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function VentaItem({
  venta,
  vendedora,
  isJefa,
  isOpen,
  onToggle,
  onDeleted,
}: {
  venta: VentaListItem
  vendedora?: string
  isJefa: boolean
  isOpen: boolean
  onToggle: () => void
  onDeleted: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setError('')
    setDeleting(true)
    try {
      await deleteVenta({ ventaId: venta.id, motivo: 'Eliminada por jefa' })
      onDeleted()
    } catch {
      setError('No se pudo eliminar la venta. Intenta de nuevo.')
    } finally {
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <li className="activity-item venta-item">
      <div className="venta-item-row">
        <div>
          <b>
            Venta #{venta.numero_venta}
            {vendedora ? ` · ${vendedora}` : ''}
          </b>
          <small>
            {formatActivityDate(venta.created_at)}
            {venta.cantidad_envases > 0 ? ` · ${venta.cantidad_envases} envase(s) devuelto(s)` : ''}
          </small>
          {error && (
            <small role="alert" className="form-error">
              {error}
            </small>
          )}
        </div>
        <div className="activity-side">
          <strong>{formatCurrency(venta.total)}</strong>
          <div className="product-actions">
            <button type="button" className="ghost-btn" aria-expanded={isOpen} onClick={onToggle}>
              {isOpen ? 'Ocultar comprobante' : 'Ver comprobante'}
            </button>
            {isJefa &&
              (confirming ? (
                <>
                  <button type="button" className="primary-btn" disabled={deleting} onClick={handleDelete}>
                    {deleting ? 'Eliminando…' : 'Confirmar'}
                  </button>
                  <button type="button" className="ghost-btn" disabled={deleting} onClick={() => setConfirming(false)}>
                    Cancelar
                  </button>
                </>
              ) : (
                <button type="button" className="ghost-btn" onClick={() => setConfirming(true)}>
                  Eliminar venta
                </button>
              ))}
          </div>
        </div>
      </div>
      {isOpen && <VentaComprobanteById ventaId={venta.id} />}
    </li>
  )
}

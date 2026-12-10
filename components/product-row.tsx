'use client'

import { useState } from 'react'
import { PresentationPrice } from '@/components/presentation-price'
import { ProductEditor } from '@/components/product-editor'
import { removeProduct } from '@/lib/ecolimpieza/mutations'
import type { Presentacion, Producto } from '@/lib/ecolimpieza/types'
import { formatStock, stockStatus, stockStatusLabel, toUnidad } from '@/lib/ecolimpieza/units'

export function ProductRow({
  producto,
  presentaciones,
  isJefa,
  profileId,
}: {
  producto: Producto
  presentaciones: Presentacion[]
  isJefa: boolean
  profileId: string
}) {
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const unidad = toUnidad(producto.unidad_base)
  const status = stockStatus(producto)
  const presentacionesActivas = presentaciones.filter((presentacion) => presentacion.activo)

  if (editing) {
    return (
      <ProductEditor producto={producto} presentaciones={presentaciones} profileId={profileId} onDone={() => setEditing(false)} />
    )
  }

  async function handleDelete() {
    setError('')
    setNotice('')
    setDeleting(true)
    try {
      const result = await removeProduct(producto.id)
      if (result === 'deactivated') {
        setNotice('Tiene historial de ventas o movimientos: se desactivó y ya no aparece en el catálogo.')
      }
    } catch {
      setError('No se pudo eliminar el producto. Intenta de nuevo.')
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  return (
    <article className="product-row">
      <header className="product-row-head">
        <div>
          <h3>{producto.nombre}</h3>
          <p>
            {producto.categoria ?? 'Sin categoría'}
            {producto.es_granel ? ' · Granel' : ''}
          </p>
        </div>
        <span className={`stock-badge stock-${status}`}>{stockStatusLabel(status)}</span>
      </header>
      <p className="stock-line">{formatStock(producto.stock_actual, unidad)}</p>

      {presentacionesActivas.length > 0 ? (
        <ul className="presentation-list" aria-label={`Presentaciones de ${producto.nombre}`}>
          {presentacionesActivas.map((presentacion) => (
            <PresentationPrice key={presentacion.id} presentacion={presentacion} isJefa={isJefa} />
          ))}
        </ul>
      ) : (
        <p className="muted-note">Sin presentaciones activas.</p>
      )}

      {isJefa && (
        <div className="product-actions">
          <button type="button" className="ghost-btn" onClick={() => setEditing(true)}>
            Editar
          </button>
          {confirmDelete ? (
            <>
              <button type="button" className="primary-btn" disabled={deleting} onClick={handleDelete}>
                {deleting ? 'Eliminando…' : 'Confirmar eliminación'}
              </button>
              <button type="button" className="ghost-btn" disabled={deleting} onClick={() => setConfirmDelete(false)}>
                Cancelar
              </button>
            </>
          ) : (
            <button type="button" className="ghost-btn" onClick={() => setConfirmDelete(true)}>
              Eliminar
            </button>
          )}
        </div>
      )}
      {notice && <p className="muted-note">{notice}</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </article>
  )
}

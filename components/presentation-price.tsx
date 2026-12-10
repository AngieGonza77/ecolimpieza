'use client'

import { useState, type FormEvent } from 'react'
import { updatePresentationPrice } from '@/lib/ecolimpieza/mutations'
import type { Presentacion } from '@/lib/ecolimpieza/types'
import { formatCurrency } from '@/lib/ecolimpieza/units'

type SaveStatus = 'idle' | 'saving' | 'error'

export function PresentationPrice({ presentacion, isJefa }: { presentacion: Presentacion; isJefa: boolean }) {
  const [precio, setPrecio] = useState(String(presentacion.precio_venta))
  const [status, setStatus] = useState<SaveStatus>('idle')
  const inputId = `precio-${presentacion.id}`

  if (!isJefa) {
    return (
      <li className="presentation-item">
        <span>{presentacion.nombre}</span>
        <strong>{formatCurrency(presentacion.precio_venta)}</strong>
      </li>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = Number(precio)
    if (precio.trim() === '' || !Number.isFinite(value) || value < 0) {
      setStatus('error')
      return
    }
    setStatus('saving')
    try {
      await updatePresentationPrice(presentacion.id, value)
      setStatus('idle')
    } catch {
      setStatus('error')
    }
  }

  return (
    <li className="presentation-item">
      <span>{presentacion.nombre}</span>
      <form className="price-form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor={inputId}>
          Precio de {presentacion.nombre}
        </label>
        <input
          id={inputId}
          type="number"
          min="0"
          step="1"
          className="eco-input price-input"
          value={precio}
          onChange={(event) => {
            setPrecio(event.target.value)
            setStatus('idle')
          }}
        />
        <button type="submit" className="ghost-btn" disabled={status === 'saving'}>
          {status === 'saving' ? 'Guardando…' : 'Guardar precio'}
        </button>
        {status === 'error' && (
          <span role="alert" className="form-error">
            No se pudo guardar el precio.
          </span>
        )}
      </form>
    </li>
  )
}

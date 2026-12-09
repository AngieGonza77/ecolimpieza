'use client'

import { useState, type FormEvent } from 'react'
import { registerEntry } from '@/lib/ecolimpieza/mutations'
import type { Producto } from '@/lib/ecolimpieza/types'
import { baseLabel, formatQuantity, toUnidad, unitOptionsFor } from '@/lib/ecolimpieza/units'

export function EntryForm({ productos, profileId, onDone }: { productos: Producto[]; profileId: string; onDone: () => void }) {
  const [productoId, setProductoId] = useState(productos[0]?.id ?? '')
  const [factor, setFactor] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [nota, setNota] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const producto = productos.find((item) => item.id === productoId)
  const unidad = toUnidad(producto?.unidad_base ?? 'unidad')
  const options = unitOptionsFor(unidad)
  const selectedFactor = options.some((option) => String(option.factor) === factor) ? factor : String(options[0]!.factor)
  const cantidadNumero = Number(cantidad)
  const cantidadBase = cantidadNumero * Number(selectedFactor)
  const cantidadValida = cantidad.trim() !== '' && Number.isFinite(cantidadNumero) && cantidadNumero > 0

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!producto) {
      setError('Selecciona un producto.')
      return
    }
    if (!cantidadValida) {
      setError('La cantidad debe ser un número mayor que cero.')
      return
    }
    setSaving(true)
    try {
      await registerEntry({
        productoId: producto.id,
        cantidadBase,
        nota: nota.trim() || null,
        profileId,
      })
      onDone()
    } catch (caught) {
      setError(caught instanceof Error && caught.message.startsWith('El stock cambió') ? caught.message : 'No se pudo registrar la entrada. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel form-panel" aria-labelledby="entrada-title">
      <form onSubmit={handleSubmit}>
        <div className="panel-title">
          <h2 id="entrada-title">Registrar entrada / Inventario inicial</h2>
        </div>
        <div className="form-grid">
          <label className="form-field">
            Producto
            <select className="eco-select" value={productoId} onChange={(event) => setProductoId(event.target.value)}>
              {productos.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            Unidad de ingreso
            <select className="eco-select" value={selectedFactor} onChange={(event) => setFactor(event.target.value)}>
              {options.map((option) => (
                <option key={option.factor} value={String(option.factor)}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            Cantidad
            <input type="number" min="0" step="any" className="eco-input" value={cantidad} onChange={(event) => setCantidad(event.target.value)} required />
          </label>
          <label className="form-field">
            Nota (opcional)
            <input className="eco-input" value={nota} onChange={(event) => setNota(event.target.value)} />
          </label>
        </div>
        {cantidadValida && (
          <p className="muted-note" style={{ marginTop: 12 }}>
            Se sumarán {formatQuantity(cantidadBase)} {baseLabel(unidad)} al stock.
          </p>
        )}
        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={saving || !producto}>
            {saving ? 'Registrando…' : 'Registrar entrada'}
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

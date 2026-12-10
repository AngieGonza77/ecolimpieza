'use client'

import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { saveProduct, type PresentationDraft } from '@/lib/ecolimpieza/mutations'
import type { Presentacion, Producto } from '@/lib/ecolimpieza/types'
import { baseLabel, toUnidad } from '@/lib/ecolimpieza/units'

type Draft = { key: string; id: string | null; nombre: string; equivalencia: string; precio: string; costo: string; activo: boolean }

function draftFrom(presentacion: Presentacion): Draft {
  return {
    key: presentacion.id,
    id: presentacion.id,
    nombre: presentacion.nombre,
    equivalencia: String(presentacion.equivalencia_base),
    precio: String(presentacion.precio_venta),
    costo: presentacion.costo_opcional === null ? '' : String(presentacion.costo_opcional),
    activo: presentacion.activo,
  }
}

function newDraft(): Draft {
  return { key: crypto.randomUUID(), id: null, nombre: '', equivalencia: '', precio: '', costo: '', activo: true }
}

function toNumber(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value)
}

function buildPresentations(drafts: Draft[]): PresentationDraft[] | string {
  const result: PresentationDraft[] = []
  for (const draft of drafts) {
    const equivalencia = toNumber(draft.equivalencia)
    const precio = toNumber(draft.precio)
    const costo = draft.costo.trim() === '' ? null : toNumber(draft.costo)
    if (draft.nombre.trim().length < 2) return 'Cada presentación necesita un nombre.'
    if (!Number.isFinite(equivalencia) || equivalencia <= 0) return 'La equivalencia debe ser mayor que cero.'
    if (!Number.isFinite(precio) || precio < 0) return 'El precio de venta debe ser un número válido.'
    if (costo !== null && (!Number.isFinite(costo) || costo < 0)) return 'El costo opcional debe ser un número válido.'
    result.push({
      id: draft.id,
      activo: draft.activo,
      nombre: draft.nombre.trim(),
      equivalencia_base: equivalencia,
      precio_venta: precio,
      costo_opcional: costo,
    })
  }
  return result
}

export function ProductEditor({ producto, presentaciones, onDone }: { producto: Producto; presentaciones: Presentacion[]; onDone: () => void }) {
  const [nombre, setNombre] = useState(producto.nombre)
  const [categoria, setCategoria] = useState(producto.categoria ?? '')
  const [esGranel, setEsGranel] = useState(producto.es_granel)
  const [stockMinimo, setStockMinimo] = useState(String(producto.stock_minimo))
  const [drafts, setDrafts] = useState<Draft[]>(() => presentaciones.map(draftFrom))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const unidad = toUnidad(producto.unidad_base)

  function updateDraft(key: string, patch: Partial<Draft>) {
    setDrafts((current) => current.map((draft) => (draft.key === key ? { ...draft, ...patch } : draft)))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const minimo = toNumber(stockMinimo)
    if (nombre.trim().length < 2 || nombre.trim().length > 100) {
      setError('El nombre debe tener entre 2 y 100 caracteres.')
      return
    }
    if (!Number.isFinite(minimo) || minimo < 0) {
      setError('El stock mínimo debe ser 0 o más.')
      return
    }
    const presentations = buildPresentations(drafts)
    if (typeof presentations === 'string') {
      setError(presentations)
      return
    }
    setSaving(true)
    try {
      await saveProduct({
        productoId: producto.id,
        producto: {
          nombre: nombre.trim(),
          categoria: categoria.trim() || null,
          es_granel: esGranel,
          stock_minimo: minimo,
        },
        presentaciones: presentations,
      })
      onDone()
    } catch {
      setError('No se pudieron guardar todos los cambios. Revisa la información y vuelve a intentar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className="product-row product-editor">
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="form-field">
            Nombre del producto (ej. Power líquido, Oxígeno activo)
            <input className="eco-input" value={nombre} onChange={(event) => setNombre(event.target.value)} required />
          </label>
          <label className="form-field">
            Categoría
            <input className="eco-input" value={categoria} onChange={(event) => setCategoria(event.target.value)} />
          </label>
          <label className="form-field">
            Stock mínimo ({baseLabel(unidad)})
            <input type="number" min="0" step="any" className="eco-input" value={stockMinimo} onChange={(event) => setStockMinimo(event.target.value)} />
          </label>
          <label className="form-field">
            <span>¿Es a granel?</span>
            <input type="checkbox" checked={esGranel} onChange={(event) => setEsGranel(event.target.checked)} />
          </label>
        </div>
        <p className="muted-note" style={{ marginTop: 10 }}>
          La unidad base no se cambia porque afectaría el stock existente.
        </p>

        {drafts.map((draft, index) => (
          <fieldset key={draft.key} className="presentation-block">
            <legend>Presentación {index + 1}{draft.id ? '' : ' (nueva)'}</legend>
            <div className="form-grid">
              <label className="form-field">
                Tamaño / Presentación (ej. 500 ml, 1 Litro, 1 Libra)
                <input className="eco-input" value={draft.nombre} onChange={(event) => updateDraft(draft.key, { nombre: event.target.value })} />
              </label>
              <label className="form-field">
                Cantidad que descuenta del inventario ({baseLabel(unidad)})
                <input type="number" min="0" step="any" className="eco-input" value={draft.equivalencia} onChange={(event) => updateDraft(draft.key, { equivalencia: event.target.value })} />
              </label>
              <label className="form-field">
                Precio de venta
                <input type="number" min="0" step="1" className="eco-input" value={draft.precio} onChange={(event) => updateDraft(draft.key, { precio: event.target.value })} />
              </label>
              <label className="form-field">
                Costo (opcional)
                <input type="number" min="0" step="1" className="eco-input" value={draft.costo} onChange={(event) => updateDraft(draft.key, { costo: event.target.value })} />
              </label>
              <label className="form-field">
                <span>Activa en catálogo</span>
                <input type="checkbox" checked={draft.activo} onChange={(event) => updateDraft(draft.key, { activo: event.target.checked })} />
              </label>
            </div>
          </fieldset>
        ))}

        <div className="form-actions">
          <button type="button" className="ghost-btn" onClick={() => setDrafts((current) => [...current, newDraft()])}>
            <Plus size={14} /> Agregar presentación
          </button>
          <button type="button" className="ghost-btn" disabled={saving} onClick={onDone}>
            Cancelar
          </button>
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
      </form>
    </article>
  )
}

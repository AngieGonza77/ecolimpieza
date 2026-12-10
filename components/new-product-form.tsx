'use client'

import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { createProduct, type NewPresentation, type NewProduct } from '@/lib/ecolimpieza/mutations'
import type { UnidadBase } from '@/lib/ecolimpieza/types'
import { baseLabel, equivalenceShortcutsFor } from '@/lib/ecolimpieza/units'

type DraftPresentation = { key: string; nombre: string; equivalencia: string; precio: string; costo: string }

const UNIDAD_CHOICES: { value: UnidadBase; label: string }[] = [
  { value: 'ml', label: 'Líquido (ml)' },
  { value: 'g', label: 'Sólido (g)' },
  { value: 'unidad', label: 'Por unidad' },
]

function newDraft(): DraftPresentation {
  return { key: crypto.randomUUID(), nombre: '', equivalencia: '', precio: '', costo: '' }
}

function toNumber(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value)
}

function buildPresentations(drafts: DraftPresentation[]): NewPresentation[] | string {
  const presentations: NewPresentation[] = []
  for (const draft of drafts) {
    const equivalencia = toNumber(draft.equivalencia)
    const precio = toNumber(draft.precio)
    const costo = draft.costo.trim() === '' ? null : toNumber(draft.costo)
    if (draft.nombre.trim().length < 2) return 'Cada presentación necesita un nombre.'
    if (!Number.isFinite(equivalencia) || equivalencia <= 0) return 'La equivalencia de cada presentación debe ser mayor que cero.'
    if (!Number.isFinite(precio) || precio < 0) return 'El precio de venta debe ser un número válido.'
    if (costo !== null && (!Number.isFinite(costo) || costo < 0)) return 'El costo opcional debe ser un número válido.'
    presentations.push({ nombre: draft.nombre.trim(), equivalencia_base: equivalencia, precio_venta: precio, costo_opcional: costo })
  }
  return presentations
}

export function NewProductForm({ onDone }: { onDone: () => void }) {
  const [nombre, setNombre] = useState('')
  const [categoria, setCategoria] = useState('')
  const [unidadBase, setUnidadBase] = useState<UnidadBase>('ml')
  const [esGranel, setEsGranel] = useState(false)
  const [stockMinimo, setStockMinimo] = useState('0')
  const [presentaciones, setPresentaciones] = useState<DraftPresentation[]>([newDraft()])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function updateDraft(key: string, patch: Partial<DraftPresentation>) {
    setPresentaciones((drafts) => drafts.map((draft) => (draft.key === key ? { ...draft, ...patch } : draft)))
  }

  function changeUnidad(value: UnidadBase) {
    setUnidadBase(value)
    if (value === 'unidad') {
      setPresentaciones((drafts) => drafts.map((draft, index) => (index === 0 ? { ...draft, nombre: 'Unidad', equivalencia: '1' } : draft)))
    }
  }

  function removeDraft(key: string) {
    setPresentaciones((drafts) => drafts.filter((draft) => draft.key !== key))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const trimmedName = nombre.trim()
    const minimo = toNumber(stockMinimo)
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setError('El nombre del producto debe tener entre 2 y 100 caracteres.')
      return
    }
    if (!Number.isFinite(minimo) || minimo < 0) {
      setError('El stock mínimo debe ser un número mayor o igual a cero.')
      return
    }
    const built = buildPresentations(presentaciones)
    if (typeof built === 'string') {
      setError(built)
      return
    }
    if (built.length === 0) {
      setError('Agrega al menos una presentación.')
      return
    }

    const product: NewProduct = {
      nombre: trimmedName,
      categoria: categoria.trim() || null,
      es_granel: esGranel,
      unidad_base: unidadBase,
      stock_minimo: minimo,
      presentaciones: built,
    }
    setSaving(true)
    try {
      await createProduct(product)
      onDone()
    } catch {
      setError('No se pudo guardar el producto. Revisa los datos e intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel form-panel" aria-labelledby="nuevo-producto-title">
      <form onSubmit={handleSubmit}>
        <div className="panel-title">
          <h2 id="nuevo-producto-title">Nuevo producto</h2>
        </div>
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
            Unidad base
            <select className="eco-select" value={unidadBase} onChange={(event) => changeUnidad(event.target.value as UnidadBase)}>
              {UNIDAD_CHOICES.map((choice) => (
                <option key={choice.value} value={choice.value}>
                  {choice.label}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            Stock mínimo ({baseLabel(unidadBase)})
            <input type="number" min="0" step="any" className="eco-input" value={stockMinimo} onChange={(event) => setStockMinimo(event.target.value)} />
          </label>
          <label className="form-field">
            <span>¿Es a granel?</span>
            <input type="checkbox" checked={esGranel} onChange={(event) => setEsGranel(event.target.checked)} />
          </label>
        </div>

        {presentaciones.map((draft, index) => (
          <fieldset key={draft.key} className="presentation-block">
            <legend>Presentación {index + 1}</legend>
            <div className="shortcut-row" role="group" aria-label="Equivalencias rápidas">
              {equivalenceShortcutsFor(unidadBase).map((shortcut) => (
                <button
                  key={shortcut.label}
                  type="button"
                  className="chip-btn"
                  onClick={() => updateDraft(draft.key, { nombre: shortcut.label, equivalencia: String(shortcut.value) })}
                >
                  {shortcut.label}
                </button>
              ))}
            </div>
            <div className="form-grid">
              <label className="form-field">
                Tamaño / Presentación (ej. 500 ml, 1 Litro, 1 Libra)
                <input className="eco-input" value={draft.nombre} onChange={(event) => updateDraft(draft.key, { nombre: event.target.value })} />
              </label>
              <label className="form-field">
                Cantidad que descuenta del inventario ({baseLabel(unidadBase)})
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
            </div>
            {presentaciones.length > 1 && (
              <button type="button" className="ghost-btn" onClick={() => removeDraft(draft.key)}>
                <Trash2 size={14} /> Quitar presentación
              </button>
            )}
          </fieldset>
        ))}

        <div className="form-actions">
          <button type="button" className="ghost-btn" onClick={() => setPresentaciones((drafts) => [...drafts, newDraft()])}>
            Agregar presentación
          </button>
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar producto'}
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

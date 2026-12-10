'use client'

import { useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { PresentacionFields, type PresentacionCampos } from '@/components/presentacion-fields'
import { createProduct, type NewPresentation } from '@/lib/ecolimpieza/mutations'
import { TAMANOS_POR_UNIDAD, OTRA_PRESENTACION } from '@/lib/ecolimpieza/presentaciones'
import type { UnidadBase } from '@/lib/ecolimpieza/types'
import { baseLabel, unitOptionsFor } from '@/lib/ecolimpieza/units'
import { imagenUrlNormalizada, numeroDeCampo, validarPresentaciones, validarProducto, type ProductoCampos } from '@/lib/ecolimpieza/producto-validacion'

type DraftPresentacion = PresentacionCampos & { key: string }

const UNIT_CHOICES: { value: UnidadBase; label: string }[] = [
  { value: 'ml', label: 'Líquido (ml)' },
  { value: 'g', label: 'Sólido (g)' },
  { value: 'unidad', label: 'Por unidad' },
]

function primeraPresentacion(unidad: UnidadBase, precio = '', costo = '', key = crypto.randomUUID()): DraftPresentacion {
  const primera = TAMANOS_POR_UNIDAD[unidad][0]
  return {
    key,
    tamano: primera?.value ?? OTRA_PRESENTACION,
    nombre: primera?.nombre ?? '',
    equivalencia: primera ? String(primera.equivalencia) : '',
    precio,
    costo,
  }
}

export function NewProductForm({ onDone, profileId }: { onDone: () => void; profileId: string }) {
  const [nombre, setNombre] = useState('')
  const [categoria, setCategoria] = useState('')
  const [unidadBase, setUnidadBase] = useState<UnidadBase>('ml')
  const [esGranel, setEsGranel] = useState(false)
  const [stockMinimo, setStockMinimo] = useState('0')
  const [imagenUrl, setImagenUrl] = useState('')
  const [stockCantidad, setStockCantidad] = useState('0')
  const [stockFactor, setStockFactor] = useState(String(unitOptionsFor('ml').at(-1)?.factor ?? 1))
  const [presentaciones, setPresentaciones] = useState<DraftPresentacion[]>(() => [primeraPresentacion('ml')])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const stockOpciones = unitOptionsFor(unidadBase)

  function changeUnidad(value: UnidadBase) {
    setUnidadBase(value)
    setStockFactor(String(unitOptionsFor(value).at(-1)?.factor ?? 1))
    setPresentaciones((drafts) =>
      drafts.map((draft, index) => (index === 0 ? primeraPresentacion(value, draft.precio, draft.costo, draft.key) : draft)),
    )
  }

  function updatePresentacion(key: string, patch: Partial<PresentacionCampos>) {
    setPresentaciones((drafts) => drafts.map((draft) => (draft.key === key ? { ...draft, ...patch } : draft)))
  }

  function addPresentacion() {
    setPresentaciones((drafts) => [...drafts, primeraPresentacion(unidadBase)])
  }

  function removePresentacion(key: string) {
    setPresentaciones((drafts) => drafts.filter((draft) => draft.key !== key))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const campos: ProductoCampos = { nombre, minimo: stockMinimo, imagenUrl }
    const mensajeCampos = validarProducto(campos)
    if (mensajeCampos) return setError(mensajeCampos)

    const stockInicial = numeroDeCampo(stockCantidad) * Number(stockFactor)
    if (!Number.isFinite(stockInicial) || stockInicial < 0) return setError('El stock inicial debe ser 0 o más.')

    const validacion = validarPresentaciones(presentaciones)
    if (typeof validacion === 'string') return setError(validacion)

    setSaving(true)
    try {
      await createProduct({
        nombre: nombre.trim(),
        categoria: categoria.trim() || null,
        imagen_url: imagenUrlNormalizada(imagenUrl),
        es_granel: esGranel,
        unidad_base: unidadBase,
        stock_minimo: numeroDeCampo(stockMinimo),
        stock_inicial: stockInicial,
        presentaciones: validacion as NewPresentation[],
        profileId,
      })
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
              {UNIT_CHOICES.map((choice) => (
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
            Stock actual (cantidad)
            <input type="number" min="0" step="any" className="eco-input" value={stockCantidad} onChange={(event) => setStockCantidad(event.target.value)} />
          </label>
          <label className="form-field">
            Unidad del stock actual
            <select className="eco-select" value={stockFactor} onChange={(event) => setStockFactor(event.target.value)}>
              {stockOpciones.map((opcion) => (
                <option key={opcion.label} value={String(opcion.factor)}>
                  {opcion.label}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            Foto del producto (URL, opcional)
            <input type="url" className="eco-input" placeholder="https://..." value={imagenUrl} onChange={(event) => setImagenUrl(event.target.value)} />
          </label>
          <label className="form-field">
            <span>¿Es a granel?</span>
            <input type="checkbox" checked={esGranel} onChange={(event) => setEsGranel(event.target.checked)} />
          </label>
        </div>

        {presentaciones.map((draft, index) => (
          <fieldset key={draft.key} className="presentation-block">
            <legend>Presentación {index + 1}</legend>
            <PresentacionFields unidad={unidadBase} value={draft} onChange={(patch) => updatePresentacion(draft.key, patch)} />
            {presentaciones.length > 1 && (
              <button type="button" className="ghost-btn" onClick={() => removePresentacion(draft.key)}>
                <Trash2 size={14} /> Quitar presentación
              </button>
            )}
          </fieldset>
        ))}

        <div className="form-actions">
          <button type="button" className="ghost-btn" onClick={addPresentacion}>
            <Plus size={14} /> Agregar presentación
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

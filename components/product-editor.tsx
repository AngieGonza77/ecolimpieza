'use client'

import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { PresentacionFields, type PresentacionCampos } from '@/components/presentacion-fields'
import { saveProduct, type PresentationDraft } from '@/lib/ecolimpieza/mutations'
import { OTRA_PRESENTACION, TAMANOS_POR_UNIDAD, tamanoPara } from '@/lib/ecolimpieza/presentaciones'
import { imagenUrlNormalizada, numeroDeCampo, validarPresentaciones, validarProducto } from '@/lib/ecolimpieza/producto-validacion'
import type { Presentacion, Producto } from '@/lib/ecolimpieza/types'
import { baseLabel, toUnidad, unitOptionsFor } from '@/lib/ecolimpieza/units'

type DraftPresentacion = PresentacionCampos & { key: string; id: string | null; activo: boolean }

function draftDe(presentacion: Presentacion, unidad: Producto['unidad_base']): DraftPresentacion {
  return {
    key: presentacion.id,
    id: presentacion.id,
    activo: presentacion.activo,
    tamano: tamanoPara(toUnidad(unidad), presentacion.nombre, presentacion.equivalencia_base),
    nombre: presentacion.nombre,
    equivalencia: String(presentacion.equivalencia_base),
    precio: String(presentacion.precio_venta),
    costo: presentacion.costo_opcional === null ? '' : String(presentacion.costo_opcional),
  }
}

function nuevaPresentacion(unidad: ReturnType<typeof toUnidad>): DraftPresentacion {
  const primera = TAMANOS_POR_UNIDAD[unidad][0]
  return {
    key: crypto.randomUUID(),
    id: null,
    activo: true,
    tamano: primera?.value ?? OTRA_PRESENTACION,
    nombre: primera?.nombre ?? '',
    equivalencia: primera ? String(primera.equivalencia) : '',
    precio: '',
    costo: '',
  }
}

export function ProductEditor({
  producto,
  presentaciones,
  profileId,
  onDone,
}: {
  producto: Producto
  presentaciones: Presentacion[]
  profileId: string
  onDone: () => void
}) {
  const unidad = toUnidad(producto.unidad_base)
  const opcionesStock = unitOptionsFor(unidad)
  const [nombre, setNombre] = useState(producto.nombre)
  const [categoria, setCategoria] = useState(producto.categoria ?? '')
  const [esGranel, setEsGranel] = useState(producto.es_granel)
  const [stockMinimo, setStockMinimo] = useState(String(producto.stock_minimo))
  const [imagenUrl, setImagenUrl] = useState(producto.imagen_url ?? '')
  const [stockCantidad, setStockCantidad] = useState(String(producto.stock_actual))
  const [stockFactor, setStockFactor] = useState('1')
  const [drafts, setDrafts] = useState<DraftPresentacion[]>(() => presentaciones.map((item) => draftDe(item, producto.unidad_base)))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function changeStockFactor(value: string) {
    const stockBase = numeroDeCampo(stockCantidad) * Number(stockFactor)
    const nuevoFactor = Number(value)
    setStockFactor(value)
    if (Number.isFinite(stockBase)) setStockCantidad(String(Math.round((stockBase / nuevoFactor) * 1000) / 1000))
  }

  function updateDraft(key: string, patch: Partial<DraftPresentacion>) {
    setDrafts((current) => current.map((draft) => (draft.key === key ? { ...draft, ...patch } : draft)))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const mensaje = validarProducto({ nombre, minimo: stockMinimo, imagenUrl })
    if (mensaje) return setError(mensaje)

    const stockNuevo = numeroDeCampo(stockCantidad) * Number(stockFactor)
    if (!Number.isFinite(stockNuevo) || stockNuevo < 0) return setError('El stock actual debe ser 0 o más.')

    const validacion = validarPresentaciones(drafts)
    if (typeof validacion === 'string') return setError(validacion)

    setSaving(true)
    try {
      await saveProduct({
        productoId: producto.id,
        profileId,
        producto: {
          nombre: nombre.trim(),
          categoria: categoria.trim() || null,
          imagen_url: imagenUrlNormalizada(imagenUrl),
          es_granel: esGranel,
          stock_minimo: numeroDeCampo(stockMinimo),
        },
        stockAnterior: producto.stock_actual,
        stockNuevo,
        presentaciones: drafts.map((draft, index): PresentationDraft => ({ ...validacion[index]!, id: draft.id, activo: draft.activo })),
      })
      onDone()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudieron guardar todos los cambios. Revisa la información.')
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
            Stock actual
            <input type="number" min="0" step="any" className="eco-input" value={stockCantidad} onChange={(event) => setStockCantidad(event.target.value)} />
          </label>
          <label className="form-field">
            Unidad del stock actual
            <select className="eco-select" value={stockFactor} onChange={(event) => changeStockFactor(event.target.value)}>
              <option value="1">{baseLabel(unidad)}</option>
              {opcionesStock.map((opcion) => (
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
        <p className="muted-note" style={{ marginTop: 10 }}>
          La unidad base no se cambia porque afectaría el stock existente. Si cambias el stock actual se registra un ajuste en movimientos.
        </p>

        {drafts.map((draft, index) => (
          <fieldset key={draft.key} className="presentation-block">
            <legend>
              Presentación {index + 1}
              {draft.id ? '' : ' (nueva)'}
            </legend>
            <PresentacionFields unidad={unidad} value={draft} onChange={(patch) => updateDraft(draft.key, patch)} />
            <label className="form-field">
              <span>Activa en catálogo</span>
              <input type="checkbox" checked={draft.activo} onChange={(event) => updateDraft(draft.key, { activo: event.target.checked })} />
            </label>
          </fieldset>
        ))}

        <div className="form-actions">
          <button type="button" className="ghost-btn" onClick={() => setDrafts((current) => [...current, nuevaPresentacion(unidad)])}>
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

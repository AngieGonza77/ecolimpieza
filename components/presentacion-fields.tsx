'use client'

import { OTRA_PRESENTACION, TAMANOS_POR_UNIDAD, opcionTamano } from '@/lib/ecolimpieza/presentaciones'
import type { UnidadBase } from '@/lib/ecolimpieza/types'
import { baseLabel } from '@/lib/ecolimpieza/units'

export type PresentacionCampos = {
  tamano: string
  nombre: string
  equivalencia: string
  precio: string
  costo: string
}

export function PresentacionFields({
  unidad,
  value,
  onChange,
}: {
  unidad: UnidadBase
  value: PresentacionCampos
  onChange: (patch: Partial<PresentacionCampos>) => void
}) {
  const esOtra = value.tamano === OTRA_PRESENTACION

  function seleccionarTamano(tamano: string) {
    if (tamano === OTRA_PRESENTACION) {
      onChange({ tamano })
      return
    }
    const opcion = opcionTamano(unidad, tamano)
    if (opcion) onChange({ tamano, nombre: opcion.nombre, equivalencia: String(opcion.equivalencia) })
  }

  return (
    <div className="form-grid">
      <label className="form-field">
        Tamaño / Presentación
        <select className="eco-select" value={value.tamano} onChange={(event) => seleccionarTamano(event.target.value)}>
          {TAMANOS_POR_UNIDAD[unidad].map((opcion) => (
            <option key={opcion.value} value={opcion.value}>
              {opcion.label}
            </option>
          ))}
          <option value={OTRA_PRESENTACION}>Otra (personalizada)</option>
        </select>
      </label>
      {esOtra && (
        <label className="form-field">
          Nombre de la presentación (ej. 100 ml)
          <input className="eco-input" value={value.nombre} onChange={(event) => onChange({ nombre: event.target.value })} />
        </label>
      )}
      {esOtra && (
        <label className="form-field">
          Cantidad que descuenta del inventario ({baseLabel(unidad)})
          <input
            type="number"
            min="0"
            step="any"
            className="eco-input"
            value={value.equivalencia}
            onChange={(event) => onChange({ equivalencia: event.target.value })}
          />
        </label>
      )}
      <label className="form-field">
        Precio de venta
        <input type="number" min="0" step="1" className="eco-input" value={value.precio} onChange={(event) => onChange({ precio: event.target.value })} />
      </label>
      <label className="form-field">
        Costo (opcional)
        <input type="number" min="0" step="1" className="eco-input" value={value.costo} onChange={(event) => onChange({ costo: event.target.value })} />
      </label>
    </div>
  )
}

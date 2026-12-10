'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Bell } from 'lucide-react'
import { INVENTORY_KEY, fetchInventoryData } from '@/lib/ecolimpieza/data'
import { formatStock, stockStatus, stockStatusLabel, toUnidad } from '@/lib/ecolimpieza/units'

export function NotificationsButton({ onNavigate }: { onNavigate: (section: string) => void }) {
  const [open, setOpen] = useState(false)
  const { data, error } = useSWR(INVENTORY_KEY, fetchInventoryData)
  const alertas = (data?.productos ?? []).filter((producto) => producto.activo && stockStatus(producto) !== 'ok')

  return (
    <div className="notif-wrap">
      <button
        type="button"
        className="icon-btn"
        aria-label={`Notificaciones: ${alertas.length} alertas de inventario`}
        aria-expanded={open}
        aria-controls="notificaciones-panel"
        onClick={() => setOpen((current) => !current)}
      >
        <Bell size={17} />
        {alertas.length > 0 && (
          <span className="notif-dot" aria-hidden="true">
            {alertas.length}
          </span>
        )}
      </button>
      {open && (
        <section id="notificaciones-panel" className="notif-popover" aria-labelledby="notificaciones-title">
          <p id="notificaciones-title" className="notif-title">
            Bajo inventario
          </p>
          {error && (
            <p role="alert" className="form-error">
              No pudimos cargar las alertas.
            </p>
          )}
          {!data && !error && <p className="muted-note">Cargando…</p>}
          {data && alertas.length === 0 && <p className="muted-note">Sin alertas de stock.</p>}
          {alertas.length > 0 && (
            <ul className="notif-list">
              {alertas.map((producto) => {
                const status = stockStatus(producto)
                return (
                  <li key={producto.id}>
                    <span>
                      <b>{producto.nombre}</b>{' '}
                      <span className={`stock-badge stock-${status}`}>{stockStatusLabel(status)}</span>
                    </span>
                    <small>{formatStock(producto.stock_actual, toUnidad(producto.unidad_base))}</small>
                  </li>
                )
              })}
            </ul>
          )}
          <button
            type="button"
            className="ghost-btn"
            onClick={() => {
              setOpen(false)
              onNavigate('Productos e inventario')
            }}
          >
            Ver inventario
          </button>
        </section>
      )}
    </div>
  )
}

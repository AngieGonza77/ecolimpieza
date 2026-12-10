'use client'

import { useEffect } from 'react'
import { LogOut, X, type LucideIcon } from 'lucide-react'

export type SheetSection = { id: string; icon: LucideIcon }

export function MobileMoreSheet({
  sections,
  onNavigate,
  onSignOut,
  onClose,
}: {
  sections: SheetSection[]
  onNavigate: (section: string) => void
  onSignOut: () => void
  onClose: () => void
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="sheet-layer">
      <button type="button" className="sheet-backdrop" aria-label="Cerrar menú" onClick={onClose} />
      <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="mas-title">
        <div className="sheet-head">
          <h2 id="mas-title">Más opciones</h2>
          <button type="button" className="icon-btn" aria-label="Cerrar menú" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <nav className="sheet-list" aria-label="Secciones">
          {sections.map(({ id, icon: Icon }) => (
            <button key={id} type="button" onClick={() => onNavigate(id)}>
              <Icon size={18} />
              <span>{id}</span>
            </button>
          ))}
        </nav>
        <button type="button" className="sheet-signout" onClick={onSignOut}>
          <LogOut size={18} /> Cerrar sesión
        </button>
      </section>
    </div>
  )
}

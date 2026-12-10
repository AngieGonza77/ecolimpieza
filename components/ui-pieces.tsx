import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'

export function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">e</div>
      <strong>
        Eco<span>limpieza</span>
      </strong>
    </div>
  )
}

export function Metric({ icon, title, value, note }: { icon: ReactNode; title: string; value: string; note: string }) {
  return (
    <article className="metric">
      <div className="metric-head">
        <span>{title}</span>
        <div className="metric-icon">{icon}</div>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-note">{note}</div>
    </article>
  )
}

export function Quick({ icon, title, sub, onClick }: { icon: ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" className="quick-item" onClick={onClick}>
      <div className="metric-icon">{icon}</div>
      <div>
        <b>{title}</b>
        <span>{sub}</span>
      </div>
      <ChevronRight className="quick-arrow" size={16} />
    </button>
  )
}

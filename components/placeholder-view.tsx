import { Sparkles } from 'lucide-react'

export function PlaceholderView({ title }: { title: string }) {
  return (
    <section className="panel" aria-labelledby="modulo-title">
      <div className="panel-title">
        <h2 id="modulo-title">{title}</h2>
      </div>
      <div className="empty-state">
        <div className="empty-icon">
          <Sparkles size={20} />
        </div>
        <h3>Módulo en preparación</h3>
        <p>Esta sección se conectará a tus datos en la siguiente etapa.</p>
      </div>
    </section>
  )
}

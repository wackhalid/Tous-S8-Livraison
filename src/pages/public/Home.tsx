import { Link } from 'react-router-dom'
import { getBusinessSettings } from '../../lib/store'
import Button from '../../components/Button'
import { SERVICE_TYPE_ICONS, SERVICE_TYPE_LABELS } from '../../types'

export default function Home() {
  const biz = getBusinessSettings()

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line px-6 py-5">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo.jpg" alt={biz.business_name} className="h-9 w-9 rounded-lg object-cover" />
            <span className="font-display text-lg font-semibold">{biz.business_name}</span>
          </div>
          <Link to="/track" className="text-sm font-medium text-slate-soft hover:text-ink">
            Suivre →
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-6 py-12">
        <div className="mb-2 font-mono text-xs uppercase tracking-[0.25em] text-amber">Coursier moto · {biz.service_areas[0]}</div>
        <h1 className="font-display text-4xl font-bold leading-tight">{biz.tagline}</h1>
        <p className="mt-4 text-slate-soft">
          Restaurant, supermarché, pharmacie, pressing, marché, factures ou démarches administratives : un seul livreur pour toutes vos courses. Prix affiché avant de confirmer.
        </p>

        <div className="mt-8">
          <Link to="/request-delivery">
            <Button className="w-full py-4 text-base">Demander une course</Button>
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-4 gap-2 text-center">
          {(['restaurant', 'supermarche', 'pharmacie', 'pressing', 'marche', 'facture', 'administration', 'autre'] as const).map((t) => (
            <div key={t} className="rounded-xl border border-line bg-white p-2">
              <div className="text-lg">{SERVICE_TYPE_ICONS[t]}</div>
              <div className="mt-1 text-[10px] leading-tight text-slate-soft">{SERVICE_TYPE_LABELS[t]}</div>
            </div>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-line bg-white p-4">
            <div className="text-xs uppercase tracking-wide text-slate-soft">Horaires</div>
            <div className="mt-1 font-semibold">{biz.working_hours.open} – {biz.working_hours.close}</div>
            <div className="text-sm text-slate-soft">{biz.working_hours.days}</div>
          </div>
          <div className="rounded-xl border border-line bg-white p-4">
            <div className="text-xs uppercase tracking-wide text-slate-soft">Zones</div>
            <div className="mt-1 font-semibold">{biz.service_areas.slice(0, 2).join(', ')}</div>
            <div className="text-sm text-slate-soft">{biz.service_areas.length > 2 ? `+${biz.service_areas.length - 2} autres` : ''}</div>
          </div>
        </div>

        <div className="mt-8 flex gap-3">
          <a href={`tel:${biz.phone}`} className="flex-1">
            <Button variant="ghost" className="w-full">Appeler</Button>
          </a>
          <a href={`https://wa.me/${biz.whatsapp.replace('+', '')}`} target="_blank" rel="noreferrer" className="flex-1">
            <Button variant="secondary" className="w-full">WhatsApp</Button>
          </a>
        </div>
      </main>

      <footer className="border-t border-line px-6 py-6 text-center text-xs text-slate-soft">
        <Link to="/admin/login" className="hover:text-ink">Espace livreur</Link>
      </footer>
    </div>
  )
}

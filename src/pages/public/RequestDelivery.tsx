import { useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { createDeliveryRequest, getBusinessSettings, previewPrice } from '../../lib/store'
import Button from '../../components/Button'
import type { ServiceType } from '../../types'
import { SERVICE_TYPE_ICONS, SERVICE_TYPE_LABELS } from '../../types'

const SERVICE_TYPES: ServiceType[] = ['restaurant', 'supermarche', 'facture', 'pressing', 'marche', 'pharmacie', 'administration', 'autre']

export default function RequestDelivery() {
  const navigate = useNavigate()
  const biz = getBusinessSettings()

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    service_type: 'restaurant' as ServiceType,
    pickup_address: '',
    delivery_address: '',
    item_description: '',
    pickup_date: new Date().toISOString().slice(0, 10),
    pickup_time_window: '',
    notes: '',
    is_urgent: false,
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canPreview = form.pickup_address.trim().length > 3 && form.delivery_address.trim().length > 3

  const price = useMemo(() => {
    if (!canPreview) return null
    return previewPrice(form.pickup_address, form.delivery_address, form.pickup_time_window || '12:00', form.is_urgent)
  }, [form.pickup_address, form.delivery_address, form.pickup_time_window, form.is_urgent, canPreview])

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!form.customer_name || !form.customer_phone || !form.pickup_address || !form.delivery_address || !form.pickup_time_window) {
      setError('Merci de remplir tous les champs obligatoires.')
      return
    }
    setSubmitting(true)
    const delivery = createDeliveryRequest(form)
    setSubmitting(false)
    navigate(`/order/${delivery.order_number}`)
  }

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line px-6 py-5">
        <div className="mx-auto max-w-lg">
          <Link to="/" className="text-sm text-slate-soft hover:text-ink">← {biz.business_name}</Link>
          <h1 className="mt-2 font-display text-2xl font-bold">Demander une livraison</h1>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-6 py-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="Nom complet *">
            <input
              className="input"
              value={form.customer_name}
              onChange={(e) => set('customer_name', e.target.value)}
              placeholder="Votre nom"
            />
          </Field>

          <Field label="Téléphone / WhatsApp *">
            <input
              className="input"
              value={form.customer_phone}
              onChange={(e) => set('customer_phone', e.target.value)}
              placeholder="+212 6 12 34 56 78"
            />
          </Field>

          <div>
            <span className="mb-2 block text-sm font-medium text-ink">Type de course *</span>
            <div className="grid grid-cols-2 gap-2">
              {SERVICE_TYPES.map((type) => (
                <button
                  type="button"
                  key={type}
                  onClick={() => set('service_type', type)}
                  className={`flex items-center gap-2 rounded-xl border p-3 text-left text-sm font-medium transition ${
                    form.service_type === type
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line bg-white text-ink hover:border-amber'
                  }`}
                >
                  <span className="text-lg">{SERVICE_TYPE_ICONS[type]}</span>
                  <span>{SERVICE_TYPE_LABELS[type]}</span>
                </button>
              ))}
            </div>
          </div>

          <Field label="Où récupérer / où faire la course *">
            <input
              className="input"
              value={form.pickup_address}
              onChange={(e) => set('pickup_address', e.target.value)}
              placeholder="Ex : Pharmacie Guéliz, Restaurant X, Marché Jeliz..."
            />
          </Field>

          <Field label="Où livrer *">
            <input
              className="input"
              value={form.delivery_address}
              onChange={(e) => set('delivery_address', e.target.value)}
              placeholder="Ex : Résidence Al Andalous, Guéliz"
            />
          </Field>

          <Field label="Détails de la course">
            <input
              className="input"
              value={form.item_description}
              onChange={(e) => set('item_description', e.target.value)}
              placeholder="Ex : 2kg tomates + oignons, ordonnance à récupérer, facture Lydec..."
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Date de retrait *">
              <input
                type="date"
                className="input"
                value={form.pickup_date}
                onChange={(e) => set('pickup_date', e.target.value)}
              />
            </Field>
            <Field label="Heure souhaitée *">
              <input
                type="time"
                className="input"
                value={form.pickup_time_window}
                onChange={(e) => set('pickup_time_window', e.target.value)}
              />
            </Field>
          </div>

          <Field label="Notes (optionnel)">
            <textarea
              className="input min-h-[80px]"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="Étage, code porte, instructions..."
            />
          </Field>

          <label className="flex items-center gap-3 rounded-xl border border-line bg-white p-4">
            <input
              type="checkbox"
              className="h-5 w-5 accent-amber"
              checked={form.is_urgent}
              onChange={(e) => set('is_urgent', e.target.checked)}
            />
            <div>
              <div className="text-sm font-semibold">Livraison urgente</div>
              <div className="text-xs text-slate-soft">Priorité sur les autres commandes</div>
            </div>
          </label>

          {price && (
            <div className="rounded-xl border border-ink bg-ink p-5 text-paper">
              <div className="text-xs uppercase tracking-wide text-white/50">Prix estimé</div>
              <div className="mt-1 font-display text-3xl font-bold text-amber">
                {price.total} <span className="text-base font-medium text-white/60">{biz.currency}</span>
              </div>
              <div className="mt-2 space-y-0.5 text-xs text-white/50">
                <div>Distance estimée : {price.distance_km} km</div>
                {price.night_surcharge > 0 && <div>Supplément nuit inclus</div>}
                {price.urgent_surcharge > 0 && <div>Supplément urgence inclus</div>}
              </div>
            </div>
          )}

          {error && <div className="rounded-lg bg-alert/10 p-3 text-sm text-alert">{error}</div>}

          <Button type="submit" disabled={submitting} className="w-full py-4 text-base">
            {submitting ? 'Envoi...' : 'Confirmer la demande'}
          </Button>
        </form>
      </main>

      <style>{`.input { width: 100%; border: 1px solid #E4E0D8; background: white; border-radius: 0.75rem; padding: 0.75rem 1rem; font-size: 0.95rem; } .input:focus { outline: 2px solid #FFB020; border-color: transparent; }`}</style>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
    </label>
  )
}

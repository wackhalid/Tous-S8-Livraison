import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  getBusinessSettings,
  getDeliveryByOrderNumber,
  recordPayment,
  updateDeliveryStatus,
} from '../../lib/store'
import type { DeliveryStatus, PaymentMethod } from '../../types'
import { SERVICE_TYPE_LABELS, STATUS_LABELS, STATUS_ORDER } from '../../types'
import StatusBadge from '../../components/StatusBadge'
import Button from '../../components/Button'
import WhatsappButton from '../../components/WhatsappButton'
import NavigateButton from '../../components/NavigateButton'
import { buildWhatsappMessage } from '../../data/whatsappTemplates'

export default function OrderDetail() {
  const { orderNumber = '' } = useParams()
  const biz = getBusinessSettings()
  const [, forceRerender] = useState(0)
  const delivery = getDeliveryByOrderNumber(orderNumber)

  if (!delivery) {
    return (
      <div>
        <Link to="/admin/orders" className="text-sm text-slate-soft">← Commandes</Link>
        <p className="mt-4 text-sm text-slate-soft">Commande introuvable.</p>
      </div>
    )
  }

  const currentIdx = STATUS_ORDER.indexOf(delivery.status)
  const nextStatus: DeliveryStatus | null = currentIdx >= 0 && currentIdx < STATUS_ORDER.length - 1 ? STATUS_ORDER[currentIdx + 1] : null

  function setStatus(status: DeliveryStatus) {
    updateDeliveryStatus(orderNumber, status)
    forceRerender((n) => n + 1)
  }

  function pay(method: PaymentMethod, status: 'pending' | 'paid') {
    recordPayment(orderNumber, method, status)
    forceRerender((n) => n + 1)
  }

  return (
    <div>
      <Link to="/admin/orders" className="text-sm text-slate-soft hover:text-ink">← Commandes</Link>

      <div className="mt-3 flex items-center justify-between">
        <h1 className="font-mono text-xl font-bold">{delivery.order_number}</h1>
        <StatusBadge status={delivery.status} />
      </div>

      <div className="mt-4 rounded-xl border border-line bg-white p-4 text-sm">
        <Row label="Type de course" value={SERVICE_TYPE_LABELS[delivery.service_type]} />
        <Row label="Client" value={delivery.customer_name} />
        <Row label="Téléphone" value={delivery.customer_phone} />
        <Row label="Départ" value={delivery.pickup_address} />
        <Row label="Arrivée" value={delivery.delivery_address} />
        <Row label="Objet" value={delivery.item_description || '—'} />
        <Row label="Date" value={`${delivery.pickup_date} — ${delivery.pickup_time_window}`} />
        <Row label="Distance" value={`${delivery.distance_km} km`} />
        <Row label="Prix" value={`${delivery.price} ${biz.currency}`} />
        {delivery.notes && <Row label="Notes" value={delivery.notes} />}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <NavigateButton address={delivery.pickup_address} label="Naviguer : départ" />
        <NavigateButton address={delivery.delivery_address} label="Naviguer : client" />
      </div>

      {delivery.status !== 'cancelled' && delivery.status !== 'delivered' && (
        <div className="mt-4 flex gap-3">
          {nextStatus && (
            <Button onClick={() => setStatus(nextStatus)} className="flex-1">
              Marquer : {STATUS_LABELS[nextStatus]}
            </Button>
          )}
          <Button variant="danger" onClick={() => setStatus('cancelled')}>Annuler</Button>
        </div>
      )}

      <div className="mt-4">
        <WhatsappButton
          phone={delivery.customer_phone}
          message={buildWhatsappMessage(delivery.status, delivery.customer_name, delivery.order_number)}
        />
      </div>

      <div className="mt-6">
        <h2 className="font-display text-lg font-semibold">Paiement</h2>
        {delivery.payment ? (
          <div className="mt-2 rounded-xl border border-line bg-white p-4 text-sm">
            <Row label="Montant" value={`${delivery.payment.amount} ${biz.currency}`} />
            <Row label="Méthode" value={methodLabel(delivery.payment.method)} />
            <Row label="Statut" value={delivery.payment.status === 'paid' ? 'Payé' : 'En attente'} />
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="ghost" onClick={() => pay('cash', 'paid')}>Espèces — reçu</Button>
            <Button variant="ghost" onClick={() => pay('transfer', 'paid')}>Virement — reçu</Button>
            <Button variant="ghost" onClick={() => pay('online', 'paid')}>En ligne — reçu</Button>
            <Button variant="ghost" onClick={() => pay('cash', 'pending')}>À encaisser</Button>
          </div>
        )}
      </div>
    </div>
  )
}

function methodLabel(m: PaymentMethod) {
  return { cash: 'Espèces', transfer: 'Virement', online: 'Paiement en ligne', other: 'Autre' }[m]
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <span className="text-slate-soft">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  )
}

import type {
  BusinessSettings,
  Customer,
  Delivery,
  DeliveryRequestInput,
  DeliveryStatus,
  Payment,
  PaymentMethod,
  PricingSettings,
} from '../types'
import { calculatePrice, estimateDistanceKm } from './pricing'

// ---------------------------------------------------------------------------
// This module is the ONLY place the rest of the app talks to for data.
// Today it's backed by localStorage so the whole flow works standalone.
// Once Supabase is wired (env keys set + schema.sql run), swap the bodies of
// these functions for `supabase.from(...)` calls — the signatures below are
// already shaped to match the schema, so pages won't need to change.
// ---------------------------------------------------------------------------

const LS_KEY = 'atlas_livraison_v1'

interface DB {
  business: BusinessSettings
  pricing: PricingSettings
  customers: Customer[]
  deliveries: Delivery[]
  orderSeq: number
}

function seed(): DB {
  return {
    business: {
      business_name: "Tout S'8 Delivery",
      tagline: 'Toutes vos courses, un seul livreur',
      phone: '+212600000000',
      whatsapp: '+212600000000',
      working_hours: { open: '08:00', close: '21:00', days: 'Lun–Sam' },
      service_areas: ['Marrakech', 'Guéliz', 'Hivernage', 'Médina', 'Palmeraie', 'Targa'],
      currency: 'MAD',
    },
    pricing: {
      base_price: 20,
      included_km: 5,
      price_per_km: 5,
      min_price: 20,
      night_surcharge: 0,
      night_start: '22:00',
      night_end: '07:00',
      urgent_surcharge: 0,
    },
    customers: [],
    deliveries: [],
    orderSeq: 0,
  }
}

function load(): DB {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return seed()
    return JSON.parse(raw) as DB
  } catch {
    return seed()
  }
}

function save(db: DB) {
  localStorage.setItem(LS_KEY, JSON.stringify(db))
}

let db = load()

function persistAndReturn<T>(value: T): T {
  save(db)
  return value
}

// --- Business settings ------------------------------------------------

export function getBusinessSettings(): BusinessSettings {
  return db.business
}

export function updateBusinessSettings(patch: Partial<BusinessSettings>): BusinessSettings {
  db.business = { ...db.business, ...patch }
  return persistAndReturn(db.business)
}

// --- Pricing settings ---------------------------------------------------

export function getPricingSettings(): PricingSettings {
  return db.pricing
}

export function updatePricingSettings(patch: Partial<PricingSettings>): PricingSettings {
  db.pricing = { ...db.pricing, ...patch }
  return persistAndReturn(db.pricing)
}

// --- Order numbers --------------------------------------------------------

function nextOrderNumber(): string {
  db.orderSeq += 1
  const year = new Date().getFullYear()
  return `DEL-${year}-${String(db.orderSeq).padStart(4, '0')}`
}

// --- Price preview (used live on the request form, before submit) --------

export function previewPrice(pickup: string, dropoff: string, timeWindow: string, isUrgent: boolean) {
  const distance = estimateDistanceKm(pickup, dropoff)
  return calculatePrice(distance, timeWindow, isUrgent, db.pricing)
}

// --- Customers --------------------------------------------------------

function findOrCreateCustomer(name: string, phone: string): Customer {
  let c = db.customers.find((x) => x.phone === phone)
  if (!c) {
    c = {
      id: crypto.randomUUID(),
      name,
      phone,
      created_at: new Date().toISOString(),
      deliveries_count: 0,
      total_spent: 0,
    }
    db.customers.push(c)
  }
  return c
}

function recomputeCustomerStats(customerId: string) {
  const c = db.customers.find((x) => x.id === customerId)
  if (!c) return
  const orders = db.deliveries.filter((d) => d.customer_id === customerId)
  const delivered = orders.filter((d) => d.status === 'delivered')
  c.deliveries_count = delivered.length
  c.total_spent = delivered.reduce((sum, d) => sum + d.price, 0)
  c.last_delivery_at = orders.sort((a, b) => b.created_at.localeCompare(a.created_at))[0]?.created_at
}

export function listCustomers(): Customer[] {
  return [...db.customers].sort((a, b) => (b.last_delivery_at ?? '').localeCompare(a.last_delivery_at ?? ''))
}

// --- Deliveries -----------------------------------------------------------

export function createDeliveryRequest(input: DeliveryRequestInput): Delivery {
  const breakdown = previewPrice(
    input.pickup_address,
    input.delivery_address,
    input.pickup_time_window,
    input.is_urgent
  )
  const customer = findOrCreateCustomer(input.customer_name, input.customer_phone)

  const delivery: Delivery = {
    id: crypto.randomUUID(),
    order_number: nextOrderNumber(),
    customer_id: customer.id,
    customer_name: input.customer_name,
    customer_phone: input.customer_phone,
    service_type: input.service_type,
    pickup_address: input.pickup_address,
    delivery_address: input.delivery_address,
    item_description: input.item_description,
    pickup_date: input.pickup_date,
    pickup_time_window: input.pickup_time_window,
    notes: input.notes,
    distance_km: breakdown.distance_km,
    price: breakdown.total,
    is_urgent: input.is_urgent,
    is_night: breakdown.is_night,
    status: 'new',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  db.deliveries.unshift(delivery)
  recomputeCustomerStats(customer.id)
  return persistAndReturn(delivery)
}

export function getDeliveryByOrderNumber(orderNumber: string): Delivery | undefined {
  return db.deliveries.find((d) => d.order_number.toLowerCase() === orderNumber.trim().toLowerCase())
}

export interface DeliveryFilters {
  status?: DeliveryStatus | 'all'
  search?: string // matches order number, customer name, or phone
  date?: string // ISO date
}

export function listDeliveries(filters: DeliveryFilters = {}): Delivery[] {
  let results = [...db.deliveries]
  if (filters.status && filters.status !== 'all') {
    results = results.filter((d) => d.status === filters.status)
  }
  if (filters.date) {
    results = results.filter((d) => d.pickup_date === filters.date)
  }
  if (filters.search) {
    const q = filters.search.toLowerCase()
    results = results.filter(
      (d) =>
        d.order_number.toLowerCase().includes(q) ||
        d.customer_name.toLowerCase().includes(q) ||
        d.customer_phone.includes(q)
    )
  }
  return results.sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function updateDeliveryStatus(orderNumber: string, status: DeliveryStatus): Delivery | undefined {
  const d = db.deliveries.find((x) => x.order_number === orderNumber)
  if (!d) return undefined
  d.status = status
  d.updated_at = new Date().toISOString()
  if (d.customer_id) recomputeCustomerStats(d.customer_id)
  persistAndReturn(d)
  return d
}

// --- Payments ---------------------------------------------------------

export function recordPayment(orderNumber: string, method: PaymentMethod, status: 'pending' | 'paid'): Delivery | undefined {
  const d = db.deliveries.find((x) => x.order_number === orderNumber)
  if (!d) return undefined
  const payment: Payment = {
    id: crypto.randomUUID(),
    delivery_id: d.id,
    amount: d.price,
    method,
    status,
    paid_at: status === 'paid' ? new Date().toISOString() : undefined,
  }
  d.payment = payment
  persistAndReturn(d)
  return d
}

// --- Revenue / dashboard aggregates ----------------------------------

function startOfDay(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}
function startOfWeek(d: Date) {
  const x = startOfDay(d)
  const day = x.getDay() === 0 ? 7 : x.getDay() // Monday-start week
  x.setDate(x.getDate() - (day - 1))
  return x
}
function startOfMonth(d: Date) {
  const x = startOfDay(d)
  x.setDate(1)
  return x
}

export function getDashboardStats() {
  const now = new Date()
  const delivered = db.deliveries.filter((d) => d.status === 'delivered')
  const sumSince = (since: Date) =>
    delivered
      .filter((d) => new Date(d.updated_at) >= since)
      .reduce((sum, d) => sum + d.price, 0)

  return {
    newCount: db.deliveries.filter((d) => d.status === 'new').length,
    acceptedCount: db.deliveries.filter((d) => d.status === 'accepted').length,
    pickedUpCount: db.deliveries.filter((d) => d.status === 'picked_up').length,
    onTheWayCount: db.deliveries.filter((d) => d.status === 'on_the_way').length,
    deliveredCount: delivered.length,
    cancelledCount: db.deliveries.filter((d) => d.status === 'cancelled').length,
    todayCount: db.deliveries.filter((d) => d.pickup_date === now.toISOString().slice(0, 10)).length,
    todayRevenue: sumSince(startOfDay(now)),
    weekRevenue: sumSince(startOfWeek(now)),
    monthRevenue: sumSince(startOfMonth(now)),
    totalRevenue: delivered.reduce((sum, d) => sum + d.price, 0),
  }
}

// --- Dev convenience: seed a couple of demo orders on first load ---------

export function seedDemoDataIfEmpty() {
  if (db.deliveries.length > 0) return
  createDeliveryRequest({
    customer_name: 'Yassine Benali',
    customer_phone: '+212612345678',
    service_type: 'pharmacie',
    pickup_address: 'Pharmacie Guéliz, Avenue Mohammed V',
    delivery_address: 'Résidence Al Andalous, Guéliz',
    item_description: 'Ordonnance + médicaments',
    pickup_date: new Date().toISOString().slice(0, 10),
    pickup_time_window: '11:00',
    is_urgent: false,
  })
  updateDeliveryStatus('DEL-' + new Date().getFullYear() + '-0001', 'delivered')
  createDeliveryRequest({
    customer_name: 'Salma Idrissi',
    customer_phone: '+212661112233',
    service_type: 'marche',
    pickup_address: 'Marché Jeliz, Guéliz',
    delivery_address: 'Riad Kheirredine, Médina',
    item_description: 'Légumes et fruits de saison',
    pickup_date: new Date().toISOString().slice(0, 10),
    pickup_time_window: '15:30',
    is_urgent: true,
  })
}

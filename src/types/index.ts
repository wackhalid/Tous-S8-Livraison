export type DeliveryStatus =
  | 'new'
  | 'accepted'
  | 'picked_up'
  | 'on_the_way'
  | 'delivered'
  | 'cancelled'

export const STATUS_ORDER: DeliveryStatus[] = [
  'new',
  'accepted',
  'picked_up',
  'on_the_way',
  'delivered',
]

export const STATUS_LABELS: Record<DeliveryStatus, string> = {
  new: 'Nouvelle demande',
  accepted: 'Acceptée',
  picked_up: 'Récupérée',
  on_the_way: 'En route',
  delivered: 'Livrée',
  cancelled: 'Annulée',
}

export type PaymentMethod = 'cash' | 'transfer' | 'online' | 'other'
export type PaymentStatusType = 'pending' | 'paid'

export type ServiceType =
  | 'restaurant'
  | 'supermarche'
  | 'facture'
  | 'pressing'
  | 'marche'
  | 'pharmacie'
  | 'administration'
  | 'autre'

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  restaurant: 'Restaurant',
  supermarche: 'Supermarché',
  facture: 'Paiement de factures',
  pressing: 'Pressing (aller-retour)',
  marche: 'Marché — légumes & fruits',
  pharmacie: 'Pharmacie',
  administration: 'Démarche administrative',
  autre: 'Autre course',
}

export const SERVICE_TYPE_ICONS: Record<ServiceType, string> = {
  restaurant: '🍽️',
  supermarche: '🛒',
  facture: '🧾',
  pressing: '👔',
  marche: '🥬',
  pharmacie: '💊',
  administration: '🏛️',
  autre: '📦',
}

export interface PricingSettings {
  base_price: number
  included_km: number
  price_per_km: number
  min_price: number
  night_surcharge: number
  night_start: string // "21:00"
  night_end: string // "07:00"
  urgent_surcharge: number
}

export interface BusinessSettings {
  business_name: string
  logo_url?: string
  tagline: string
  phone: string
  whatsapp: string
  working_hours: { open: string; close: string; days: string }
  service_areas: string[]
  currency: string
}

export interface Customer {
  id: string
  name: string
  phone: string
  notes?: string
  created_at: string
  deliveries_count: number
  total_spent: number
  last_delivery_at?: string
}

export interface Payment {
  id: string
  delivery_id: string
  amount: number
  method: PaymentMethod
  status: PaymentStatusType
  paid_at?: string
}

export interface Delivery {
  id: string
  order_number: string
  customer_id?: string
  customer_name: string
  customer_phone: string
  service_type: ServiceType
  pickup_address: string
  delivery_address: string
  item_description: string
  pickup_date: string // ISO date
  pickup_time_window: string
  notes?: string
  distance_km: number
  price: number
  is_urgent: boolean
  is_night: boolean
  status: DeliveryStatus
  created_at: string
  updated_at: string
  payment?: Payment
}

export interface DeliveryRequestInput {
  customer_name: string
  customer_phone: string
  service_type: ServiceType
  pickup_address: string
  delivery_address: string
  item_description: string
  pickup_date: string
  pickup_time_window: string
  notes?: string
  is_urgent: boolean
}

import type { PricingSettings } from '../types'

/**
 * Straight-line (haversine) distance in km between two addresses.
 * v1 has no geocoding, so we fake a plausible distance from the address
 * strings deterministically — this keeps the demo usable end-to-end.
 * Swap this for Google Distance Matrix once VITE_GOOGLE_MAPS_API_KEY is set;
 * nothing else in the app needs to change.
 */
export function estimateDistanceKm(pickup: string, dropoff: string): number {
  const seed = (pickup + dropoff).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  const km = 1.5 + (seed % 97) / 8 // ~1.5km to ~13.6km
  return Math.round(km * 10) / 10
}

export function isNightTime(timeWindow: string, night_start: string, night_end: string): boolean {
  // timeWindow like "18:00" or "18:00-19:00"; check its start hour
  const hourStr = timeWindow.split('-')[0].trim().split(':')[0]
  const hour = parseInt(hourStr, 10)
  if (isNaN(hour)) return false
  const startHour = parseInt(night_start.split(':')[0], 10)
  const endHour = parseInt(night_end.split(':')[0], 10)
  if (startHour > endHour) {
    // wraps past midnight, e.g. 21:00 -> 07:00
    return hour >= startHour || hour < endHour
  }
  return hour >= startHour && hour < endHour
}

export interface PriceBreakdown {
  distance_km: number
  base_price: number
  extra_km_charge: number
  night_surcharge: number
  urgent_surcharge: number
  subtotal_before_min: number
  total: number
  is_night: boolean
}

export function calculatePrice(
  distanceKm: number,
  timeWindow: string,
  isUrgent: boolean,
  settings: PricingSettings
): PriceBreakdown {
  const isNight = isNightTime(timeWindow, settings.night_start, settings.night_end)
  const extraKm = Math.max(0, distanceKm - settings.included_km)
  const extraKmCharge = Math.round(extraKm * settings.price_per_km * 100) / 100

  let subtotal = settings.base_price + extraKmCharge
  const belowMin = subtotal < settings.min_price
  if (belowMin) subtotal = settings.min_price

  const nightSurcharge = isNight ? settings.night_surcharge : 0
  const urgentSurcharge = isUrgent ? settings.urgent_surcharge : 0
  const total = Math.round((subtotal + nightSurcharge + urgentSurcharge) * 100) / 100

  return {
    distance_km: distanceKm,
    base_price: settings.base_price,
    extra_km_charge: extraKmCharge,
    night_surcharge: nightSurcharge,
    urgent_surcharge: urgentSurcharge,
    subtotal_before_min: subtotal,
    total,
    is_night: isNight,
  }
}

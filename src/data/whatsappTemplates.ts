import type { DeliveryStatus } from '../types'

export const whatsappTemplates: Partial<Record<DeliveryStatus, string>> = {
  new: 'Bonjour {name}, votre demande de livraison {order_number} a bien été reçue. Nous vous confirmons rapidement. Merci de votre confiance — Atlas Livraison.',
  accepted: 'Bonjour {name}, votre livraison {order_number} a été acceptée. Notre livreur passera récupérer votre colis à l\'heure prévue.',
  picked_up: 'Bonjour {name}, votre colis pour la commande {order_number} a été récupéré. Il est maintenant en route.',
  on_the_way: 'Bonjour {name}, votre livraison {order_number} est en route. Le livreur arrive bientôt.',
  delivered: 'Bonjour {name}, votre livraison {order_number} a été effectuée avec succès. Merci d\'avoir choisi Atlas Livraison !',
  cancelled: 'Bonjour {name}, votre livraison {order_number} a été annulée. N\'hésitez pas à nous contacter pour plus d\'informations.',
}

export function buildWhatsappMessage(
  status: DeliveryStatus,
  name: string,
  orderNumber: string
): string {
  const template = whatsappTemplates[status] ?? ''
  return template.replace('{name}', name).replace(/{order_number}/g, orderNumber)
}

export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/[^0-9+]/g, '').replace(/^0/, '212')
  return `https://wa.me/${digits.replace('+', '')}?text=${encodeURIComponent(message)}`
}

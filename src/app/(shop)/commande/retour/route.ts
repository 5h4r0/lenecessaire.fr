import { redirect } from 'next/navigation'
import { checkOrder, clearPaidCart, refreshShop } from '@/lib/shop'

/**
 * Retour de Stripe. Le panier est vidé ici, avant tout affichage : le faire depuis
 * le navigateur laissait les articles payés à un client parti trop vite. Ouvrir
 * cette adresse sans avoir payé ne change rien.
 */
export async function GET() {
  const { released } = await checkOrder()
  if (released) refreshShop()
  await clearPaidCart()
  redirect('/commande')
}

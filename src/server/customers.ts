import 'server-only'
import { db } from './db'

export type Customer = {
  email: string
  name: string
  phone: string
  /** Dernière adresse de livraison, vide si tout a été retiré sur place. */
  address: string
  /** Numéros de commande, du plus récent au plus ancien. */
  orders: number[]
  refunded: number
  /** Sans les commandes remboursées. */
  spentCents: number
  lastOrderAt: Date
}

/**
 * Clients de la boutique, déduits des commandes payées : rien n'est copié, donc
 * rien ne peut se désaccorder. Un client est une adresse e-mail, sans tenir compte
 * des majuscules ; son nom, son téléphone et son adresse sont les derniers donnés.
 */
export const listCustomers = () =>
  db.$queryRaw<Customer[]>`
    SELECT lower(email) AS email,
      (array_agg(name ORDER BY created_at DESC))[1] AS name,
      coalesce((array_agg(phone ORDER BY created_at DESC) FILTER (WHERE phone <> ''))[1], '')
        AS phone,
      coalesce((array_agg(address || ', ' || postal_code || ' ' || city ORDER BY created_at DESC)
        FILTER (WHERE address <> ''))[1], '') AS address,
      array_agg(number ORDER BY created_at DESC) AS orders,
      (count(*) FILTER (WHERE status = 'REFUNDED'))::int AS refunded,
      coalesce(sum(total_cents) FILTER (WHERE status <> 'REFUNDED'), 0)::int AS "spentCents",
      max(created_at) AS "lastOrderAt"
    FROM orders
    WHERE status NOT IN ('PENDING', 'CANCELLED')
    GROUP BY lower(email)
    ORDER BY max(created_at) DESC
    LIMIT 500`

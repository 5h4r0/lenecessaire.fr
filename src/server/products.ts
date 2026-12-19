import 'server-only'
import { z } from 'zod'
import { UserError } from '@/core/errors'
import { findPlaceholders } from '@/core/placeholders'
import { priceSchema } from '@/core/shop'
import { slugify } from '@/core/slug'
import { db } from './db'

const stockSchema = z
  .string()
  .trim()
  .regex(/^\d{0,5}$/, 'Stock attendu : un nombre, ou rien s’il n’est pas suivi.')
  .transform((value) => (value === '' ? null : Number(value)))

export const productSchema = z.object({
  name: z.string().trim().min(1, 'Le nom est obligatoire.').max(120),
  category: z.string().trim().max(60),
  description: z.string().trim().max(5000),
  price: priceSchema,
  stock: stockSchema,
  /** Stock affiché à l'ouverture de la fiche, pour ne pas effacer une vente. */
  previousStock: stockSchema,
  photos: z.array(z.uuid()).max(12),
  online: z.boolean(),
})

const select = {
  id: true,
  slug: true,
  name: true,
  category: true,
  description: true,
  priceCents: true,
  stock: true,
  photos: true,
  online: true,
  updatedAt: true,
} as const

const publicOnly = { online: true, deletedAt: null }

export type ProductData = NonNullable<Awaited<ReturnType<typeof getProduct>>>

export const getProduct = (id: string) =>
  db.product.findFirst({ where: { id, deletedAt: null }, select })

export const listProducts = () =>
  db.product.findMany({
    where: { deletedAt: null },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
    select,
  })

export const listPublicProducts = () =>
  db.product.findMany({
    where: publicOnly,
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
    select,
  })

export const findPublicProduct = (slug: string) =>
  db.product.findFirst({ where: { slug, ...publicOnly }, select })

export const findPublicProducts = (ids: string[]) =>
  db.product.findMany({
    where: { id: { in: ids }, ...publicOnly },
    orderBy: { name: 'asc' },
    select,
  })

async function freeSlug(name: string): Promise<string> {
  const base = slugify(name) || 'produit'
  for (let index = 1; ; index++) {
    const slug = index === 1 ? base : `${base}-${index}`
    if (!(await db.product.findUnique({ where: { slug }, select: { id: true } }))) return slug
  }
}

/** Crée ou modifie. L'adresse reste celle d'origine, pour ne casser aucun lien. */
export async function saveProduct(id: string | null, input: unknown, demo: boolean) {
  const { price, previousStock, stock, ...rest } = productSchema.parse(input)
  if (rest.online && !demo && findPlaceholders([rest.name, rest.description]).length > 0)
    throw new UserError('Il reste des textes d’exemple à remplacer avant la mise en vente.')
  const data = { ...rest, priceCents: price }
  if (id === null)
    return db.product.create({
      data: { ...data, stock, slug: await freeSlug(rest.name) },
      select: { id: true },
    })
  const sameStock = stock === previousStock
  const saved = await db.product.updateMany({
    // Le stock n'est touché que s'il a été modifié ici, et seulement si aucune
    // vente ne l'a changé entre-temps.
    where: { id, deletedAt: null, ...(sameStock ? {} : { stock: previousStock }) },
    data: sameStock ? data : { ...data, stock },
  })
  if (saved.count === 0)
    throw new UserError('Le stock a changé pendant ta saisie (une commande ?). Recharge la page.')
  return { id }
}

export const trashProduct = (id: string) =>
  db.product.update({
    where: { id },
    data: { deletedAt: new Date(), online: false },
    select: { id: true },
  })

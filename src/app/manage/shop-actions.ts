'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { z } from 'zod'
import { UserError } from '@/core/errors'
import { siteSettingsSchema } from '@/core/settings'
import { priceSchema } from '@/core/shop'
import { run } from '@/lib/run'
import { refreshShop } from '@/lib/shop'
import { advanceOrder, notifyProgress } from '@/server/orders'
import { saveProduct, trashProduct } from '@/server/products'
import { getSettings, patchSettings } from '@/server/settings'

const id = z.uuid()

export async function saveProductAction(input: unknown) {
  return run('EDITOR', async () => {
    const data = z.object({ id: id.nullable(), product: z.unknown() }).parse(input)
    const saved = await saveProduct(data.id, data.product, (await getSettings()).demo)
    refreshShop()
    return saved.id
  })
}

export async function trashProductAction(input: unknown) {
  return run('EDITOR', async () => {
    await trashProduct(id.parse(input))
    refreshShop()
    return null
  })
}

export async function advanceOrderAction(input: unknown) {
  return run('EDITOR', async () => {
    const data = z.object({ id, to: z.enum(['PREPARED', 'DONE']) }).parse(input)
    await advanceOrder(data.id, data.to)
    after(() =>
      notifyProgress(data.id).catch((error) => console.error('E-mail non envoyé :', error)),
    )
    revalidatePath('/manage', 'layout')
    return null
  })
}

const shopForm = z.object({
  enabled: z.boolean(),
  pickup: z.boolean(),
  pickupNote: z.string().max(300),
  shipping: z.boolean(),
  shippingPrice: priceSchema,
  freeFrom: z.union([z.literal('').transform(() => null), priceSchema]),
  terms: z.union([z.literal('').transform(() => null), id]),
})

export async function saveShopAction(input: unknown) {
  return run('OWNER', async () => {
    const { shippingPrice, freeFrom, ...data } = shopForm.parse(input)
    if (data.enabled && !(await getSettings()).demo)
      throw new UserError('Pour le moment, la boutique n’ouvre que sur un site de démonstration.')
    if (data.enabled && !data.pickup && !data.shipping)
      throw new UserError('Propose au moins le retrait ou la livraison.')
    await patchSettings({
      shop: siteSettingsSchema.shape.shop.parse({
        ...data,
        shippingCents: shippingPrice,
        freeFromCents: freeFrom,
      }),
    })
    refreshShop()
    return null
  })
}

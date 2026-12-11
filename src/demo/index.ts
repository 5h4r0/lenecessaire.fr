import { BOUTIQUE } from './boutique'
import { MACON } from './macon'
import type { DemoClient } from './types'

/** Faux clients disponibles, par identifiant. */
export const DEMOS: Record<string, DemoClient> = { macon: MACON, boutique: BOUTIQUE }

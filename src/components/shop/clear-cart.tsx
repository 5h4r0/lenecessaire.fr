'use client'

import { useEffect } from 'react'
import { clearPaidCartAction } from '@/app/(shop)/actions'

/** Une page ne peut pas modifier de cookie en s'affichant : on le fait juste après. */
export function ClearCart() {
  useEffect(() => {
    clearPaidCartAction().catch(() => {})
  }, [])
  return null
}

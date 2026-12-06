'use client'

import { useRouter } from 'next/navigation'
import { untrashAction } from '@/app/manage/actions'

export function UntrashButton({ id }: { id: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={async () => {
        if ((await untrashAction(id)).ok) router.refresh()
      }}
    >
      Restaurer
    </button>
  )
}

import { createChallenge } from '@/server/contact'

export const dynamic = 'force-dynamic'

export const GET = () =>
  Response.json({ challenge: createChallenge() }, { headers: { 'cache-control': 'no-store' } })

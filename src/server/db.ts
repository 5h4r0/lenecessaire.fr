import 'server-only'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'

const store = globalThis as unknown as { prisma?: PrismaClient }

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL est absente de l’environnement.')
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, max: 5 }) })
}

/** Ouverte à la première requête : construire l'application n'exige pas la base. */
export const db = new Proxy({} as PrismaClient, {
  get(_target, key) {
    store.prisma ??= createClient()
    const value = Reflect.get(store.prisma, key)
    return typeof value === 'function' ? value.bind(store.prisma) : value
  },
})

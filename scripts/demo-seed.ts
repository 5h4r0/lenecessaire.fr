import path from 'node:path'
import { UserError } from '../src/core/errors'
import { DEMOS } from '../src/demo'
import { seedDemo } from '../src/server/demo'

const [id] = process.argv.slice(2)
const client = id ? DEMOS[id] : undefined
if (!client) {
  console.error(`Usage : pnpm demo:seed <${Object.keys(DEMOS).join('|')}>`)
  process.exit(1)
}
try {
  await seedDemo(client, path.resolve('demo/photos', client.id))
  console.log(`Démonstration remplie : ${client.name}`)
  process.exit(0)
} catch (error) {
  if (!(error instanceof UserError)) throw error
  console.error(error.message)
  process.exit(1)
}

import { applyStarter } from '../src/server/starter'
import { TRADES } from '../src/starters/trades'

const [trade, name, mode] = process.argv.slice(2)
if (!trade || !name) {
  console.error('Usage : pnpm site:create <métier> "<nom du site>" [demo]\n')
  for (const item of TRADES) console.error(`  ${item.id.padEnd(16)} ${item.label}`)
  process.exit(1)
}
await applyStarter({ trade, name, demo: mode === 'demo', authorId: null })
console.log(`Site créé : ${name}`)
process.exit(0)

import { randomBytes } from 'node:crypto'
import { createUser } from '../src/server/auth'

const [email, name = 'Propriétaire', role = 'OWNER'] = process.argv.slice(2)
if (!email || (role !== 'OWNER' && role !== 'EDITOR')) {
  console.error('Usage : pnpm user:create <e-mail> [nom] [OWNER|EDITOR]')
  process.exit(1)
}
const password = process.env.USER_PASSWORD ?? randomBytes(15).toString('base64url')
await createUser({ email, name, role, password })
console.log(`Compte créé : ${email}`)
if (!process.env.USER_PASSWORD) console.log(`Mot de passe provisoire : ${password}`)
process.exit(0)

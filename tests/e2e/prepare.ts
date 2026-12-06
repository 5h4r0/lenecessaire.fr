import { createUser } from '../../src/server/auth'
import { applyStarter } from '../../src/server/starter'
import { resetDatabase } from '../reset'

const password = process.env.USER_PASSWORD ?? ''
await resetDatabase()
await applyStarter({ trade: 'macon', name: 'Maçonnerie Test', demo: true, authorId: null })
await createUser({ name: 'Camille', email: 'proprio@test.fr', role: 'OWNER', password })
await createUser({ name: 'Sacha', email: 'shop@test.fr', role: 'OWNER', password })
await createUser({ name: 'Alix', email: 'redac@test.fr', role: 'EDITOR', password })
process.exit(0)

/**
 * Niveau exigé par une page ou une action : `EDITOR` pour tout compte, `STAFF`
 * pour un vrai compte (pas celui, public, des démonstrations), `OWNER` pour le
 * propriétaire du site.
 */
export type Access = 'OWNER' | 'EDITOR' | 'STAFF'

export type Accessor = { role: 'OWNER' | 'EDITOR'; visitor: boolean }

export const canAccess = (user: Accessor, access: Access) =>
  access === 'OWNER' ? user.role === 'OWNER' : access === 'EDITOR' || !user.visitor

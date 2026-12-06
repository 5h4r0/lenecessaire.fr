/** Erreur destinée à l'utilisateur : son message peut être affiché tel quel. */
export class UserError extends Error {
  override name = 'UserError'
}

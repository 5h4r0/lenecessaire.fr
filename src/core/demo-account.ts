/**
 * Compte public des démonstrations. Ses identifiants sont affichés sur la page
 * de connexion : il peut modifier le site, que la remise à zéro nocturne
 * efface, mais ni lire ce que des visiteurs ont laissé (messages, commandes),
 * ni envoyer de fichiers, ni changer ses propres identifiants.
 */
export const DEMO_ACCOUNT = {
  email: 'visite@lenecessaire.fr',
  password: 'visite-de-la-demo',
  name: 'Visite',
} as const

export const isDemoAccount = (email: string) => email.trim().toLowerCase() === DEMO_ACCOUNT.email

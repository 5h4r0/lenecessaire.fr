// Exécuté par Next.js dans le navigateur seulement, avant le code de l'application.

// Zod accélère la vérification des objets en générant une fonction avec
// `new Function`, après avoir testé si la page l'autorise. Notre politique de
// sécurité l'interdit (pas de 'unsafe-eval'), et le navigateur signalait ce test
// refusé comme une violation : la console doit ne garder que les vraies alertes.
// `jitless` fait sauter le test et la génération. Le gain perdu est imperceptible
// pour des formulaires de quelques dizaines de champs ; le serveur, sans politique
// de sécurité, garde la méthode rapide.
//
// Réglage écrit dans l'objet global que Zod lit (`zod/v4/core/core.js`, qui le
// crée seulement s'il n'existe pas) plutôt que par `z.config()` : ce fichier entre
// dans toutes les pages, et importer Zod ici alourdissait le site public de 5 Ko.
// Si Zod renomme cet objet, le seul effet est le retour du message en console.
type ZodGlobal = { __zod_globalConfig?: { jitless?: boolean } }
const zodGlobal = globalThis as ZodGlobal
zodGlobal.__zod_globalConfig ??= {}
zodGlobal.__zod_globalConfig.jitless = true

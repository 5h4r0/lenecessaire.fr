import { readFile } from 'node:fs/promises'
import { importWordpress } from '../src/import/wordpress'

const [file, mediaOrigin] = process.argv.slice(2)
if (!file) {
  console.error('Usage : pnpm import:wp <export.xml> [adresse où télécharger les médias]')
  process.exit(1)
}
const report = await importWordpress({
  xml: await readFile(file, 'utf8'),
  mediaOrigin,
  log: console.log,
})
console.log(
  `\n${report.created} créée(s), ${report.updated} mise(s) à jour, ${report.media} média(s).`,
)
if (report.unchanged.length > 0)
  console.log(`Laissées telles quelles car modifiées ici : ${report.unchanged.join(', ')}`)
for (const [type, count] of Object.entries(report.skipped))
  console.log(`Non repris : ${count} élément(s) « ${type} »`)
for (const { page, problem } of report.problems)
  console.log(`À vérifier dans « ${page} » : ${problem}`)
console.log('\nTout est en brouillon : relis puis publie.')
process.exit(0)

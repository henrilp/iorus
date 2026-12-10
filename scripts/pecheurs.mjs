// Lance le prototype de mesure du village de pêcheurs (src/proto/pecheurs/main.ts, fiche 0031) en exécutant le
// TypeScript par Vite. Rapport sur la sortie standard, progression sur la sortie d'erreur.
import { runnerImport } from 'vite';

const { module } = await runnerImport('/src/proto/pecheurs/main.ts');
const report = module.main(process.argv.slice(2), (message) => process.stderr.write(message));
process.stdout.write(report + '\n');

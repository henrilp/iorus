// Lance l'outil de robustesse (src/robustness/main.ts) en exécutant le TypeScript par Vite,
// sans dépendance supplémentaire. Rapport sur la sortie standard, écrit partie par partie dès que chacune est
// finie ; progression sur la sortie d'erreur.
import { writeSync } from 'node:fs';
import { runnerImport } from 'vite';

const { module } = await runnerImport('/src/robustness/main.ts');

/**
 * Écriture synchrone : chaque partie est écrite avant que la suivante commence, même si on arrête le calcul.
 * Le calcul bloque la boucle d'événements, si bien que `process.stdout.write` vers un tube attendrait la fin.
 * Un tube peut refuser temporairement (EAGAIN) : on réessaie jusqu'à tout écrire.
 */
function writeAll(text) {
  const buffer = Buffer.from(text);
  let offset = 0;
  while (offset < buffer.length) {
    try {
      offset += writeSync(1, buffer, offset);
    } catch (error) {
      if (error.code !== 'EAGAIN') throw error;
    }
  }
}

module.main(process.argv.slice(2), writeAll, (message) => process.stderr.write(message));

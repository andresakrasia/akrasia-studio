// Arranque de producción (Railway ejecuta `npm start`). El servidor compilado lee
// PORT del entorno; HOST debe abrirse a todas las interfaces dentro del contenedor.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const entry = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/server/entry.mjs');
if (!existsSync(entry)) {
  console.error('No hay compilación de producción. Ejecuta antes `npm run build` (en local, usa `npm run dev`).');
  process.exit(1);
}
process.env.HOST ||= '0.0.0.0';
await import(pathToFileURL(entry).href);

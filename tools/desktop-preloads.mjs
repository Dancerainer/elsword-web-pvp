import {build} from 'esbuild';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));

// Electron's sandbox only permits a small set of CommonJS imports. Bundle
// local UI modules at build time and keep the versioned game content unchanged.
export async function desktopPreloads(project = root, outdir = path.join(project,'runtime','desktop-preloads')) {
  await Promise.all(['game-preload.cjs','preload.cjs'].map(file => build({
    stdin:{contents:"import './" + file + "'; import './language.mjs';",resolveDir:path.join(project,'apps/desktop')},
    external:['electron'], bundle:true, platform:'browser', target:'es2022', format:'iife',
    charset:'utf8', minify:true, outfile:path.join(outdir,file)
  })));
}

import languages from '../apps/web/locales/languages.json' with {type:'json'};
import {build, transform} from 'esbuild';
import {readFile, writeFile, mkdir, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {installRuntime} from '../apps/arena/install-runtime.mjs';
import {pagesSkills} from '../apps/web/pages-api.mjs';
import {SPARRING_PROFESSIONS} from '../packages/professions/catalog.mjs';
import {createSparringLoadout} from '../packages/combat-core/sparring.mjs';
import {webStyles} from './web-styles.mjs';
import {packAssets, sha256} from './pages-packs.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const outdir = path.join(root, 'runtime/pages');
const web = name => path.join(root, 'apps/web', name);
const metadata = JSON.parse(await readFile(path.join(root, 'contracts/lobby-config-v45.json'), 'utf8'));
const id = process.env.GA4_MEASUREMENT_ID?.trim();
const settings = {skills:pagesSkills(metadata, createSparringLoadout),
  measurementId:/^G-[A-Z0-9]{6,16}$/.test(id) ? id : ''};

// The shared catalog still supplies all twelve portraits. Only the three
// playable classes need combat profiles, presets and skill editor metadata.
const classes = SPARRING_PROFESSIONS.map(id => {
  const name = id.toLowerCase();
  return 'import ' + id + ' from "../combat-core/' + name + '-profile.json";' +
    'import ' + id + 'Preset from "../../config/' + name + '-preset.json";';
});
const profiles = classes.join('\n') + `
  export const PROFESSION_PROFILES = Object.freeze({${SPARRING_PROFESSIONS.join(',')}});
  export const PROFESSION_PRESETS = Object.freeze({${SPARRING_PROFESSIONS.map(id => id + ':' + id + 'Preset').join(',')}});
  export const getProfessionProfile = id => PROFESSION_PROFILES[id];
  export const getProfessionPreset = id => PROFESSION_PRESETS[id];
`;

export async function bundlePages(registry) {
  const plugins = [{name:'sparring', setup(builder) {
    builder.onResolve({filter:/^pages:/}, args => ({path:args.path, namespace:'pages'}));
    builder.onLoad({filter:/.*/, namespace:'pages'}, args => ({
      contents:JSON.stringify(args.path === 'pages:registry' ? registry : settings), loader:'json'
    }));
    builder.onResolve({filter:/\/online-client\.mjs$/}, () => ({path:web('pages-client.mjs')}));
    builder.onLoad({filter:/[\\/]professions[\\/]profiles\.mjs$/}, () => ({contents:profiles, loader:'js'}));
    builder.onLoad({filter:/[\\/]lobby-config-v45\.json$/}, () => ({
      contents:JSON.stringify({...metadata, professions:Object.fromEntries(
        SPARRING_PROFESSIONS.map(id => [id, metadata.professions[id]]))}), loader:'json'
    }));
  }}];
  const base = {plugins, bundle:true, charset:'utf8', target:'es2022', minify:true, preserveSymlinks:true, legalComments:'eof'};
  const styles = await Promise.all([...webStyles, 'pages-offline.css', 'language.css', 'pages-consent.css'].map(name => readFile(web(name), 'utf8')));
  const {code} = await transform(styles.join('\n'), {loader:'css', minify:true});
  const style = 'app-' + sha256(code).slice(0, 16) + '.css';
  await writeFile(path.join(outdir, style), code);
  // Let esbuild inline Babylon's shader modules within the battle bundle.
  // Splitting every dynamic import would issue hundreds of CDN requests.
  async function bundle(name, extra = []) {
    const {metafile} = await build({...base, entryPoints:[web(name + '.mjs')], format:'esm',
      plugins:[...plugins, ...extra], outdir, entryNames:'[name]-[hash]', metafile:true});
    return path.basename(Object.keys(metafile.outputs)[0]);
  }
  const battle = await bundle('game');
  settings.battle = './' + battle;
  registry.battle = battle;
  const boot = await bundle('pages-entry', [{name:'defer-battle', setup(builder) {
    builder.onResolve({filter:/\/game\.mjs$/}, () => ({path:'./' + battle, external:true}));
  }}]);
  await build({...base, entryPoints:[web('pages-worker.js')], format:'iife', outfile:path.join(outdir,'worker.js')});
  // The initial link must work even if the CSS, entry module or worker fails.
  const release = `<a data-offline-client href="https://github.com/Dancerainer/elsword-web-pvp/releases/latest" target="_blank" rel="noopener noreferrer">Latest release ↗</a>`;
  const feedback = `<a data-feedback href="https://docs.google.com/forms/d/e/1FAIpQLSeEGxYqDK1gMJlkl_F1KJbBeBFEuHdgsMGzW2dlnx0l3YcGVw/viewform?hl=en" target="_blank" rel="noopener noreferrer">Feedback ↗</a>`;
  const guide = links => `<div class="offline-guide">
<span class="offline-help">Trouble loading? Try the full offline client.</span>
${links}
<span class="download-guide"><span class="download-full">Download Desktop client (Windows x64), extract the ZIP and select Offline practice.</span><span class="download-short">Download Desktop client and select Offline practice.</span></span>
</div>`;
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI Sparring · Web PvP</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="./${style}">
<style>
#startup{display:grid;place-content:center;height:100dvh;background:#111924;color:#e3edf8;font:600 16px system-ui;text-align:center}
#startup .offline-guide{display:grid;justify-items:center;gap:6px;margin:20px;color:#d6e4ef;font:14px/1.5 system-ui}
#startup a{color:#80d8ff}
</style>
<noscript><style>#startup [role=status]{display:none}</style></noscript>
</head><body>
<template id="offline-guide">${guide(release)}</template>
<template id="lobby-guide">${guide(`<span class="lobby-links">${release} ${feedback}</span>`)}</template>
<select id="language-picker" aria-label="Language" translate="no"><option value="" selected disabled>Language</option>${Object.entries(languages).map(([code,name]) => '<option lang="' + code + '" value="' + code + '">' + name + '</option>').join('')}</select>
<div id="app"><div id="startup"><span role="status">Opening AI Sparring…</span><noscript>Enable JavaScript to play in your browser.</noscript>${guide(release)}</div></div>
<script type="module" src="./${boot}" onerror="document.querySelector('#startup [role=status]').textContent='Could not load AI Sparring. Reload to retry.'"></script></body></html>\n`;
  await writeFile(path.join(outdir, 'analytics.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="webpvp-analytics" content="1"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src https://www.googletagmanager.com; connect-src https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; img-src https://*.google-analytics.com https://*.googletagmanager.com">
<title>AI Sparring</title></head><body></body></html>\n`);
  await writeFile(path.join(outdir, 'index.html'), html);
  console.log('Built AI Sparring in runtime/pages');
}

if (path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const assets = await installRuntime();
  await rm(outdir, {recursive:true, force:true});
  await mkdir(outdir, {recursive:true});
  await bundlePages(await packAssets(assets, outdir));
}

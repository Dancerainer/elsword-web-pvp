import {createPagesApi} from './pages-api.mjs';
import {skills} from 'pages:settings';

function trackDownloads() {
  const received = new Map();
  window.addEventListener('webpvp-prepare-sparring', event => {
    received.clear();
    navigator.serviceWorker.controller?.postMessage({kind:'prepare-sparring', classes:event.detail});
  });
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.source !== navigator.serviceWorker.controller || event.data?.kind !== 'sparring-bytes') return;
    const hint = document.querySelector('#match-loading[data-phase="loading"]:not([hidden]) .match-loading-hint');
    if (!hint) return;
    const {hash, received:bytes} = event.data;
    received.set(hash, Math.max(received.get(hash) ?? 0, bytes));
    const total = [...received.values()].reduce((sum, n) => sum + n, 0);
    hint.textContent = 'Resources loaded · ' + (total / 1000000).toFixed(1) + ' MB';
    hint.hidden = false;
  });
}

async function initialize() {
  if (!navigator.serviceWorker || !globalThis.DecompressionStream)
    throw Error('Open this page over HTTPS in an up-to-date browser with service workers enabled.');
  const worker = await navigator.serviceWorker.register('./worker.js', {scope:'./', updateViaCache:'none'});
  const active = worker.installing ?? worker.waiting ?? worker.active;
  if (!active) throw Error('Resource loader unavailable.');
  if (navigator.serviceWorker.controller !== active || active.state !== 'activated') {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => finish(Error('Resource loader timed out.')), 30000);
      function finish(error) {
        clearTimeout(timeout);
        active.removeEventListener('statechange', ready);
        navigator.serviceWorker.removeEventListener('controllerchange', ready);
        if (error) reject(error);
        else resolve();
      }
      function ready() {
        if (active.state === 'redundant') finish(Error('Resource loader changed. Please reload.'));
        else if (active.state === 'activated' && navigator.serviceWorker.controller === active) finish();
      }
      active.addEventListener('statechange', ready);
      navigator.serviceWorker.addEventListener('controllerchange', ready);
      ready();
    });
  }
  const network = window.fetch.bind(window);
  const inventory = await network('./inventory.json');
  if (!inventory.ok) throw Error('Cannot open resource index.');
  let storage;
  try { storage = window.localStorage; } catch { /* Keep preferences in memory. */ }
  const bytes = new TextEncoder().encode(new URL(import.meta.url).pathname.split('/').pop());
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const buildVersion = Array.from(digest, n => n.toString(16).padStart(2, '0')).join('');
  const api = createPagesApi({buildVersion, files:await inventory.json(), storage, skills});
  window.fetch = (input, init) => {
    const url = new URL(input.url ?? input, document.baseURI);
    return url.origin === location.origin && url.pathname.startsWith('/api/')
      ? api(url.pathname + url.search, init) : network(input, init);
  };
  trackDownloads();
  document.querySelector('#startup').remove();
  await import('./lobby-entry.mjs');
}

initialize().catch(error => {
  console.error(error);
  const message = document.createElement('p'), button = document.createElement('button');
  message.textContent = error.message;
  button.textContent = 'Retry';
  button.onclick = () => location.reload();
  document.querySelector('#app').replaceChildren(message, button);
});
import {startLanguage} from './language.mjs';
import {appendOfflineGuide} from './offline-guide.mjs';
import {createPagesApi} from './pages-api.mjs';
import {mountConsent} from './pages-consent.mjs';
import {setupAnalytics} from './pages-analytics.mjs';
import {skills, battle, measurementId} from 'pages:settings';

startLanguage();
try {
  if (measurementId) setupAnalytics(window, measurementId, mountConsent);
  else mountConsent({choice:false});
} catch { /* Analytics and the privacy panel are optional on Pages. */ }

function trackDownloads() {
  const received = new Map(), sw = navigator.serviceWorker;
  let id = 0, current, timer, engine, moduleReady = false;
  const send = message => sw.controller?.postMessage(message);
  function status(state, text) {
    if (!current?.note) return;
    current.note.dataset.state = state;
    current.note.textContent = text;
  }
  function showProgress() {
    const {state, available, total} = current;
    if (state === 'partial') status('partial','Remaining files will load on entry');
    else if (state === 'ready' && moduleReady) status('ready','Battle resources ready');
    else if (state === 'ready') status('loading','Loading battle engine…');
    else if (total) {
      const done = available < 1e6 ? Math.ceil(available / 1000) + ' KB' : (available / 1e6).toFixed(2) + ' MB';
      status('loading', available ? 'Preloading · ' + done + ' / ' + (total / 1e6).toFixed(2) + ' MB'
        : 'Starting download · ' + (total / 1e6).toFixed(2) + ' MB');
    }
  }
  function start() {
    if (!current) return;
    const {player, opponent, map, launch} = current;
    if (!engine && !launch) {
      // Leave the engine unevaluated. The existing import on Start uses
      // this module directly and does not instantiate a second lobby.
      engine = document.createElement('link');
      engine.rel = 'modulepreload';
      engine.href = battle;
      engine.fetchPriority = 'low';
      engine.onload = () => { moduleReady = true; if (current) showProgress(); };
      engine.onerror = () => { engine = null; status('partial','Battle engine will load on entry'); };
      document.head.append(engine);
    }
    send({kind:'prepare-sparring', id, player, opponent, map});
  }
  window.addEventListener('webpvp-prepare-sparring', ({detail}) => {
    clearTimeout(timer);
    received.clear();
    const previous = current;
    current = detail;
    if (detail.launch && previous && previous.player === detail.player &&
        previous.opponent === detail.opponent && previous.map === detail.map) {
      if (previous.state !== 'ready') start();
      return;
    }
    id++;
    if (previous) send({kind:'cancel-sparring'});
    if (detail.launch) return start();
    if (navigator.connection?.saveData) return status('paused','Data saver · load on entry');
    status('pending','Preparing battle resources…');
    // Let the lobby paint first. Coalesce keyboard cycling and rapid edits.
    timer = setTimeout(start, previous ? 160 : 450);
  });
  window.addEventListener('pagehide', () => {
    clearTimeout(timer);
    send({kind:'cancel-sparring'});
  });
  sw.addEventListener('message', event => {
    if (event.source !== sw.controller) return;
    const data = event.data;
    if (data?.kind === 'sparring-progress' && data.id === id && current) {
      Object.assign(current, data);
      showProgress();
    }
    if (data?.kind !== 'sparring-bytes' || !current?.launch) return;
    const hint = document.querySelector('#match-loading[data-phase="loading"]:not([hidden]) .match-loading-hint');
    if (!hint) return;
    const {hash, received:bytes} = data;
    received.set(hash, Math.max(received.get(hash) ?? 0, bytes));
    const total = [...received.values()].reduce((sum, n) => sum + n, 0);
    hint.textContent = 'Resources loaded · ' + (total < 100000 ? Math.ceil(total / 1000) + ' KB' :
      (total / 1e6).toFixed(1) + ' MB');
    hint.hidden = false;
  });
}

async function initialize() {
  if (!navigator.serviceWorker || !globalThis.DecompressionStream)
    throw Error('Open this page over HTTPS in an up-to-date browser with service workers enabled.');
  let worker;
  try {
    worker = await navigator.serviceWorker.register('./worker.js', {scope:'./', updateViaCache:'none'});
  } catch (cause) {
    throw Error('Could not start the resource loader. Check your connection and allow service workers.', {cause});
  }
  if (!worker) throw Error('The resource loader is blocked. Enable service workers in your browser and retry.');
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
  await import('./lobby-entry.mjs');
}

initialize().catch(error => {
  console.error(error);
  const message = document.createElement('p'), button = document.createElement('button');
  message.textContent = error.message;
  button.textContent = 'Retry';
  button.onclick = () => location.reload();
  const panel = document.createElement('section');
  panel.className = 'lobby-entry-error';
  panel.setAttribute('role', 'alert');
  panel.append(message, button);
  appendOfflineGuide(panel);
  document.querySelector('#app').replaceChildren(panel);
});
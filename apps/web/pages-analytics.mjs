import {SPARRING_PROFESSIONS} from '../../packages/professions/catalog.mjs';
import {PAGES_SCENES} from './pages-api.mjs';
import {consentSettings, openTag, validStream} from './pages-gtag.mjs';

export function selection(detail) {
  if (!SPARRING_PROFESSIONS.includes(detail?.player) || !SPARRING_PROFESSIONS.includes(detail.opponent) ||
      !PAGES_SCENES.includes(detail.map)) return null;
  return {class_id:detail.player, opponent_id:detail.opponent, map_id:detail.map};
}

// State transitions only. No simulation clocks, actor data or frame callbacks.
export function trialEvents(send, now) {
  let previous, match, phase = 'startup', since, visible = true, lobbySeen = false;
  const errors = new Set();
  function pause() {
    if (since == null) return;
    const ms = Math.round(now() - since);
    since = null;
    if (ms > 0) send('play_time', {...match, play_seconds:ms / 1000});
  }
  function leave() {
    pause();
    match = previous = null;
    phase = 'startup';
  }
  return {
    prepare(next, launch) {
      if (!next) return;
      if (launch) {
        if (phase !== 'lobby') return;
        phase = 'loading';
        match = next;
        send('match_requested', match);
        return;
      }
      if (phase !== 'lobby') {
        leave();
        phase = 'lobby';
        if (!lobbySeen) send('lobby_ready');
        lobbySeen = true;
      }
      if (previous) {
        if (previous.class_id !== next.class_id) send('character_select', {...next, side:'player'});
        if (previous.opponent_id !== next.opponent_id) send('character_select', {...next, side:'opponent'});
        if (previous.map_id !== next.map_id) send('map_select', next);
      }
      previous = next;
    },
    loaded() {
      if (phase !== 'loading') return;
      phase = 'intro';
      send('game_loaded', match);
    },
    banner(piece) {
      if (phase === 'intro' && piece === 'FIGHT') {
        phase = 'fight';
        if (visible) since = now();
        send('match_start', match);
      } else if (phase === 'fight' && ['WIN','LOSE','DRAWING','RESULT'].includes(piece)) {
        pause();
        phase = 'result';
        send('match_complete', match);
      }
    },
    visibility(value) {
      if (visible === value) return;
      visible = value;
      if (!visible) pause();
      else if (phase === 'fight') since = now();
    },
    error(kind) {
      if (kind === 'entry') kind = phase === 'loading' ? 'match_load' : 'startup';
      if (kind === 'battle') leave();
      if (!['startup','match_load','battle','script','promise'].includes(kind) || errors.has(kind)) return;
      errors.add(kind);
      send('game_error', {error_kind:kind});
    },
    leave
  };
}

// Observe only the existing shell boundaries and the HUD's discrete flags.
// Never subscribe to the canvas, timer, health bars or changing text nodes.
function observeTrial(win, tag, trial) {
  const doc = win.document, app = doc.querySelector('#app');
  const controller = new AbortController();
  const options = {signal:controller.signal};
  const observe = callback => new win.MutationObserver(callback);
  let viewport, hud;
  const flags = observe(readFlags);
  function readFlags() {
    if (hud.hidden) {
      if (shown) trial.leave();
      shown = false;
      return;
    }
    shown = true;
    trial.loaded();
    trial.banner(hud.querySelector('.pvp-banner')?.dataset.piece);
    if (hud.querySelector('.pvp-result:not([hidden])')) trial.banner('RESULT');
  }
  let shown = false;
  function bindHud(node) {
    if (hud === node) return;
    if (shown) trial.leave();
    flags.disconnect();
    hud = node;
    shown = false;
    if (!node) return;
    const hidden = {attributeFilter:['hidden']};
    flags.observe(hud, hidden);
    flags.observe(hud.querySelector('.pvp-banner'), {attributeFilter:['data-piece']});
    flags.observe(hud.querySelector('.pvp-result'), hidden);
    readFlags();
  }
  const content = observe(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.classList?.contains('pvp-hud')) bindHud(node);
      if (node.id === 'battle-runtime-error') trial.error('battle');
    }
  });
  function bindViewport() {
    const next = app.querySelector('.viewport');
    if (viewport === next) return;
    content.disconnect();
    viewport = next;
    bindHud(viewport?.querySelector('.pvp-hud'));
    if (viewport) content.observe(viewport, {childList:true});
  }
  const shell = observe(() => {
    if (app.querySelector('.lobby-entry-error')) trial.error('entry');
    bindViewport();
  });
  shell.observe(app, {childList:true});
  bindViewport();
  win.addEventListener('error', () => trial.error('script'), options);
  win.addEventListener('unhandledrejection', () => trial.error('promise'), options);
  doc.addEventListener('click', event => {
    if (event.target.closest?.('a[data-feedback]')) tag.send('feedback_click');
  }, {...options, capture:true});
  function visibility() {
    trial.visibility(!doc.hidden);
    if (doc.hidden) tag.flush();
  }
  visibility();
  doc.addEventListener('visibilitychange', visibility, options);
  win.addEventListener('pagehide', () => { trial.visibility(false); tag.flush(); }, options);
  win.addEventListener('pageshow', visibility, options);
  return () => {
    controller.abort();
    for (const observer of [flags, content, shell]) observer.disconnect();
  };
}

export function setupAnalytics(win, id, mount) {
  if (!validStream(id, win.location)) return;
  let current, trial, tag, disconnect;
  // Retain only the current lobby defaults as a baseline. Never replay
  // earlier actions, exceptions or an in-progress match on opt-in.
  win.addEventListener('webpvp-prepare-sparring', ({detail}) => {
    const next = selection(detail);
    if (!next) return;
    const launch = detail.launch === true;
    current = launch ? null : next;
    trial?.prepare(next, launch);
  });
  consentSettings(win, mount, enabled => {
    if (!enabled) {
      tag?.stop();
      disconnect?.();
      trial = tag = disconnect = null;
      return;
    }
    tag = openTag(win, id);
    trial = trialEvents(tag.send, () => win.performance.now());
    tag.send('page_view');
    disconnect = observeTrial(win, tag, trial);
    if (current) trial.prepare(current, false);
  });
}

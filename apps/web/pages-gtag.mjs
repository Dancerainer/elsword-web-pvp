const site = 'https://dancerainer.github.io/elsword-web-pvp/';
const path = '/elsword-web-pvp/';
const prefix = 'webpvp';
const seconds = 180 * 86400;
const preference = 'webpvp.pages.analytics.v1';

export function validStream(id, location) {
  if (typeof id !== 'string' || !/^G-[A-Z0-9]{6,16}$/.test(id)) return false;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  return [path, path + 'index.html'].includes(location.pathname) &&
    (local ? id === 'G-TEST123456' : location.origin === new URL(site).origin && id !== 'G-TEST123456');
}

// Only constant public origins and campaign labels can leave the page.
// A hostname, query string or referrer path can contain an account name.
const channels = {
  youtube:['youtube.com', 'youtu.be'], bilibili:['bilibili.com', 'b23.tv'],
  github:['github.com'], discord:['discord.com', 'discord.gg'], reddit:['reddit.com'],
  google:['google.com', 'google.co.jp', 'google.co.kr'], bing:['bing.com'],
  baidu:['baidu.com'], naver:['naver.com'], x:['x.com', 't.co', 'twitter.com'],
  facebook:['facebook.com'], twitch:['twitch.tv']
};

export function traffic(location, referrer) {
  const info = {page_location:site, page_title:'AI Sparring', page_referrer:''};
  const params = new URLSearchParams(location.search);
  const source = params.get('utm_source')?.toLowerCase();
  const medium = params.get('utm_medium')?.toLowerCase();
  if (Object.hasOwn(channels, source)) {
    info.campaign_source = source;
    info.campaign_medium = ['video','social','referral','organic'].includes(medium) ? medium : 'referral';
  }
  if (referrer) {
    try {
      const url = new URL(referrer);
      if (url.origin !== location.origin && ['https:', 'http:'].includes(url.protocol)) {
        const domain = Object.values(channels).flat().find(name =>
          url.hostname === name || url.hostname.endsWith('.' + name));
        if (domain) info.page_referrer = 'https://' + domain + '/';
        else if (!info.campaign_source) Object.assign(info, {campaign_source:'other', campaign_medium:'referral'});
      }
    } catch { /* Invalid or absent attribution is treated as direct. */ }
  }
  return info;
}

function clearCookies(doc) {
  try {
    for (const part of doc.cookie.split(';')) {
      const name = part.trim().split('=')[0];
      if (/^_?webpvp_+ga(?:_[A-Z0-9]+)?$/i.test(name))
        doc.cookie = name + '=; Max-Age=0; Path=' + path + '; SameSite=Lax; Secure';
    }
  } catch { /* Cookies may be unavailable. */ }
}

// Keep the Google tag out of the game document. The static child has a
// fixed URL, no referrer, no controls, and no executable code on direct visits.
export function openTag(win, id) {
  const doc = win.document;
  let frame, target, timer, scheduled, stopped = false, ready = false;
  const backlog = [];
  function stop() {
    stopped = true;
    clearTimeout(timer);
    clearTimeout(scheduled);
    backlog.length = 0;
    try { if (target) target['ga-disable-' + id] = true; } catch {}
    frame?.remove();
    frame = target = null;
  }
  function gtag() {
    // Google inspects command objects in the child window's realm.
    const last = arguments.length - 1;
    arguments[last] = target.structuredClone(arguments[last]);
    target.dataLayer.push(arguments);
  }
  function flush() {
    scheduled = null;
    if (stopped || !ready) return;
    try {
      for (const [name, data] of backlog.splice(0)) gtag('event', name, data);
    } catch { stop(); }
  }
  function send(name, data = {}) {
    if (stopped || backlog.length >= 48) return;
    backlog.push([name, data]);
    if (ready && !scheduled) scheduled = setTimeout(flush, 0);
  }
  function start() {
    if (stopped) return;
    try {
      frame = doc.createElement('iframe');
      frame.hidden = true;
      frame.referrerPolicy = 'no-referrer';
      frame.src = './analytics.html';
      frame.onload = () => {
        if (stopped || target) return;
        try {
          target = frame.contentWindow;
          if (target.location.href !== new URL('analytics.html', win.location.href).href ||
              !target.document.querySelector('meta[name=webpvp-analytics]')) return stop();
          target.dataLayer = new target.Array();
          target.gtag = gtag;
          gtag('consent', 'default', {ad_storage:'denied', ad_user_data:'denied',
            ad_personalization:'denied', analytics_storage:'denied'});
          gtag('consent', 'update', {analytics_storage:'granted'});
          // Some streams initialize a destination before their config command.
          // Apply the same privacy settings globally in this dedicated frame first.
          const settings = {...traffic(win.location, doc.referrer), send_page_view:false,
            allow_google_signals:false, allow_ad_personalization_signals:false,
            cookie_domain:'none', cookie_path:path, cookie_prefix:prefix, cookie_expires:seconds,
            cookie_update:false, cookie_flags:'SameSite=Lax;Secure'};
          gtag('set', settings);
          gtag('js', new target.Date());
          gtag('config', id, settings);
          const script = target.document.createElement('script');
          script.async = true;
          script.referrerPolicy = 'no-referrer';
          script.fetchPriority = 'low';
          script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
          script.onerror = stop;
          script.onload = () => {
            clearTimeout(timer);
            ready = true;
            flush();
          };
          target.document.head.append(script);
        } catch { stop(); }
      };
      frame.onerror = stop;
      doc.body.append(frame);
    } catch { stop(); }
  }
  timer = setTimeout(stop, 12000);
  scheduled = setTimeout(start, 0);
  return {send, flush, stop};
}

export function readChoice(raw, now) {
  try {
    const item = JSON.parse(raw);
    if (typeof item?.allowed === 'boolean' && Number.isSafeInteger(item.expires) &&
        item.expires > now && item.expires <= now + seconds * 1000) return item;
  } catch {}
  return null;
}

export function consentSettings(win, mount, change) {
  let current, timer, update;
  function stored() {
    try { return readChoice(win.localStorage.getItem(preference), Date.now()); } catch { return null; }
  }
  function apply(item) {
    clearTimeout(timer);
    if (item) {
      // Browser timers cannot represent the full lifetime in one interval.
      timer = setTimeout(() => apply(readChoice(JSON.stringify(item), Date.now())),
        Math.min(2e9, Math.max(0, item.expires - Date.now())));
    }
    const choice = item?.allowed ?? null;
    if (choice !== current) {
      current = choice;
      change(choice === true);
      if (!choice) clearCookies(win.document);
      update?.(choice);
    }
  }
  function restore() { apply(stored()); }
  function onChoice(allowed) {
    const item = {allowed:allowed === true, expires:Date.now() + seconds * 1000};
    try { win.localStorage.setItem(preference, JSON.stringify(item)); }
    catch {
      try { win.localStorage.removeItem(preference); } catch {}
    }
    apply(item);
  }
  const item = stored();
  const render = mount({choice:item?.allowed ?? null, onChoice});
  apply(item);
  update = render;
  win.addEventListener('storage', event => {
    if (event.key === null || event.key === preference) restore();
  });
  win.addEventListener('pageshow', event => { if (event.persisted) restore(); });
}

// The Pages shell owns this UI across lobby, loading and battle handoffs.
// It never requires an answer or moves focus on the player's first visit.
export function mountConsent({choice, onChoice}) {
  const toggle = document.createElement('button');
  toggle.id = 'pages-privacy';
  toggle.title = 'Privacy';
  toggle.setAttribute('aria-label','Privacy');
  toggle.setAttribute('aria-controls','pages-consent');
  toggle.innerHTML = `<svg aria-hidden="true" width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" stroke-width="1.5">
    <path d="M8 1 1.5 4v4q0 5 6.5 9 6.5-4 6.5-9V4Z"/><path d="m5 8 2 2 4-4"/></svg><span>Privacy</span>`;

  const panel = document.createElement('section');
  panel.id = 'pages-consent';
  panel.setAttribute('aria-labelledby','pages-consent-title');
  panel.innerHTML = `<div>
    <strong id="pages-consent-title"></strong>
    <span>Google Analytics 4 uses cookies to measure return visits and gameplay. You can play either way.</span>
    <button data-consent="details">Privacy details</button>
    <div class="consent-explanation">
      <p>With your permission, Google receives your device type and traffic source and estimates your region from your IP address.</p>
      <p>We count page views, successful loads, class and map choices, match starts and finishes, active play time, Feedback clicks and errors by category.</p>
      <p>We exclude names, accounts, chats, form contents and error messages. We do not use this data for advertising.</p>
      <p>Your browser stores your choice and any analytics cookies for up to 180 days. You can withdraw at any time in Privacy.</p>
      <a href="https://policies.google.com/privacy" rel="noopener noreferrer" target="_blank">Google Privacy Policy ↗</a>
    </div>
  </div>
  <div class="consent-actions">
    <button data-consent="decline">Decline</button>
    <button data-consent="allow">Allow</button>
  </div>
  <button data-consent="close" aria-label="Close privacy settings">×</button>`;
  const button = name => panel.querySelector('[data-consent="' + name + '"]');

  function show(mode, keyboard = false) {
    const detailed = mode === 'details';
    toggle.setAttribute('aria-expanded',String(detailed));
    panel.hidden = !mode;
    panel.classList.toggle('consent-banner',mode === 'banner');
    button('details').hidden = detailed;
    if (keyboard) (detailed ? panel.querySelector('a') : toggle).focus();
    else toggle.blur();
  }
  function update(value, initial = false) {
    choice = value;
    panel.querySelector('strong').textContent = value == null ? 'Allow optional analytics?' :
      value ? 'Analytics is on.' : 'Analytics is off.';
    button('decline').textContent = value ? 'Turn off' : 'Decline';
    button('allow').textContent = value ? 'Keep on' : 'Allow';
    show(initial && value == null ? 'banner' : null);
  }
  toggle.onclick = event => show(toggle.getAttribute('aria-expanded') === 'true' ? null : 'details',event.detail === 0);
  button('details').onclick = event => show('details',event.detail === 0);
  button('close').onclick = event => show(null,event.detail === 0);
  for (const value of [false,true]) {
    button(value ? 'allow' : 'decline').onclick = event => {
      update(value);
      if (event.detail === 0) toggle.focus();
      onChoice(value);
    };
  }
  // Menu navigation must not trigger game commands. Key releases still
  // reach the game if the player opened Privacy while holding a direction.
  for (const control of [toggle,panel]) control.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape') show(null,true);
  });
  window.addEventListener('webpvp-prepare-sparring', event => {
    if (event.detail?.launch) show(null);
  });
  const deepLink = () => { if (location.hash === '#privacy') show('details'); };
  window.addEventListener('hashchange',deepLink);
  update(choice,true);
  if (!onChoice) {
    panel.querySelector('span').textContent = 'This build does not load Google Analytics or set analytics cookies.';
    panel.querySelector('.consent-actions').remove();
    const notice = panel.querySelector('.consent-explanation');
    const link = notice.querySelector('a');
    link.href = 'https://github.com/Dancerainer/elsword-web-pvp/blob/main/docs/PAGES_ANALYTICS.md';
    link.textContent = 'Privacy details';
    notice.replaceChildren(link);
  }
  deepLink();
  document.body.append(toggle,panel);
  return value => { if (value !== choice) update(value); };
}

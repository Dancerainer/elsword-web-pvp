import {languageCode, languages, translate} from './locales/translate.mjs';

const storageKey = 'webpvp.language.v1';
const attributes = ['title','placeholder','aria-label','alt'];
const skip = 'script,style,noscript,template,textarea,[contenteditable="true"],[translate="no"],.hud-name,.opponent-name,.online-nameplate,.pvp-result td:first-child,.pvp-member-name,.match-loading-name,tr[data-player-id] td:first-child';
const skillLabels = '.skill-node-name,.skill-description-title,.picker-slot-name';

// Both the browser lobby and the desktop's isolated renderer display an
// English game build. Keep the English source per node, not per screen, so
// switching languages never rebuilds a form or remounts a running match.
export function startLanguage({control = document.body, initial, onChange} = {}) {
  let current = 'en';
  const originals = new WeakMap();
  function render(node, attribute = null) {
    const previous = originals.get(node)?.get(attribute);
    const value = attribute ? node.getAttribute(attribute) : node.data;
    if (value == null) return;
    if (previous?.output === value && previous.locale === current) return;
    const source = previous?.output === value ? previous.source : value;
    if (!/[A-Za-z]/.test(source)) return;
    const element = attribute ? node : node.parentElement;
    if (!element || element.closest(skip)) return;
    if (element.matches('.pvp-member,.match-loading-player') && attribute === 'aria-label') return;
    const skill = !attribute && element.matches(skillLabels);
    // Legacy tooltip cards have no data-skill of their own, but their icons
    // use the stable catalog ID. Some Elsword and Elesis labels coincide.
    const id = skill ? (element.closest('[data-skill]')?.dataset.skill ||
      element.parentElement?.querySelector('img')?.src.match(/\/(\d+)\.png(?:[?#]|$)/)?.[1]) : undefined;
    const prose = !attribute && element.parentElement?.classList.contains('skill-description-prose');
    const effect = !attribute && element.matches('#buff-hover-detail span, :is(.skill-description-values,.skill-description-pve,.skill-description-pvp) > span:not(.skill-description-heading)');
    const output = translate(source,current,{skill,id,prose,effect});
    if (value === output) return;
    if (!originals.has(node)) originals.set(node,new Map());
    originals.get(node).set(attribute,{source,output,locale:current});
    if (attribute) node.setAttribute(attribute,output);
    else node.data = output;
  }
  function visit(node) {
    if (node.nodeType === Node.TEXT_NODE) { render(node); return; }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches(skip)) return;
    for (const name of attributes) if (node.hasAttribute(name)) render(node,name);
    for (let child=node.firstChild;child;child=child.nextSibling) visit(child);
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') {
        for (const node of record.addedNodes) if (node.isConnected) visit(node);
      } else if (record.target.isConnected) render(record.target, record.attributeName);
    }
  });
  let select;
  if (control) {
    select = document.getElementById('language-picker') ?? document.createElement('select');
    if (select.value && initial == null) {
      initial = select.value;
      try { localStorage.setItem(storageKey,initial); } catch { /* Session only. */ }
    }
    select.replaceChildren();
    select.id = 'language-picker';
    select.translate = false;
    for (const [code,name] of Object.entries(languages)) {
      const option = document.createElement('option');
      option.lang = option.value = code;
      option.textContent = name;
      select.append(option);
    }
    select.addEventListener('change', () => {
      setLanguage(select.value);
      select.blur();
      if (onChange) onChange(current);
      else try { localStorage.setItem(storageKey,current); } catch { /* Session only. */ }
    });
    // The battle's input listener must not consume menu navigation keys.
    for (const type of ['keydown','keyup']) window.addEventListener(type, event => {
      if (event.target === select) event.stopImmediatePropagation();
    }, true);
    control.append(select);
  }
  function setLanguage(value) {
    current = languageCode(value);
    document.documentElement.lang = current;
    if (select) {
      select.value = current;
      select.title = translate('Language',current);
      select.setAttribute('aria-label',select.title);
    }
    observer.disconnect();
    visit(document.documentElement);
    // No runtime translation work on the original English path.
    if (current !== 'en') observer.observe(document.documentElement,{
      subtree:true, childList:true, characterData:true, attributeFilter:attributes
    });
  }
  if (initial == null) {
    try { initial = localStorage.getItem(storageKey); } catch { /* Local storage unavailable. */ }
  }
  setLanguage(initial);
  return setLanguage;
}

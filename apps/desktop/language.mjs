import {ipcRenderer} from 'electron';
import {startLanguage} from '../web/language.mjs';

// This code only runs in the isolated preload world. No IPC method or file
// access is exposed to the page. A game view can only receive a locale.
const shell = location.protocol === 'file:';
let apply;
let language = 'en';
ipcRenderer.on('display:language', (_event, next) => {
  language = next;
  apply?.(language);
});
window.addEventListener('DOMContentLoaded', () => {
  document.documentElement.dataset.desktopLanguage = 'true';
  apply = startLanguage({
    control:shell ? document.querySelector('header') : null,
    initial:language,
    onChange:code => { if (shell) ipcRenderer.send('launcher:language', code); }
  });
}, {once:true});

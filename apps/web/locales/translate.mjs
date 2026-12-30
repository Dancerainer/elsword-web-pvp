import effects from './effects.json' with {type:'json'};
import descriptions from './descriptions.json' with {type:'json'};
import languages from './languages.json' with {type:'json'};
import ui from './ui.json' with {type:'json'};
import terms from './terms.json' with {type:'json'};
import names from './names.json' with {type:'json'};
import skills from './skills.json' with {type:'json'};

export {languages};
export function languageCode(value) {
  return typeof value === 'string' && Object.hasOwn(languages, value) ? value : 'en';
}

const columns = ['ko','zh-CN','ja'];
const labels = new Map();
const patterns = [];
const placeholder = /\{(\d+)\}/g;
for (const table of [skills, names, ui, terms]) {
  for (const [source, translations] of Object.entries(table)) {
    const parts = source.split(placeholder);
    if (parts.length === 1) {
      labels.set(source, translations);
      continue;
    }
    const expression = parts.map((part, index) => index % 2 ? '(.+?)' :
      part.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&')).join('');
    const slots = parts.filter((_, index) => index % 2);
    // Prefer specific messages over shorter patterns with the same prefix.
    patterns.push({source, translations, match:new RegExp('^' + expression + '$'), slots,
      specificity:source.replace(placeholder, '').length});
  }
}
patterns.sort((a,b) => b.specificity - a.specificity);

const trimName = name => name.replace(/^\[Enhanced\]\s*/, '').replace(/\s+/g, ' ').trim();
const skillTitles = Object.keys(skills).filter(key => !key.startsWith('#')).sort((a,b) => b.length-a.length);
function skillTitle(value, column, id) {
  const name = trimName(value);
  const enhanced = value.includes('[Enhanced]') ? terms['[Enhanced]'][column] + ' ' : '';
  const title = Object.hasOwn(skills,name) ? name : skillTitles.find(key => name.endsWith(' ' + key));
  if (!title) return;
  const prefix = name.slice(0,-title.length).replace('[Enhanced]','').trim();
  const trait = prefix ? (labels.get(prefix)?.[column] ?? prefix) + ' ' : '';
  const specific = id ? skills['#' + id] : undefined;
  return trait + enhanced + (specific ?? skills[title])[column];
}

// Match familiar combat terms only inside a numeric effect or a buff.
// A single pass keeps numbers, punctuation and original units intact.
const effectsByName = new Map(Object.entries({...skills,...effects})
  .filter(([key]) => !key.startsWith('#')).map(([key,labels]) => [key.toLowerCase(),labels]));
const phrases = [...effectsByName.keys()].sort((a,b) => b.length-a.length)
  .map(word => word.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&'));
const effectPattern = new RegExp('(?<![a-z])(?:' + phrases.join('|') + ')(?![a-z])','gi');
function effectText(text,column) {
  return text.replace(effectPattern, match => effectsByName.get(match.toLowerCase())[column]);
}

function description(text,column) {
  return text.split(/\n\n+/).map((paragraph,index) => {
    const key = paragraph.trim();
    return (!index && descriptions[key]?.[column]) || terms[key]?.[column] || lookup(key,column);
  }).join('\n\n');
}

function lookup(value, column, depth = 0) {
  const direct = labels.get(value)?.[column];
  if (direct) return direct;
  if (depth > 3 || !/[a-zA-Z]/.test(value)) return value;
  if (value.includes('\n')) return value.split('\n').map(line => lookup(line,column,depth+1)).join('\n');
  if (value.startsWith('[') && value.endsWith(']')) return '[' + lookup(value.slice(1,-1),column,depth+1) + ']';
  if (value.startsWith('[Enhanced]')) return skillTitle(value,column) ?? value;
  if (value.length <= 256) {
    for (const {source,translations,slots,match} of patterns) {
      const parts = match.exec(value);
      if (!parts) continue;
      return translations[column].replace(placeholder, (_,slot) => {
        const part = parts[slots.indexOf(slot)+1];
        // Never interpret a player's account name as a UI term.
        if (/account|profile|nickname|username/i.test(source)) return part;
        return lookup(part,column,depth+1);
      });
    }
  }
  for (const token of [' · ', ' / ', ' – ', ': ']) {
    if (value.includes(token)) return value.split(token).map(part => lookup(part,column,depth+1)).join(token);
  }
  return value;
}

// Only the rendering layer consumes these strings. Never localize identifiers,
// simulation data, user input, protocol fields, or the contents of a replay.
export function translate(text, locale, {skill = false, id, prose = false, effect = false} = {}) {
  const column = columns.indexOf(locale);
  if (column === -1 || !text || !/[a-zA-Z]/.test(text)) return text;
  const value = text.trim();
  const label = prose ? description(value,column) : effect ? effectText(value,column) :
    (skill && skillTitle(value,column,id)) || lookup(value,column);
  return label === value ? text : text.replace(value, () => label);
}

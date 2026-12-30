import assert from 'node:assert/strict';
import test from 'node:test';
import {languageCode, languages, translate} from '../../apps/web/locales/translate.mjs';
import {PROFESSIONS} from '../../packages/professions/catalog.mjs';
import {skillLabel, skillDisplayText} from '../../packages/localization/skills.mjs';
import skills from '../../packages/localization/skill-text.json' with {type:'json'};
import ui from '../../apps/web/locales/ui.json' with {type:'json'};
import terms from '../../apps/web/locales/terms.json' with {type:'json'};

const locales = ['ko','zh-CN','ja'];
test('language choices retain English as the default and reject unknown keys', () => {
  assert.deepEqual(Object.keys(languages),['en',...locales]);
  for (const code of Object.keys(languages)) assert.equal(languageCode(code),code);
  for (const invalid of [null,'__proto__','constructor','xx',1]) assert.equal(languageCode(invalid),'en');
  for (const text of ['Skill setup','Player 12','LK · Lord Knight']) assert.equal(translate(text,'en'),text);
});
test('all classes and skills have labels, and numeric effect text retains its original values', () => {
  const numbers = text => text?.match(/\d+(?:\.\d+)?%?/g);
  for (const locale of locales) {
    for (const {name,id,label} of Object.values(PROFESSIONS)) {
      assert.notEqual(translate(name,locale),name);
      assert.equal(translate(label,locale),id+' · '+translate(name,locale));
    }
    for (const id of Object.keys(skills)) {
      const name = skillLabel(id);
      assert.notEqual(translate(name,locale,{skill:true,id}),name,id);
      const {main,effect,pvpEffect} = skillDisplayText(id);
      const [summary,enhanced] = main.split(/(?:\n\n)?Final Enhanced Skill:?/i);
      if (summary.trim()) assert.notEqual(translate(summary,locale,{prose:true}),summary,id);
      if (enhanced?.trim()) assert.notEqual(translate(enhanced,locale),enhanced,id);
      for (const raw of [effect,pvpEffect]) {
        if (raw) assert.deepEqual(numbers(translate(raw,locale,{effect:true})),numbers(raw),id);
      }
    }
  }
});
test('trait and enhancement prefixes survive class-specific title overrides', () => {
  const display = translate('Heavy [Enhanced] Spiral Blast','zh-CN',{skill:true,id:28026});
  assert.ok(display.startsWith(ui.Heavy[1]+' '+terms['[Enhanced]'][1]));
  assert.ok(display.endsWith(translate('Spiral Blast','zh-CN',{skill:true,id:28000})));
  assert.notEqual(display,translate('Heavy [Enhanced] Spiral Blast','zh-CN',{skill:true}));
});
test('translated templates preserve placeholders and never translate the player account', () => {
  const slots = s => s.match(/\{\d+\}/g)?.sort() ?? [];
  for (const [key,row] of Object.entries(ui)) for (const value of row) assert.deepEqual(slots(value),slots(key),key);
  for (const locale of locales) {
    const account = 'Lord Knight · Local profile';
    assert.ok(translate(account,locale).includes('Lord Knight'));
    assert.equal(translate('Unknown item 10%',locale),'Unknown item 10%');
    assert.ok(translate('Wait time: 42 s',locale).includes('42'));
  }
});

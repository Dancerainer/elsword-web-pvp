import test from 'node:test';
import assert from 'node:assert/strict';
import {selection, trialEvents, setupAnalytics} from '../../apps/web/pages-analytics.mjs';
import {validStream, readChoice, traffic} from '../../apps/web/pages-gtag.mjs';

const page = new URL('https://dancerainer.github.io/elsword-web-pvp/');
const center = 'elder-wally-castle-center-stage4';
const roof = 'elder-wally-castle-roof-stage4';
const first = selection({player:'RF', opponent:'RF', map:roof});
const second = selection({player:'GM', opponent:'LK', map:center});

test('only the production Pages URL accepts live GA IDs', () => {
  const live = 'G-1234567ABC';
  for (const id of [undefined, '', 'test', 'UA-123456789', 'G-TEST123456', live + '?x', 'G-123456\n']) {
    assert.equal(validStream(id, page), false);
    setupAnalytics({location:page}, id, () => assert.fail('no prompt without an ID'));
  }
  assert.equal(validStream(live, page), true);
  assert.equal(validStream(live, new URL('index.html?x=1#privacy', page)), true);
  for (const url of [new URL('/another/', page), new URL('analytics.html', page),
    new URL('https://other.github.io' + page.pathname), new URL('http://localhost:1234' + page.pathname)])
    assert.equal(validStream(live, url), false);
});

test('traffic is limited to fixed public origins and labels', () => {
  const url = new URL('?utm_source=YouTube&utm_medium=video&gclid=private&email=private#private', page);
  assert.deepEqual(traffic(url, 'https://private.youtube.com/private?email=private'), {
    page_location:page.href, page_title:'AI Sparring', page_referrer:'https://youtube.com/',
    campaign_source:'youtube', campaign_medium:'video'
  });
  const bad = new URL('?utm_source=constructor&utm_medium=private', page);
  assert.deepEqual(traffic(bad, 'https://private.github.io/private'), {
    page_location:page.href, page_title:'AI Sparring', page_referrer:'',
    campaign_source:'other', campaign_medium:'referral'
  });
  for (const referrer of ['javascript:private', 'private', page.href + '?private', ''])
    assert.deepEqual(traffic(bad, referrer), {page_location:page.href, page_title:'AI Sparring', page_referrer:''});
});

test('expired, corrupt and unreasonably long consent cannot enable analytics', () => {
  for (const raw of [null, 'bad', '{}', '{"allowed":1,"expires":10}', '{"allowed":true,"expires":5}',
    '{"allowed":true,"expires":999999999999}']) assert.equal(readChoice(raw, 5), null);
  for (const allowed of [true, false]) {
    const value = {allowed, expires:10};
    assert.deepEqual(readChoice(JSON.stringify(value), 5), value);
  }
});

test('only supported selections get through, with no free-form data or DOM nodes', () => {
  assert.deepEqual(selection({player:'GM', opponent:'LK', map:center, username:'private', note:{}, chat:'private'}),
    {class_id:'GM', opponent_id:'LK', map_id:center});
  for (const bad of [{player:'private'}, {opponent:'private'}, {map:'private'}])
    assert.equal(selection({player:'RF', opponent:'RF', map:center, ...bad}), null);
});

function trial() {
  const log = [];
  let clock = 0;
  const events = trialEvents((name, params) => log.push([name, params]), () => clock);
  return {log, events, tick(ms) { clock += ms; }, names:() => log.map(([name]) => name)};
}

test('default selections and duplicate signals do not inflate the funnel or play time', () => {
  const {events, log, names, tick} = trial();
  events.prepare(first);
  events.prepare(first);
  events.prepare(second);
  events.prepare(second, true);
  events.prepare(second, true);
  events.banner('FIGHT');
  events.loaded();
  events.loaded();
  tick(4500);
  events.banner('FIGHT');
  tick(1800);
  events.banner('FIGHT');
  events.visibility(false);
  tick(35000);
  events.visibility(false);
  events.visibility(true);
  tick(2200);
  events.banner('LOSE');
  events.banner('RESULT');
  events.leave();
  assert.deepEqual(names(), ['lobby_ready','character_select','character_select','map_select',
    'match_requested','game_loaded','match_start','play_time','play_time','match_complete']);
  assert.deepEqual(log.slice(1,3).map(([, data]) => data.side), ['player','opponent']);
  assert.deepEqual(log.slice(-3,-1).map(([, data]) => data.play_seconds), [1.8,2.2]);
  assert.deepEqual(log.at(-1)[1], second);
});

test('leaving is not a finish, rematches and terminal banners count exactly once', () => {
  const {events, names, tick} = trial();
  for (const result of [null, 'DRAWING', 'WIN', 'RESULT']) {
    events.prepare(first);
    events.prepare(first, true);
    events.loaded();
    events.banner('FIGHT');
    tick(1300);
    if (result) events.banner(result);
    events.leave();
    events.banner('RESULT');
  }
  assert.equal(names().filter(name => name === 'lobby_ready').length, 1);
  assert.equal(names().filter(name => name === 'match_start').length, 4);
  assert.equal(names().filter(name => name === 'play_time').length, 4);
  assert.equal(names().filter(name => name === 'match_complete').length, 3);
});

test('errors have a fixed vocabulary and a per-page limit', () => {
  const {events, log} = trial();
  events.error('private');
  events.error('entry');
  events.prepare(first);
  events.prepare(first, true);
  events.error('entry');
  for (let i = 0; i < 50; i++) events.error('script');
  events.error('promise');
  events.error('battle');
  assert.deepEqual(log.filter(([name]) => name === 'game_error').map(([, data]) => data),
    ['startup','match_load','script','promise','battle'].map(error_kind => ({error_kind})));
});

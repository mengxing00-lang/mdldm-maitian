import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLiveStats } from '../src/web/stats-live.js';

const today = '2026-11-27';
const card = (stats, key) => stats.cards.find((item) => item.key === key);

test('没登录、没采集时全部未计入，不含另一个抖音号，也不出现夹具数字', () => {
  const stats = buildLiveStats({ today });
  assert.equal(stats.connected, false);
  assert.equal(stats.fixture, false);
  assert.deepEqual(stats.accounts.map((account) => account.name), ['古韵造物', '京都名家西阵织']);
  assert.equal(stats.accounts.some((account) => account.name.includes('古韵西阵织造物')), false);
  assert.ok(stats.cards.every((item) => item.value == null));
  assert.ok(stats.accounts.every((account) => account.fans == null && account.play == null && account.loggedIn === false));
  assert.equal(JSON.stringify(stats).includes('2560'), false);
});

test('小红书能算出昨日净增粉，抖音只有总数时总览不把缺的加进合计', () => {
  const stats = buildLiveStats({
    today,
    login: { xhs: true, douyin: true },
    followers: [
      { day: '2026-11-25', platform: 'xhs', total: 1000, gain: 4, loss: 1 },
      { day: '2026-11-26', platform: 'xhs', total: 1012, gain: 14, loss: 2 },
      { day: '2026-11-27', platform: 'douyin', total: 500, gain: null, loss: null },
    ],
    works: [{ id: 'weave', name: '西阵织', platform: 'xhs', state: 'published' }],
    metrics: [
      { day: '2026-11-25', episode_id: 'weave', platform: 'xhs', views: 100, likes: 10, comments: 1, favorites: 2, shares: 0 },
      { day: '2026-11-26', episode_id: 'weave', platform: 'xhs', views: 140, likes: 16, comments: 3, favorites: 4, shares: 1 },
    ],
  });
  assert.equal(stats.accounts[0].fans, 1012);
  assert.equal(stats.accounts[0].fansNew, 12);
  assert.equal(stats.accounts[1].fans, 500);
  assert.equal(stats.accounts[1].fansNew, null);
  assert.equal(card(stats, 'fans').value, 1512);
  assert.equal(card(stats, 'fansNet').value, null);
  assert.equal(card(stats, 'fans').accountTotal, 2);
  assert.equal(card(stats, 'works').value, 1);
  assert.equal(stats.accounts[0].play, 140);
  assert.equal(stats.accounts[0].playNew, 40);
  assert.equal(card(stats, 'playNew').value, 40);
  assert.equal(card(stats, 'likeNew').value, 6);
  assert.equal(card(stats, 'favoriteNew').value, 2);
  assert.equal(card(stats, 'commentNew').value, 2);
  assert.equal(card(stats, 'shareNew').value, 1);
  assert.equal(stats.accounts[1].play, null);
});

test('只有一天播放时总数可显示，昨日新增仍是未计入', () => {
  const stats = buildLiveStats({
    today,
    login: { xhs: true, douyin: false },
    followers: [{ day: '2026-11-27', platform: 'xhs', total: 80, gain: null, loss: null }],
    works: [
      { id: 'a', platform: 'xhs', state: 'published' },
      { id: 'b', platform: 'xhs', state: 'planned' },
    ],
    metrics: [{ day: '2026-11-27', episode_id: 'a', platform: 'xhs', views: 20, likes: 1, comments: 0, favorites: 0, shares: 0 }],
  });
  assert.equal(stats.accounts[0].play, 20);
  assert.equal(stats.accounts[0].playNew, null);
  assert.equal(card(stats, 'playNew').value, null);
  assert.equal(card(stats, 'works').value, 1);
  assert.equal(stats.accounts[0].fansNew, null);
  assert.equal(card(stats, 'likeNew').value, null);
});

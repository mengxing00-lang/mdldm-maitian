// 古韵数据统计：只汇总本机已经采到的只读数据。
// 本阶只纳入两个号：小红书「古韵造物」、抖音「京都名家西阵织」。
// 另一个抖音号不进这套统计。取不到的留下 null，页面写「未计入」，不用 0 顶上。

export const LIVE_ACCOUNTS = [
  { id: 'xhs-guyun', name: '古韵造物', platform: 'xhs', platformName: '小红书', color: '#ff2442' },
  { id: 'dy-nishijin', name: '京都名家西阵织', platform: 'douyin', platformName: '抖音', color: '#1d1d1f' },
];

const EXCLUDED = '古韵西阵织造物';

export function shiftDay(day, n) {
  const [y, m, d] = String(day).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

function byDay(rows) {
  return [...rows].sort((a, b) => (a.day < b.day ? -1 : 1));
}

function onDay(rows, day) {
  return rows.find((row) => row.day === day) || null;
}

function latestNumber(rows, key) {
  const hit = byDay(rows).filter((row) => row[key] != null).at(-1);
  return hit ? hit[key] : null;
}

function fansNetOn(rows, day) {
  const row = onDay(rows, day);
  if (!row) return null;
  if (row.gain != null && row.loss != null) return row.gain - row.loss;
  const prev = onDay(rows, shiftDay(day, -1));
  if (row.total != null && prev && prev.total != null) return row.total - prev.total;
  return null;
}

function metricDelta(rows, today, key) {
  const newer = onDay(rows, shiftDay(today, -1));
  const older = onDay(rows, shiftDay(today, -2));
  if (!newer || !older || newer[key] == null || older[key] == null) return null;
  return newer[key] - older[key];
}

function sumOrNull(values) {
  if (values.some((value) => value == null)) return null;
  return values.reduce((sum, value) => sum + value, 0);
}

export function buildLiveStats({ login = {}, followers = [], metrics = [], works = [], updatedAt = '', today }) {
  const day = today || shiftDay(new Date().toISOString().slice(0, 10), 0);
  const accounts = LIVE_ACCOUNTS.map((account) => {
    const loggedIn = login[account.platform] === true;
    const fanRows = followers.filter((row) => row.platform === account.platform);
    const mine = works.filter((work) => work.platform === account.platform && work.state === 'published');
    const playParts = mine.map((work) => latestNumber(metrics.filter((row) => row.episode_id === work.id && row.platform === work.platform), 'views'));
    const playNewParts = mine.map((work) => metricDelta(metrics.filter((row) => row.episode_id === work.id && row.platform === work.platform), day, 'views'));
    return {
      ...account,
      loggedIn,
      example: false,
      fixture: false,
      fans: latestNumber(fanRows, 'total'),
      fansNew: fansNetOn(fanRows, shiftDay(day, -1)),
      play: mine.length ? sumOrNull(playParts) : null,
      playNew: mine.length ? sumOrNull(playNewParts) : null,
      works: mine.length || null,
    };
  });
  const published = works.filter((work) => (work.platform === 'xhs' || work.platform === 'douyin') && work.state === 'published');
  const fieldDelta = (key) => {
    if (!published.length) return null;
    return sumOrNull(published.map((work) => metricDelta(metrics.filter((row) => row.episode_id === work.id && row.platform === work.platform), day, key)));
  };
  const loggedCount = accounts.filter((account) => account.loggedIn).length;
  const cards = [
    { key: 'playNew', label: '昨日新增播放数', value: fieldDelta('views') },
    { key: 'works', label: '作品总数', value: published.length ? published.length : null },
    { key: 'fansNet', label: '昨日净增粉', value: sumOrNull(accounts.map((account) => account.fansNew)) },
    { key: 'fans', label: '粉丝总数', value: sumOrNull(accounts.map((account) => account.fans)), accountTotal: loggedCount || null },
    { key: 'likeNew', label: '昨日新增点赞数', value: fieldDelta('likes') },
    { key: 'favoriteNew', label: '昨日新增收藏数', value: fieldDelta('favorites') },
    { key: 'commentNew', label: '昨日新增评论数', value: fieldDelta('comments') },
    { key: 'shareNew', label: '昨日新增转发数', value: fieldDelta('shares') },
  ].map((card) => ({ ...card, fixture: false }));
  const platforms = accounts.map((account) => ({
    platform: account.platform,
    name: account.platformName,
    example: false,
    fixture: false,
    color: account.color,
    accountTotal: account.loggedIn ? 1 : null,
    play: account.play,
    fans: account.fans,
    rank: null,
  }));
  const connected = accounts.some((account) => account.loggedIn) || cards.some((card) => card.value != null);
  return {
    live: true,
    fixture: false,
    connected,
    collected: false,
    updatedAt: updatedAt || '',
    title: '多平台总览',
    note: connected
      ? '取不到的写「未计入」，不用 0 代替。抖音「古韵西阵织造物」本阶不纳入。一个平台一份登录。'
      : '未接入。还没有登录小红书「古韵造物」和抖音「京都名家西阵织」，也还没有采到数。不显示测试夹具里的假数字。抖音「古韵西阵织造物」本阶不纳入。',
    excluded: EXCLUDED,
    cards,
    platforms,
    accounts,
  };
}

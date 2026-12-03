/* relay.js: Grade 4 Unit 7 Relay ("What do you want?").
   Students pass a conversation down a chain: "What do you want? / I want potatoes, please. / How many? / Five, please..."
   while pictures of the item show on screen. Q = the student who asks, A = the student who answers. Press +1 point
   for every finished order before the clock runs out. Whole class, or Groups: each group plays for the time limit,
   then the next group goes. */
import { initViewport, initFullscreen, hydrateIcons } from './assets/js/shared.js';
import { initCore, sfx } from './assets/core/core.js';
import { ITEMS, MIN_QTY, MAX_QTY, itemHTML, preload } from './assets/js/items.js';

const TEST_SECONDS = Number(new URLSearchParams(location.search).get('sec')) || 0;   // lets a test run a short round
/* This unit has a single conversation, so there is no Speaking Difficulty setting. */
const GROUP_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const TIME_OPTIONS = [30, 60, 120, 180];

const G = [1 / 6, 1 / 2, 5 / 6];
const grid = (...rows) => rows.flatMap((n, r) => Array.from({ length: n }, (_, c) => [n === 3 ? G[c] : n === 2 ? (c ? 0.7 : 0.3) : 0.5, G[r]]));
const LAYOUTS = {   // where each copy sits when 2 to 9 are shown (size = fraction of the picture area)
  2: { size: 0.46, pts: [[0.26, 0.5], [0.74, 0.5]] }, 3: { size: 0.46, pts: [[0.5, 0.25], [0.25, 0.75], [0.75, 0.75]] },
  4: { size: 0.46, pts: [[0.26, 0.26], [0.74, 0.26], [0.26, 0.74], [0.74, 0.74]] },
  5: { size: 0.36, pts: [[0.2, 0.2], [0.8, 0.2], [0.5, 0.5], [0.2, 0.8], [0.8, 0.8]] },
  6: { size: 0.31, pts: [[0.17, 1 / 3], [0.5, 1 / 3], [0.83, 1 / 3], [0.17, 2 / 3], [0.5, 2 / 3], [0.83, 2 / 3]] },
  7: { size: 0.3, pts: grid(2, 3, 2) }, 8: { size: 0.3, pts: grid(3, 2, 3) }, 9: { size: 0.3, pts: grid(3, 3, 3) },
};

const ra = { mode: 'class', groups: 4, seconds: 120 };
const R = { team: 0, round: 1, points: 0, current: null, ordered: [], remaining: 0, running: false, timer: null };
let classRounds = [];     // whole class: points from each round
let teamScores = [];      // groups: teamScores[team] = points from each round

const $ = id => document.getElementById(id);
const pick = list => list[Math.floor(Math.random() * list.length)];
const SCREENS = ['settings', 'play', 'finish', 'scores'];
const show = name => SCREENS.forEach(s => { $(`${s}Screen`).hidden = s !== name; });
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const teams = () => (ra.mode === 'groups' ? ra.groups : 1);

/* ---- Orders and conversation ------------------------------------------ */
function makeRound(prev) {
  let item;
  do { item = pick(ITEMS); } while (prev && prev.item.id === item.id);
  return { item, qty: MIN_QTY + Math.floor(Math.random() * (MAX_QTY - MIN_QTY + 1)) };
}
function lines(r) {
  return [
    ['asker', 'What do you want?'], ['replier', `I want <b class="picked">${r.item.name}</b>, please.`],
    ['asker', 'How many?'], ['replier', `<b class="picked">${r.qty}</b>, please.`],
    ['asker', 'Here you are.'], ['replier', 'Thank you.'],
  ];
}
function visual(r) {
  const L = LAYOUTS[r.qty];
  return `<div class="arrange">${L.pts.map(([x, y]) => `<div class="tile" style="left:${(x - L.size / 2) * 100}%;top:${(y - L.size / 2) * 100}%;width:${L.size * 100}%;height:${L.size * 100}%">${itemHTML(r.item)}</div>`).join('')}</div>`;
}

/* ---- Settings --------------------------------------------------------- */
function block(label, key, options) {
  const buttons = options.map(o => { const [v, text] = Array.isArray(o) ? o : [o, o]; return `<button type="button" class="toggle-pill${ra[key] === v ? ' active' : ''}" data-k="${key}" data-v="${v}">${text}</button>`; }).join('');
  return `<div class="settings-block"><div class="settings-label">${label}</div><div class="toggle-group">${buttons}</div></div>`;
}
function renderSettings() {
  let html = block('Play as', 'mode', [['class', 'Whole class'], ['groups', 'Groups']]);
  if (ra.mode === 'groups') html += block('How many groups', 'groups', GROUP_OPTIONS);
  html += block('Time', 'seconds', TIME_OPTIONS.map(s => [s, s < 60 ? `${s} sec` : `${s / 60} min`]));
  $('settingsBody').innerHTML = html;
}
$('settingsBody').addEventListener('click', e => {
  const b = e.target.closest('[data-k]');
  if (!b) return;
  ra[b.dataset.k] = /^\d+$/.test(b.dataset.v) ? Number(b.dataset.v) : b.dataset.v;
  renderSettings();
});

/* ---- Play ------------------------------------------------------------- */
function newGame() { classRounds = []; teamScores = Array.from({ length: teams() }, () => []); R.round = 1; startTeam(0); }
function startTeam(i) {
  clearInterval(R.timer);
  Object.assign(R, { team: i, points: 0, ordered: [], running: false, current: makeRound(null), remaining: (TEST_SECONDS || ra.seconds) * 1000 });
  show('play');
  renderPlay();
}
function roundNo() { return ra.mode === 'class' ? classRounds.length + 1 : (teamScores[0]?.length ?? 0) + 1; }
function titleText() { return ra.mode === 'groups' ? `Group ${R.team + 1}` : `Round ${roundNo()}`; }
function renderPlay() {
  const r = R.current;
  $('playTitle').textContent = titleText();
  $('pips').innerHTML = ra.mode === 'groups' ? Array.from({ length: ra.groups }, (_, i) => `<span class="seq-dot${i < R.team ? ' done' : i === R.team ? ' active' : ''}"></span>`).join('') : '';
  $('script').innerHTML = lines(r).map(([role, text]) => `<div class="line"><div class="avatar ${role}">${role === 'asker' ? 'Q' : 'A'}</div><p class="say">${text}</p></div>`).join('');
  $('pic').innerHTML = visual(r);
  $('clock').textContent = fmt(R.remaining);
  $('clock').classList.toggle('low', R.running && R.remaining <= 10000);
  $('scoreBox').textContent = R.points;
  $('pointBtn').disabled = !R.running;
  $('timerBtn').hidden = R.running;
}
function startTimer() {
  const end = performance.now() + R.remaining;
  R.running = true;
  R.timer = setInterval(() => {
    R.remaining = end - performance.now();
    if (R.remaining <= 0) { clearInterval(R.timer); R.remaining = 0; endRound(); return; }
    $('clock').textContent = fmt(R.remaining);
    $('clock').classList.toggle('low', R.remaining <= 10000);
  }, 100);
  renderPlay();
}
function addPoint() {
  if (!R.running) return;
  R.points += 1;
  R.ordered.push(R.current);
  R.current = makeRound(R.current);
  sfx.play('nextCard', { rate: 1 + Math.min(R.points, 12) * 0.02 });
  renderPlay();
}

/* ---- Finish and scores ------------------------------------------------ */
function renderCollage() {
  const box = $('collage');
  const items = R.ordered.flatMap(r => Array(r.qty).fill(r.item)).sort(() => Math.random() - 0.5);
  let size = 24;
  for (let cols = 1; cols <= Math.max(1, items.length); cols += 1) size = Math.max(size, Math.min(box.clientWidth / cols, box.clientHeight / Math.ceil(items.length / cols)));
  size = Math.floor(size - 10);
  box.innerHTML = items.map((r, i) => `<span class="cell" style="width:${size}px;height:${size}px;--rot:${(Math.random() * 24 - 12).toFixed(0)}deg;animation-delay:${Math.min(i * 30, 600)}ms">${itemHTML(r)}</span>`).join('');
}
function bar(el, buttons) {
  el.innerHTML = buttons.map(([label, fn, secondary], i) => `<button type="button" class="big-btn${secondary ? ' secondary' : ''}" data-i="${i}">${label}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.addEventListener('click', buttons[b.dataset.i][1]));
}
function endRound() {
  R.running = false;
  if (ra.mode === 'class') classRounds.push(R.points); else teamScores[R.team].push(R.points);
  $('finTitle').textContent = ra.mode === 'groups' ? titleText() : `Round ${classRounds.length}`;   // the round that just ended
  $('finalPoints').textContent = `${R.points} ${R.points === 1 ? 'point' : 'points'}`;
  const lastTeam = ra.mode === 'groups' && R.team === ra.groups - 1;
  if (ra.mode === 'groups') bar($('finBar'), [[lastTeam ? 'Display scores' : 'Start next group', () => (lastTeam ? showScores() : startTeam(R.team + 1))]]);
  else bar($('finBar'), [['Revenge round', () => startTeam(0)], ['End game', showScores, true]]);
  sfx.play('celebration');
  show('finish');
  renderCollage();
}
function showScores() {
  let html = '';
  if (ra.mode === 'class') {
    const best = Math.max(...classRounds);
    html = classRounds.map((p, i) => `<li class="solo${p === best ? ' best' : ''}"><span>Round ${i + 1}</span><span>${p} ${p === 1 ? 'point' : 'points'}</span></li>`).join('');
    bar($('scoreBar'), [['Revenge round', () => startTeam(0)]]);
  } else {
    const rows = teamScores.map((s, i) => ({ i, now: s[s.length - 1] ?? 0, before: s.length > 1 ? s[s.length - 2] : null })).sort((a, b) => b.now - a.now);
    let rank = 0;
    html = rows.map((r, k) => { if (k === 0 || r.now !== rows[k - 1].now) rank = k + 1; return `<li class="${rank === 1 ? 'first' : ''}"><span class="rank">${rank}</span><span>Group ${r.i + 1}</span><span>${r.now} ${r.now === 1 ? 'point' : 'points'}</span><span class="before">${r.before === null ? '' : `Before: ${r.before}`}</span></li>`; }).join('');
    bar($('scoreBar'), [['Revenge round', () => startTeam(0)]]);
  }
  $('ranking').innerHTML = html;
  sfx.play('allDone');
  show('scores');
}

/* ---- Wiring ----------------------------------------------------------- */
function backToSettings() { clearInterval(R.timer); R.running = false; show('settings'); renderSettings(); }
let armTimer = null;
$('gearBtn').addEventListener('click', e => {
  const b = e.currentTarget;
  if (b.classList.contains('armed')) { clearTimeout(armTimer); b.classList.remove('armed'); backToSettings(); return; }
  if (!R.running) { backToSettings(); return; }
  b.classList.add('armed'); b.title = 'Tap again to leave';
  armTimer = setTimeout(() => { b.classList.remove('armed'); b.title = 'Settings'; }, 3000);
});
$('gear2').addEventListener('click', backToSettings);
$('gear3').addEventListener('click', backToSettings);
$('startBtn').addEventListener('click', newGame);
$('timerBtn').addEventListener('click', startTimer);
$('pointBtn').addEventListener('click', addPoint);
window.addEventListener('resize', () => { if (!$('finishScreen').hidden) renderCollage(); });

initCore({ tool: 'g4-u7-relay', version: '1.0.0' });
initViewport();
preload();
['fs1', 'fs2', 'fs3', 'fs4'].forEach(id => initFullscreen($(id)));
hydrateIcons();
renderSettings();
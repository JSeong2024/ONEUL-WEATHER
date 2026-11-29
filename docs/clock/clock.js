'use strict';

const source = '../live/weather.city.ko.svg';
const timeZone = 'Asia/Seoul';
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
const dateFormat = new Intl.DateTimeFormat('ko-KR', { timeZone, dateStyle: 'full' });
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const face = document.querySelector('#face');
const time = document.querySelector('#time');
const date = document.querySelector('#date');
const fallback = document.querySelector('#fallback');
const live = document.querySelector('#live');
const status = document.querySelector('#status');
const refresh = document.querySelector('#refresh');
const flip = document.body.dataset.clock === 'flip';

function makeSpan(className, text = '') {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}

function makeHalf(position) {
  const half = makeSpan('half ' + position);
  half.append(document.createElement('b'));
  return half;
}

function makeFlipFace() {
  const cards = [];
  for (let group = 0; group < 3; group++) {
    if (group) face.append(makeSpan('dots', ':'));
    const pair = makeSpan('group');
    for (let index = 0; index < 2; index++) {
      const card = makeSpan('digit');
      card.append(makeHalf('top'), makeHalf('bottom'));
      pair.append(card);
      cards.push(card);
    }
    face.append(pair);
  }
  return cards;
}

const cards = flip ? makeFlipFace() : [];
const digitalHours = makeSpan('digital-hours');
const digitalSeconds = makeSpan('digital-seconds');
if (!flip) face.append(digitalHours, digitalSeconds);

function setDigit(card, value) {
  const [top, bottom] = card.children;
  const previous = top.firstChild.textContent;
  if (previous === value) return;

  bottom.firstChild.textContent = value;
  top.firstChild.textContent = value;
  if (!previous || motion.matches || document.hidden || !card.animate) return;

  const outgoing = makeHalf('top');
  const incoming = makeHalf('bottom');
  outgoing.firstChild.textContent = previous;
  incoming.firstChild.textContent = value;
  outgoing.classList.add('flap');
  incoming.classList.add('flap');
  // Keep the old lower half visible until the new flap crosses the hinge.
  const backing = makeHalf('bottom');
  backing.firstChild.textContent = previous;
  card.append(backing, outgoing, incoming);
  const fold = outgoing.animate(
    [{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)' }],
    { duration: 150, easing: 'ease-in', fill: 'forwards' }
  );
  const drop = incoming.animate(
    [{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }],
    { delay: 150, duration: 240, easing: 'cubic-bezier(.18,.75,.28,1)', fill: 'both' }
  );
  fold.onfinish = () => { backing.remove(); outgoing.remove(); };
  drop.onfinish = () => incoming.remove();
}

let currentFallback;
function tick() {
  const now = new Date();
  const display = timeFormat.format(now);
  if (flip) {
    display.replaceAll(':', '').split('').forEach((value, index) => setDigit(cards[index], value));
  } else {
    digitalHours.textContent = display.slice(0, 5);
    digitalSeconds.textContent = display.slice(5);
  }
  time.textContent = display;
  time.dateTime = now.toISOString();
  date.textContent = dateFormat.format(now);

  // Local art follows broad time periods when the live scene is unavailable.
  const hour = Number(display.slice(0, 2));
  const asset = hour < 5 || hour >= 20 ? '01_clear-night'
    : hour < 7 ? '11_clear-dawn'
    : hour < 18 ? '00_clear-day'
    : '12_clear-dusk';
  if (asset !== currentFallback) {
    fallback.src = 'assets/' + asset + '.webp';
    currentFallback = asset;
  }
  setTimeout(tick, 1000 - Date.now() % 1000);
}

function extractScene(svg) {
  const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const scene = parsed.querySelector('svg[data-style="city"]');
  if (parsed.querySelector('parsererror') || !scene?.querySelector('image')) {
    throw new Error('City scene missing');
  }
  scene.removeAttribute('x');
  scene.removeAttribute('y');
  return new XMLSerializer().serializeToString(scene);
}

let sceneUrl;
let currentScene;
async function refreshScene() {
  if (refresh.disabled) return;
  refresh.disabled = true;
  status.dataset.state = 'loading';
  status.textContent = '라이브 배경 확인 중…';
  let pendingUrl;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(source, { cache: 'no-cache', signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const scene = extractScene(await response.text());
    if (scene !== currentScene) {
      pendingUrl = URL.createObjectURL(new Blob([scene], { type: 'image/svg+xml' }));
      const image = new Image();
      image.src = pendingUrl;
      await image.decode();
      live.src = pendingUrl;
      live.classList.add('ready');
      if (sceneUrl) URL.revokeObjectURL(sceneUrl);
      sceneUrl = pendingUrl;
      pendingUrl = undefined;
      currentScene = scene;
    }
    status.dataset.state = 'live';
    status.textContent = '라이브 배경 · ' + timeFormat.format(new Date()).slice(0, 5) + ' 확인';
  } catch {
    status.dataset.state = 'fallback';
    status.textContent = sceneUrl ? '갱신 실패 · 직전 배경 표시 중' : '라이브 연결 실패 · 기본 배경 표시 중';
  } finally {
    clearTimeout(timeout);
    if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    refresh.disabled = false;
  }
}

refresh.addEventListener('click', refreshScene);
tick();
refreshScene();
setInterval(() => {
  if (!document.hidden) refreshScene();
}, 5 * 60 * 1000);

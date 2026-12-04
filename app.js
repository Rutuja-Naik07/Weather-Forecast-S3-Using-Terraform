(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], NS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

/* ---------- weather codes ---------- */
function wx(c, day) {
  if (c === 0) return ['Clear sky', 'clear', day ? '☀️' : '🌙'];
  if (c === 1) return ['Mostly clear', 'clear', day ? '🌤️' : '🌙'];
  if (c === 2) return ['Partly cloudy', 'partly', day ? '⛅' : '☁️'];
  if (c === 3) return ['Overcast', 'cloudy', '☁️'];
  if (c < 50) return ['Fog', 'fog', '🌫️'];
  if (c < 58) return ['Drizzle', 'rain', '🌦️'];
  if (c < 65) return [c < 63 ? 'Light rain' : 'Rain', 'rain', '🌧️'];
  if (c === 65) return ['Heavy rain', 'rain', '🌧️'];
  if (c < 68) return ['Freezing rain', 'rain', '🌧️'];
  if (c < 78) return [c < 73 ? 'Light snow' : 'Snow', 'snow', '🌨️'];
  if (c < 83) return ['Rain showers', 'rain', '🌦️'];
  if (c < 87) return ['Snow showers', 'snow', '🌨️'];
  return ['Thunderstorm', 'storm', '⛈️'];
}

/* ---------- animated weather sky (canvas) ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const SKY = {
  day:   { clear: ['#1e6fd9', '#6fb6ec'], partly: ['#2f74c4', '#8fbfe3'], cloudy: ['#5f7389', '#9fb0c1'], fog: ['#7f8c99', '#b9c2cb'], rain: ['#3f5063', '#73869a'], snow: ['#6f869c', '#bccbda'], storm: ['#242c3b', '#515d70'] },
  dusk:  { clear: ['#3b4ca0', '#ff9a6b'], partly: ['#46509e', '#f3a27f'] },
  night: { clear: ['#050b24', '#1c2c5e'], partly: ['#0a1230', '#2a3a66'], cloudy: ['#131928', '#2a3446'], fog: ['#1b232e', '#364150'], rain: ['#0c121d', '#242e3d'], snow: ['#18213a', '#3f5068'], storm: ['#07090f', '#1d2330'] }
};
const cv = $('#sky'), cx = cv.getContext('2d'), rnd = Math.random, TAU = 6.283;
let cur = null, tgt = null, sc = { mode: '', day: true }, P = { clouds: [], rain: [], snow: [], stars: [], fog: [] }, w = 0, h = 0, t = 0, last = 0, fl = 0, bolt = null, nb = 3;

function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  w = innerWidth; h = innerHeight; cv.width = w * d; cv.height = h * d; cx.setTransform(d, 0, 0, d, 0, 0);
  build(); if (reduce) frame(performance.now());
}
function build() {
  const { mode, day } = sc, k = Math.min(1, w / 1200 + .35), wet = mode === 'rain' || mode === 'storm';
  const nc = { clear: 2, partly: 6, cloudy: 10, fog: 3, rain: 9, snow: 7, storm: 11 }[mode] || 0;
  P.clouds = Array.from({ length: nc }, () => ({ x: rnd() * w, y: h * (.04 + rnd() * (wet ? .35 : .45)), s: .7 + rnd() * 1.1, v: 6 + rnd() * 16, a: mode === 'clear' ? .35 : .55 + rnd() * .35 }));
  const nr = mode === 'storm' ? 420 : mode === 'rain' ? 240 : 0;
  P.rain = Array.from({ length: Math.round(nr * k) }, () => ({ x: rnd() * w, y: rnd() * h, l: 10 + rnd() * 16, v: 650 + rnd() * 350 }));
  P.snow = Array.from({ length: mode === 'snow' ? Math.round(170 * k) : 0 }, () => ({ x: rnd() * w, y: rnd() * h, r: 1.2 + rnd() * 3, v: 30 + rnd() * 60, p: rnd() * 6.28 }));
  P.stars = Array.from({ length: !day && (mode === 'clear' || mode === 'partly') ? 150 : 0 }, () => ({ x: rnd() * w, y: rnd() * h * .7, r: .4 + rnd() * 1.2, p: rnd() * 6.28 }));
  P.fog = Array.from({ length: mode === 'fog' ? 6 : 0 }, (_, i) => ({ x: rnd() * w, y: h * (.2 + i * .13), v: 10 + rnd() * 14, s: .8 + rnd() * .6 }));
}
function setScene(mode, ph) {
  const day = ph !== 'night', pal = (SKY[ph] && SKY[ph][mode]) || SKY[day ? 'day' : 'night'][mode];
  tgt = pal.map(hex); if (!cur || reduce) cur = tgt.map(a => [...a]);
  const changed = sc.mode !== mode || sc.day !== day; sc = { mode, day };
  document.body.dataset.mode = mode;
  if (changed) build(); if (reduce) frame(performance.now());
}
const PUFFS = [[0, 0, 60], [55, -18, 70], [115, 0, 58], [50, 12, 62], [-40, 10, 44], [160, 14, 40]];
function cloud(c) {
  const m = sc.mode, base = m === 'rain' || m === 'storm' ? [78, 88, 104] : m === 'fog' ? [205, 210, 216] : [255, 255, 255];
  const col = base.map(v => Math.round(v * (sc.day ? 1 : .3))).join(',');
  for (const [px, py, r] of PUFFS) {
    const x = c.x + px * c.s, y = c.y + py * c.s, g = cx.createRadialGradient(x, y, 0, x, y, r * c.s);
    g.addColorStop(0, `rgba(${col},${c.a})`); g.addColorStop(1, `rgba(${col},0)`);
    cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r * c.s, 0, TAU); cx.fill();
  }
}
function frame(ts) {
  const dt = Math.min((ts - last) / 1000 || 0, .05); last = ts; t += dt;
  if (cur) {
    const e = Math.min(1, dt * 2.2);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) cur[i][j] += (tgt[i][j] - cur[i][j]) * e;
    const g = cx.createLinearGradient(0, 0, 0, h), c = a => `rgb(${a.map(Math.round)})`;
    g.addColorStop(0, c(cur[0])); g.addColorStop(1, c(cur[1])); cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  }
  for (const s of P.stars) { cx.fillStyle = `rgba(255,255,255,${(.5 + .5 * Math.sin(t * 1.5 + s.p)) * .9})`; cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, TAU); cx.fill(); }
  for (const c of P.clouds) { c.x += c.v * dt; if (c.x > w + 200 * c.s) c.x = -260 * c.s; cloud(c); }
  for (const f of P.fog) {
    f.x += f.v * dt; if (f.x > w + 500) f.x = -500;
    cx.save(); cx.translate(f.x, f.y); cx.scale(f.s * 3, 1);
    const g = cx.createRadialGradient(0, 0, 0, 0, 0, 220); g.addColorStop(0, sc.day ? 'rgba(235,240,245,.3)' : 'rgba(120,135,155,.3)'); g.addColorStop(1, 'rgba(235,240,245,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, 220, 0, TAU); cx.fill(); cx.restore();
  }
  if (P.rain.length) {
    const sl = sc.mode === 'storm' ? .28 : .12;
    cx.strokeStyle = sc.day ? 'rgba(210,225,245,.5)' : 'rgba(170,190,225,.4)'; cx.lineWidth = 1.2; cx.beginPath();
    for (const r of P.rain) { r.y += r.v * dt; r.x -= r.v * sl * dt; if (r.y > h) { r.y = -20; r.x = rnd() * w + h * sl; } cx.moveTo(r.x, r.y); cx.lineTo(r.x + r.l * sl, r.y - r.l); }
    cx.stroke();
  }
  if (P.snow.length) {
    cx.fillStyle = 'rgba(255,255,255,.88)'; cx.beginPath();
    for (const s of P.snow) { s.y += s.v * dt; s.x += Math.sin(t + s.p) * 20 * dt; if (s.y > h + 5) { s.y = -5; s.x = rnd() * w; } cx.moveTo(s.x + s.r, s.y); cx.arc(s.x, s.y, s.r, 0, TAU); }
    cx.fill();
  }
  if (sc.mode === 'storm' && !reduce && (nb -= dt) < 0) {
    nb = 2 + rnd() * 5; fl = 1; let x = w * (.15 + rnd() * .7), y = 0; bolt = [[x, y]];
    while (y < h * .6) { x += (rnd() - .5) * 70; y += 25 + rnd() * 35; bolt.push([x, y]); }
  }
  if (fl > 0) {
    cx.fillStyle = `rgba(220,230,255,${fl * .35})`; cx.fillRect(0, 0, w, h);
    if (bolt && fl > .5) { cx.strokeStyle = '#f2f6ff'; cx.lineWidth = 2.5; cx.shadowColor = '#9bb8ff'; cx.shadowBlur = 24; cx.beginPath(); bolt.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke(); cx.shadowBlur = 0; }
    fl -= dt * 2.5; if (fl <= 0) bolt = null;
  }
  if (!reduce) requestAnimationFrame(frame);
}

/* ---------- state ---------- */
const PRESETS = [
  { name: 'Pune', admin1: 'Maharashtra', country: 'India', latitude: 18.5196, longitude: 73.8554 },
  { name: 'Mumbai', admin1: 'Maharashtra', country: 'India', latitude: 19.076, longitude: 72.8777 },
  { name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276 },
  { name: 'Reykjavik', admin1: 'Capital Region', country: 'Iceland', latitude: 64.1466, longitude: -21.9426 },
  { name: 'Miami', admin1: 'Florida', country: 'United States', latitude: 25.7617, longitude: -80.1918 },
  { name: 'Tokyo', admin1: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503 }
];
const S = { data: null, place: null, unit: store.get('unit') || 'c', day: 0, hour: 12, nowH: 12, mode: null, brolly: null, favs: [] };
try { S.place = JSON.parse(store.get('place')); } catch {}
S.place = S.place || PRESETS[0];
try { S.favs = JSON.parse(store.get('favs')) || []; } catch {}
const T = c => Math.round(S.unit === 'c' ? c : c * 9 / 5 + 32);
const h12 = n => (n % 12 || 12) + (n < 12 ? ' am' : ' pm');
const clock = s => { const [H, M] = s.slice(11, 16).split(':'); return `${H % 12 || 12}:${M} ${H < 12 ? 'am' : 'pm'}`; };
const hrs = s => +s.slice(11, 13) + +s.slice(14, 16) / 60;
const same = (a, b) => a.name === b.name && Math.abs(a.latitude - b.latitude) < .05;
const status = m => { $('#status').textContent = m; };
const phase = (hr, sr, ss) => hr < sr - .7 || hr > ss + .5 ? 'night' : Math.abs(hr - sr) <= 1 || Math.abs(hr - ss) <= 1 ? 'dusk' : 'day';

let shown = 0;
function num(el, to, anim) {
  const from = shown; shown = to;
  if (reduce || from === to || !anim) { el.textContent = to; return; }
  const t0 = performance.now();
  (function step(n) { const p = Math.min(1, (n - t0) / 600); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
}

/* ---------- sun & moon arc ---------- */
const sun = $('#sun'), moon = $('#moon');
for (let i = 0; i < 12; i++) { const l = document.createElementNS(NS, 'line'); l.setAttribute('y1', -33); l.setAttribute('y2', -45); l.setAttribute('transform', `rotate(${i * 30})`); $('#rays').append(l); }
function arc(hr, sr, ss, mode) {
  const up = hr >= sr - .7 && hr <= ss, dim = ['cloudy', 'rain', 'storm', 'fog', 'snow'].includes(mode);
  const p = up ? Math.min(1, Math.max(0, (hr - sr) / (ss - sr))) : (hr > ss ? hr - ss : hr + 24 - ss) / (24 - (ss - sr));
  const x = 300 - 260 * Math.cos(p * Math.PI), y = 260 - 230 * Math.sin(p * Math.PI);
  for (const [el, on] of [[sun, up], [moon, !up]]) { el.style.transform = `translate(${x}px,${y}px)`; el.style.opacity = on ? (dim ? .45 : 1) : 0; }
  $('#disc').style.fill = p < .1 || p > .9 ? '#ff9d4d' : '#ffd23f';
}

/* ---------- thermometer ---------- */
const TF = c => Math.min(1, Math.max(0, (c + 10) / 55)), TY = c => 194 - 174 * TF(c);
function thermo(c, lo, hi, feels) {
  const col = `hsl(${210 - 210 * TF(c)} 85% 55%)`;
  $('#hg').style.transform = `scaleY(${(20 + 174 * TF(c)) / 194})`; $('#hg').style.fill = col; $('#bulb').style.fill = col;
  $('#lowm').style.transform = `translateY(${TY(lo)}px)`; $('#highm').style.transform = `translateY(${TY(hi)}px)`;
  $('#ticks').innerHTML = [-10, 0, 10, 20, 30, 40].map(v => `<line class="tk" x1="62" x2="70" y1="${TY(v)}" y2="${TY(v)}"/><text class="tt" x="75" y="${TY(v) + 4}">${T(v)}°</text>`).join('');
  $('#tcap').textContent = `Feels like ${T(feels)}° · Low ${T(lo)}° · High ${T(hi)}°`;
}

/* ---------- umbrella ---------- */
for (let i = 0; i < 9; i++) {
  const x = 6 + i * 16, d = Math.abs(x - 70) < 62 ? 10 + 74 * (1 - Math.sqrt(1 - Math.pow((x - 70) / 62, 2))) : 160;
  const l = document.createElementNS(NS, 'line'); l.setAttribute('class', 'drop'); l.setAttribute('x1', x); l.setAttribute('x2', x); l.setAttribute('y1', 0); l.setAttribute('y2', 12);
  l.style.setProperty('--end', d + 'px'); l.style.setProperty('--d', (i * .13) % 1 + 's'); $('#drops').append(l);
}
function brolly(pop, mode) {
  const wet = pop >= 40 || mode === 'rain' || mode === 'storm', open = S.brolly == null ? wet : S.brolly, b = $('#brolly');
  b.classList.toggle('open', open); b.classList.toggle('wet', open && wet);
  $('#bcap').textContent = (wet ? 'Take an umbrella' : pop >= 20 ? 'Maybe pack one' : 'No umbrella needed') + ` · ${pop}% chance of rain`;
}
const flipBrolly = () => { S.brolly = !$('#brolly').classList.contains('open'); update(); };
$('#brolly').addEventListener('click', flipBrolly);
$('#brolly').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipBrolly(); } });

/* ---------- render ---------- */
function update(anim) {
  const d = S.data, H = d.hourly, D = d.daily, i = S.day * 24 + S.hour;
  const code = H.weather_code[i], [label, live, icon] = wx(code, H.is_day[i]), mode = S.mode || live;
  const sr = hrs(D.sunrise[S.day]), ss = hrs(D.sunset[S.day]);
  num($('#temp'), T(H.temperature_2m[i]), anim);
  $('#cond').textContent = `${icon} ${label}`;
  const wd = new Date(D.time[S.day] + 'T00:00').toLocaleDateString('en', { weekday: 'long' });
  $('#when').textContent = `${S.day === 0 && S.hour === S.nowH ? 'Now' : h12(S.hour)} · ${wd}`;
  setScene(mode, phase(S.hour, sr, ss)); arc(S.hour, sr, ss, mode);
  thermo(H.temperature_2m[i], D.temperature_2m_min[S.day], D.temperature_2m_max[S.day], H.apparent_temperature[i]);
  brolly(H.precipitation_probability[i], mode);
  const dl = Math.round((ss - sr) * 60), uv = D.uv_index_max[S.day];
  $('#stats').innerHTML = [['🌡️ Feels like', T(H.apparent_temperature[i]) + '°'], ['💧 Humidity', H.relative_humidity_2m[i] + '%'], ['💨 Wind', Math.round(H.wind_speed_10m[i]) + ' km/h'],
    ['☔ Rain chance', H.precipitation_probability[i] + '%'], ['🔆 UV index', Math.round(uv)], ['🌅 Daylight', `${Math.floor(dl / 60)}h ${dl % 60}m`]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('#hour').value = S.hour;
  $$('.day').forEach((b, k) => b.setAttribute('aria-pressed', k === S.day));
}
function render() {
  const d = S.data, D = d.daily, p = S.place;
  $('#place').textContent = p.name; $('#region').textContent = [p.admin1, p.country].filter(Boolean).join(', ');
  $('#fav').setAttribute('aria-pressed', S.favs.some(f => same(f, p))); $('#fav').textContent = S.favs.some(f => same(f, p)) ? '★' : '☆';
  $('#rise').textContent = 'Sunrise ' + clock(D.sunrise[S.day]); $('#set').textContent = 'Sunset ' + clock(D.sunset[S.day]);
  $('#days').innerHTML = D.time.map((day, k) => `<button type="button" class="day m-${wx(D.weather_code[k], 1)[1]}" data-k="${k}" aria-pressed="false"><b>${k ? new Date(day + 'T00:00').toLocaleDateString('en', { weekday: 'short' }) : 'Today'}</b><span class="ic">${wx(D.weather_code[k], 1)[2]}</span><span>${T(D.temperature_2m_max[k])}°</span><small>${T(D.temperature_2m_min[k])}°</small></button>`).join('');
  places(); clockTick(); update(true);
}
function places() {
  const all = [...S.favs, ...PRESETS.filter(x => !S.favs.some(f => same(f, x)))];
  $('#places').innerHTML = ''; all.forEach(x => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pin';
    b.textContent = (S.favs.some(f => same(f, x)) ? '★ ' : '📍 ') + x.name; b.setAttribute('aria-pressed', same(x, S.place)); b.onclick = () => load(x); $('#places').append(b);
  });
}
function clockTick() {
  if (!S.data) return; const p = S.place;
  try { $('#local').textContent = `Local time ${new Date().toLocaleTimeString('en', { timeZone: S.data.timezone, hour: 'numeric', minute: '2-digit' })} · ${Math.abs(p.latitude).toFixed(2)}°${p.latitude >= 0 ? 'N' : 'S'} ${Math.abs(p.longitude).toFixed(2)}°${p.longitude >= 0 ? 'E' : 'W'}`; } catch {}
}
setInterval(clockTick, 20000);

async function load(p) {
  S.place = p; store.set('place', JSON.stringify(p)); status('Loading forecast…'); document.body.setAttribute('aria-busy', 'true');
  try {
    const q = `latitude=${p.latitude}&longitude=${p.longitude}&timezone=auto&forecast_days=7&current=temperature_2m`
      + '&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m,is_day'
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max';
    const r = await fetch('https://api.open-meteo.com/v1/forecast?' + q); if (!r.ok) throw 0;
    S.data = await r.json(); S.day = 0; S.brolly = null; S.nowH = S.hour = +S.data.current.time.slice(11, 13); render(); status('');
  } catch { status('Could not load the forecast. Check your connection and try again.'); }
  finally { document.body.removeAttribute('aria-busy'); }
}

/* ---------- controls ---------- */
$('#hour').addEventListener('input', e => { S.hour = +e.target.value; S.brolly = null; if (S.data) update(true); });
$('#now').onclick = () => { S.day = 0; S.hour = S.nowH; S.mode = null; S.brolly = null; syncChips(); update(true); status(''); };
$('#days').addEventListener('click', e => {
  const b = e.target.closest('.day'); if (!b) return;
  S.day = +b.dataset.k; S.hour = S.day ? 12 : S.nowH; S.brolly = null;
  $('#rise').textContent = 'Sunrise ' + clock(S.data.daily.sunrise[S.day]); $('#set').textContent = 'Sunset ' + clock(S.data.daily.sunset[S.day]); update(true);
});
$('#fav').onclick = () => {
  const on = S.favs.some(f => same(f, S.place));
  S.favs = on ? S.favs.filter(f => !same(f, S.place)) : [...S.favs, S.place]; store.set('favs', JSON.stringify(S.favs));
  $('#fav').textContent = on ? '☆' : '★'; $('#fav').setAttribute('aria-pressed', !on); places();
};
$('#locate').onclick = () => {
  if (!navigator.geolocation || !isSecureContext) { status('Location needs a secure (HTTPS) page. Search for your city instead.'); return; }
  status('Finding your location…');
  navigator.geolocation.getCurrentPosition(g => load({ name: 'My location', admin1: '', country: '', latitude: +g.coords.latitude.toFixed(3), longitude: +g.coords.longitude.toFixed(3) }),
    () => status('Could not get your location. Allow location access or search for your city.'), { timeout: 8000 });
};
$('#units').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; S.unit = b.dataset.u; store.set('unit', S.unit);
  $$('#units button').forEach(x => x.setAttribute('aria-pressed', x.dataset.u === S.unit)); if (S.data) render();
});
function syncChips() { $$('#preview button').forEach(x => x.setAttribute('aria-pressed', x.dataset.m === (S.mode || 'live'))); }
$('#preview').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !S.data) return;
  S.mode = b.dataset.m === 'live' ? null : b.dataset.m; S.brolly = null; syncChips(); update(true);
  status(S.mode ? 'Previewing a sky. The forecast numbers are unchanged.' : '');
});

/* ---------- search ---------- */
const q = $('#q'), box = $('#results'); let timer, found = [];
const hide = () => { box.hidden = true; box.innerHTML = ''; };
async function suggest(v) {
  try { found = (await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(v)}&count=6&language=en&format=json`)).json()).results || []; }
  catch { found = []; status('Search is unavailable. Check your connection.'); return found; }
  box.innerHTML = '';
  if (!found.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = `No city matches “${v}”. Check the spelling or try a nearby city.`; box.append(li); }
  found.forEach(p => {
    const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('small');
    b.type = 'button'; b.textContent = p.name; s.textContent = [p.admin1, p.country].filter(Boolean).join(', '); b.append(s); b.onclick = () => pick(p); li.append(b); box.append(li);
  });
  box.hidden = false; return found;
}
function pick(p) { q.value = ''; hide(); status(''); load(p); }
q.addEventListener('input', () => { clearTimeout(timer); const v = q.value.trim(); if (v.length < 2) { hide(); return; } timer = setTimeout(() => suggest(v), 250); });
$('#search').addEventListener('submit', async e => { e.preventDefault(); const v = q.value.trim(); if (!v) return; const l = box.hidden ? await suggest(v) : found; if (l.length) pick(l[0]); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
document.addEventListener('click', e => { if (!e.target.closest('.search')) hide(); });

/* ---------- start ---------- */
$$('#units button').forEach(x => x.setAttribute('aria-pressed', x.dataset.u === S.unit));
addEventListener('resize', resize); resize(); setScene('clear', 'day');
if (!reduce) requestAnimationFrame(frame);
load(S.place);
})();

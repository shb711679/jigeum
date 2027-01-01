// 만져 보기 세 가지: 불 켜 보기, 눈 밟아 보기, 입김 불어 보기
import { chill, deg, wear, leg, clockText, lit, md } from './feel.js';
const $ = (s) => document.querySelector(s); const D = JSON.parse($('#touch-data').textContent); const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const day0 = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(Date.now()); const hm = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit' }); const nowMin = () => { const [h, m] = hm.format(Date.now()).split(':'); return h % 24 * 60 + +m; };
const days = Object.keys(D.days).filter((d) => d >= day0); const buzz = (x) => navigator.vibrate?.(x);
let ac; const audio = () => { const A = window.AudioContext || window.webkitAudioContext; if (A) { ac ||= new A(); ac.resume(); } return ac; };
// 짧은 소리 하나. 잡음을 걸러 만든다
function puff(freq, len, vol, q = 1, type = 'bandpass') { if (!audio()) return; const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i += 1) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; s.connect(f).connect(g).connect(ac.destination); s.start(); }

if (D.kind === 'light') {
  const st = $('.stage'), r = $('#time'); let day = day0, pulled = false, was = null;
  const open = day >= D.s && day <= D.e; const live = () => open && nowMin() >= 900;
  function show() { const m = +r.value, v = lit(m, D.h), sun = D.days[day]?.sun || 1045, dark = Math.max(0, Math.min(1, (m - sun + 20) / 50)); const on = v.on && (pulled || m >= D.h[0] * 60); st.style.setProperty('--dark', dark); st.classList.toggle('lit', on); document.body.classList.toggle('glow', on); $('.now b').textContent = clockText(m); $('.now strong').textContent = open ? v.big : '오늘은 안 켜져요'; $('.now span').textContent = open ? v.sub : D.s > day ? `${md(D.s)}부터 켜요` : `${md(D.e)}에 끝났어요`; if (!open) { st.classList.remove('lit'); document.body.classList.remove('glow'); } if (was === false && on && open) { buzz([20, 40, 60]); if (ac) { puff(2600, .5, .12, 3); } } was = on && open; }
  r.addEventListener('input', () => { audio(); pulled = false; $('.say2').textContent = ''; show(); });
  $('.cord').addEventListener('click', () => { audio(); puff(1800, .04, .6, 2); const c = $('.cord'); c.classList.remove('tug'); void c.offsetWidth; c.classList.add('tug'); const v = lit(+r.value, D.h); if (open && v.on) { st.classList.toggle('lit'); document.body.classList.toggle('glow', st.classList.contains('lit')); buzz(40); return; } buzz(15); if (!calm) { st.classList.add('blink'); setTimeout(() => st.classList.remove('blink'), 130); } $('.say2').textContent = !open ? `딸깍. ${D.s > day ? `${md(D.s)}이 되어야` : '이제는'} ${D.s > day ? '켜져요.' : '안 켜져요.'}` : +r.value < D.h[0] * 60 ? `딸깍. ${clockText(D.h[0] * 60)} 전에는 안 켜져요.` : '딸깍. 오늘 불은 꺼졌어요.'; });
  $('#live').addEventListener('click', () => { r.value = live() ? nowMin() : 900; pulled = false; $('.say2').textContent = ''; show(); });
  r.value = live() ? nowMin() : 900; $('#live').hidden = !live(); show(); setInterval(() => { if (live() && document.activeElement !== r && Math.abs(+r.value - nowMin()) <= 2) { r.value = nowMin(); show(); } }, 20000);
}

if (D.kind === 'snow') {
  const cm = D.days[days[0]]?.snow ?? 0, P = 5, y0 = 400 - cm * P; const L = [$('#l0'), $('#l1')]; let n = 0; const holes = $('#holes');
  $('#snow').setAttribute('d', `M0 ${y0}Q100 ${y0 - 7} 200 ${y0}T390 ${y0 - 3}V440H0Z`); $('.now strong').textContent = `${cm}cm`; $('.now span').textContent = leg(cm);
  L[0].style.transform = `translate(0,${cm < 1 ? 0 : -cm * P}px)`; L[1].style.transform = L[0].style.transform;
  function step() { audio(); const i = n % 2, g = L[i], x = i ? 236 : 130; n += 1; g.style.transition = 'transform .16s ease-out'; g.style.transform = `translate(0,${-cm * P - 46}px)`; setTimeout(() => { g.style.transition = 'transform .22s ease-in'; g.style.transform = 'translate(0,0)'; setTimeout(() => { const k = Math.min(1, cm / 30); if (cm >= 1) { puff(900 - 350 * k, .18 + .22 * k, .9, .8); setTimeout(() => puff(2400, .12 + .1 * k, .35, 2), 45); buzz([18 + 30 * k]); holes.insertAdjacentHTML('beforeend', `<path d="M${x - 30} ${y0 - 2}h70v${cm * P}h-70z" fill="#d5e6f1"/>`); while (holes.children.length > 2) holes.firstChild.remove(); } else { puff(300, .08, .8, 1, 'lowpass'); buzz(12); } }, 200); const o = L[1 - i]; setTimeout(() => { o.style.transition = 'transform .5s'; }, 0); }, 170); $('.say2').textContent = n < 10 ? `${n}걸음` : n === 10 ? `열 걸음 걸었어요. ${cm >= 12 ? '목이 긴 방수 신발이 꼭 필요해요.' : '미끄럼 막는 신발이면 돼요.'}` : `${n}걸음`; }
  $('.press').addEventListener('click', step); $('.stage').addEventListener('click', step);
}

if (D.kind === 'breath') {
  const openDays = days.filter((d) => d >= D.s && d <= D.e); const use = openDays.length ? openDays : days.slice(0, 1); let day = use[0], hour = D.hours[0], t, c, hold = false, loud = 0, mic, level;
  const cv = $('canvas'), g = cv.getContext('2d'); const fit = () => { cv.width = cv.clientWidth; cv.height = cv.clientHeight; }; fit(); addEventListener('resize', fit);
  const chips = () => { $('.ds').innerHTML = use.map((d) => `<button type="button" data-d="${d}" aria-pressed="${d === day}">${d === day0 ? '오늘' : md(d)}</button>`).join(''); $('.hs').innerHTML = D.hours.map((h) => `<button type="button" data-h="${h}" aria-pressed="${h === hour}">${clockText(h * 60)}</button>`).join(''); };
  function show() { const x = D.days[day]; t = x.t[hour]; c = Math.min(t, chill(t, x.v[hour])); $('.now strong').textContent = deg(c); $('.now span').textContent = `체감온도예요. 기온 ${deg(t)}, 바람 초속 ${Math.round(x.v[hour] / 3.6)}m`; const w = wear(c); $('.wear b').textContent = w[0]; $('.wear ul').innerHTML = w[1].map((k) => `<li>${k}</li>`).join(''); $('.say2').textContent = t > 10 ? '이 기온에서는 입김이 거의 안 보여요.' : t > 0 ? '입김이 옅게 나오는 추위예요.' : '입김이 짙게 나오는 추위예요. 손가락으로 닦아 보세요.'; chips(); }
  // 찰수록 짙고 오래 남는다
  const thick = () => Math.max(.02, Math.min(1, (12 - t) / 24));
  function loop() { if (level) { const a = new Uint8Array(level.fftSize); level.getByteTimeDomainData(a); let s = 0; for (const v of a) s += (v - 128) ** 2; loud = Math.sqrt(s / a.length) / 40; } const f = hold ? 1 : loud > .12 ? Math.min(1, loud) : 0;
    if (f) { for (let i = 0; i < 5; i += 1) { const r = cv.width * (.1 + Math.random() * .22), x = cv.width * (.5 + (Math.random() - .5) * .75), y = cv.height * (.56 + (Math.random() - .5) * .62), q = g.createRadialGradient(x, y, 0, x, y, r), a = .16 * f * thick(); q.addColorStop(0, `rgba(244,249,252,${a})`); q.addColorStop(1, 'rgba(244,249,252,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } }
    else if (Math.random() < .5) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${.004 + .03 * (1 - thick())})`; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
    requestAnimationFrame(loop); }
  let px; const wipe = (e) => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; g.globalCompositeOperation = 'destination-out'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(...(px || [x, y])); g.lineTo(x, y + .1); g.stroke(); g.globalCompositeOperation = 'source-over'; px = [x, y]; };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); px = null; wipe(e); }); cv.addEventListener('pointermove', (e) => { if (e.buttons) wipe(e); });
  const btn = $('.press'); const on = (e) => { e.preventDefault(); if (hold) return; hold = true; puff(700, 1.6, .25, .6); btn.classList.add('on'); }; const off = () => { hold = false; btn.classList.remove('on'); };
  btn.addEventListener('pointerdown', on); for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, off); btn.addEventListener('contextmenu', (e) => e.preventDefault()); btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') on(e); }); btn.addEventListener('keyup', off);
  const m = $('#mic'); const quiet = () => { mic?.getTracks().forEach((k) => k.stop()); mic = level = null; loud = 0; m.textContent = '마이크 켜고 진짜로 불기'; }; if (!navigator.mediaDevices?.getUserMedia) m.hidden = true;
  m.addEventListener('click', async () => { if (mic) { quiet(); return; } try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); audio(); level = ac.createAnalyser(); level.fftSize = 512; ac.createMediaStreamSource(mic).connect(level); m.textContent = '폰 아래쪽에 하 하고 불어 보세요. 누르면 꺼요'; } catch { m.textContent = '마이크를 켤 수 없어요. 위 단추를 꾹 누르세요'; } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { off(); if (mic) quiet(); } });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-d],[data-h]'); if (!b) return; if (b.dataset.d) day = b.dataset.d; else hour = +b.dataset.h; show(); $(b.dataset.d ? `[data-d="${day}"]` : `[data-h="${hour}"]`).focus({ preventScroll: true }); });
  show(); requestAnimationFrame(loop);
}

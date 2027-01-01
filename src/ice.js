// 얼음 뚫기. 화면에서 1cm는 폰의 실제 1cm에 가깝다(60px). 내려간 만큼 구멍이 깊어진다.
const PX = 60; const $ = (s) => document.querySelector(s); const D = JSON.parse($('#ice-data').textContent);
const well = $('.well'), hole = $('.hole'), bit = $('.bit'), num = $('.depth b'), word = $('.depth span'), btn = $('.drill');
let low = D.now[0], high = D.now[1], hold = 0, last = 0, wet = false, ac, noise, gain, filt;
function sound() { if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); const n = ac.sampleRate, b = ac.createBuffer(1, n, n), c = b.getChannelData(0); for (let i = 0; i < n; i += 1) c[i] = (Math.random() * 2 - 1) * (.55 + .45 * Math.sin(i / n * 2 * Math.PI * 22)); noise = ac.createBufferSource(); noise.buffer = b; noise.loop = true; filt = ac.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = 1900; filt.Q.value = 1.1; gain = ac.createGain(); gain.gain.value = 0; noise.connect(filt).connect(gain).connect(ac.destination); noise.start(); }
const loud = (v) => { if (gain) gain.gain.setTargetAtTime(v, ac.currentTime, .05); };
function splash() { navigator.vibrate?.([30, 40, 90]); if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(420, ac.currentTime); o.frequency.exponentialRampToValueAtTime(70, ac.currentTime + .4); g.gain.setValueAtTime(.35, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .6); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .6); }
const fmt = (v) => (Math.round(v * 10) / 10).toFixed(1);
function draw() {
  const top = well.getBoundingClientRect().top, d = Math.max(0, Math.min((innerHeight * .46 - top) / PX, D.need + 2));
  hole.style.height = bit.style.top = `${d * PX}px`; num.textContent = `${fmt(Math.min(d, D.need))}cm`; const w = d > low;
  word.textContent = d <= 0 ? '아래로 내리거나 단추를 꾹 누르세요' : !w ? '얼음을 뚫는 중' : d < high ? '여기부터는 얼었을 수도, 물일 수도' : d < D.need ? '물이에요. 아직 기준선이 아니에요' : `여기가 기준선, ${D.need}cm`;
  if (w !== wet) { wet = w; document.body.classList.toggle('wet', w); if (w) splash(); }
  if (filt) filt.frequency.value = w ? 320 : 1500 + 60 * d;
  return d;
}
function run(t) { if (!hold) return; const dt = Math.min(50, t - last); last = t; scrollBy(0, dt * (wet ? .5 : .24)); const d = draw(); loud(wet ? .06 : .22); if (!wet && Math.random() < .25) navigator.vibrate?.(12); if (d >= D.need + 1) { stop(); return; } requestAnimationFrame(run); }
function start(e) { e.preventDefault(); if (hold) return; sound(); hold = 1; btn.classList.add('on'); if (well.getBoundingClientRect().top > innerHeight * .46) scrollBy(0, well.getBoundingClientRect().top - innerHeight * .46); last = performance.now(); requestAnimationFrame(run); }
function stop() { hold = 0; loud(0); btn.classList.remove('on'); }
btn.addEventListener('pointerdown', start); for (const x of ['pointerup', 'pointercancel', 'blur']) addEventListener(x, stop); btn.addEventListener('contextmenu', (e) => e.preventDefault());
btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') start(e); }); btn.addEventListener('keyup', stop);
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
function day(k) { const v = D[k]; [low, high] = v; well.style.setProperty('--low', `${low * PX}px`); well.style.setProperty('--high', `${Math.min(high, D.need) * PX}px`); for (const i of document.querySelectorAll('.rule i')) i.classList.toggle('w', +i.dataset.c > low); $('.mark.w').textContent = D.m && k === 'now' ? `잰 얼음은 ${Math.round(low)}cm, 여기서 물` : high - low > .5 ? `적게 잡으면 ${fmt(low)}cm, 여기서 물` : `${fmt(low)}cm, 여기서 물`; for (const b of document.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', b.dataset.k === k); draw(); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { stop(); day(b.dataset.k); const y = well.getBoundingClientRect().top + scrollY - innerHeight * .46; scrollTo({ top: Math.max(0, y) }); } });
new IntersectionObserver(([x]) => document.body.classList.toggle('done', x.isIntersecting), { rootMargin: '0px 0px -25% 0px' }).observe($('.after'));
addEventListener('scroll', draw, { passive: true }); addEventListener('resize', draw); day('now');

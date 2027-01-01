// 축제 일정 + AI 답 + 확인한 소식 → dist/ (정적 HTML)
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { md, wd, hr, aliases, findIn, squash, iso, stale, shutThen } from '../src/logic.js';
const at = (p) => new URL(`../${p}`, import.meta.url); const read = async (p) => JSON.parse(await readFile(at(p), 'utf8').catch(() => 'null'));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`); const SITE = (process.env.SITE_URL || '').replace(/\/$/, '');
let fest = await read('data/festivals.json'); let ans = await read('data/answers.json'); const sample = !ans; const hand = !fest; // sample: AI 답이 없는 시안, hand: 일정을 사람이 옮김
if (sample && process.env.REQUIRE_REAL) { console.error('실제 자료가 없어 배포를 멈춥니다. 지난 화면이 그대로 남습니다.'); process.exit(1); }
if (hand) { // 관광공사 키가 없을 때: 2027-01-01에 사람이 옮긴 일정
  const list = (await read('data/seed.json')).map((f) => ({ ...f, al: aliases(f.n, f.al) })); fest = { at: '2027-01-01T05:00:00Z', list };
}
if (sample) ans = { latest: '2026-12-27', stat: null, all: [], said: {} };
const today = iso(Date.now()); const F = fest.list; const notices = await read('data/notices.json') || [];
// 확인한 소식을 이름으로 잇는다. 기한이 지났거나 확인한 지 21일 넘은 소식은 쓰지 않는다
for (const n of notices) { if (!n.seen || n.until < today || (Date.parse(today) - Date.parse(n.seen)) / 864e5 > 21) continue; const al = n.match.map(squash); const f = F.find((x) => x.al.some((a) => al.includes(a))); if (f) { const { match, until, was, ...rest } = n; f.news = rest; if (was && !f.was) f.was = was; } }
for (const f of F) { const s = ans.said[f.id] || []; f.count = s.length; const old = stale(s, f); if (old.length) { f.old = { n: old.length, of: s.length, late: old.filter((x) => x.week === ans.latest).length, week: ans.latest }; s.sort((a, b) => old.includes(a) - old.includes(b)); } if (s.length) f.ai = [...new Map([...s].sort((a, b) => b.week.localeCompare(a.week)).map((x) => [x.model + x.slug, x])).values()].sort((a, b) => old.includes(b) - old.includes(a)).slice(0, 3).map(({ days, ...x }) => (old.some((o) => o.quote === x.quote && o.model === x.model) ? { ...x, old: 1 } : x)); else if (sample && f.seedAi) f.ai = [{ quote: '이때 AI 답에 나온 축제예요. 실제 답 문장은 출품용 화면에 보여요.', model: 'AI', week: `2026-${f.seedAi.match(/\d+/g)[0].padStart(2, '0')}-${f.seedAi.match(/\d+/g)[1].padStart(2, '0')}`, slug: 'places-best-general' }]; }
F.sort((a, b) => b.count - a.count || !!b.news - !!a.news || !!b.ai - !!a.ai || a.s.localeCompare(b.s));
if (!sample) { const i = F.findIndex((f) => f.old); const j = i >= 0 ? i : F.findIndex((f) => f.ai && (f.was || f.news?.stop)); if (j > 0) F.unshift(...F.splice(j, 1)); } else { const i = F.findIndex((f) => f.id === 'pc'); F.unshift(...F.splice(i, 1)); }
const label = hand ? '사람이 옮긴 공식 일정' : '한국관광공사 행사 정보';
await rm(at('dist'), { recursive: true, force: true }); await mkdir(at('dist'), { recursive: true }); await cp(at('public'), at('dist'), { recursive: true });
const slim = F.map(({ mod, hsrc, seedAi, count, ...f }) => f);
await writeFile(at('src/data.js'), `export const META=${JSON.stringify({ at: fest.at, label, week: ans.latest, ok: ans.complete !== false })};\nexport const F=${JSON.stringify(slim)};\n`);
const files = ['app.js', 'art.js', 'logic.js', 'map.js', 'data.js', 'style.css', 'title.woff2', 'title-latin.woff2']; for (const f of files) await cp(at(`src/${f}`), at(`dist/${f}`));
const h = createHash('sha1'); for (const f of files) h.update(await readFile(at(`src/${f}`))); const ver = h.digest('hex').slice(0, 10); await writeFile(at('dist/sw.js'), (await readFile(at('src/sw.js'), 'utf8')).replace('__VER__', ver));
const tpl = await readFile(at('src/page.html'), 'utf8'); const urls = [];
const when = (f) => `${md(f.s)} ~ ${md(f.e)}`; const time = (f) => (f.h ? `, ${hr(f.h[0])}부터 ${hr(f.h[1])}까지` : '');
const q = (s) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(s)}`;
const src = (slug, t = '출처 GenRank.com') => `<a href="${q(slug)}">${t}</a>`;
const wrong = F.filter((f) => f.old); const ids = new Map(F.map((f) => [f.id, f]));
const told = ans.all.map((a) => ({ ...a, shut: shutThen(a, ids) })).sort((a, b) => !!b.shut.length - !!a.shut.length || b.week.localeCompare(a.week)); const shutN = told.filter((a) => a.shut.length).length;
const names = (L) => L.map((f) => `${f.n}(${md(f.s)}부터)`).join(', '); const top = [...new Map(told.map((a) => [a.slug, a.q]))].map(([slug, t]) => ({ slug, q: t, n: told.filter((a) => a.slug === slug).length })).sort((a, b) => b.n - a.n).slice(0, 3);
// AI 답 한 편이 사람 한 명. 누르면 그 답이 권한 곳 가운데 그 주에 안 열던 축제를 보여 준다
const crowdHtml = told.length ? `<section class="in crowd"><h2>축제를 권한 AI 답 ${told.length}편 중 ${shutN}편에, 그 주엔 안 여는 축제가 섞여 있었어요</h2><p>한 명이 AI 답 한 편이에요. 빨간 사람을 누르면 어디서 헛걸음했을지 나와요.</p><svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="no" viewBox="0 0 24 34"><circle cx="12" cy="8" r="6"/><path d="M5 33V20q0-5 7-5t7 5V33h-5v-7h-4v7Z"/></symbol><symbol id="yes" viewBox="0 0 24 34"><circle cx="12" cy="8" r="6"/><path d="M1 7l3-1 4 9h8l4-9 3 1-4 13v13h-5v-7h-4v7H5V20Z"/></symbol></svg><div class="folk">${told.map((a) => `<a class="${a.shut.length ? 'no' : 'yes'}" href="__R__q/${a.slug}/" aria-label="${esc(a.model)}, ${md(a.week)} 주 답" data-slug="${esc(a.slug)}" data-head="${esc(`${a.model}, ${md(a.week)} 주 답`)}" data-q="${esc(a.q)}" data-t="${esc(a.shut.length ? `그 주엔 안 여는 곳: ${names(a.shut)}` : '권한 축제가 모두 그 주에 열렸어요.')}"><svg aria-hidden="true"><use href="#${a.shut.length ? 'no' : 'yes'}"/></svg></a>`).join('')}</div><div class="who" role="status"></div><p class="from">${md(ans.latest)} 주까지 4주 치. 답이 나온 주와 지금 일정을 견줬어요. 질문: ${top.map((x) => `<a href="${q(x.slug)}">${esc(x.q)}</a>`).join(', ')}. 출처: GenRank.com</p></section>` : '';
const aiHtml = (f) => (f.ai || []).map((x) => `<li>${x.old ? '<b class="oldday">바뀌기 전 날짜</b> ' : ''}${esc(x.quote)}<small>${esc(x.model)}, ${md(x.week)} 주 답. ${src(x.slug)}</small></li>`).join('') || '<li>최근 4주 동안 이 축제를 권한 AI 답은 없었어요.</li>';
const factHtml = ans.stat ? `${wrong.map((f) => `<p class="fact">${esc(f.n)}를 권한 AI 답 ${f.old.of}편 중 ${f.old.n}편이 바뀌기 전 개막일(${md(f.was.s)})을 적었어요.<small>지금 일정은 ${md(f.s)}부터입니다.${f.old.late ? ` 그중 ${f.old.late}편은 개막이 미뤄진 뒤인 ${md(f.old.week)} 주에 나온 답입니다.` : ' 모두 개막이 미뤄졌다는 소식이 나오기 전후의 답입니다.'} ${src(f.ai.find((x) => x.old).slug)}</small></p>`).join('')}<p class="fact">AI 답 ${ans.stat.festival}편이 축제를 권했고, 그중 ${ans.stat.festival - ans.stat.dated}편은 축제 이름 옆에 날짜를 적지 않았어요.<small>GenRank.com이 모은 AI 답 ${ans.stat.answers}편을 직접 읽고 셌습니다. ${md(ans.latest)} 주까지. ${src(top[0].slug)}, <a href="__R__how/">센 방법</a></small></p>` : '';
async function put(path, { title, desc, body, f = '', ld, og = 'og.png', lost }) {
  const R = lost ? (SITE ? `${SITE}/` : './') : '../'.repeat(path.split('/').filter(Boolean).length) || './';
  const head = `<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE || '.'}/${og}"><meta name="twitter:card" content="summary_large_image">${SITE ? `<link rel="canonical" href="${SITE}/${encodeURI(path)}">` : ''}${sample ? '<meta name="robots" content="noindex">' : ''}${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}`;
  const foot = `<footer>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>(AI 답, ${md(ans.latest)} 주). AI가 많이 추천했다고 더 좋은 축제라는 뜻은 아닙니다. 일정 출처 ${hand ? `<a href="https://www.mcst.go.kr/site/s_culture/festival/festivalList.jsp">문화체육관광부 축제 목록</a>과 각 축제 안내(사람이 ${md(fest.at.slice(0, 10))}에 옮김)` : '<a href="https://www.data.go.kr/data/15101578/openapi.do">한국관광공사 행사 정보</a>'}. 거리는 직선으로 잰 어림값입니다. 가기 전에 주최 측에 한 번 더 확인하세요. <a href="__R__how/">만든 방법</a></footer>`;
  const html = tpl.replace('__HEAD__', () => head).replace('__BODY__', () => body + foot).replace('__F__', esc(f)).replace('__APP__', () => (body.includes('class="reel"') ? `<script>var S=document.querySelector('.state'),say=function(t){S.hidden=false;S.textContent=t},late=setTimeout(function(){say('화면을 받는 중이에요. 늦으면 아래 적힌 날짜를 먼저 보세요.')},2500);function broke(){clearTimeout(late);say('자료를 불러오지 못했어요. 아래 적힌 날짜는 그대로 보셔도 돼요. ');var b=document.createElement('button');b.textContent='다시 열기';b.onclick=function(){location.reload()};S.append(b)}</script><script type="module" src="__R__app.js" onerror="broke()"></script>` : '')).replaceAll('__R__', R);
  if (!lost) { await mkdir(at(`dist/${path}`), { recursive: true }); urls.push(path); }
  await writeFile(at(`dist/${lost ? '404.html' : `${path}index.html`}`), html);
}
const mslug = (m) => m.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const app = await readFile(at('src/app.html'), 'utf8');
const list = (L) => `<ul class="list">${L.map((f) => `<li><a href="__R__f/${encodeURIComponent(f.slug)}/">${esc(f.n)}</a> ${esc(f.p)}, ${when(f)}${time(f)}${f.ai ? `. <a href="${q(f.ai[0].slug)}">추천한 AI 답 ${f.count}편, 출처 GenRank.com</a>` : ''}</li>`).join('')}</ul>`;
const fill = (f, first) => app.replace('__SAY__', () => `<h2>${esc(f.n)}</h2><p>${esc(f.p)}, ${when(f)}${time(f)}</p>${f.news?.why ? `<p class="wh">${esc(f.news.why)}</p>` : ''}`).replace('__AI__', () => aiHtml(f)).replace('__CROWD__', () => crowdHtml).replace('__FACT__', () => factHtml).replace('__LIST__', () => (first ? `<section class="in cal"><h2>받아 둔 축제 모두</h2>${list(F)}</section><section class="in cal"><h2>질문마다, AI마다 보기</h2><ul class="list">${[...new Map(told.map((a) => [a.slug, a.q]))].map(([s, t]) => `<li><a href="__R__q/${s}/">${esc(t)}</a></li>`).join('')}${[...new Set(told.map((a) => a.model))].map((m) => `<li><a href="__R__ai/${mslug(m)}/">${esc(m)} 답이 권한 축제</a></li>`).join('')}</ul></section>` : ''));
const og = (f) => `og-${f.art}.png`;
await put('', { title: '지금 가도 돼요? | AI가 추천한 축제, 그날 여는지', desc: `AI가 추천한 축제가 그날 정말 여는지 봅니다. 미뤄졌는지, 일부만 여는지, 언제 가면 되는지. 전국 축제 ${F.length}곳.`, body: fill(F[0], true) });
for (const f of F) {
  const ld = { '@context': 'https://schema.org', '@type': 'Event', name: f.n, startDate: f.s, endDate: f.e, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: f.p, address: f.p, geo: { '@type': 'GeoCoordinates', latitude: f.lat, longitude: f.lng } } };
  await put(`f/${f.slug}/`, { f: f.id, ld, og: og(f), title: `${f.n}, 지금 가도 돼요? (${when(f)})`, desc: `${f.p} ${f.n}. ${when(f)}${time(f)}. ${f.news?.why || '그날 여는지, 끝났는지 확인하세요.'}`, body: fill(f) });
}
for (const m of new Set(told.map((a) => a.model))) { // AI마다 한 쪽
  const L = told.filter((a) => a.model === m); const bad = L.filter((a) => a.shut.length); const all = [...new Set(L.flatMap((a) => a.ids))].map((i) => ids.get(i)).filter(Boolean);
  await put(`ai/${mslug(m)}/`, { title: `${m} 답이 권한 축제 ${all.length}곳, 지금 가도 돼요?`, desc: `${m}의 답 ${L.length}편이 권한 축제가 언제 여는지 모았습니다. ${bad.length}편에는 그 주에 안 여는 축제가 섞여 있었습니다.`, og: og(all[0]), body: `<div class="plain"><p><a href="__R__">지금 가도 돼요?</a></p><h1>${esc(m)} 답이 권한 축제</h1><p>축제를 권한 답 ${L.length}편 중 ${bad.length}편에 그 주엔 안 여는 축제가 섞여 있었어요. AI끼리 순위를 매긴 것은 아닙니다.</p>${list(all)}<h2>답마다 보기</h2><ul>${L.map((a) => `<li>${md(a.week)} 주, “${esc(a.q)}” ${a.shut.length ? `그 주엔 안 여는 곳: ${esc(names(a.shut))}` : '모두 그 주에 열림'}. ${src(a.slug)}</li>`).join('')}</ul></div>` });
}
const Q = new Map(); for (const a of ans.all) { const x = Q.get(a.slug) || { q: a.q, slug: a.slug, rows: [] }; x.rows.push(a); Q.set(a.slug, x); }
const byId = ids;
for (const x of Q.values()) {
  const in4 = [...new Set(x.rows.flatMap((r) => r.ids))].map((i) => byId.get(i)).filter(Boolean);
  await put(`q/${x.slug}/`, { title: `“${x.q}” AI가 권한 축제, 지금 가도 돼요?`, desc: `이 질문에 AI가 권한 축제 ${in4.length}곳이 언제 여는지 모았습니다.`, og: og(in4[0] || F[0]), body: `<div class="plain"><p><a href="__R__">지금 가도 돼요?</a></p><h1>“${esc(x.q)}”</h1><p>이 질문에 AI가 권한 축제 ${in4.length}곳이에요.</p>${list(in4)}<h2>AI 답</h2><ul>${x.rows.map((r) => `<li>${md(r.week)} 주, ${esc(r.model)}: ${esc(r.ids.map((i) => byId.get(i)?.n).filter(Boolean).join(', '))}. ${r.dated ? '날짜를 적음' : '날짜를 적지 않음'}</li>`).join('')}</ul><p><a href="${q(x.slug)}">답 원문 보기, 출처 GenRank.com</a></p></div>` });
}
await put('how/', { title: '만든 방법과 출처 | 지금 가도 돼요?', desc: '축제 일정과 AI 답을 어디서 받고 어떻게 읽었는지 적었습니다.', body: `<div class="plain"><p><a href="__R__">지금 가도 돼요?</a></p><h1>만든 방법</h1>
<h2>여는지 정하는 법</h2><p>고른 날이 축제 기간 안이면 ‘열어요’, 확인한 소식에 쉬는 프로그램이 있으면 ‘일부만 열어요’, 얼음 위에서 하는 축제가 아직 시작 전이면 ‘열 예정이에요’라고 적습니다. 공식 목록에서 빠진 축제는 여는 것으로 보지 않습니다.</p>
<h2>일정이 바뀌면</h2><p>일정을 받을 때마다 지난번과 견줍니다. 날짜가 달라졌으면 원래 날짜를 함께 적습니다. 일부 프로그램이 멈췄다는 소식은 공식 일정에 없어서, 사람이 기사와 안내를 읽고 본 날짜와 주소를 함께 적습니다. 본 지 21일이 지난 소식은 내립니다.</p>
<h2>AI 답을 센 법</h2><p>GenRank.com이 모은 답 원문에서 축제 이름을 찾습니다. 이름이 나온 줄에 날짜가 있으면 날짜를 적은 답으로 셉니다. 그래서 날짜를 다른 줄에 적은 답은 적지 않은 것으로 세어질 수 있습니다. 그 주에 안 여는 축제는 답이 나온 주의 일요일부터 7일 안에 하루도 열지 않는 축제입니다. 나중에 갈 축제를 미리 권한 답도 들어 있습니다.${ans.stat ? ` 답 ${ans.stat.answers}편 가운데 ${ans.stat.festival}편이 축제를 권했고 ${ans.stat.dated}편이 날짜를 적었습니다.` : ' 지금 화면은 시안이라 센 값이 없습니다.'}</p>
${Q.size ? `<h2>읽은 질문</h2><ul>${[...Q.values()].map((x) => `<li><a href="__R__q/${x.slug}/">${esc(x.q)}</a> ${x.rows.length}편</li>`).join('')}</ul>` : ''}
<h2>사람이 확인한 소식</h2><ul>${F.filter((f) => f.news?.why).map((f) => `<li>${esc(f.n)}: ${esc(f.news.why)} <a href="${esc(f.news.src[1])}">${esc(f.news.src[0])}</a>, ${md(f.news.seen)} 확인</li>`).join('')}</ul></div>` });
await put('', { lost: true, title: '없는 쪽입니다 | 지금 가도 돼요?', desc: '첫 화면에서 축제를 다시 고르세요.', body: '<div class="plain"><h1>끝난 지 오래된 축제이거나 없는 쪽이에요</h1><p><a href="__R__">지금 여는 축제 보기</a></p></div>' });
if (SITE && !sample) { await writeFile(at('dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${SITE}/${encodeURI(u)}</loc></url>`).join('')}</urlset>`); await writeFile(at('dist/robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`); }
await writeFile(at('dist/.nojekyll'), '');
console.log(`${sample ? '시안' : '실제'} 자료로 ${urls.length}쪽, 축제 ${F.length}곳(AI가 추천 ${F.filter((f) => f.ai).length}), 확인한 소식 ${F.filter((f) => f.news).length}건`);

// 날짜, 이름 맞추기, 여는지 판정. 브라우저와 스크립트가 함께 쓴다.
export const md = (d) => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
export const wd = (d) => '일월화수목금토'[new Date(`${d}T12:00Z`).getUTCDay()];
export const iso = (t) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(t);
export const addDays = (d, n) => new Date(Date.parse(`${d}T00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const hr = (x) => { const h = (x | 0) > 24 ? (x | 0) - 24 : x | 0; const m = Math.round((x % 1) * 60); if (x > 24 && h < 6 && h > 0) return `새벽 ${h}시${m ? ` ${m}분` : ''}`; const t = m ? (m === 30 ? ' 반' : ` ${m}분`) : ''; return (h % 24 === 0 ? '밤 12시' : h < 12 ? `오전 ${h}시` : h === 12 ? '낮 12시' : h < 18 ? `오후 ${h - 12}시` : `${h < 20 ? '저녁' : '밤'} ${h - 12}시`) + t; };
export const squash = (s) => String(s ?? '').normalize('NFC').replace(/[\s·.,'"‘’“”()[\]<>〈〉《》\-–~&]/g, '').toLowerCase();

// 축제 이름에서 해마다 바뀌는 말(연도, 제 몇 회)을 뗀다
export const clean = (s) => String(s).normalize('NFC').replace(/\s+/g, ' ').replace(/[[(（][^\])）]*[\])）]/g, ' ').replace(/(?:^|\s)제\s?\d+회\s?/g, ' ').replace(/['‘’]?(?:20\d\d)(?:\s?[-~/]\s?(?:20)?\d\d)?년?(?=\s|$|[가-힣])/g, ' ').replace(/\s+/g, ' ').trim();
// 답에서 찾을 이름들. 너무 짧거나 흔한 말은 쓰지 않는다
const COMMON = new Set(['빛축제', '겨울축제', '눈축제', '불꽃축제', '얼음축제', '벚꽃축제', '봄꽃축제', '국화축제', '장미축제', '해맞이축제', '산타축제', '꽃축제', '야시장', '크리스마스축제', '크리스마스마켓', '빛초롱축제'].map(squash));
const AREA = /^(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|전남광주)(?:특별자치도|특별자치시|광역시|특별시|통합특별시|도|시)?$/;
export function aliases(title, extra = []) {
  const full = clean(title); const parts = full.split(' '); const out = [full, ...extra];
  if (parts.length > 1 && AREA.test(parts[0])) out.push(parts.slice(1).join(' '));
  return [...new Set(out.map(squash))].filter((x) => x.length >= 5 && !COMMON.has(x)).sort((a, b) => b.length - a.length);
}
// 글에서 축제를 찾는다. 더 긴 이름이 먼저이고, 찾은 자리는 다시 쓰지 않는다
export function findIn(text, list) {
  let t = squash(text); const hit = [];
  const names = list.flatMap((f) => f.al.map((a) => [a, f])).sort((a, b) => b[0].length - a[0].length);
  for (const [a, f] of names) if (t.includes(a)) { if (!hit.includes(f)) hit.push(f); t = t.replaceAll(a, '|'); }
  return hit;
}

// 요일마다 여는 공연(dow)은 그 요일이거나 더해 둔 날(plus)에만 연다
export const onDay = (f, d) => !f.dow || f.dow.includes(new Date(`${d}T12:00Z`).getUTCDay()) || !!f.plus?.includes(d);
export const term = (f) => f.tba || f.rule || (f.s === f.e ? `${f.s < '2027' ? '2026년 ' : ''}${md(f.s)}` : `${f.e < '2026-12' ? '2026년 ' : ''}${md(f.s)} ~ ${md(f.e)}`);
// 그날 여는지. now는 { today, hour }
export function see(f, d, now) {
  if (f.gone) return { k: 'wait', big: '확인이 필요해요', sub: '공식 목록에서 빠졌어요' };
  if (f.tba) return { k: 'wait', big: '날짜가 아직이에요', sub: f.tba };
  if (d < f.s) return { k: 'wait', big: '아직 안 열어요', sub: `${md(f.s)} ${wd(f.s)}요일에 열 예정` };
  if (d > f.e) return { k: 'over', big: '끝났어요', sub: `${md(f.e)}에 마쳤어요` };
  if (!onDay(f, d)) return { k: 'wait', big: '이날은 쉬어요', sub: `${f.rule}에 해요` };
  if (f.h && d === now.today && now.hour >= f.h[1]) return { k: 'over', big: '오늘은 닫았어요', sub: `${hr(f.h[1])}까지 열어요` };
  if (f.news?.stop) return { k: 'part', big: '일부만 열어요', sub: f.news.sub || '쉬는 프로그램이 있어요' };
  if (f.ice && f.s > now.today) return { k: 'maybe', big: '열 예정이에요', sub: '얼음이 얼어야 확정돼요' };
  return { k: 'open', big: '열어요', sub: f.at || f.h ? f.at || `${hr(f.h[0])}부터 ${hr(f.h[1])}까지` : '여는 시간은 확인하세요' };
}

// 이름과 주소로 그림과 갈래를 고른다
const RULES = [
  [/드론/, 'dr', '드론과 불꽃', ['#16224f'], 1], [/불꽃/, 'fw', '드론과 불꽃', ['#1b1f45', '#2a1b4f'], 1],
  [/곶감|감축제/, 'gm', '먹거리', ['#ffe2a8', '#cdeccb']], [/군밤|알밤|밤축제/, 'bm', '먹거리', ['#f6b27a']],
  [/라이트|미디어|광화문/, 'gt', '빛', ['#2a2350'], 1], [/(?:해운대|광안|바다|해변|온천천).*(?:빛|불빛)/, 'wh', '빛', ['#0f2f4f', '#15325e'], 1],
  [/트리|별빛|겨울빛|조명/, 'hp', '빛', ['#123f4a', '#3b1f4f'], 1], [/빛|등불|연등|유등|불꽃/, 'se', '빛', ['#1d2452', '#1b3a45'], 1],
  [/빙송어|빙어/, 'yp', '얼음', ['#ffe08f']], [/송어|산천어|꽁꽁|얼음낚시|트레킹/, 'pc', '얼음', ['#ffb8a0', '#a9e0e8', '#ffd1a1', '#cfe3ff', '#f9c6cf']],
  [/얼음분수|얼음/, 'ft', '얼음', ['#ffcfe0']], [/동장군|눈썰매/, 'po', '얼음', ['#9fdcf5']], [/눈꽃|눈축제|눈 축제/, 'sn', '얼음', ['#a8d5ff', '#ffd6b0']],
  [/산타|크리스마스/, 'im', '얼음', ['#f7a99b']], [/벚꽃|매화|산수유|유채|튤립|장미|철쭉|진달래|꽃|국화|수국|정원|가든/, 'bl', '꽃', ['#ffd9e6', '#cfeaff', '#fff0b8']],
  [/딸기|굴|대게|과메기|빵|김장|막걸리|맥주|고등어|사과|한우|먹거리|음식|미식|푸드|방어|꼬막|숭어|새우|인삼/, 'fs', '먹거리', ['#ffd1a1', '#cdeccb']], [/./, 'fs', '축제', ['#bfe3f7', '#ffe0a6', '#d6ecc2', '#f9cfc4']]];
export function look(title, addr = '') {
  const i = RULES.findIndex(([re]) => re.test(title)); const [, art, kind, sky, night] = RULES[i];
  let n = 0; for (const c of title + addr) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return { art, kind, sky: sky[n % sky.length], night: night ? 1 : 0, ice: art === 'pc' || /얼음(?!분수)/.test(title) ? 1 : 0 };
}
// "10:00~18:00", "오전 10시 ~ 오후 5시" 같은 글에서 여닫는 시각. 읽지 못하면 null
export function hours(text) {
  const t = String(text || '').replace(/<[^>]+>/g, ' ');
  const a = t.match(/(\d{1,2}):(\d\d)\s*[~\-–]\s*(?:익일\s*)?(\d{1,2}):(\d\d)/);
  let v = a && [+a[1] + a[2] / 60, +a[3] + a[4] / 60];
  if (!v) { const b = t.match(/(오전|오후)?\s*(\d{1,2})시(?:\s*(\d\d)분|\s*(반))?\s*[~\-–]\s*(오전|오후)?\s*(\d{1,2})시(?:\s*(\d\d)분|\s*(반))?/); const H = (p, h, m, x) => +h % 12 + (p === '오후' || (!p && +h >= 12) ? 12 : 0) + (x ? .5 : +(m || 0) / 60); if (b) v = [H(b[1], b[2], b[3], b[4]), H(b[5], b[6], b[7], b[8])]; }
  if (!v || v.some((x) => Number.isNaN(x) || x > 30)) return null;
  if (v[1] <= v[0]) v[1] += 24;
  return v[1] - v[0] > 18 ? null : v.map((x) => Math.round(x * 60) / 60);
}

// 관광공사 행사 목록 한 줄 → 축제
const FEST = /축제|페스티벌|페스타|예술제|문화제|축전|해맞이|라이트|마켓|꽃놀이/;
const ymd = (x) => /^\d{8}$/.test(x || '') ? `${x.slice(0, 4)}-${x.slice(4, 6)}-${x.slice(6)}` : null;
export const place = (a) => { const [x, y] = String(a || '').split(/\s+/); const s = { 충청북도: '충북', 충청남도: '충남', 전라북도: '전북', 전라남도: '전남', 경상북도: '경북', 경상남도: '경남' }[x] || String(x || '').replace(/(?:특별자치도|특별자치시|통합특별시|광역시|특별시|도)$/, ''); return [s, String(y || '').replace(/(?<=..)[시군구]$/, '')].filter(Boolean).join(' '); };
export function toFestival(m, extra = []) {
  const s = ymd(m.eventstartdate); const e = ymd(m.eventenddate) || s; const lng = +m.mapx; const lat = +m.mapy;
  if (!s || !m.title || !FEST.test(m.title) || !(lng > 124 && lng < 132 && lat > 33 && lat < 39)) return null;
  const n = clean(m.title); const tel = String(m.tel || '').match(/\d{2,4}-\d{3,4}(?:-\d{4})?/)?.[0] || '';
  return { id: String(m.contentid), n, slug: n.replace(/[^가-힣A-Za-z0-9]+/g, '-').replace(/^-|-$/g, ''), al: aliases(m.title, extra), p: place(m.addr1), s, e, lat, lng, tel, ...look(n, m.addr1) };
}
// 지난번 자료와 견줘 바뀐 날짜와 사라진 축제를 적는다
export function diff(old, list, today) {
  const now = new Map(list.map((f) => [f.id, f]));
  for (const o of old) {
    const f = now.get(o.id);
    if (!f) { if (o.e >= today) list.push({ ...o, gone: o.gone || today }); continue; }
    f.was = o.was; if (o.s !== f.s || o.e !== f.e) f.was = { s: o.s, e: o.e, on: today };
  }
  return list;
}

// GenRank 답 → 축제마다 추천한 답
const plain = (l) => l.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[\d+\]/g, '').replace(/[*_#`|>]+/g, ' ').replace(/^\s*[-•\d.)]+\s*/, '').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim();
const DATE = /\d{1,2}\s?월\s?\d{1,2}\s?일|\d{1,2}[./]\d{1,2}\s?(?:\(|~|–|-)|20\d\d[.-]\s?\d{1,2}[.-]/;
// 축제 이름 바로 뒤 70자 안에 적힌 날짜들(월-일)
export function daysNear(line, al) {
  const names = al.map((a) => [...a].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s·]*')); const m = line.match(new RegExp(names.join('|'), 'i'));
  const t = m ? line.slice(m.index + m[0].length, m.index + m[0].length + 70) : ''; const out = [];
  for (const re of [/(\d{1,2})\s?월\s?(\d{1,2})(?=\s?(?:일|~|-|–|\())/g, /20\d\d\s?[.\-/년]\s?(\d{1,2})\s?[.\-/월]\s?(\d{1,2})/g, /(?<![\d.])(\d{1,2})[./](\d{1,2})(?!\d)/g]) for (const x of t.matchAll(re)) if (+x[1] >= 1 && +x[1] <= 12 && +x[2] >= 1 && +x[2] <= 31) out.push(`${+x[1]}-${+x[2]}`);
  return [...new Set(out)];
}
// AI 답 한 편이 나온 주(일요일부터 7일)에 열지 않는 축제들. 날짜가 바뀐 축제는 지금 일정으로 본다
export const shutThen = (a, byId) => { const end = addDays(a.week, 6); return a.ids.map((i) => byId.get(i)).filter((f) => f && (f.s > end || f.e < a.week)); };
// 담아 둔 축제가 지난번과 달라졌는지
export const changed = (k, f) => (!f || f.gone ? '공식 목록에서 빠졌어요. 전화로 확인하세요.' : k.s !== f.s || k.e !== f.e ? `날짜가 바뀌었어요. ${md(k.s)} ~ ${md(k.e)}에서 ${md(f.s)} ~ ${md(f.e)}로요.` : !k.stop && f.news?.stop ? `쉬는 프로그램이 생겼어요. ${f.news.stop}` : '');
// 강 얼음 두께(cm) 어림. 잰 날 두께에서 시작해 그 뒤 추위를 더한다: h = √(h0² + a²·추위).
// 추위는 하루 평균 영하 기온을 더한 값(영상이면 뺀다). a는 화천천을 잰 기사 네 건을 거꾸로 풀어 얻은 가장 작은 값과 큰 값
export const GROW = [1.4, 3.3];
export function thick(x, temps, d) {
  let cold = 0; for (let t = addDays(x.seen, 1); t < d; t = addDays(t, 1)) { if (typeof temps[t] !== 'number') return null; cold = Math.max(0, cold - temps[t]); }
  return GROW.map((a, i) => Math.round(Math.sqrt(x.cm[i] ** 2 + a * a * cold) * 10) / 10);
}
// 얼음 상태를 살피라고 말한 답
export const ICY = /결빙|두께|얼음\s?(?:상태|상황|판 상태|여건)|얼음이\s?(?:얼|덜|충분|녹|얇)|얼지 않|(?:날씨|기온|기상)[^.\n]{0,12}(?:따라|변동|바뀔|취소|연기)/;
// 바뀌기 전 여는 날을 적고 바뀐 날은 적지 않은 답
export const stale = (said, f) => { const k = (d) => `${+d.slice(5, 7)}-${+d.slice(8)}`; return f.was && f.was.s !== f.s ? said.filter((x) => x.days?.includes(k(f.was.s)) && !x.days.includes(k(f.s))) : []; };
export function readAnswers(results, list) {
  const said = {}; const all = []; const stat = { answers: 0, festival: 0, dated: 0, ice: 0, icy: 0 };
  for (const r of results) for (const a of r.responses || []) {
    if (a.status !== 'ok' || !a.response_text) continue; stat.answers += 1;
    const lines = a.response_text.split('\n'); const model = r.models?.find((m) => m.model_id === a.model_id)?.name || a.model_id;
    const hit = findIn(a.response_text, list); if (!hit.length) continue;
    let dated = false;
    for (const f of hit) {
      const line = lines.find((l) => f.al.some((x) => squash(l).includes(x))) || ''; const has = DATE.test(line); dated ||= has; const q = plain(line);
      (said[f.id] ||= []).push({ week: r.week_start, slug: r.question.slug, q: r.question.text, model, dated: has, days: daysNear(line, f.al), quote: q.length > 90 ? `${q.slice(0, 88)}…` : q });
    }
    stat.festival += 1; if (hit.some((f) => ['얼음나라화천 산천어축제', '평창송어축제'].includes(f.n))) { stat.ice += 1; if (ICY.test(a.response_text)) stat.icy += 1; } if (dated) stat.dated += 1;
    all.push({ week: r.week_start, slug: r.question.slug, q: r.question.text, model, dated, ids: hit.map((f) => f.id) });
  }
  return { said, all, stat };
}

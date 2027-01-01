// GenRank.com API v2 → data/answers.json. 새로 끝난 측정 주가 있을 때만 받는다.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { readAnswers, aliases } from '../src/logic.js';
const BASE = process.env.GENRANK_BASE || 'https://www.genrank.com/api/v2';
const KEY = process.env.GENRANK_API_KEY;
const at = (p) => new URL(`../${p}`, import.meta.url);
const WEEKS = Number(process.env.WEEKS || 4); const GAP = Number(process.env.GAP_MS || 2200); const MAX_REGIONAL = Number(process.env.MAX_REGIONAL || 150);
const NATIONAL = ['places-best-general', 'attractions-families-ko', 'travel-attractions-best-general', 'travel-attractions-best-general-2', 'travel-attractions-best-general-4', 'cultural-best-general-8', 'cultural-landmarks-must-see-destinations-ko', 'islands-visit-ko', 'mountains-hiking-ko'];
const LEAF = /attraction|festival|event|travel|culture|places/i;
if (!KEY) { console.error('GENRANK_API_KEY가 없습니다. https://www.genrank.com/api-key 에서 받으세요.'); process.exit(1); }
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
let last = 0;
async function get(path, params = {}) {
  const url = new URL(BASE + path); for (const [k, v] of Object.entries({ language: 'ko', ...params })) url.searchParams.set(k, v);
  for (let n = 0; n < 5; n += 1) {
    await wait(Math.max(0, last + GAP - Date.now())); last = Date.now();
    const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(30000) }).catch(() => ({ ok: false, status: 599 }));
    if (res.ok) return res.json();
    if (res.status === 404 || res.status === 400) return null;
    if (res.status === 401 || res.status === 403) throw new Error(`키를 확인하세요 (${res.status}).`);
    const body = res.json ? await res.json().catch(() => ({})) : {};
    if (res.status === 429 && body.code !== 'RATE_LIMITED') throw Object.assign(new Error('오늘 한도를 다 썼습니다.'), { quota: true });
    await wait((Number(res.headers?.get('retry-after')) || 15 * (n + 1)) * 1000 * (GAP ? 1 : 0));
  }
  throw new Error(`${path} 응답이 없습니다.`);
}
// 공식 일정을 아직 못 받았으면 사람이 옮긴 축제 목록에서 이름을 찾는다
const list = JSON.parse(await readFile(at('data/festivals.json'), 'utf8').catch(() => 'null'))?.list || JSON.parse(await readFile(at('data/seed.json'), 'utf8')).map((f) => ({ ...f, al: aliases(f.n, f.al) }));
const { runs } = await get('/runs', { weeks: WEEKS + 1 });
const weeks = [...new Set(runs.filter((r) => r.status === 'completed' && r.scope === 'national' && (!r.language || r.language === 'ko')).map((r) => r.week_start))].sort().reverse().slice(0, WEEKS);
if (!weeks.length) throw new Error('끝난 측정 주를 찾지 못했습니다.');
const rule = createHash('sha1').update(await readFile(at('src/logic.js'))).update(JSON.stringify(list.map((f) => f.al))).digest('hex').slice(0, 8);
const old = JSON.parse(await readFile(at('data/answers.json'), 'utf8').catch(() => 'null'));
if (old?.latest === weeks[0] && old.complete && old.rule === rule && !process.env.FORCE) { console.log(`새 측정 주가 없습니다 (${weeks[0]}).`); process.exit(0); }
const results = []; let complete = true; const keep = (r) => { if (r?.responses?.length && weeks.includes(r.week_start)) results.push(r); };
try {
  const cats = await get('/categories').catch(() => null); const keys = (cats?.categories || []).map((c) => c.key).filter((k) => /festival|event|attraction/i.test(k || '')).slice(0, 6); const more = [];
  for (const k of keys) for (const q of (await get(`/categories/${encodeURIComponent(k)}/questions`).catch(() => null))?.questions || []) if (q.slug && !q.slug.includes('--')) more.push(q.slug);
  for (const slug of [...new Set([...NATIONAL, ...more])].slice(0, 40)) for (const week of weeks) keep(await get(`/questions/${slug}/results`, { week }));
  const { regions } = await get('/regions');
  const slugs = regions.flatMap((r) => (r.leaves || []).filter((l) => l.published && LEAF.test(l.key)).map((l) => `${l.key}--${r.slug}`)).slice(0, MAX_REGIONAL);
  for (let i = 0; i < slugs.length; i += 50) for (const r of (await get('/questions/results', { slugs: slugs.slice(i, i + 50).join(',') }))?.results || []) keep(r);
} catch (e) { if (!e.quota || !results.length) throw e; complete = false; console.warn(e.message); }
if (!complete && old?.complete) { console.log('다 받지 못해 지난 자료를 그대로 둡니다.'); process.exit(0); }
const out = readAnswers(results, list);
if (!out.stat.festival) throw new Error('축제를 권한 답이 없어 지난 자료를 그대로 둡니다.');
await writeFile(at('data/answers.json'), JSON.stringify({ latest: weeks[0], complete, rule, ...out }, null, 1));
console.log(`답 ${out.stat.answers}편, 축제를 권한 답 ${out.stat.festival}편, 날짜를 적은 답 ${out.stat.dated}편, 추천된 축제 ${Object.keys(out.said).length}곳`);

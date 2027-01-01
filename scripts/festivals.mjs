// 한국관광공사 국문 관광정보(공공데이터포털 15101578) → data/festivals.json
import { readFile, writeFile } from 'node:fs/promises';
import { toFestival, diff, hours, iso, addDays } from '../src/logic.js';
const BASE = process.env.TOUR_BASE || 'https://apis.data.go.kr/B551011/KorService2'; const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY가 없습니다. https://www.data.go.kr/data/15101578/openapi.do 에서 활용신청을 하세요.'); process.exit(1); }
const at = (p) => new URL(`../${p}`, import.meta.url); const read = async (p, d) => JSON.parse(await readFile(at(p), 'utf8').catch(() => d));
const key = /%[0-9a-f]{2}/i.test(KEY) ? decodeURIComponent(KEY) : KEY; const GAP = Number(process.env.GAP_MS ?? 120); const LIMIT = Number(process.env.MAX_DETAIL || 400);
async function get(op, params) {
  const u = new URL(`${BASE}/${op}`); for (const [k, v] of Object.entries({ serviceKey: key, MobileOS: 'WEB', MobileApp: 'jigeum', _type: 'json', ...params })) u.searchParams.set(k, v);
  for (let n = 0; ; n += 1) {
    await new Promise((r) => { setTimeout(r, GAP); });
    try {
      const res = await fetch(u, { signal: AbortSignal.timeout(20000) }); const text = await res.text(); let j; try { j = JSON.parse(text); } catch { throw new Error(text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)); }
      const h = j.response?.header; if (h?.resultCode !== '0000') throw new Error(h?.resultMsg || `응답 ${res.status}`);
      const b = j.response.body; const it = b.items?.item; return { items: Array.isArray(it) ? it : it ? [it] : [], total: +b.totalCount || 0 };
    } catch (e) { if (n >= 3) throw new Error(`${op}: ${String(e.message).replaceAll(key, '키')}`); await new Promise((r) => { setTimeout(r, GAP ? 3000 * (n + 1) : 0); }); }
  }
}
const today = iso(Date.now()); const old = await read('data/festivals.json', '{"list":[]}'); const raw = []; let total = 0;
for (let no = 1; no < 40; no += 1) { const r = await get('searchFestival2', { numOfRows: 100, pageNo: no, eventStartDate: addDays(today, -150).replaceAll('-', ''), arrange: 'A' }); if (no === 1) total = r.total; raw.push(...r.items); if (!r.items.length || raw.length >= total) break; }
if (!total || raw.length < total) throw new Error(`행사 ${total}건 가운데 ${raw.length}건만 받아 지난 자료를 그대로 둡니다.`);
const alias = await read('data/alias.json', '{}'); const before = new Map(old.list.map((f) => [f.id, f])); const slugs = new Set(); let list = [];
for (const m of raw) { const f = toFestival(m, alias[m.title] || []); if (!f || f.e < addDays(today, -35) || f.s > addDays(today, 60) || list.some((x) => x.id === f.id)) continue; f.mod = m.modifiedtime || ''; list.push(f); }
if (list.length < 5) throw new Error('축제가 너무 적어 지난 자료를 그대로 둡니다.');
if (old.list.length >= 20 && list.length < old.list.length * 0.5) throw new Error(`축제가 ${old.list.length}곳에서 ${list.length}곳으로 줄어 지난 자료를 그대로 둡니다.`);
let asked = 0;
for (const f of list) {
  const o = before.get(f.id); if (o && o.mod === f.mod && 'hsrc' in o) { f.hsrc = o.hsrc; if (!f.tel) f.tel = o.tel; } else if (asked < LIMIT) {
    asked += 1; try { const [d] = (await get('detailIntro2', { contentId: f.id, contentTypeId: 15 })).items; f.hsrc = String(d?.playtime || '').replace(/<[^>]+>/g, ' ').slice(0, 120); f.tel ||= String(d?.sponsor1tel || '').match(/\d{2,4}-\d{3,4}(?:-\d{4})?/)?.[0] || ''; } catch (e) { console.warn(`${f.n}: 여는 시간을 받지 못했습니다.`); }
  }
  const h = hours(f.hsrc); if (h) f.h = h;
}
list = diff(old.list, list, today); for (const f of list) { let s = f.slug; for (let n = 2; slugs.has(s); n += 1) s = `${f.slug}-${n}`; slugs.add(s); f.slug = s; }
await writeFile(at('data/festivals.json'), JSON.stringify({ at: new Date().toISOString(), list }, null, 1));
console.log(`축제 ${list.length}곳, 일정이 바뀐 곳 ${list.filter((f) => f.was).length}, 목록에서 빠진 곳 ${list.filter((f) => f.gone).length}, 시간을 새로 물은 곳 ${asked}`);

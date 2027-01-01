// Open-Meteo 하루 평균 기온(지난 45일 + 예보 16일) → data/weather.json. 키가 필요 없다.
import { readFile, writeFile } from 'node:fs/promises';
const at = (p) => new URL(`../${p}`, import.meta.url);
const ice = JSON.parse(await readFile(at('data/ice.json'), 'utf8'));
const u = `https://api.open-meteo.com/v1/forecast?latitude=${ice.map((x) => x.lat)}&longitude=${ice.map((x) => x.lng)}&daily=temperature_2m_mean&past_days=45&forecast_days=16&timezone=Asia%2FSeoul`;
const r = await fetch(u, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`기온을 받지 못했습니다 (${r.status}).`);
const list = [await r.json()].flat(); const out = {};
ice.forEach((x, i) => { const d = list[i].daily; out[x.match] = Object.fromEntries(d.time.map((t, n) => [t, d.temperature_2m_mean[n]]).filter(([, v]) => typeof v === 'number')); if (Object.keys(out[x.match]).length < 50) throw new Error('기온이 모자랍니다.'); });
await writeFile(at('data/weather.json'), JSON.stringify({ at: new Date().toISOString(), days: out }));
console.log(`기온 ${ice.length}곳`);
// 축제마다 16일 시간별 기온, 바람, 쌓인 눈, 해 지는 시각 → data/air.json
export const pack = (x) => { const o = {}; x.daily.time.forEach((d, i) => { const at24 = (k) => x.hourly[k].slice(i * 24, i * 24 + 24); const t = at24('temperature_2m'); const v = at24('wind_speed_10m'); if (t.length < 24 || t.some((y) => y === null) || v.some((y) => y === null)) return; const sn = at24('snow_depth')[12]; o[d] = { t: t.map((y) => Math.round(y)), v: v.map((y) => Math.round(y)), snow: sn === null ? null : Math.round(sn * 100), sun: +x.daily.sunset[i].slice(11, 13) * 60 + +x.daily.sunset[i].slice(14, 16) }; }); return o; };
const fest = JSON.parse(await readFile(at('data/festivals.json'), 'utf8').catch(() => 'null'))?.list || JSON.parse(await readFile(at('data/seed.json'), 'utf8')); const air = {};
for (let i = 0; i < fest.length; i += 40) {
  const L = fest.slice(i, i + 40); const a = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${L.map((f) => f.lat)}&longitude=${L.map((f) => f.lng)}&hourly=temperature_2m,wind_speed_10m,snow_depth&daily=sunset&wind_speed_unit=kmh&forecast_days=16&timezone=Asia%2FSeoul`, { signal: AbortSignal.timeout(60000) });
  if (!a.ok) throw new Error(`축제장 날씨를 받지 못했습니다 (${a.status}).`); [await a.json()].flat().forEach((x, n) => { air[L[n].id] = pack(x); });
}
await writeFile(at('data/air.json'), JSON.stringify({ at: new Date().toISOString(), days: air })); console.log(`축제장 날씨 ${fest.length}곳`);

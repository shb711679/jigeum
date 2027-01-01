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

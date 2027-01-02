// 추위, 눈, 불빛 셈. logic.js와 나눠 둔 까닭: logic.js가 바뀌면 AI 답을 모두 다시 받는다.
import { md } from './logic.js';
// 기상청 겨울 체감온도. 기온 10도 이하, 바람 초속 1.3m 이상일 때만 셈한다. t는 도, v는 시속 km
export const chill = (t, v) => (t > 10 || v < 4.68 ? t : 13.12 + 0.6215 * t - 11.37 * v ** 0.16 + 0.3965 * v ** 0.16 * t);
export const deg = (x) => { const n = Math.round(x); return n < 0 ? `영하 ${-n}도` : n === 0 ? '0도' : `${n}도`; };
export const wear = (c) => (c > 5 ? ['두꺼운 겉옷 한 벌이면 돼요', ['겉옷', '긴바지']] : c > -3 ? ['목도리와 장갑을 챙기세요', ['두꺼운 겉옷', '목도리', '장갑']] : c > -12 ? ['속에 한 겹 더 입으세요', ['패딩', '내복', '장갑', '모자', '목도리']] : ['맨살이 나오지 않게 다 가리세요', ['두꺼운 패딩', '내복', '귀를 덮는 모자', '목도리', '벙어리장갑', '핫팩']]);
export const leg = (cm) => (cm < 1 ? '눈이 거의 없어요' : cm < 6 ? '신발 바닥만 잠겨요' : cm < 12 ? '발목까지 빠져요' : cm < 32 ? '종아리까지 빠져요' : cm < 46 ? '무릎 아래까지 빠져요' : '무릎 위까지 빠져요');
export const clockText = (m) => { const h = Math.floor(m / 60) % 24; const n = Math.round(m % 60); return `${h === 0 ? '밤 12시' : h < 12 ? `오전 ${h}시` : h === 12 ? '낮 12시' : h < 18 ? `오후 ${h - 12}시` : `${h < 20 ? '저녁' : '밤'} ${h - 12}시`}${n ? ` ${n}분` : ''}`; };
export const left = (m) => `${m >= 60 ? `${Math.floor(m / 60)}시간 ` : ''}${m % 60 ? `${m % 60}분 ` : ''}`.trim();
// 불이 켜져 있는지. m은 0시부터 센 분, h는 [켜는 시, 끄는 시]
export function lit(m, h) { const [a, b] = h.map((x) => Math.round(x * 60)); return m < a ? { on: false, big: '아직 안 켜져요', sub: `${left(a - m)} 뒤에 켜져요` } : m >= b ? { on: false, big: '꺼졌어요', sub: `${clockText(b)}에 꺼졌어요` } : { on: true, big: '켜졌어요', sub: `${clockText(b)}까지 켜 둬요` }; }
export { md };
// 축제 이름 옆에 언제인지 짐작할 말(달, 날짜, 계절)이 있는지. 길어서 잘린 줄은 적었다고 본다
export const TIMED = /\d{1,2}\s?월|\d{1,2}[./]\d{1,2}|봄|여름|가을|겨울철|연말|…$/;

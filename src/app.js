// 화면. 자료는 data.js(빌드가 만듦)에서 온다.
import { F, META } from './data.js';
import { md, wd, iso, addDays, see as judge, squash, findIn } from './logic.js';
import { art, poster as draw } from './art.js';
import { KR } from './map.js';
const H = { 서울: [37.56, 126.98], 인천: [37.46, 126.7], 수원: [37.26, 127.03], 춘천: [37.88, 127.73], 강릉: [37.75, 128.88], 아산: [36.79, 127], 대전: [36.35, 127.38], 전주: [35.82, 127.15], 광주: [35.16, 126.85], 대구: [35.87, 128.6], 부산: [35.18, 129.08], 제주: [33.5, 126.53] };
const ROOT = new URL('./', import.meta.url).href;
const $ = (s) => document.querySelector(s); const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`); const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mem = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장이 막힌 브라우저 */ } } };
const clock = () => ({ today: iso(Date.now()), hour: +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit' }).format(Date.now()) % 24 });
const now = clock(); const today = now.today; const ask = new URLSearchParams(location.search);
const D = [...Array(45)].map((_, i) => addDays(today, i)); const see = (f, d) => judge(f, d, now);
const nm = (d) => (d === today ? '오늘' : d === D[1] ? '내일' : md(d));
let day = D.includes(ask.get('d')) ? ask.get('d') : today; const from = document.body.dataset.f; let cur = Math.max(0, F.findIndex((f) => f.id === from)); let home = H[mem.get('home')] ? mem.get('home') : '서울';
document.addEventListener('visibilitychange', () => { if (!document.hidden && clock().today !== today) location.reload(); });
const age = Math.floor((Date.now() - Date.parse(META.at)) / 36e5); if (age >= 48) { $('.warn').hidden = false; $('.warn').textContent = `일정을 받은 지 ${Math.floor(age / 24)}일 됐어요. 그사이 바뀌었을 수 있으니 전화로 확인하세요.`; }
const poster = (f) => draw(f, see(f, day), day, nm(day));
const G = [['ai', 'AI가 추천', (f) => f.ai], ['go', '그날 여는 곳', (f) => ['open', 'part'].includes(see(f, day).k)], ...['빛', '얼음', '꽃', '먹거리'].map((k) => [k, k === '얼음' ? '눈과 얼음' : k, (f) => f.kind === k]), ['all', '전체', () => 1]];
let moved=false,wide=false;
let pick=from&&!F[cur].ai||!F.some(f=>f.ai)?'all':'ai',R=[];const roll=()=>{const g=G.find(x=>x[0]===pick);R=F.filter(g[2]);if(pick==='go')R.sort((a,b)=>km(a)-km(b));if(!R.length){pick='all';R=[...F]}if(!R.includes(F[cur]))cur=F.indexOf(R[0])},pos=()=>R.indexOf(F[cur]);
const km=f=>Math.round(Math.hypot((f.lat-H[home][0])*111,(f.lng-H[home][1])*88)),good=(f,d)=>['open','part','maybe'].includes(see(f,d).k);
function tone(){const f=F[cur];document.body.style.setProperty('--sky',f.sky);document.body.style.setProperty('--on',f.night?'#fff':'#1a1c24');document.documentElement.style.setProperty('--sky',f.sky);document.body.classList.toggle('night',!!f.night)}
function story(f){const w=f.news?.why?[f.news.why]:[];if(f.news?.after&&day>f.e&&day<=f.news.after.until)w.push(f.news.after.text);if(f.was)w.push(`일정이 바뀐 축제예요. 원래 ${md(f.was.s)}부터 ${md(f.was.e)}까지였어요.`);if(!f.news?.why&&f.ice&&f.s>today)w.push('얼음 위에서 즐기는 축제라 날씨에 따라 바뀔 수 있어요. 가기 전날 다시 확인하세요.');const left=(Date.parse(f.e)-Date.parse(day))/864e5;if(day>=f.s&&left>=0&&left<=3)w.push(left?`${left}일 뒤에 끝나요.`:'이날이 마지막 날이에요.');return w.join(' ')}
function info(){const f=F[cur],v=see(f,day),first=D.find(d=>d>day&&good(f,d));const w=story(f);
$('.dots').innerHTML=`${pos()+1} <span>/ ${R.length}</span>`;
$('.say').innerHTML=`<h2>${esc(f.n)}</h2><p>${esc(f.p)}, ${md(f.s)} ~ ${md(f.e)}</p>${w?`<p class="wh">${esc(w)}</p>`:''}${v.k==='part'?`<div class="two"><p><b>해요</b>${esc(f.news.ok)}</p><p><b>쉬어요</b>${esc(f.news.stop)}</p></div>`:''}${!good(f,day)&&first?`<button type="button" class="best" data-d="${first}">${md(first)} ${wd(first)}요일로 바꿔 보기<small>받아 둔 일정에서 가장 빨리 갈 수 있는 날</small></button>`:''}
<div class="act">${f.tel?`<a href="tel:${f.tel}">전화로 확인<br>${f.tel}</a>`:''}<button type="button" data-send>가족에게 보내기</button></div>${day>today&&good(f,day)?`<button type="button" class="more" data-cal>전날 저녁에 다시 확인 알림 받기</button>`:''}<p class="src" role="status">일정은 ${esc(META.label)}, ${esc(md(iso(Date.parse(META.at))))}에 받음.${f.news?.src?` 소식은 <a href="${esc(f.news.src[1])}">${esc(f.news.src[0])}</a>, ${esc(md(f.news.seen))} 확인.`:''}</p>`;
$('.ai').hidden=!f.ai;if(f.ai)$('.ai ul').innerHTML=f.ai.slice(0,3).map(x=>`<li>${esc(x.quote)}<small>${esc(x.model)}, ${esc(md(x.week))} 주 답. <a href="https://www.genrank.com/ko-kr/q/${encodeURIComponent(x.slug)}">출처 GenRank.com</a></small></li>`).join('');
history.replaceState(null,'',`${ROOT}f/${encodeURIComponent(f.slug)}/${day===today?'':`?d=${day}`}`.replace(/^(.*)$/,(u)=>moved?u:location.href));
const L=F.filter(x=>x!==f&&['open','part'].includes(see(x,day).k)).sort((a,b)=>km(a)-km(b)).slice(0,4);map();
$('.near h2').textContent=`${nm(day)} 여는 다른 축제`;$('.near ul').innerHTML=L.length?L.map(x=>{const r=see(x,day);return`<li><button type="button" data-i="${F.indexOf(x)}"><span class="pic" style="background:${x.sky}"><svg viewBox="96 196 200 186" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art[x.art](r,x)}</svg></span><span><b>${esc(x.n)}</b><small>${esc(r.k==='part'?r.big:r.sub)}</small></span><em>${km(x)}<small>km</small></em></button></li>`}).join(''):'<li><p>받아 둔 축제 중에는 없어요.</p></li>';
const w0=Math.min(D.length-14,(D.indexOf(day)/14|0)*14),W=D.slice(w0,w0+14);$('.cal>p').textContent=`${md(W[0])}부터 ${md(W[13])}까지예요. 칸을 누르면 그날로 바뀝니다.`;const many=R.length>12&&!wide;$('.cal .more').hidden=!many;$('.cal .more').textContent=`${R.length}곳 모두 보기`;const near12=Math.max(0,Math.min(R.length-12,pos()-3));$('.rows').innerHTML=(many?R.slice(near12,near12+12):R).map(x=>[x,F.indexOf(x)]).map(([x,i])=>`<div class="row"><button type="button" data-i="${i}">${esc(x.n)}</button><div class="cells">${W.map(d=>{const r=see(x,d);return`<button type="button" class="${r.k}" data-i="${i}" data-d="${d}" aria-pressed="${d===day&&i===cur}" aria-label="${esc(`${x.n} ${md(d)} ${r.big}`)}">${+d.slice(8)}</button>`}).join('')}</div></div>`).join('')}
function map(){const X=f=>[(f.lng-125.9)*63.4,(38.7-f.lat)*79.9],q={open:'#ffb800',part:'#ff8a3d',maybe:'#4aa8e0',wait:'#fff',over:'#fff'},seen=[],h=X({lat:H[home][0],lng:H[home][1]});
$('.map').innerHTML=`<path d="${KR}"/>`+F.map((f,i)=>{let[x,y]=X(f);const v=see(f,day),on=good(f,day);if(on)for(let n=0;n<3&&seen.some(s=>Math.hypot(s[0]-x,s[1]-y)<13);n++)x+=13,y+=4;if(on)seen.push([x,y]);return{i,x,y,v,on,f}}).sort((a,b)=>(a.i===cur)-(b.i===cur)||a.on-b.on).map(({i,x,y,v,on,f})=>`<g data-i="${i}" role="button" tabindex="0" aria-label="${esc(`${f.n} ${v.big}`)}"><circle cx="${x}" cy="${y}" r="14" fill="transparent"/><circle cx="${x}" cy="${y}" r="${i===cur?10:on?7:4.5}" fill="${q[v.k]}" stroke="#1a1c24" stroke-width="${i===cur?3.5:on?1.5:1}"/>${i===cur?`<text x="${x>200?x-15:x+15}" y="${y+5}" text-anchor="${x>200?'end':'start'}">${esc(f.p)}</text>`:''}</g>`).join('')+`<g pointer-events="none" transform="translate(${h[0]} ${h[1]-21})"><path d="M-10 1 0-8 10 1V11H4L0 17-4 11H-10Z" style="fill:#d92b2b;stroke:#fff;stroke-width:2"/></g>`}
function picks(){$('.pick').innerHTML=G.filter(x=>F.some(x[2])).map(([k,t,fn])=>`<button type="button" data-p="${k}" aria-pressed="${k===pick}">${t} ${F.filter(fn).length}</button>`).join('')}
function days(){const x=$('.days').scrollLeft;$('.days').innerHTML=D.map(d=>`<button type="button" data-d="${d}" aria-pressed="${d===day}">${d===today?'오늘':d.endsWith('-01')?`${+d.slice(5,7)}월`:wd(d)}<b>${+d.slice(8)}</b></button>`).join('');$('.days').scrollLeft=x;const b=$('.days [aria-pressed=true]'),r=$('.days');if(b.offsetLeft<r.scrollLeft+r.offsetLeft||b.offsetLeft+48>r.scrollLeft+r.offsetLeft+r.clientWidth)r.scrollLeft=b.offsetLeft-r.offsetLeft-r.clientWidth/2+24}
const near=()=>{const c=pos();[...$('.reel').children].forEach((e,i)=>{const on=Math.abs(i-c)<2;if(on&&!e.dataset.on){e.innerHTML=poster(R[i]);e.dataset.on=1}else if(!on&&e.dataset.on){e.innerHTML='';delete e.dataset.on}})};
function posters(){$('.reel').innerHTML=R.map(()=>'<div></div>').join('');near();jump(pos(),false)}
let aim=-1,quiet;function jump(i,soft=true){const r=$('.reel');soft=soft&&!calm&&Math.abs(r.scrollLeft/r.clientWidth-i)<1.5;aim=i;r.scrollTo({left:i*r.clientWidth,behavior:soft?'smooth':'instant'});clearTimeout(quiet);quiet=setTimeout(()=>{aim=-1},soft?700:80)}
function set(i,d,p=pick){const e=d!==day,was=pick;cur=i;day=d;pick=p;moved=true;if(!G.find(x=>x[0]===pick)[2](F[i])&&p===was)pick='all';const old=R.map(f=>f.id).join();roll();tone();picks();if(e)days();if(e||old!==R.map(f=>f.id).join())posters();else{near();jump(pos())}info()}
$('.reel').addEventListener('scroll',()=>{if(aim>=0)return;const r=$('.reel'),i=Math.round(r.scrollLeft/r.clientWidth);if(i!==pos()&&R[i]){cur=F.indexOf(R[i]);moved=true;near();tone();info()}},{passive:true});
const step=n=>set(F.indexOf(R[(pos()+n+R.length)%R.length]),day);
$('.reel').addEventListener('keydown',e=>{const n={ArrowLeft:-1,ArrowRight:1}[e.key];if(n){e.preventDefault();step(n)}});
$('.map').addEventListener('click',e=>{const g=e.target.closest('[data-i]');if(g){set(+g.dataset.i,day);}});$('.map').addEventListener('keydown',e=>{const g=e.target.closest('[data-i]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();set(+g.dataset.i,day)}});
new ResizeObserver(()=>jump(pos(),false)).observe($('.reel'));

function check(){const t=$('#ans').value,hit=findIn(t,F),out=$('.out');let rest=squash(t);for(const f of hit)for(const a of f.al)rest=rest.replaceAll(a,'|');
const un=[...new Set((t.match(/[가-힣A-Za-z0-9]+(?: [가-힣A-Za-z0-9]+)? ?(?:축제|페스티벌|페스타)/g)||[]).map(x=>x.trim()).filter(x=>rest.includes(squash(x))&&squash(x).length>=5))].map(x=>x.replace(/^(?:\S*[은는이가을를도에서와과나] )/,'')).slice(0,6);
out.innerHTML=hit.map(f=>{const v=see(f,day);return`<li><button type="button" data-i="${F.indexOf(f)}" data-top><b>${esc(f.sn||f.n)}, ${esc(nm(day))} ${esc(v.big)}</b>${esc(v.sub)}</button></li>`}).join('')+(un.length?`<li><div>아직 일정을 모르는 축제: ${esc(un.join(', '))}</div></li>`:'')+(!hit.length&&!un.length?`<li><div>${t.trim()?'축제 이름을 찾지 못했어요.':'AI가 준 답을 먼저 붙여 넣어 주세요.'}</div></li>`:'')}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const g=b.dataset;
if(g.go)step(+g.go);
else if(g.p){const c=F.findIndex(f=>G.find(x=>x[0]===g.p)[2](f));if(c>=0)set(G.find(x=>x[0]===g.p)[2](F[cur])?cur:c,day,g.p);$(`[data-p="${pick}"]`).focus({preventScroll:true})}
else if('check'in g)check();
else if('sample'in g){const s=[...F.filter(f=>f.ai),...F].slice(0,5).map(f=>f.sn||f.n);$('#ans').value=`이번 주말에는 ${s.join(', ')}에 가 보세요.`;check()}
else if('all'in g){wide=true;info()}
else if('send'in g){const f=F[cur],v=see(f,day),r=nm(day),text=`${f.n}, ${r===md(day)?r:`${r}(${md(day)})`} ${v.big}. ${v.sub}.${f.tel?` 문의 ${f.tel}`:''}`,url=`${ROOT}f/${encodeURIComponent(f.slug)}/?d=${day}`;
if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:'지금 가도 돼요?',text,url});return}catch(x){if(x.name==='AbortError')return}}try{await navigator.clipboard.writeText(`${text} ${url}`);b.textContent='복사했어요'}catch{$('.src').textContent=`${text} ${url}`}}
else if('cal'in g){const f=F[cur],p=addDays(day,-1).replaceAll('-',''),at=new Date().toISOString().replace(/[-:]|\.\d+/g,''),u=`${ROOT}f/${encodeURIComponent(f.slug)}/?d=${day}`,x=s=>String(s).replace(/([,;\\])/g,'\\$1');
const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//jigeum//KO','BEGIN:VEVENT',`UID:${f.id}-${day}@jigeum`,`DTSTAMP:${at}`,`DTSTART:${p}T100000Z`,`DTEND:${p}T101000Z`,`SUMMARY:${x(`내일 ${f.sn||f.n}, 정말 여는지 확인`)}`,`DESCRIPTION:${x(`${u}${f.tel?` 문의 ${f.tel}`:''}`)}`,`URL:${u}`,'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${x(f.n)}`,'TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));l.download=`${f.slug}.ics`;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),5000);b.textContent='알림 파일을 열어 달력에 넣으세요'}
else if(g.i||g.d){const inCal=b.closest('.cells'),inDay=b.closest('.days');set(g.i?+g.i:cur,g.d||day,pick==='go'&&g.d?'all':pick);if(inCal)$(`.cells [data-i="${cur}"][data-d="${day}"]`).focus({preventScroll:true});if(inDay)$(`.days [data-d="${day}"]`).focus({preventScroll:true});if(!inDay&&!inCal)scrollTo({top:0,behavior:calm?'auto':'smooth'})}});
$('#home').innerHTML=Object.keys(H).map(h=>`<option ${h===home?'selected':''} value="${h}">${h}에서</option>`).join('');$('#home').onchange=e=>{home=e.target.value;mem.set('home',home);info()};
$('header p').textContent='AI가 추천한 축제, 그날 여는지 봐요.';roll();tone();picks();days();posters();info();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register(`${ROOT}sw.js`);

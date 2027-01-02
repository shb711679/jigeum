// 오류 안내. 자료가 2.5초 넘게 늦거나 받지 못하면 화면에 알린다. 그동안 첫 HTML의 날짜가 보인다.
var S = document.querySelector('.state');
function say(t) { S.hidden = false; S.textContent = t; }
window.late = setTimeout(function () { say('화면을 받는 중이에요. 늦으면 아래 적힌 날짜를 먼저 보세요.'); }, 2500);
function broke() {
  clearTimeout(window.late);
  say('자료를 불러오지 못했어요. 아래 적힌 날짜는 그대로 보셔도 돼요. ');
  var b = document.createElement('button'); b.textContent = '다시 열기'; b.onclick = function () { location.reload(); }; S.append(b);
}

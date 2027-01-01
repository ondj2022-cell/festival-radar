"use strict";
var CFG=window.FESTIVAL_RADAR_CONFIG||{};
var FAV_KEY=CFG.BOOKMARK_STORAGE_KEY||"festivalRadar.bookmarks.v1";
var THEME_KEY=CFG.THEME_STORAGE_KEY||"festivalRadar.theme";
function $(id){return document.getElementById(id)}
var yearEl=$("year"); if(yearEl) yearEl.textContent=new Date().getFullYear();
var toggle=$("themeToggle");
function syncToggle(){var d=document.documentElement.dataset.theme==="dark";if(toggle){toggle.textContent=d?"☀️":"🌙";toggle.setAttribute("aria-pressed",d);toggle.setAttribute("aria-label",d?"라이트 모드로 전환":"다크 모드로 전환")}}
syncToggle();
if(toggle)toggle.addEventListener("click",function(){var next=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=next;try{localStorage.setItem(THEME_KEY,next)}catch(e){}syncToggle()});
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fmtDate(s){var p=s.split("-");return Number(p[1])+"월 "+Number(p[2])+"일"}
function daysUntil(s){var t=new Date();t.setHours(0,0,0,0);var d=new Date(s+"T00:00:00");return Math.round((d-t)/86400000)}
var favs=new Set();try{favs=new Set(JSON.parse(localStorage.getItem(FAV_KEY)||"[]"))}catch(e){}
function saveFavs(){try{localStorage.setItem(FAV_KEY,JSON.stringify([...favs]))}catch(e){}}
var events=[];
var quickMode=""; /* "" | "today" | "weekend" */
function today0(){var t=new Date();t.setHours(0,0,0,0);return t}
function isoOf(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function weekendRange(){var t=today0();var dow=t.getDay();var sat=new Date(t);sat.setDate(t.getDate()+((6-dow+7)%7));var sun=new Date(sat);sun.setDate(sat.getDate()+1);if(dow===0){sun=new Date(t);sat=new Date(t);sat.setDate(t.getDate()-1)}return{sat:isoOf(sat),sun:isoOf(sun)}}
function shareText(title,text,url,statusEl){function done(msg){if(statusEl)statusEl.textContent=msg}if(navigator.share){navigator.share({title:title,text:text,url:url}).then(function(){done("공유했어요")}).catch(function(){})}else if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text+" "+url).then(function(){done("링크가 복사됐어요")}).catch(function(){done("복사에 실패했어요. 주소창 링크를 복사해 주세요")})}else{done("주소창 링크를 복사해 주세요")}}

/* CP2027 쿠팡 파트너스 (인피드: 카드 12개마다 1개, 최대 3개) */
var CP_DISC="이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";
var CP_SETS=[["🧤 겨울 축제 준비물 추천", [["🔥", "핫팩", "손·주머니 보온", "핫팩"], ["🧤", "방한장갑", "얼음낚시 필수", "방한장갑"], ["🔋", "보조배터리", "사진·지도 배터리", "보조배터리"], ["🥾", "아이젠", "빙판길 미끄럼 방지", "아이젠"]]], ["🎒 축제 나들이 준비물", [["🧺", "돗자리", "앉아서 쉬기", "돗자리"], ["☔", "우비", "비·눈 오는 날", "우비"], ["👢", "방수 신발커버", "눈길·물웅덩이", "방수 신발커버"], ["🍵", "보온병", "따뜻한 음료", "보온병"]]], ["🧳 여행 편의템 추천", [["👝", "여행용 파우치", "짐 정리·수납", "여행용 파우치"], ["🧣", "넥워머", "목·얼굴 방한", "넥워머"], ["♨️", "휴대용 손난로", "충전식 손난로", "휴대용 손난로"], ["🪑", "접이식 의자", "줄 서기·휴식", "접이식 의자"]]]];
function cpUrl(q){return "https://www.coupang.com/np/search?q="+encodeURIComponent(q)+"&lptag=AF9746612"}
function cpItemsHtml(items){return items.map(function(it){return '<a class="cp-item" target="_blank" rel="noopener sponsored" href="'+cpUrl(it[3])+'"><span class="cp-emoji" aria-hidden="true">'+it[0]+'</span><b>'+esc(it[1])+'</b><span>'+esc(it[2])+'</span><span class="cp-go">쿠팡에서 보기 ↗</span></a>'}).join("")}
function cpBoxHtml(title,items,cls){return '<aside class="'+(cls||"cp-infeed")+'" aria-label="광고 · 쿠팡 파트너스 추천"><div class="cp-head"><span class="cp-badge">광고</span><h3>'+esc(title)+'</h3></div><div class="cp-grid">'+cpItemsHtml(items)+'</div><p class="cp-disclosure partners-disclosure">'+CP_DISC+'</p></aside>'}
function cpInfeed(idx){var s=CP_SETS[idx%CP_SETS.length];return cpBoxHtml(s[0],s[1])}
function withInfeed(cards){var out=[],n=0;cards.forEach(function(c,i){out.push(c);if((i+1)%12===0&&n<3){out.push(cpInfeed(n));n++}});return out.join("")}

function render(){
  var grid=$("eventGrid"); if(!grid)return;
  var q=($("searchInput").value||"").trim().toLowerCase();
  var region=$("regionFilter").value, cat=$("categoryFilter").value, sort=$("sortSelect").value;
  var freeOnly=$("freeOnly").checked, favOnly=$("favOnly").checked;
  var wk=weekendRange(), todayIso=isoOf(today0());
  var list=events.filter(function(e){
    if(daysUntil(e.end)<0)return false;
    if(quickMode==="today"&&!(e.start<=todayIso&&todayIso<=e.end))return false;
    if(quickMode==="weekend"&&!(e.start<=wk.sun&&e.end>=wk.sat))return false;
    if(region&&e.region!==region)return false;
    if(cat&&e.category!==cat)return false;
    if(freeOnly&&!e.free)return false;
    if(favOnly&&!favs.has(e.id))return false;
    if(q){var hay=(e.title+" "+e.region+" "+e.area+" "+e.place+" "+e.category+" "+(e.desc||"")+" "+(e.sourceName||"")).toLowerCase();var toks=q.split(/\s+/);for(var ti=0;ti<toks.length;ti++){if(hay.indexOf(toks[ti])<0)return false}}
    return true;
  });
  list.sort(function(a,b){
    if(sort==="start")return a.start===b.start?(a.end===b.end?a.title.localeCompare(b.title,"ko"):(a.end<b.end?-1:1)):(a.start<b.start?-1:1);
    if(sort==="name")return a.title.localeCompare(b.title,"ko")||(a.end<b.end?-1:1);
    return a.end===b.end?(a.start===b.start?a.title.localeCompare(b.title,"ko"):(a.start<b.start?-1:1)):(a.end<b.end?-1:1);
  });
  $("resultCount").textContent=list.length+"개 행사";
  $("emptyState").hidden=list.length>0;
  grid.innerHTML=withInfeed(list.map(function(e){
    var dEnd=daysUntil(e.end), dStart=daysUntil(e.start);
    var dday=dStart>0?("개막 D-"+dStart):(dEnd===0?"오늘 마감":"진행 중 · 마감 D-"+dEnd);
    var fav=favs.has(e.id);
    return '<article class="card"><div class="card-top"><span class="badge dday">'+dday+'</span><span class="badge">'+esc(e.region)+'</span><span class="badge">'+esc(e.category)+'</span>'+(e.free?'<span class="badge free">무료</span>':"")+
    '<button type="button" class="fav-btn'+(fav?" is-fav":"")+'" data-fav="'+esc(e.id)+'" aria-label="찜하기" aria-pressed="'+fav+'">'+(fav?"♥":"♡")+'</button></div>'+
    "<h3>"+esc(e.title)+"</h3><p>"+esc(e.desc)+"</p>"+
    '<p class="meta">📅 '+esc(e.start)+" ~ "+esc(e.end)+" ("+fmtDate(e.start)+"~"+fmtDate(e.end)+")<br>🕐 "+esc(e.time)+"<br>📍 "+esc(e.area)+" · "+esc(e.place)+"</p>"+
    '<p class="price">🎟️ '+esc(e.price)+"</p>"+
    (e.note?'<p class="note">⚠️ '+esc(e.note)+"</p>":"")+
    '<p class="source">출처: <a href="'+esc(e.sourceUrl)+'" target="_blank" rel="noopener">'+esc(e.sourceName)+"</a> · 확인 "+esc(e.checked)+"</p>"+
    '<div class="card-actions"><a class="btn" href="'+esc(e.sourceUrl)+'" target="_blank" rel="noopener">공식 안내 확인하기</a><button type="button" class="btn btn-ghost" data-share="'+esc(e.id)+'">공유·복사</button></div></article>';
  }));
}
document.addEventListener("click",function(ev){
  var sh=ev.target.closest?ev.target.closest("[data-share]"):null;
  if(sh){var evd=events.filter(function(x){return x.id===sh.getAttribute("data-share")})[0];if(evd)shareText(evd.title,evd.title+" ("+evd.start+" ~ "+evd.end+", "+evd.area+") — 축제레이더",evd.sourceUrl,$("shareStatus"));return}
  var b=ev.target.closest?ev.target.closest("[data-fav]"):null; if(!b)return;
  var id=b.getAttribute("data-fav");
  if(favs.has(id))favs.delete(id);else favs.add(id);
  saveFavs();render();
});
function renderTodayStrip(live){
  var el=$("todayStrip"); if(!el)return;
  var todayIso=isoOf(today0()), wk=weekendRange();
  var ongoing=live.filter(function(e){return e.start<=todayIso&&todayIso<=e.end});
  var weekend=live.filter(function(e){return e.start<=wk.sun&&e.end>=wk.sat});
  var endingSoon=ongoing.slice().sort(function(a,b){return a.end<b.end?-1:1}).slice(0,3);
  el.innerHTML='<p class="today-strip-title">📍 오늘('+fmtDate(todayIso)+') 진행 중 <b>'+ongoing.length+'개</b> · 이번 주말('+fmtDate(wk.sat)+'~'+fmtDate(wk.sun)+') 갈 수 있는 행사 <b>'+weekend.length+'개</b></p>'+
  (endingSoon.length?'<p class="today-strip-picks">마감 임박: '+endingSoon.map(function(e){return esc(e.title)+" ("+fmtDate(e.end)+"까지)"}).join(" · ")+'</p>':"")+
  '<p class="today-strip-actions"><button type="button" class="chip-btn" data-quick="today" aria-pressed="'+(quickMode==="today")+'">오늘 진행 중만 보기</button> <button type="button" class="chip-btn" data-quick="weekend" aria-pressed="'+(quickMode==="weekend")+'">이번 주말만 보기</button> <button type="button" class="chip-btn" data-quick="" aria-pressed="'+(quickMode==="")+'">전체 보기</button></p>';
  el.querySelectorAll("[data-quick]").forEach(function(btn){btn.addEventListener("click",function(){quickMode=btn.getAttribute("data-quick");renderTodayStrip(live);render();var g=$("events");if(g)g.scrollIntoView({behavior:"smooth"})})});
}
function fillSelect(id,values){var s=$(id);if(!s)return;values.forEach(function(v){var o=document.createElement("option");o.value=v;o.textContent=v;s.appendChild(o)})}
if($("eventGrid")){
  ["searchInput","regionFilter","categoryFilter","sortSelect","freeOnly","favOnly"].forEach(function(id){
    var el=$(id); el.addEventListener("input",render); el.addEventListener("change",render);
  });
  var ssb=$("siteShareBtn"); if(ssb)ssb.addEventListener("click",function(){shareText(document.title,"이번 주말 축제·행사 일정, 마감 임박순으로 — 축제레이더",location.href,$("shareStatus"))});
  var er=$("emptyReset"); if(er)er.addEventListener("click",function(){quickMode="";$("searchInput").value="";$("regionFilter").value="";$("categoryFilter").value="";$("sortSelect").value="deadline";$("freeOnly").checked=false;$("favOnly").checked=false;renderTodayStrip(events.filter(function(e){return daysUntil(e.end)>=0}));render()});
  fetch("data/events.json").then(function(r){return r.json()}).then(function(data){
    events=data.events||[];
    var up=$("updatedAt"); if(up&&data.updatedAt)up.textContent=data.updatedAt+" 기준 업데이트";
    fillSelect("regionFilter",[...new Set(events.map(function(e){return e.region}))].sort(function(a,b){return a.localeCompare(b,"ko")}));
    var cats=[...new Set(events.map(function(e){return e.category}))]; if(cats.indexOf("대학축제")<0)cats.push("대학축제"); cats.sort(function(a,b){return a.localeCompare(b,"ko")}); fillSelect("categoryFilter",cats);
    var live=events.filter(function(e){return daysUntil(e.end)>=0});
    var free=live.filter(function(e){return e.free}).length;
    var soon=live.filter(function(e){return daysUntil(e.end)<=14}).length;
    renderTodayStrip(live);
    $("heroStats").innerHTML='<div class="stat"><b>'+live.length+'</b><span>진행·예정 행사</span></div><div class="stat"><b>'+free+'</b><span>무료 행사</span></div><div class="stat"><b>'+soon+'</b><span>14일 내 마감</span></div>';
    render();
  }).catch(function(){$("resultCount").textContent="데이터를 불러오지 못했습니다. 새로고침해 주세요."});
}

/* 광고 슬롯: 설정값이 비어 있으면 박스 자체를 제거하고, 채워졌을 때만 실제 광고를 마운트합니다. */
(function () {
  var cfg = window.FESTIVAL_RADAR_CONFIG || {};
  var slots = cfg.ADSENSE_SLOTS || {};
  var els = document.querySelectorAll('.ad-slot[data-ad-slot]');
  Array.prototype.forEach.call(els, function (el) {
    var slot = slots[el.getAttribute('data-ad-slot')];
    if (!cfg.ADSENSE_CLIENT_ID || !slot) { el.remove(); return; }
    if (!window.__radarAdsenseLoaded) {
      window.__radarAdsenseLoaded = true;
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.ADSENSE_CLIENT_ID);
      s.crossOrigin = 'anonymous';
      document.head.appendChild(s);
    }
    var ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.setAttribute('data-ad-client', cfg.ADSENSE_CLIENT_ID);
    ins.setAttribute('data-ad-slot', slot);
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    el.textContent = '';
    el.appendChild(ins);
    el.hidden = false;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* noop */ }
  });
})();

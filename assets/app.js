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
function render(){
  var grid=$("eventGrid"); if(!grid)return;
  var q=($("searchInput").value||"").trim().toLowerCase();
  var region=$("regionFilter").value, cat=$("categoryFilter").value, sort=$("sortSelect").value;
  var freeOnly=$("freeOnly").checked, favOnly=$("favOnly").checked;
  var list=events.filter(function(e){
    if(daysUntil(e.end)<0)return false;
    if(region&&e.region!==region)return false;
    if(cat&&e.category!==cat)return false;
    if(freeOnly&&!e.free)return false;
    if(favOnly&&!favs.has(e.id))return false;
    if(q&&((e.title+" "+e.area+" "+e.place+" "+e.category+" "+(e.desc||"")).toLowerCase().indexOf(q)<0))return false;
    return true;
  });
  list.sort(function(a,b){
    if(sort==="start")return a.start<b.start?-1:1;
    if(sort==="name")return a.title.localeCompare(b.title,"ko");
    return a.end<b.end?-1:1;
  });
  $("resultCount").textContent=list.length+"개 행사";
  $("emptyState").hidden=list.length>0;
  grid.innerHTML=list.map(function(e){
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
    '<a class="btn" href="'+esc(e.sourceUrl)+'" target="_blank" rel="noopener">공식 안내 확인하기</a></article>';
  }).join("");
}
document.addEventListener("click",function(ev){
  var b=ev.target.closest?ev.target.closest("[data-fav]"):null; if(!b)return;
  var id=b.getAttribute("data-fav");
  if(favs.has(id))favs.delete(id);else favs.add(id);
  saveFavs();render();
});
function fillSelect(id,values){var s=$(id);if(!s)return;values.forEach(function(v){var o=document.createElement("option");o.value=v;o.textContent=v;s.appendChild(o)})}
if($("eventGrid")){
  ["searchInput","regionFilter","categoryFilter","sortSelect","freeOnly","favOnly"].forEach(function(id){
    var el=$(id); el.addEventListener("input",render); el.addEventListener("change",render);
  });
  fetch("data/events.json").then(function(r){return r.json()}).then(function(data){
    events=data.events||[];
    var up=$("updatedAt"); if(up&&data.updatedAt)up.textContent=data.updatedAt+" 기준 업데이트";
    fillSelect("regionFilter",[...new Set(events.map(function(e){return e.region}))]);
    var cats=[...new Set(events.map(function(e){return e.category}))]; if(cats.indexOf("대학축제")<0)cats.push("대학축제"); fillSelect("categoryFilter",cats);
    var live=events.filter(function(e){return daysUntil(e.end)>=0});
    var free=live.filter(function(e){return e.free}).length;
    var soon=live.filter(function(e){return daysUntil(e.end)<=14}).length;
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

'use strict';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={day:'17',selected:'castle'};
const mapLink=p=>p.mapUrl;
function renderGuide(id,region=false){
 const guide=LOCAL_GUIDES[id];if(!guide)return '';
 return `<details class="history-toggle ${region?'region-guide':''}"><summary><span>${region?escapeHtml(guide.title):'역사·문화 이야기 펼쳐보기'}${region?`<small>${escapeHtml(guide.lead)}</small>`:''}</span></summary><div class="history-content">${region?'':`<p class="guide-lead">${escapeHtml(guide.lead)}</p>`}${guide.sections.map(([title,body])=>`<section><h5>${escapeHtml(title)}</h5><p>${escapeHtml(body)}</p></section>`).join('')}<div class="guide-sources"><span>더 알아보기</span>${guide.sources.map(([title,url])=>`<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(title)}</a>`).join('')}</div></div></details>`;
}
const ROUTE_NAMES={airport:'공항 국제선',bouncee:'바운시 호텔',castle:'후쿠오카 성터',ohori:'오호리 공원',inoya:'이노야 시로가네',pickup:'렌터카 인수점',museum:'원폭 자료관',hypocenter:'폭심지 공원',kai:'카이 운젠',jigoku:'운젠 지옥',arita:'아리타세라',grand:'그랜드 호텔',dropoff:'렌터카 반납점',sudo:'스도우',tochoji:'도초지',kushida:'구시다 신사',tenjin:'텐진 지하상가'};
function renderDistance(key){
 const leg=ROUTE_LEGS[key];if(!leg)return '';
 const segments=leg.segments||[{label:`${ROUTE_NAMES[leg.from]} → ${ROUTE_NAMES[leg.to]}`,distance:leg.distance,url:'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(PLACES[leg.from].query)+'&destination='+encodeURIComponent(PLACES[leg.to].query)+'&travelmode='+leg.mode}];
 return `<div class="travel-distance">${segments.map(segment=>`<div class="distance-row"><span>${escapeHtml(segment.label)}</span><strong>${escapeHtml(segment.distance)}</strong><a href="${escapeHtml(segment.url)}" target="_blank" rel="noopener" aria-label="${escapeHtml(segment.label)} 경로 확인">경로</a></div>`).join('')}${leg.note?`<small>${escapeHtml(leg.note)}</small>`:''}</div>`;
}
function renderEvent(ev){
 return `<div class="event"><span class="time">${escapeHtml(ev.time).replace(/–/g,'–<wbr>').replace(/\n/g,'<br>')}</span><div class="event-content"><h4>${ev.place?`<a class="place-page" href="${escapeHtml(mapLink(PLACES[ev.place]))}" target="_blank" rel="noopener" aria-label="${escapeHtml(ev.title)} Google 장소 페이지 새 창">${escapeHtml(ev.title)}</a>`:escapeHtml(ev.title)}${ev.status?`<span class="status ${ev.status.includes('확정')?'confirmed':'proposed'}">${escapeHtml(ev.status)}</span>`:''}</h4><p>${escapeHtml(ev.note)}</p>${renderDistance(ev.leg)}${ev.place?`<button class="inline-map" data-place="${ev.place}" aria-label="${escapeHtml(PLACES[ev.place].name)} 지도 보기">지도 보기</button>`:''}${renderGuide(ev.place)}</div></div>`;
}
function renderSchedule(){
 const days=tripDays(),week={17:'목요일',18:'금요일',19:'토요일',20:'일요일'};
 $('#schedule').innerHTML=Object.keys(days).filter(day=>state.day===day).map(day=>{
  const d=days[day];
  return `<article class="day-block" id="day-${day}"><header class="day-heading"><span class="day-no">DAY ${Number(day)-16} · 12월 ${day}일 ${week[day]}</span><h3>${escapeHtml(d.title)}</h3><p>${escapeHtml(d.sub)}</p></header><div class="timeline">${d.events.map(renderEvent).join('')}</div><p class="day-foot">${escapeHtml(d.foot)}</p></article>`;
 }).join('');
 $$('.days button').forEach(b=>{const active=b.dataset.day===state.day;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;});
 $('#schedule').setAttribute('aria-labelledby','day-tab-'+state.day);
 $$('[data-jump-day]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.jumpDay===state.day)));
 $$('#schedule [data-place]').forEach(b=>b.addEventListener('click',()=>selectPlace(b.dataset.place,true)));
}
function visiblePlaces(){return [...DAY_PLACES[state.day],...({'17':['garden'],'18':['memorial','peacepark']}[state.day]||[])];}
function renderPicker(){
 $('#map-day-label').textContent=`12월 ${state.day}일 방문 장소`;
 $('#place-picker').innerHTML=visiblePlaces().map(id=>`<button class="place-chip ${id===state.selected?'active':''}" data-map-place="${id}" aria-pressed="${id===state.selected}">${escapeHtml(PLACES[id].short)}</button>`).join('');
 $$('#place-picker button').forEach(b=>b.addEventListener('click',()=>selectPlace(b.dataset.mapPlace)));
}
function selectPlace(id,focus=false){
 const p=PLACES[id];if(!p?.embed)return;
 state.selected=id;renderPicker();
 const frame=$('#google-map');
 frame.title=p.name+' Google 지도';
 if(frame.getAttribute('src')!==p.embed)frame.setAttribute('src',p.embed);
 $('#map-title').textContent=p.name;
 const label={hotel:'숙소',dining:'식당',rental:'렌터카',airport:'공항',park:'관광지',option:'방문 장소'}[p.type]||'방문 장소';
 $('#place-detail').innerHTML=`<span class="detail-label">${label}</span><h3><a href="${escapeHtml(mapLink(p))}" target="_blank" rel="noopener">${escapeHtml(p.name)}</a></h3><p>${escapeHtml(p.note)}</p>${p.address?`<p class="place-address">${escapeHtml(p.address)}</p>`:''}${renderGuide(id)}<div class="place-actions"><a href="${escapeHtml(mapLink(p))}" target="_blank" rel="noopener">Google 장소 페이지</a>${p.official?`<a href="${escapeHtml(p.official)}" target="_blank" rel="noopener">${id==='inoya'?'예약 안내':'공식 안내'}</a>`:''}</div>`;
 $('#map-open').href=mapLink(p);
 if(focus){if(window.matchMedia('(max-width: 850px)').matches)$('#map-shell').scrollIntoView({behavior:'smooth',block:'start'});$('#map-title').focus({preventScroll:true});}
}
function chooseDay(day){
 if(!DAY_PLACES[day])return;
 state.day=day;renderSchedule();
 selectPlace({'17':'castle','18':'museum','19':'arita','20':'tochoji'}[day]);
}
async function copyField(button){
 const field=document.getElementById(button.dataset.copyTarget);if(!field)return;
 let copied=false;
 try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(field.value);copied=true;}}catch(error){}
 if(!copied){
  field.focus();field.select();field.setSelectionRange(0,field.value.length);
  try{copied=document.execCommand('copy');}catch(error){}
 }
 $('#copy-status').textContent=copied?'복사했어요. 입력할 곳에 붙여 넣으세요.':'내용을 선택했어요. 복사 메뉴 또는 Ctrl/Cmd+C를 이용하세요.';
 if(copied){const label=button.textContent;button.textContent='복사 완료';setTimeout(()=>{button.textContent=label;},1800);}
}
$$('.days button').forEach(b=>b.addEventListener('click',()=>chooseDay(b.dataset.day)));
$('.days').addEventListener('keydown',event=>{
 const days=Object.keys(DAY_PLACES),index=days.indexOf(state.day);
 let next;
 if(event.key==='ArrowRight')next=(index+1)%days.length;
 else if(event.key==='ArrowLeft')next=(index-1+days.length)%days.length;
 else if(event.key==='Home')next=0;
 else if(event.key==='End')next=days.length-1;
 else return;
 event.preventDefault();chooseDay(days[next]);$('#day-tab-'+days[next]).focus();
});
$$('[data-jump-day]').forEach(b=>b.addEventListener('click',()=>{chooseDay(b.dataset.jumpDay);$('#explore').scrollIntoView({behavior:'smooth',block:'start'});}));
$$('[data-copy-target]').forEach(b=>b.addEventListener('click',()=>copyField(b)));
$$('[data-stay-map]').forEach(b=>b.addEventListener('click',()=>{chooseDay('17');selectPlace(b.dataset.stayMap,true);}));
$('#print').addEventListener('click',()=>window.print());
$('#region-guides').innerHTML=renderGuide('kyushu',true)+renderGuide('fukuoka',true);
renderSchedule();selectPlace('castle');

'use strict';
/* «Сокол» — калькулятор откосов и подоконника для монтажников окон ПВХ.
   MVP, шаг 1: все данные хранятся только в этом телефоне (localStorage). */
{
const VERSION='1.1.0';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rub=n=>Math.round(n||0).toLocaleString('ru-RU')+' ₽';
const num=(n,d=1)=>(+(+n||0).toFixed(d)).toLocaleString('ru-RU');
const sum=a=>a.reduce((s,r)=>s+r.c,0);
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('Не удалось сохранить: память браузера переполнена')}};
const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const plural=(n,a,b,c)=>{const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<10||h>=20)?b:c};

/* ---------- прайс ---------- */
const DEF={
 sandwich_m:350,pvc_m:300,gkl_m:120,            // материал откоса, ₽ за п.м.
 start:120,fprof:180,nal:210,whip:3000,         // профиль, ₽ за хлыст; длина хлыста, мм
 z_edge:50,z_start:50,                          // запасы на подрезку, мм
 sill_w:1900,sill_oak:2600,sill_stone:5200,caps:150,
 foam:650,sealant:350,screw:2,
 w_slope:650,w_sill:700,w_demount:500,w_trip:800,
 mode:'pct',markup:30,meter:900};
const P=Object.assign({},DEF,load('sokol-price')||{});
const PR=Object.assign({name:'',phone:'',city:'',sign:'Монтаж откосов и подоконников под ключ'},load('sokol-profile')||{});
const MATN={sandwich:'Сэндвич-панель 10 мм',pvc:'ПВХ панель 8 мм',gkl:'ГКЛ влагостойкий'};
const SILL={sill_w:'ПВХ белый матовый',sill_oak:'ПВХ «Золотой дуб»',sill_stone:'Искусственный камень'};
const GROUPS=[
 ['Материал откосов',[['sandwich_m','Сэндвич-панель 10 мм','₽/п.м.'],['pvc_m','ПВХ панель 8 мм','₽/п.м.'],['gkl_m','ГКЛ влагостойкий','₽/п.м.']]],
 ['Профиль и наличник',[['start','Стартовый профиль','₽/хлыст'],['fprof','F-профиль','₽/хлыст'],['nal','Наличник ПВХ','₽/хлыст'],['whip','Длина хлыста','мм']]],
 ['Запасы на подрезку (по умолчанию)',[['z_edge','Наличник / F-профиль, на каждую сторону','мм'],['z_start','Стартовый, на каждый торец вертик. откоса','мм']]],
 ['Подоконники',[['sill_w','ПВХ белый матовый','₽/м²'],['sill_oak','ПВХ «Золотой дуб»','₽/м²'],['sill_stone','Искусственный камень','₽/м²'],['caps','Заглушки, пара','₽/компл.']]],
 ['Расходники',[['foam','Пена монтажная','₽/балл.'],['sealant','Герметик белый','₽/туба'],['screw','Саморез','₽/шт']]],
 ['Мои работы',[['w_slope','Монтаж откосов','₽/п.м.'],['w_sill','Установка подоконника','₽/п.м.'],['w_demount','Демонтаж старых откосов','₽/проём'],['w_trip','Выезд','₽']]]];

const ph=k=>`<span class="ph">${ART[k]||''}</span>`;

/* ---------- расчёт ---------- */
/* Раскрой отрезков по хлыстам длиной L: сначала самые длинные, каждый кладём в первый подходящий остаток. */
const pack=(pcs,L)=>{const b=[];pcs.filter(p=>p>0).flatMap(p=>{const a=[];while(p>L){a.push(L);p-=L}if(p>0)a.push(p);return a}).sort((x,y)=>y-x).forEach(p=>{const i=b.findIndex(r=>r>=p);i<0?b.push(L-p):b[i]-=p});return b.length};

/* type: win — окно, bal — балконный блок (окно + дверь, верх на одном уровне)
   what: both — откосы 3 стороны + подоконник, s3 — только откосы 3 стороны, s4 — откосы 4 стороны (окно), sill — только подоконник */
const newS=()=>({type:'win',w:1400,h:1400,ww:1200,wh:1400,dw:700,dh:2100,door:'r',d:400,q:1,what:'both',
 mat:'sandwich',edge:'fprof',sm:'sill_w',sd:450,ov:50,zEdge:+P.z_edge,zStart:+P.z_start,dem:'0',trip:'1',client:''});
const S=Object.assign(newS(),load('sokol-calc')||{});
if(S.sill!==undefined){if(!load('sokol-calc').what)S.what=S.sill==='1'?'both':'s4';delete S.sill}   // старый формат

/* Стороны откосов одного проёма, мм. vert — вертикальные (у них торцы под стартовый профиль). */
function sides(s){
 const bal=s.type==='bal';
 if(bal){const ww=+s.ww||0,wh=+s.wh||0,dw=+s.dw||0,dh=+s.dh||0;
  return {top:[ww+dw],vert:[wh,dh,Math.max(0,dh-wh)],bottom:[],sillW:ww,sillOv:1,
   label:`Балконный блок: окно ${ww}×${wh}, дверь ${dw}×${dh}`}}
 const w=+s.w||0,h=+s.h||0;
 return {top:[w],vert:[h,h],bottom:s.what==='s4'?[w]:[],sillW:w,sillOv:2,label:`Окно ${w}×${h}`};
}
const whatOk=s=>s.type==='bal'&&s.what==='s4'?'s3':s.what;

function calcSlopes(s){
 const Q=Math.max(1,Math.round(+s.q||1)),D=+s.d||0,WH=+P.whip||3000,what=whatOk(s),sd=sides(s);
 const slopes=what!=='sill',sill=what==='both'||what==='sill';
 const ze=Math.max(0,+s.zEdge||0),zs=Math.max(0,+s.zStart||0);
 const one=slopes?[...sd.top,...sd.vert,...sd.bottom].filter(p=>p>0):[];
 const vert=slopes?sd.vert.filter(p=>p>0):[];
 const rep=a=>Array(Q).fill(a).flat();
 const len=rep(one).reduce((a,b)=>a+b,0)/1000, area=len*D/1000;
 const rows=[];let whips=0;
 if(slopes){
  rows.push({k:s.mat,n:`${MATN[s.mat]}, откос ${D} мм`,q:num(len,2),u:'п.м.',c:len*P[s.mat+'_m'],g:'s'});
  const stPcs=rep([...sd.top,...sd.bottom].filter(p=>p>0).concat(vert.map(p=>p+2*zs)));
  const st=pack(stPcs,WH);whips+=st;
  rows.push({k:'start',n:`Стартовый профиль ${num(WH/1000)} м`,q:st,u:plural(st,'хлыст','хлыста','хлыстов'),c:st*P.start,g:'s',m:stPcs.reduce((a,b)=>a+b,0)/1000});
  if(s.edge!=='none'){const ePcs=rep(one.map(p=>p+2*ze)),e=pack(ePcs,WH);whips+=e;
   rows.push({k:s.edge,n:s.edge==='fprof'?`F-профиль ${num(WH/1000)} м`:`Наличник ПВХ ${num(WH/1000)} м`,q:e,u:plural(e,'хлыст','хлыста','хлыстов'),c:e*P[s.edge],g:'s',m:ePcs.reduce((a,b)=>a+b,0)/1000})}
 }
 let sillLen=0,L=0;
 if(sill){L=sd.sillW+sd.sillOv*(+s.ov||0);sillLen=L*Q/1000;const m2=L*(+s.sd||0)*Q/1e6;
  rows.push({k:s.sm,n:`Подоконник ${SILL[s.sm]}, ${L}×${+s.sd||0} мм`,q:Q,u:'шт · '+num(m2,2)+' м²',c:m2*P[s.sm],g:'o'});
  rows.push({k:'caps',n:'Заглушки к подоконнику',q:Q,u:'компл.',c:Q*P.caps,g:'o'})}
 const foam=Math.ceil(Q*(slopes?.5:.25)),seal=Math.ceil(Q*.5),scr=slopes?Math.ceil(len/.3):0;
 rows.push({n:'Пена монтажная',q:foam,u:'балл.',c:foam*P.foam,g:'o'},{n:'Герметик белый',q:seal,u:'туба',c:seal*P.sealant,g:'o'});
 if(scr)rows.push({n:'Саморезы',q:scr,u:'шт',c:scr*P.screw,g:'o'});
 const cost=sum(rows),sCost=sum(rows.filter(r=>r.g==='s')),oCost=cost-sCost,k=1+(+P.markup||0)/100;
 const meter=P.mode==='meter'&&slopes;
 const matClient=meter?P.meter*len+oCost*k:cost*k;
 const works=[];
 if(slopes)works.push({n:'Монтаж откосов',q:num(len,2),u:'п.м.',c:len*P.w_slope});
 if(sill)works.push({n:'Установка подоконника',q:num(sillLen,2),u:'п.м.',c:sillLen*P.w_sill});
 if(slopes&&s.dem==='1')works.push({n:'Демонтаж старых откосов',q:Q,u:'проём',c:Q*P.w_demount});
 if(s.trip==='1')works.push({n:'Выезд',q:1,u:'',c:+P.w_trip||0});
 const client=meter
  ?[{n:`Откосы: ${MATN[s.mat]}${s.edge==='fprof'?', F-профиль':s.edge==='nal'?', наличник':''}`,q:num(len,2),u:'п.м.',c:P.meter*len}].concat(rows.filter(r=>r.g==='o').map(r=>({...r,c:r.c*k})))
  :rows.map(r=>({...r,c:r.c*k}));
 const ws=sum(works),total=matClient+ws;
 const wh={both:'откосы и подоконник',s3:'откосы 3 стороны',s4:'откосы 4 стороны',sill:'подоконник'}[what];
 return {rows,works,client,cost,matClient,ws,total,profit:total-cost,len,area,whips,sillLen,slopes,sill,Q,
  title:`${sd.label}${slopes?`, откос ${D} мм`:''}: ${wh}${Q>1?' × '+Q:''}`};
}

/* ---------- история расчётов ---------- */
const HIST=load('sokol-history')||[];
const saveHist=()=>store('sokol-history',HIST);

/* ---------- навигация ---------- */
let tab='home',stack=[],last=null;
const TITLES={home:'Расчёт',orders:'Заказы',clients:'Клиенты',more:'Ещё',slopes:'Откосы и подоконник',price:'Мой прайс',profile:'Профиль',install:'Установить на телефон'};
const go=s=>{stack.push(s);render()};
function setTab(t){if(t==='plus'){sheetNew();return}tab=t;stack=[];render()}
const view=$('#view');
function render(){
 const scr=stack.length?stack[stack.length-1]:tab;
 $('#ttl').textContent=TITLES[scr];$('#back').hidden=!stack.length;
 document.querySelectorAll('#nav [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 view.dataset.calc={slopes:'s',price:'p',profile:'pr'}[scr]||'';
 view.innerHTML=SCREENS[scr]();view.scrollTop=0;
 if(scr==='slopes')upd();
}
const card=(h,b)=>`<div class="card">${h?`<h2>${h}</h2>`:''}${b}</div>`;
const seg=(k,opts,v)=>`<div class="seg" data-k="${k}">${opts.map(([a,l])=>`<button type="button" data-v="${a}" class="${a==v?'on':''}">${l}</button>`).join('')}</div>`;
const pics=(k,opts,v)=>`<div class="pics" data-k="${k}">${opts.map(([a,l,img])=>`<button type="button" data-v="${a}" class="${a==v?'on':''}">${ph(img||a)}${l}</button>`).join('')}</div>`;
const fld=(k,l,v,u,t='number')=>`<label class="f"><span>${l}</span><span class="in"><input id="f-${k}" data-k="${k}" type="${t}" ${t==='number'?'inputmode="decimal" min="0"':''} value="${esc(v)}">${u?`<i>${u}</i>`:''}</span></label>`;
const soon=(icon,h,t)=>`<div class="card soon"><svg viewBox="0 0 24 24">${icon}</svg><h2>${h}</h2><p class="muted">${t}</p></div>`;
const dstr=ts=>{const d=new Date(ts);return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+', '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})};

const SCREENS={
home(){return `
 <div class="tiles"><button class="tile" data-go="slopes">${ART.sill_w.replace('<svg','<svg preserveAspectRatio="xMidYMid slice"')}<b>Откосы и подоконник</b><span class="muted">Листы, профиль, смета</span></button>
 <button class="tile off" data-toast="Калькулятор москитных сеток появится в следующем обновлении">${ART.net.replace('<svg','<svg preserveAspectRatio="xMidYMid slice"')}<span class="badge">скоро</span><b>Москитная сетка</b></button></div>
 ${card('Мои расчёты',HIST.length?`<div class="list">${HIST.map((h,i)=>`<div class="item"><button class="t" data-hist="${i}" style="border:0;background:none;text-align:left;padding:0"><b>${esc(h.client||h.title)}</b><span class="muted">${h.client?esc(h.title)+' · ':''}${dstr(h.ts)}</span></button><span class="r">${rub(h.total)}</span><button class="del" data-hdel="${i}" aria-label="Удалить расчёт">×</button></div>`).join('')}</div>`:'<p class="muted" style="margin:0">Здесь появятся сохранённые расчёты. Нажмите «Откосы и подоконник», посчитайте окно и сохраните.</p>')}
 ${P.markup==DEF.markup&&P.sandwich_m==DEF.sandwich_m&&!PR.name?`<div class="card"><h2>Первый запуск</h2><p class="muted" style="margin:0 0 10px">Цены в прайсе примерные. Поставьте свои закупочные цены и стоимость работ, а в профиле — имя и телефон для сметы.</p><div class="btns"><button class="btn alt" data-go="price">Мой прайс</button><button class="btn alt" data-go="profile">Профиль</button></div></div>`:''}`},
slopes(){const s=S,what=whatOk(s),bal=s.type==='bal',sl=what!=='sill',si=what==='both'||what==='sill';return `
 <div class="card"><svg class="pic" id="pic" role="img" aria-label="Схема проёма с откосами"></svg></div>
 <div class="card"><h2>Проём</h2>
 ${seg('type',[['win','Окно'],['bal','Балконный блок']],s.type)}
 <span class="lbl">Что считаем</span>${seg('what',[['both','Откосы + подоконник'],['s3','Только откосы, 3 стороны']].concat(bal?[]:[['s4','Откосы 4 стороны']]).concat([['sill','Только подоконник']]),what)}
 ${bal?`<span class="lbl">Окно</span><div class="grid2">${fld('ww','Ширина окна',s.ww,'мм')}${fld('wh','Высота окна',s.wh,'мм')}</div>
 <span class="lbl">Дверь</span><div class="grid2">${fld('dw','Ширина двери',s.dw,'мм')}${fld('dh','Высота двери',s.dh,'мм')}</div>
 ${seg('door',[['l','Дверь слева'],['r','Дверь справа']],s.door)}`
 :`<div class="grid2">${fld('w','Ширина проёма',s.w,'мм')}${fld('h','Высота проёма',s.h,'мм')}</div>`}
 <div class="grid2">${sl?fld('d','Ширина откоса',s.d,'мм'):''}${fld('q','Таких проёмов',s.q,'шт')}</div>
 ${sl?`<p class="note">Откосы считаются в размер проёма.</p>
 <span class="lbl">Материал откоса</span>${pics('mat',[['sandwich','Сэндвич 10 мм'],['pvc','ПВХ панель'],['gkl','ГКЛ']],s.mat)}
 <span class="lbl">Наличник / окантовка</span>${pics('edge',[['fprof','F-профиль'],['nal','Наличник'],['none','Без наличника','start']],s.edge)}
 <span class="lbl">Запас на подрезку</span>
 <div class="grid2">${s.edge!=='none'?fld('zEdge',(s.edge==='nal'?'Наличник':'F-профиль')+', + на каждую сторону',s.zEdge,'мм'):''}${fld('zStart','Стартовый, + на торец вертикального откоса',s.zStart,'мм')}</div>`:''}
 ${si?`<span class="lbl">Подоконник</span>${pics('sm',[['sill_w','ПВХ белый'],['sill_oak','ПВХ дуб'],['sill_stone','Камень']],s.sm)}
 <div class="grid2">${fld('sd','Глубина подоконника',s.sd,'мм')}${fld('ov',bal?'Заход в стену (со стороны окна)':'Заход с каждой стороны',s.ov,'мм')}</div>
 <p class="note">${bal?'Подоконник под окном: ширина окна + заход со стороны стены. ':''}Заглушки: 1 комплект на проём.</p>`:''}
 <span class="lbl">Дополнительно</span>${sl?seg('dem',[['0','Без демонтажа'],['1','Демонтаж старых']],s.dem):''}${seg('trip',[['1','Выезд платный'],['0','Без выезда']],s.trip)}
 ${fld('client','Клиент или адрес (необязательно)',s.client,'','text')}
 <button class="btn alt w" id="newCalc">Очистить и начать заново</button>
 </div><div id="res"></div>`},
orders(){return soon('<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>','Заказы — в следующем этапе','Список заказов и календарь монтажей появятся вместе с сервером и входом по телефону. Пока сохраняйте расчёты на вкладке «Расчёт».')},
clients(){return soon('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>','Клиенты — в следующем этапе','Карточки клиентов с телефоном и адресом появятся вместе с заказами. Сейчас имя клиента можно вписать прямо в расчёт.')},
more(){return card('',`<div class="list menu">${[['price','Мой прайс','Закупка, наценка %, цена за п.м., работы'],['profile','Профиль',esc(PR.name||'Имя и телефон для сметы')],['install','Установить на телефон','Иконка на главном экране, работает без интернета']].map(([s,t,d])=>`<button class="item" data-go="${s}"><span class="t"><b>${t}</b><span class="muted">${d}</span></span><span class="chev">›</span></button>`).join('')}</div>`)
 +`<p class="note">Все цены и расчёты хранятся только в этом браузере на этом телефоне. Если очистить данные браузера, они пропадут.</p><p class="note">Версия ${VERSION}</p>`},
price(){return card('Как считать цену материала для клиента',`${seg('mode',[['pct','Наценка %'],['meter','Цена за п.м. откоса']],P.mode)}
 <div class="grid2">${fld('markup','Наценка на материалы',P.markup,'%')}${fld('meter','Материал откоса клиенту',P.meter,'₽/п.м.')}</div>
 <p class="note">«Цена за п.м.» заменяет закупку материала и профиля откоса одной ценой за погонный метр откоса. На подоконник и расходники всё равно идёт наценка %.</p>`)
 +GROUPS.map(([g,items])=>card(g,`<div class="grid2">${items.map(([k,l,u])=>fld(k,l,P[k],u)).join('')}</div>`)).join('')
 +`<p class="note">Цены сохраняются сразу, кнопка «Сохранить» не нужна.</p><button class="btn alt w" id="reset">Вернуть цены по умолчанию</button>`},
profile(){return card('Эти данные попадут в смету клиенту',`${fld('name','Имя или название',PR.name,'','text')}${fld('phone','Телефон',PR.phone,'','tel')}${fld('city','Город',PR.city,'','text')}${fld('sign','Подпись в смете',PR.sign,'','text')}`)},
install(){return card('iPhone (Safari)',`<ol class="steps"><li>Откройте эту страницу в Safari.</li><li>Нажмите «Поделиться» (квадрат со стрелкой вверх).</li><li>Выберите «На экран Домой» и нажмите «Добавить».</li></ol>`)
 +card('Android (Chrome)',`<ol class="steps"><li>Откройте эту страницу в Chrome.</li><li>Нажмите меню ⋮ справа вверху.</li><li>Выберите «Установить приложение» или «Добавить на главный экран».</li></ol>${installEvt?'<button class="btn w" id="doInstall">Установить сейчас</button>':''}`)
 +`<p class="note">После установки приложение открывается с иконки и считает даже без интернета.</p>`}
};

function table(rows,head){return `<table>${rows.map(r=>`<tr><td>${esc(r.n)}</td><td>${r.q} ${r.u}</td><td>${rub(r.c)}</td></tr>`).join('')}${head?`<tr class="sum"><td>${head}</td><td></td><td>${rub(sum(rows))}</td></tr>`:''}</table>`}
function upd(){
 const r=calcSlopes(S);last=r;store('sokol-calc',S);
 const pm=r.rows.filter(x=>x.m).map(x=>`${x.n.replace(/ [\d,]+ м$/,'')}: ${num(x.m,2)} м с запасом`).join('; ');
 const k=r.slopes?`<div class="kpis"><div><b>${num(r.len,2)}</b><span>п.м. откосов</span></div><div><b>${num(r.area,2)}</b><span>м² откосов</span></div><div><b>${r.whips}</b><span>${plural(r.whips,'хлыст','хлыста','хлыстов')} профиля</span></div></div>
 <p class="note">${pm}. Раскрой по хлыстам ${num((+P.whip||3000)/1000)} м.</p>`
 :`<div class="kpis"><div><b>${num(r.sillLen,2)}</b><span>п.м. подоконника</span></div><div><b>${r.Q}</b><span>шт</span></div><div><b>${r.Q}</b><span>компл. заглушек</span></div></div>`;
 const mk=Math.max(0,r.matClient-r.cost),t=r.total||1;
 $('#res').innerHTML=card('Материалы, закупка',k+table(r.rows,'Итого закупка'))
 +`<div class="card est"><h2>Смета клиенту</h2>${table(r.client,'Материалы')}${table(r.works,'Работы')}
 <div class="total"><span>Итого для клиента</span><b>${rub(r.total)}</b></div>
 <div class="bar"><i style="width:${r.cost/t*100}%;background:#6b7a99"></i><i style="width:${mk/t*100}%;background:#ffb08a"></i><i style="width:${r.ws/t*100}%;background:var(--acc)"></i></div>
 <div class="legend"><span style="--c:#6b7a99">Закупка ${rub(r.cost)}</span><span style="--c:#ffb08a">Наценка ${rub(mk)}</span><span style="--c:var(--acc)">Работы ${rub(r.ws)}</span></div>
 <div class="profit"><span>Моя прибыль<br><span class="muted">наценка + работы</span></span><b>${rub(r.profit)}</b></div>
 <div class="btns"><button class="btn alt" id="showEst">Смета клиенту</button><button class="btn" id="saveCalc">Сохранить</button></div></div>`;
 draw();
}
/* Схема: вид из комнаты. Откосы — полоса материала по сторонам проёма. */
function draw(){
 const svg=$('#pic');if(!svg)return;
 const s=S,what=whatOk(s),sl=what!=='sill',si=what==='both'||what==='sill',bal=s.type==='bal';
 const mc={sandwich:'#e6ebf1',pvc:'#eef1f5',gkl:'#bfdcc6'}[s.mat],sc={sill_w:'#fbfbfb',sill_oak:'#c8913f',sill_stone:'#e4e0da'}[s.sm];
 let ww,wh,dw=0,dh=0;
 if(bal){ww=Math.max(300,+s.ww||0);wh=Math.max(300,+s.wh||0);dw=Math.max(300,+s.dw||0);dh=Math.max(wh,+s.dh||0)}else{ww=Math.max(300,+s.w||0);wh=Math.max(300,+s.h||0)}
 const W=ww+dw,H=Math.max(wh,dh),dl=bal&&s.door==='l';
 const X=x=>dl?W-x:x;                                 // зеркалим, если дверь слева
 const wx0=dl?dw:0,dx0=dl?0:ww;                        // левый край окна и двери
 const dd=sl?Math.max(60,(+s.d||0)*.5):0,ov=+s.ov||0,sh=si?Math.max(70,(+s.sd||0)*.28):0,fs=Math.max(W,H)/16,sw=W/300;
 const pad=W*.05+ov,X0=-dd-pad,Y0=-dd-fs*1.6,VW=W+2*dd+2*pad,VH=H+dd+fs*1.6+(si?sh+fs*1.5:0)+fs*.6;
 let slp='';
 if(sl){const bot=what==='s4'&&!bal;
  const path=bal?`M${X(0)},${wh} L${X(0)},0 L${X(W)},0 L${X(W)},${dh} M${X(ww)},${wh} L${X(ww)},${dh}`:`M0,${wh} L0,0 L${ww},0 L${ww},${wh}${bot?' Z':''}`;
  slp=`<path d="${path}" fill="none" stroke="#9aa6b6" stroke-width="${2*dd+2*sw}" stroke-linejoin="miter"/><path d="${path}" fill="none" stroke="${mc}" stroke-width="${2*dd}" stroke-linejoin="miter"/>`;
  if(s.edge!=='none')slp=`<path d="${path}" fill="none" stroke="var(--line)" stroke-width="${2*dd+W*.06}" stroke-linejoin="miter"/>`+slp}
 const frame=(x,w,h,two)=>`<rect x="${x}" y="0" width="${w}" height="${h}" fill="#fff" stroke="#c3cbd6" stroke-width="${W/150}"/>`+(two?`<rect x="${x+w*.06}" y="${w*.06}" width="${w/2-w*.09}" height="${h-w*.12}" fill="#9cc4f0"/><rect x="${x+w/2+w*.03}" y="${w*.06}" width="${w/2-w*.09}" height="${h-w*.12}" fill="#9cc4f0"/>`:`<rect x="${x+w*.1}" y="${w*.1}" width="${w*.8}" height="${h-w*.2}" fill="#9cc4f0"/>`);
 const sillX=bal?(dl?wx0:wx0-ov):-ov,sillW=bal?ww+ov:ww+2*ov;
 svg.setAttribute('viewBox',`${X0} ${Y0} ${VW} ${VH}`);
 svg.innerHTML=`${slp}${frame(wx0,ww,wh,ww>=900)}${bal?frame(dx0,dw,dh,false):''}
 ${si?`<rect x="${sillX}" y="${wh}" width="${sillW}" height="${sh}" fill="${sc}" stroke="#9aa6b6" stroke-width="${sw}"/>
 <text x="${wx0+ww/2}" y="${wh+sh+fs*1.1}" font-size="${fs*.75}" text-anchor="middle" fill="var(--mute)">подоконник ${bal?(+s.ww||0)+ov:(+s.w||0)+2*ov}×${+s.sd||0}</text>`:''}
 <text x="${W/2}" y="${-dd-fs*.4}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="var(--ink)">${bal?(+s.ww||0)+(+s.dw||0):+s.w||0} мм</text>
 <text x="${wx0+ww/2}" y="${wh/2}" font-size="${fs*.9}" font-weight="700" text-anchor="middle" fill="#123">${bal?+s.wh||0:+s.h||0}</text>
 ${bal?`<text x="${dx0+dw/2}" y="${dh/2}" font-size="${fs*.9}" font-weight="700" text-anchor="middle" fill="#123">${+s.dh||0}</text>`:''}`;
}

/* ---------- смета текстом ---------- */
function estText(r){
 const me=[PR.name,PR.phone,PR.city].filter(Boolean).join(' · ');
 return [`Здравствуйте${S.client?', '+S.client:''}!`,`Смета: ${r.title}`,'',
  'Материалы:',...r.client.map(x=>`• ${x.n}: ${x.q} ${x.u} — ${rub(x.c)}`),'',
  'Работы:',...r.works.map(x=>`• ${x.n}${x.u?`: ${x.q} ${x.u}`:''} — ${rub(x.c)}`),'',
  `Итого: ${rub(r.total)}`,'',PR.sign,me].filter((x,i,a)=>x!==undefined&&!(x===''&&a[i-1]==='')).join('\n').trim()}
function sheetText(txt,h){open(`<h3>${h}</h3><textarea id="msg" aria-label="Текст сообщения">${esc(txt)}</textarea>
 <div class="btns3"><button class="btn" id="copyMsg">Копировать</button><a class="btn wa" id="waL" href="#" target="_blank" rel="noopener">WhatsApp</a><a class="btn tg" id="tgL" href="#" target="_blank" rel="noopener">Telegram</a></div>
 ${navigator.share?'<button class="btn alt w" id="shareMsg" style="margin-top:8px">Другое приложение…</button>':''}
 <p class="note">Текст можно поправить перед отправкой. В Telegram и WhatsApp откроется выбор чата с готовым сообщением.</p>`);msgLinks()}
function msgLinks(){const m=$('#msg');if(!m)return;const t=encodeURIComponent(m.value);$('#waL').href='https://wa.me/?text='+t;$('#tgL').href='https://t.me/share/url?url=%20&text='+t}
function sheetEst(){const r=last;open(`<h3>${esc(r.title)}</h3>${PR.name||PR.phone?`<div class="card"><b>${esc(PR.name)}</b><div class="muted">${esc([PR.phone,PR.city].filter(Boolean).join(' · '))}</div>${PR.sign?`<p class="muted" style="margin:6px 0 0">${esc(PR.sign)}</p>`:''}</div>`:`<p class="note">Добавьте имя и телефон в разделе «Ещё → Профиль», они появятся в смете.</p>`}
 <div class="card">${table(r.client,'Материалы')}${table(r.works,'Работы')}<div class="total"><span>Итого</span><b>${rub(r.total)}</b></div></div>
 <p class="note">Клиент видит только эту смету. Закупка и ваша прибыль в неё не попадают.</p><button class="btn w" id="estTxt">Отправить текстом</button>`)}
const copy=t=>(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).catch(()=>{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();if(!ok)throw 0});

/* ---------- шторки ---------- */
const ov=$('#ov'),sh=$('#sh');
const open=h=>{sh.innerHTML='<div class="grab"></div>'+h;ov.hidden=false};
const close=()=>{ov.hidden=true};
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2400)}
function sheetNew(){open(`<h3>Новый расчёт</h3><div class="tiles"><button class="tile" data-new="1">${ART.sill_w}<b>Откосы и подоконник</b></button><button class="tile off" data-toast="Калькулятор москитных сеток появится в следующем обновлении">${ART.net}<span class="badge">скоро</span><b>Москитная сетка</b></button></div>`)}

$('#nav').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)setTab(b.dataset.tab)});
$('#back').addEventListener('click',()=>{stack.pop();render()});
document.addEventListener('click',e=>{
 const t=e.target;
 if(t===ov){close();return}
 const tt=t.closest('[data-toast]');if(tt){toast(tt.dataset.toast);return}
 const nw=t.closest('[data-new]');if(nw){close();Object.assign(S,newS(),{type:S.type,what:S.what,mat:S.mat,edge:S.edge,sm:S.sm});tab='home';stack=['slopes'];render();return}
 const g=t.closest('[data-go]');if(g){close();go(g.dataset.go);return}
 const sb=t.closest('.seg[data-k] button,.pics[data-k] button');
 if(sb){const k=sb.parentElement.dataset.k,v=sb.dataset.v;sb.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===sb));
  const c=view.dataset.calc;if(c==='s'){S[k]=v;if(['type','what','edge'].includes(k)){const y=view.scrollTop;render();view.scrollTop=y}else upd()}else if(c==='p'){P[k]=v;store('sokol-price',P)}return}
 const hi=t.closest('[data-hist]');if(hi){const h=HIST[+hi.dataset.hist];Object.assign(S,newS(),h.s);tab='home';stack=['slopes'];render();toast('Расчёт открыт, цены — из текущего прайса');return}
 const hd=t.closest('[data-hdel]');if(hd){HIST.splice(+hd.dataset.hdel,1);saveHist();render();toast('Расчёт удалён');return}
 if(t.id==='showEst'){sheetEst();return}
 if(t.id==='estTxt'){sheetText(estText(last),'Смета текстом');return}
 if(t.id==='saveCalc'){HIST.unshift({ts:Date.now(),s:{...S},title:last.title,client:S.client,total:Math.round(last.total),profit:Math.round(last.profit)});HIST.length=Math.min(HIST.length,100);saveHist();toast('Расчёт сохранён в «Мои расчёты»');return}
 if(t.id==='newCalc'){Object.assign(S,newS());render();toast('Поля сброшены');return}
 if(t.id==='reset'){if(!confirm('Вернуть все цены по умолчанию? Ваши цены будут заменены.'))return;Object.assign(P,DEF);store('sokol-price',P);render();toast('Цены сброшены');return}
 if(t.id==='copyMsg'){copy($('#msg').value).then(()=>toast('Скопировано, вставьте в любой мессенджер')).catch(()=>toast('Не удалось скопировать, выделите текст вручную'));return}
 if(t.id==='shareMsg'){navigator.share({text:$('#msg').value}).catch(()=>{});return}
 if(t.id==='doInstall'&&installEvt){installEvt.prompt();installEvt=null;return}
});
sh.addEventListener('input',e=>{if(e.target.id==='msg')msgLinks()});
view.addEventListener('input',e=>{const t=e.target;
 const k=t.dataset.k;if(!k)return;const c=view.dataset.calc,v=t.type==='number'?(t.value===''?0:+String(t.value).replace(',','.')):t.value;
 if(c==='s'){S[k]=v;upd()}else if(c==='p'){P[k]=v;store('sokol-price',P)}else if(c==='pr'){PR[k]=v;store('sokol-profile',PR)}
});
view.addEventListener('focusin',e=>{if(e.target.type==='number')setTimeout(()=>e.target.select(),0)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!ov.hidden)close()});

/* ---------- установка как приложение ---------- */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

render();
}

'use strict';
/* «Сокол» — калькулятор откосов и подоконника для монтажников окон ПВХ.
   MVP, шаг 1: все данные хранятся только в этом телефоне (localStorage). */
{
const VERSION='1.0.0';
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
 sandwich:2900,sandwich_w:1500,sandwich_l:3000,
 pvc:2400,pvc_w:1500,pvc_l:3000,
 gkl:520,gkl_w:1200,gkl_l:2500,
 start:120,fprof:180,nal:210,whip:3000,
 sill_w:1900,sill_oak:2600,sill_stone:5200,caps:150,
 foam:650,sealant:350,screw:2,
 w_slope:650,w_sill:700,w_demount:500,w_trip:800,
 mode:'pct',markup:30,meter:900};
const P=Object.assign({},DEF,load('sokol-price')||{});
const PR=Object.assign({name:'',phone:'',city:'',sign:'Монтаж откосов и подоконников под ключ'},load('sokol-profile')||{});
const MATN={sandwich:'Сэндвич-панель 10 мм',pvc:'ПВХ лист 8 мм',gkl:'ГКЛ влагостойкий'};
const mat=k=>({n:MATN[k],w:+P[k+'_w']||1500,l:+P[k+'_l']||3000});
const SILL={sill_w:'ПВХ белый матовый',sill_oak:'ПВХ «Золотой дуб»',sill_stone:'Искусственный камень'};
const GROUPS=[
 ['Профиль и наличник',[['start','Стартовый профиль','₽/хлыст'],['fprof','F-профиль','₽/хлыст'],['nal','Наличник ПВХ 60 мм','₽/хлыст'],['whip','Длина хлыста','мм']]],
 ['Подоконники',[['sill_w','ПВХ белый матовый','₽/м²'],['sill_oak','ПВХ «Золотой дуб»','₽/м²'],['sill_stone','Искусственный камень','₽/м²'],['caps','Заглушки, пара','₽/компл.']]],
 ['Расходники',[['foam','Пена монтажная','₽/балл.'],['sealant','Герметик белый','₽/туба'],['screw','Саморез','₽/шт']]],
 ['Мои работы',[['w_slope','Монтаж откосов','₽/п.м.'],['w_sill','Установка подоконника','₽/п.м.'],['w_demount','Демонтаж старых откосов','₽/окно'],['w_trip','Выезд','₽']]]];

const ph=k=>`<span class="ph">${ART[k]||''}</span>`;

/* ---------- расчёт ---------- */
/* Раскрой отрезков по хлыстам/листам длиной L: сначала самые длинные, каждый кладём в первый подходящий остаток. */
const pack=(pcs,L)=>{const b=[];pcs.filter(p=>p>0).flatMap(p=>{const a=[];while(p>L){a.push(L);p-=L}if(p>0)a.push(p);return a}).sort((x,y)=>y-x).forEach(p=>{const i=b.findIndex(r=>r>=p);i<0?b.push(L-p):b[i]-=p});return b.length};

const SDEF={w:1400,h:1400,d:400,q:1,mat:'sandwich',edge:'fprof',sill:'1',sm:'sill_w',sd:450,ov:50,dem:'0',trip:'1',client:''};
const S=Object.assign({},SDEF,load('sokol-calc')||{});

function calcSlopes(s){
 const W=+s.w||0,H=+s.h||0,D=+s.d||0,Q=Math.max(1,Math.round(+s.q||1)),m=mat(s.mat),sill=s.sill==='1',WH=+P.whip||3000;
 const one=[H,H,W].concat(sill?[]:[W]);              // левый, правый, верхний (+ нижний, если без подоконника)
 const pcs=Array(Q).fill(one).flat();
 const len=pcs.reduce((a,b)=>a+b,0)/1000, area=len*D/1000;
 const per=Math.max(1,Math.floor(m.w/(D+10)));        // полос с ширины листа, 10 мм на рез
 const strips=pack(pcs,m.l), sheets=D>0?Math.ceil(strips/per):0;
 const rows=[];
 rows.push({k:s.mat,n:`${m.n} (${m.w}×${m.l})`,q:sheets,u:plural(sheets,'лист','листа','листов'),c:sheets*P[s.mat],g:'s'});
 const st=pack(pcs,WH); rows.push({k:'start',n:`Стартовый профиль ${num(WH/1000)} м`,q:st,u:plural(st,'хлыст','хлыста','хлыстов'),c:st*P.start,g:'s'});
 if(s.edge==='fprof'){const e=pack(pcs.map(p=>p+50),WH);rows.push({k:'fprof',n:`F-профиль ${num(WH/1000)} м`,q:e,u:plural(e,'хлыст','хлыста','хлыстов'),c:e*P.fprof,g:'s'})}
 if(s.edge==='nal'){const o=[H+60,H+60,W+120].concat(sill?[]:[W+120]);const e=pack(Array(Q).fill(o).flat(),WH);rows.push({k:'nal',n:`Наличник ПВХ 60 мм, ${num(WH/1000)} м`,q:e,u:plural(e,'хлыст','хлыста','хлыстов'),c:e*P.nal,g:'s'})}
 let sillLen=0,L=0;
 if(sill){L=W+2*(+s.ov||0);sillLen=L*Q/1000;const m2=L*(+s.sd||0)*Q/1e6;
  rows.push({k:s.sm,n:`Подоконник ${SILL[s.sm]}, ${L}×${+s.sd||0} мм`,q:Q,u:'шт · '+num(m2,2)+' м²',c:m2*P[s.sm],g:'o'});
  rows.push({k:'caps',n:'Заглушки к подоконнику',q:Q,u:'компл.',c:Q*P.caps,g:'o'})}
 const foam=Math.ceil(Q*.5),seal=Math.ceil(Q*.5),scr=Math.ceil(len/.3);
 rows.push({n:'Пена монтажная',q:foam,u:'балл.',c:foam*P.foam,g:'o'},{n:'Герметик белый',q:seal,u:'туба',c:seal*P.sealant,g:'o'},{n:'Саморезы',q:scr,u:'шт',c:scr*P.screw,g:'o'});
 const cost=sum(rows),sCost=sum(rows.filter(r=>r.g==='s')),oCost=cost-sCost,k=1+(+P.markup||0)/100;
 const matClient=P.mode==='meter'?P.meter*len+oCost*k:cost*k;
 const works=[{n:'Монтаж откосов',q:num(len,2),u:'п.м.',c:len*P.w_slope}];
 if(sill)works.push({n:'Установка подоконника',q:num(sillLen,2),u:'п.м.',c:sillLen*P.w_sill});
 if(s.dem==='1')works.push({n:'Демонтаж старых откосов',q:Q,u:'окно',c:Q*P.w_demount});
 if(s.trip==='1')works.push({n:'Выезд',q:1,u:'',c:+P.w_trip||0});
 const client=P.mode==='meter'
  ?[{n:`Откосы: ${m.n}${s.edge==='fprof'?', F-профиль':s.edge==='nal'?', наличник':''}`,q:num(len,2),u:'п.м.',c:P.meter*len}].concat(rows.filter(r=>r.g==='o').map(r=>({...r,c:r.c*k})))
  :rows.map(r=>({...r,c:r.c*k}));
 const ws=sum(works),total=matClient+ws;
 return {rows,works,client,cost,matClient,ws,total,profit:total-cost,len,area,sheets,per,strips,Q,
  title:`Откосы ${W}×${H}, ${D} мм${Q>1?' × '+Q+' окна':''}${sill?', с подоконником':''}`};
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
 ${P.markup==DEF.markup&&P.sandwich==DEF.sandwich&&!PR.name?`<div class="card"><h2>Первый запуск</h2><p class="muted" style="margin:0 0 10px">Цены в прайсе примерные. Поставьте свои закупочные цены и стоимость работ, а в профиле — имя и телефон для сметы.</p><div class="btns"><button class="btn alt" data-go="price">Мой прайс</button><button class="btn alt" data-go="profile">Профиль</button></div></div>`:''}`},
slopes(){const s=S;return `
 <div class="card"><svg class="pic" id="pic" role="img" aria-label="Схема окна с откосами"></svg></div>
 <div class="card"><h2>Окно</h2>
 <div class="grid2">${fld('w','Ширина',s.w,'мм')}${fld('h','Высота',s.h,'мм')}${fld('d','Ширина откоса',s.d,'мм')}${fld('q','Таких окон',s.q,'шт')}</div>
 <span class="lbl">Материал откоса</span>${pics('mat',[['sandwich','Сэндвич 10 мм'],['pvc','ПВХ лист'],['gkl','ГКЛ']],s.mat)}
 <span class="lbl">Наличник / окантовка</span>${pics('edge',[['fprof','F-профиль'],['nal','Наличник 60 мм'],['none','Без наличника','start']],s.edge)}
 <span class="lbl">Подоконник</span>${seg('sill',[['1','Ставим подоконник'],['0','Нет, нижний откос']],s.sill)}
 <div id="sillbox" ${s.sill==='1'?'':'hidden'}>${pics('sm',[['sill_w','ПВХ белый'],['sill_oak','ПВХ дуб'],['sill_stone','Камень']],s.sm)}
 <div class="grid2">${fld('sd','Глубина подоконника',s.sd,'мм')}${fld('ov','Заход с каждой стороны',s.ov,'мм')}</div>
 <p class="note">Заглушки считаются автоматически: 1 комплект на окно.</p></div>
 <span class="lbl">Дополнительно</span>${seg('dem',[['0','Без демонтажа'],['1','Демонтаж старых']],s.dem)}${seg('trip',[['1','Выезд платный'],['0','Без выезда']],s.trip)}
 ${fld('client','Клиент или адрес (необязательно)',s.client,'','text')}
 <button class="btn alt w" id="newCalc">Очистить и начать заново</button>
 </div><div id="res"></div>`},
orders(){return soon('<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>','Заказы — в следующем этапе','Список заказов и календарь монтажей появятся вместе с сервером и входом по телефону. Пока сохраняйте расчёты на вкладке «Расчёт».')},
clients(){return soon('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>','Клиенты — в следующем этапе','Карточки клиентов с телефоном и адресом появятся вместе с заказами. Сейчас имя клиента можно вписать прямо в расчёт.')},
more(){return card('',`<div class="list menu">${[['price','Мой прайс','Закупка, наценка %, цена за п.м., работы'],['profile','Профиль',esc(PR.name||'Имя и телефон для сметы')],['install','Установить на телефон','Иконка на главном экране, работает без интернета']].map(([s,t,d])=>`<button class="item" data-go="${s}"><span class="t"><b>${t}</b><span class="muted">${d}</span></span><span class="chev">›</span></button>`).join('')}</div>`)
 +`<p class="note">Все цены и расчёты хранятся только в этом браузере на этом телефоне. Если очистить данные браузера, они пропадут.</p><p class="note">Версия ${VERSION}</p>`},
price(){return card('Как считать цену материала для клиента',`${seg('mode',[['pct','Наценка %'],['meter','Цена за п.м. откоса']],P.mode)}
 <div class="grid2">${fld('markup','Наценка на материалы',P.markup,'%')}${fld('meter','Материал откоса клиенту',P.meter,'₽/п.м.')}</div>
 <p class="note">«Цена за п.м.» заменяет закупку листов и профиля одной ценой за погонный метр откоса. На подоконник и расходники всё равно идёт наценка %.</p>`)
 +card('Материал откосов',Object.keys(MATN).map(k=>`<span class="lbl">${MATN[k]}</span><div class="grid3">${fld(k,'Цена',P[k],'₽/лист')}${fld(k+'_w','Ширина',P[k+'_w'],'мм')}${fld(k+'_l','Длина',P[k+'_l'],'мм')}</div>`).join(''))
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
 const box=$('#sillbox');if(box)box.hidden=S.sill!=='1';
 const k=`<div class="kpis"><div><b>${num(r.len,2)}</b><span>п.м. откосов</span></div><div><b>${num(r.area,2)}</b><span>м² материала</span></div><div><b>${r.sheets}</b><span>${plural(r.sheets,'лист','листа','листов')}</span></div></div>
 <p class="note">Полосы по ${(+S.d||0)+10} мм: ${r.per} шт. с листа, нужно ${r.strips}. Профиль раскроен по хлыстам ${num((+P.whip||3000)/1000)} м.</p>`;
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
function draw(){
 const svg=$('#pic');if(!svg)return;
 const W=Math.max(300,+S.w||0),H=Math.max(300,+S.h||0),dd=Math.max(60,(+S.d||0)*.55),sill=S.sill==='1',ov=+S.ov||0,sh=sill?Math.max(80,(+S.sd||0)*.3):0;
 const pad=W*.06,fs=Math.max(W,H)/16,X0=-dd-ov-pad,Y0=-dd-pad-fs,VW=W+2*dd+2*ov+2*pad,VH=H+dd+(sill?sh+fs*1.6:dd)+2*pad+fs;
 const edge=S.edge==='none'?'':`<rect x="${-dd-W*.03}" y="${-dd-W*.03}" width="${W+2*dd+W*.06}" height="${H+dd+(sill?0:dd)+W*.06}" fill="none" stroke="var(--line)" stroke-width="${W*.03}"/>`;
 const mc={sandwich:'#ffffff',pvc:'#f7f8fa',gkl:'#bfdcc6'}[S.mat];
 const sc={sill_w:'#fbfbfb',sill_oak:'#c8913f',sill_stone:'#e4e0da'}[S.sm];
 svg.setAttribute('viewBox',`${X0} ${Y0} ${VW} ${VH}`);
 svg.innerHTML=`${edge}
 <polygon points="${-dd},${-dd} 0,0 0,${H} ${-dd},${H+(sill?0:dd)}" fill="${mc}" stroke="#9aa6b6" stroke-width="${W/300}"/>
 <polygon points="${W+dd},${-dd} ${W},0 ${W},${H} ${W+dd},${H+(sill?0:dd)}" fill="${mc}" stroke="#9aa6b6" stroke-width="${W/300}" style="filter:brightness(.92)"/>
 <polygon points="${-dd},${-dd} ${W+dd},${-dd} ${W},0 0,0" fill="${mc}" stroke="#9aa6b6" stroke-width="${W/300}" style="filter:brightness(.86)"/>
 ${sill?'':`<polygon points="0,${H} ${W},${H} ${W+dd},${H+dd} ${-dd},${H+dd}" fill="${mc}" stroke="#9aa6b6" stroke-width="${W/300}"/>`}
 <rect x="0" y="0" width="${W}" height="${H}" fill="#fff" stroke="#c3cbd6" stroke-width="${W/150}"/>
 <rect x="${W*.06}" y="${W*.06}" width="${W/2-W*.09}" height="${H-W*.12}" fill="#9cc4f0"/><rect x="${W/2+W*.03}" y="${W*.06}" width="${W/2-W*.09}" height="${H-W*.12}" fill="#9cc4f0"/>
 ${sill?`<path d="M${-dd-ov},${H} h${W+2*dd+2*ov} v${sh} h${-(W+2*dd+2*ov)}z" fill="${sc}" stroke="#9aa6b6" stroke-width="${W/300}"/>
 <text x="${W/2}" y="${H+sh+fs*1.2}" font-size="${fs*.8}" text-anchor="middle" fill="var(--mute)">подоконник ${(+S.w||0)+2*ov}×${+S.sd||0}</text>`:''}
 <text x="${W/2}" y="${-dd-fs*.35}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="var(--ink)">${+S.w||0} мм</text>
 <text x="${W/2}" y="${H/2}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="#123">${+S.h||0} мм</text>
 <text x="${-dd/2}" y="${H/2}" font-size="${fs*.7}" text-anchor="middle" fill="#456" transform="rotate(-90 ${-dd/2} ${H/2})">откос ${+S.d||0}</text>`;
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
 const nw=t.closest('[data-new]');if(nw){close();Object.assign(S,SDEF,{mat:S.mat,edge:S.edge,sm:S.sm});tab='home';stack=['slopes'];render();return}
 const g=t.closest('[data-go]');if(g){close();go(g.dataset.go);return}
 const sb=t.closest('.seg[data-k] button,.pics[data-k] button');
 if(sb){const k=sb.parentElement.dataset.k,v=sb.dataset.v;sb.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===sb));
  const c=view.dataset.calc;if(c==='s'){S[k]=v;upd()}else if(c==='p'){P[k]=v;store('sokol-price',P)}return}
 const hi=t.closest('[data-hist]');if(hi){const h=HIST[+hi.dataset.hist];Object.assign(S,SDEF,h.s);tab='home';stack=['slopes'];render();toast('Расчёт открыт, цены — из текущего прайса');return}
 const hd=t.closest('[data-hdel]');if(hd){HIST.splice(+hd.dataset.hdel,1);saveHist();render();toast('Расчёт удалён');return}
 if(t.id==='showEst'){sheetEst();return}
 if(t.id==='estTxt'){sheetText(estText(last),'Смета текстом');return}
 if(t.id==='saveCalc'){HIST.unshift({ts:Date.now(),s:{...S},title:last.title,client:S.client,total:Math.round(last.total),profit:Math.round(last.profit)});HIST.length=Math.min(HIST.length,100);saveHist();toast('Расчёт сохранён в «Мои расчёты»');return}
 if(t.id==='newCalc'){Object.assign(S,SDEF);render();toast('Поля сброшены');return}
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

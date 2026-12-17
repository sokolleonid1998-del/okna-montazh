'use strict';
/* «Сокол» — калькулятор откосов и подоконника для монтажников окон ПВХ.
   MVP, шаг 1: все данные хранятся только в этом телефоне (localStorage). */
{
const VERSION='1.2.0';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rub=n=>Math.round(n||0).toLocaleString('ru-RU')+' ₽';
const num=(n,d=1)=>(+(+n||0).toFixed(d)).toLocaleString('ru-RU');
const sum=a=>a.reduce((s,r)=>s+r.c,0);
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('Не удалось сохранить: память браузера переполнена')}};
const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const plural=(n,a,b,c)=>{const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<10||h>=20)?b:c};
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- прайс ---------- */
/* Подоконники: цены закупки и рекомендованной розницы за м² из прайсов Crystallit (02.11.26) и Danke (01.02.2026).
   Цена за п.м. = цена м² × ширина (глубина) подоконника. cap — заглушки, ₽ за комплект. max — максимальная ширина, мм. */
const SILLS_DEF=[
 {id:'cr1',b:'Crystallit',n:'Группа 1',col:'Белый сатин, белый глянцевый, мрамор глянцевый, белый матовый, антрацит, белый дуб матовый, венге матовый, мрамор матовый',buy:8300,ret:11450,cap:370,max:700},
 {id:'cr2',b:'Crystallit',n:'Группа 2',col:'Белый дуб гл., дуб натуральный, бристол, орех, золотой дуб, венге гл., палермо, махагон мат.',buy:8800,ret:11450,cap:370,max:600},
 {id:'cr3',b:'Crystallit',n:'Группа 3',col:'Чёрный бархат, глория гл., бетон мат., графит клин тач, альпийский шифер',buy:12320,ret:16500,cap:370,max:600},
 {id:'dk1',b:'Danke',n:'LB+STD',col:'Акрил, декоры 101, 102, 113, 114',buy:7500,ret:11300,cap:180,max:700},
 {id:'dk2',b:'Danke',n:'Danke',col:'Акрил, декоры 103–112',buy:8400,ret:12600,cap:180,max:700},
 {id:'dk3',b:'Danke',n:'Danke New',col:'Акрил, декоры 115–118',buy:10000,ret:15000,cap:180,max:700},
 {id:'dk4',b:'Danke',n:'Komfort',col:'ПВХ, декоры 201–207',buy:4600,ret:6900,cap:180,max:700},
 {id:'dk5',b:'Danke',n:'Komfort+',col:'ПВХ, декоры 208, 209',buy:5200,ret:7800,cap:180,max:500}];
/* Материал откоса: цена за п.м. зависит от ширины откоса. [до ширины, мм; ₽/п.м.] */
const MT_DEF={sandwich:[[250,280],[350,350],[500,480],[700,650]],pvc:[[250,240],[350,300],[500,420],[700,560]],gkl:[[250,90],[350,120],[500,170],[700,230]]};
const CONS_DEF=[{id:'foam',n:'Пена монтажная',u:'балл.',p:650,a:'foam'},{id:'seal',n:'Герметик белый',u:'туба',p:350,a:'seal'},{id:'screw',n:'Саморез',u:'шт',p:2,a:'screw'}];
const DEF={
 start:120,fprof:180,sys_base:220,sys_cap:260,whip:3000,  // профиль, ₽ за хлыст; длина хлыста, мм
 z_edge:50,                                               // запас на подрезку F-профиля / откосной системы, мм на каждую сторону
 w_slope:650,w_sill:700,w_thr:600,w_demount:500,w_trip:800,
 mode:'pct',markup:30,meter:900,sillPrice:'markup',
 mt:MT_DEF,sills:SILLS_DEF,cons:CONS_DEF};
const P=Object.assign(clone(DEF),load('sokol-price')||{});
['mt','sills','cons'].forEach(k=>{if(!Array.isArray(P[k])&&typeof P[k]!=='object'||!P[k])P[k]=clone(DEF[k])});
if(P.foam&&!load('sokol-price').cons){P.cons[0].p=+P.foam;P.cons[1].p=+P.sealant||350;P.cons[2].p=+P.screw||2}   // перенос цен из v1.1
const PR=Object.assign({name:'',phone:'',city:'',sign:'Монтаж откосов и подоконников под ключ'},load('sokol-profile')||{});
const MATN={sandwich:'Сэндвич-панель 10 мм',pvc:'ПВХ панель 8 мм',gkl:'ГКЛ влагостойкий'};
const GROUPS=[
 ['Профиль',[['start','Стартовый профиль','₽/хлыст'],['fprof','F-профиль','₽/хлыст'],['whip','Длина хлыста','мм'],['z_edge','Запас на подрезку, на каждую сторону','мм']]],
 ['Откосная система (2 части)',[['sys_base','Основание','₽/хлыст'],['sys_cap','Крышка откоса','₽/хлыст']]],
 ['Мои работы',[['w_slope','Монтаж откосов','₽/п.м.'],['w_sill','Установка подоконника','₽/п.м.'],['w_thr','Установка порога','₽/п.м.'],['w_demount','Демонтаж старых откосов','₽/проём'],['w_trip','Выезд','₽']]]];
const sillById=id=>P.sills.find(x=>x.id===id)||P.sills[0]||{id:'',b:'',n:'Подоконник',col:'',buy:0,ret:0,cap:0,max:700};
const sillName=x=>[x.b,x.n].filter(Boolean).join(' ');
const unit=(u,q)=>u==='хлыст'?plural(Math.round(q),'хлыст','хлыста','хлыстов'):u;
const tierPrice=(mat,D)=>{const t=(P.mt[mat]||[]).map(r=>[+r[0]||0,+r[1]||0]).filter(r=>r[0]>0).sort((a,b)=>a[0]-b[0]);if(!t.length)return{p:0,w:0,over:false};const f=t.find(r=>r[0]>=D);return f?{p:f[1],w:f[0],over:false}:{p:t[t.length-1][1],w:t[t.length-1][0],over:true}};

const ph=k=>`<span class="ph">${ART[k]||''}</span>`;

/* ---------- расчёт ---------- */
/* Раскрой отрезков по хлыстам длиной L: сначала самые длинные, каждый кладём в первый подходящий остаток. */
const pack=(pcs,L)=>{const b=[];pcs.filter(p=>p>0).flatMap(p=>{const a=[];while(p>L){a.push(L);p-=L}if(p>0)a.push(p);return a}).sort((x,y)=>y-x).forEach(p=>{const i=b.findIndex(r=>r>=p);i<0?b.push(L-p):b[i]-=p});return b.length};

/* type: win — окно, bal — балконный блок (окно + дверь, верх на одном уровне)
   what: both — откосы + подоконник, s3 — только откосы 3 стороны, s4 — откосы 4 стороны (окно), sill — только подоконник, none — без откосов и подоконника (балкон, только порог) */
const newS=()=>({type:'win',w:1400,h:1400,ww:1200,wh:1400,dw:700,dh:2100,door:'r',d:400,q:1,what:'both',
 mat:'sandwich',edge:'fprof',sill:(P.sills[0]||{}).id,sc:'',sd:450,ov:50,thr:'0',thrId:(P.sills[0]||{}).id,td:200,
 zEdge:+P.z_edge,dem:'0',trip:'1',client:'',qty:{}});
const S=Object.assign(newS(),load('sokol-calc')||{});
if(S.edge==='nal')S.edge='sys';if(!S.qty||typeof S.qty!=='object')S.qty={};
if(!P.sills.some(x=>x.id===S.sill))S.sill=(P.sills[0]||{}).id;if(!P.sills.some(x=>x.id===S.thrId))S.thrId=(P.sills[0]||{}).id;

const WHAT={win:[['both','Откосы + подоконник'],['s3','Откосы 3 стороны'],['s4','Откосы 4 стороны'],['sill','Только подоконник']],
 bal:[['both','Откосы + подоконник'],['s3','Только откосы'],['sill','Только подоконник'],['none','Без откосов и подоконника']]};
const whatOk=s=>WHAT[s.type].some(o=>o[0]===s.what)?s.what:'both';

/* Стороны откосов одного проёма, мм. vert — вертикальные: на каждый нужны куски стартового профиля по глубине сверху и снизу. */
function sides(s){
 if(s.type==='bal'){const ww=+s.ww||0,wh=+s.wh||0,dw=+s.dw||0,dh=+s.dh||0;
  return {top:[ww+dw],vert:[wh,dh,Math.max(0,dh-wh)],bottom:[],sillW:ww,sillOv:1,thrW:dw,label:`Балконный блок: окно ${ww}×${wh}, дверь ${dw}×${dh}`}}
 const w=+s.w||0,h=+s.h||0;
 return {top:[w],vert:[h,h],bottom:s.what==='s4'?[w]:[],sillW:w,sillOv:2,thrW:0,label:`Окно ${w}×${h}`};
}

function calcSlopes(s){
 const Q=Math.max(1,Math.round(+s.q||1)),D=+s.d||0,WH=+P.whip||3000,what=whatOk(s),sd=sides(s),bal=s.type==='bal';
 const slopes=what==='both'||what==='s3'||what==='s4',sill=what==='both'||what==='sill',thr=bal&&s.thr==='1';
 const ze=Math.max(0,+s.zEdge||0),k=1+(+P.markup||0)/100,qo=s.qty||{};
 const rep=a=>Array(Q).fill(a).flat(),tot=a=>a.reduce((x,y)=>x+y,0)/1000;
 const one=slopes?[...sd.top,...sd.vert,...sd.bottom].filter(p=>p>0):[];
 const vert=slopes?sd.vert.filter(p=>p>0):[];
 const len=tot(rep(one)),area=len*D/1000;
 const rows=[];
 /* q — количество (ручное, если монтажник вписал своё), auto — расчётное; c — закупка; cl — цена клиенту */
 const add=(key,n,auto,u,price,g,extra={})=>{const man=qo[key]!==undefined&&qo[key]!==''&&qo[key]!==null;const q=man?Math.max(0,+qo[key]||0):auto;
  const c=q*price;rows.push({key,n,auto,q,man,u,price,c,cl:extra.cl!==undefined?q*extra.cl:c*k,g,...extra})};
 let tp=null,stM=0,eM=0;
 if(slopes){
  tp=tierPrice(s.mat,D);
  add('mat',`${MATN[s.mat]}, откос ${D} мм`,+len.toFixed(2),'п.м.',tp.p,'s',{dec:1});
  const stPcs=rep([...sd.top,...sd.bottom].filter(p=>p>0).concat(vert)).concat(rep(vert.flatMap(()=>[D,D])));   // периметр + по глубине сверху и снизу
  stM=tot(stPcs);
  add('start',`Стартовый профиль ${num(WH/1000)} м`,pack(stPcs,WH),'хлыст',+P.start||0,'s');
  if(s.edge!=='none'){const ePcs=rep(one.map(p=>p+2*ze)),e=pack(ePcs,WH);eM=tot(ePcs);
   if(s.edge==='fprof')add('fprof',`F-профиль ${num(WH/1000)} м`,e,'хлыст',+P.fprof||0,'s');
   else{add('sys_base',`Откосная система: основание ${num(WH/1000)} м`,e,'хлыст',+P.sys_base||0,'s');add('sys_cap',`Откосная система: крышка ${num(WH/1000)} м`,e,'хлыст',+P.sys_cap||0,'s')}}
 }
 const pd=v=>Math.ceil((+v||0)/50)*50;   // ширина подоконника по прайсу: вверх до 50 мм
 let sillLen=0,thrLen=0,sx=null,tx=null;
 if(sill){sx=sillById(s.sill);const L=sd.sillW+sd.sillOv*(+s.ov||0),w=pd(s.sd);sillLen=L*Q/1000;
  add('sill',`Подоконник ${sillName(sx)}${s.sc?' ('+s.sc+')':''}, ${w} мм`,+sillLen.toFixed(2),'п.м.',(+sx.buy||0)*w/1000,'o',{dec:1,...(P.sillPrice==='retail'&&+sx.ret?{cl:(+sx.ret)*w/1000}:{}),L,w});
  add('caps','Заглушки к подоконнику',Q,'компл.',+sx.cap||0,'o')}
 if(thr){tx=sillById(s.thrId);const w=pd(s.td);thrLen=sd.thrW*Q/1000;
  add('thr',`Порог ${sillName(tx)}, ${w} мм`,+thrLen.toFixed(2),'п.м.',(+tx.buy||0)*w/1000,'o',{dec:1,...(P.sillPrice==='retail'&&+tx.ret?{cl:(+tx.ret)*w/1000}:{}),w})}
 const autoC={foam:Math.ceil(Q*((slopes?.5:0)+(sill?.25:0)+(thr?.25:0))),seal:(slopes||sill||thr)?Math.ceil(Q*.5):0,screw:slopes?Math.ceil(len/.3):0};
 P.cons.forEach(c=>add('c_'+c.id,c.n||'Расходник',c.a?autoC[c.a]||0:0,c.u||'шт',+c.p||0,'o',{cons:1}));
 const cost=sum(rows),sCost=sum(rows.filter(r=>r.g==='s'));
 const meter=P.mode==='meter'&&slopes;
 const used=rows.filter(r=>r.q>0);
 const client=meter
  ?[{n:`Откосы: ${MATN[s.mat]}${s.edge==='fprof'?', F-профиль':s.edge==='sys'?', откосная система':''}`,q:num(len,2),u:'п.м.',c:P.meter*len}].concat(used.filter(r=>r.g==='o').map(r=>({n:r.n,q:num(r.q,2),u:unit(r.u,r.q),c:r.cl})))
  :used.map(r=>({n:r.n,q:num(r.q,2),u:unit(r.u,r.q),c:r.cl}));
 const matClient=sum(client);
 const works=[];
 if(slopes)works.push({n:'Монтаж откосов',q:num(len,2),u:'п.м.',c:len*P.w_slope});
 if(sill)works.push({n:'Установка подоконника',q:num(sillLen,2),u:'п.м.',c:sillLen*P.w_sill});
 if(thr)works.push({n:'Установка порога',q:num(thrLen,2),u:'п.м.',c:thrLen*P.w_thr});
 if(slopes&&s.dem==='1')works.push({n:'Демонтаж старых откосов',q:Q,u:'проём',c:Q*P.w_demount});
 if(s.trip==='1')works.push({n:'Выезд',q:1,u:'',c:+P.w_trip||0});
 const ws=sum(works),total=matClient+ws;
 const wh=[slopes?{both:'откосы',s3:'откосы 3 стороны',s4:'откосы 4 стороны'}[what]:'',sill?'подоконник':'',thr?'порог':''].filter(Boolean).join(', ')||'работы';
 return {rows,works,client,cost,sCost,matClient,ws,total,profit:total-cost,len,area,tp,stM,eM,sillLen,thrLen,slopes,sill,thr,Q,D,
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
 buySig='';view.innerHTML=SCREENS[scr]();view.scrollTop=0;
 if(scr==='slopes')upd();
}
const card=(h,b)=>`<div class="card">${h?`<h2>${h}</h2>`:''}${b}</div>`;
const seg=(k,opts,v)=>`<div class="seg" data-k="${k}">${opts.map(([a,l])=>`<button type="button" data-v="${a}" class="${a==v?'on':''}">${l}</button>`).join('')}</div>`;
const pics=(k,opts,v)=>`<div class="pics" data-k="${k}">${opts.map(([a,l,img])=>`<button type="button" data-v="${a}" class="${a==v?'on':''}">${ph(img||a)}${l}</button>`).join('')}</div>`;
const fld=(k,l,v,u,t='number')=>`<label class="f"><span>${l}</span><span class="in"><input id="f-${k}" data-k="${k}" type="${t}" ${t==='number'?'inputmode="decimal" min="0"':''} value="${esc(v)}">${u?`<i>${u}</i>`:''}</span></label>`;
const soon=(icon,h,t)=>`<div class="card soon"><svg viewBox="0 0 24 24">${icon}</svg><h2>${h}</h2><p class="muted">${t}</p></div>`;
const dstr=ts=>{const d=new Date(ts);return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+', '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})};

const sillSelect=(k,v)=>{const br=[...new Set(P.sills.map(x=>x.b||'Другие'))];
 return `<label class="f"><span>${k==='sill'?'Подоконник':'Порог'}</span><span class="in"><select data-k="${k}" id="f-${k}">${br.map(b=>`<optgroup label="${esc(b)}">${P.sills.filter(x=>(x.b||'Другие')===b).map(x=>`<option value="${esc(x.id)}" ${x.id===v?'selected':''}>${esc(sillName(x))} · ${num(x.buy,0)} ₽/м²</option>`).join('')}</optgroup>`).join('')}</select></span></label>
 <p class="note" id="col-${k}">${esc(sillById(v).col||'')}</p>`};

const SCREENS={
home(){return `
 <div class="tiles"><button class="tile" data-go="slopes">${ART.sill_w.replace('<svg','<svg preserveAspectRatio="xMidYMid slice"')}<b>Откосы и подоконник</b><span class="muted">Окно, балконный блок, смета</span></button>
 <button class="tile off" data-toast="Калькулятор москитных сеток появится в следующем обновлении">${ART.net.replace('<svg','<svg preserveAspectRatio="xMidYMid slice"')}<span class="badge">скоро</span><b>Москитная сетка</b></button></div>
 ${card('Мои расчёты',HIST.length?`<div class="list">${HIST.map((h,i)=>`<div class="item"><button class="t" data-hist="${i}" style="border:0;background:none;text-align:left;padding:0"><b>${esc(h.client||h.title)}</b><span class="muted">${h.client?esc(h.title)+' · ':''}${dstr(h.ts)}</span></button><span class="r">${rub(h.total)}</span><button class="del" data-hdel="${i}" aria-label="Удалить расчёт">×</button></div>`).join('')}</div>`:'<p class="muted" style="margin:0">Здесь появятся сохранённые расчёты. Нажмите «Откосы и подоконник», посчитайте проём и сохраните.</p>')}
 ${P.markup==DEF.markup&&!PR.name?`<div class="card"><h2>Первый запуск</h2><p class="muted" style="margin:0 0 10px">Цены в прайсе примерные (подоконники — из прайсов Crystallit и Danke). Поставьте свои цены и стоимость работ, а в профиле — имя и телефон для сметы.</p><div class="btns"><button class="btn alt" data-go="price">Мой прайс</button><button class="btn alt" data-go="profile">Профиль</button></div></div>`:''}`},
slopes(){const s=S,what=whatOk(s),bal=s.type==='bal',sl=['both','s3','s4'].includes(what),si=what==='both'||what==='sill';return `
 <div class="card"><svg class="pic" id="pic" role="img" aria-label="Схема проёма с откосами"></svg></div>
 <div class="card"><h2>Проём</h2>
 ${seg('type',[['win','Окно'],['bal','Балконный блок']],s.type)}
 <span class="lbl">Что считаем</span>${seg('what',WHAT[s.type],what)}
 ${bal?`<span class="lbl">Окно</span><div class="grid2">${fld('ww','Ширина окна',s.ww,'мм')}${fld('wh','Высота окна',s.wh,'мм')}</div>
 <span class="lbl">Дверь</span><div class="grid2">${fld('dw','Ширина двери',s.dw,'мм')}${fld('dh','Высота двери',s.dh,'мм')}</div>
 ${seg('door',[['l','Дверь слева'],['r','Дверь справа']],s.door)}
 <span class="lbl">Порог у двери</span>${seg('thr',[['0','Без порога'],['1','Ставим порог']],s.thr)}`
 :`<div class="grid2">${fld('w','Ширина проёма',s.w,'мм')}${fld('h','Высота проёма',s.h,'мм')}</div>`}
 <div class="grid2">${sl?fld('d','Ширина откоса',s.d,'мм'):''}${fld('q','Таких проёмов',s.q,'шт')}</div>
 ${sl?`<p class="note" id="tierNote"></p>
 <span class="lbl">Материал откоса</span>${pics('mat',[['sandwich','Сэндвич 10 мм'],['pvc','ПВХ панель'],['gkl','ГКЛ']],s.mat)}
 <span class="lbl">Окантовка</span>${pics('edge',[['fprof','F-профиль'],['sys','Откосная система','nal'],['none','Без окантовки','start']],s.edge)}
 ${s.edge!=='none'?`<div class="grid2">${fld('zEdge',(s.edge==='sys'?'Откосная система':'F-профиль')+': запас на каждую сторону',s.zEdge,'мм')}<div></div></div>`:''}
 <p class="note">${s.edge==='sys'?'Откосная система из двух частей: основание и крышка. ':''}Стартовый профиль: по периметру проёма + куски по глубине откоса сверху и снизу каждого вертикального откоса.</p>`:''}
 ${si?`<span class="lbl">Подоконник</span>${sillSelect('sill',s.sill)}
 ${fld('sc','Цвет / декор (для сметы)',s.sc,'','text')}
 <div class="grid2">${fld('sd','Ширина (глубина)',s.sd,'мм')}${fld('ov',bal?'Заход в стену':'Заход с каждой стороны',s.ov,'мм')}</div>
 <p class="note">Цена считается по ширине из прайса с шагом 50 мм, заглушки — 1 комплект на проём.${bal?' Подоконник под окном: ширина окна + заход со стороны стены.':''}</p>`:''}
 ${bal&&s.thr==='1'?`<span class="lbl">Порог</span>${sillSelect('thrId',s.thrId)}<div class="grid2">${fld('td','Ширина порога',s.td,'мм')}<div></div></div><p class="note">Длина порога = ширина двери.</p>`:''}
 <span class="lbl">Дополнительно</span>${sl?seg('dem',[['0','Без демонтажа'],['1','Демонтаж старых']],s.dem):''}${seg('trip',[['1','Выезд платный'],['0','Без выезда']],s.trip)}
 ${fld('client','Клиент или адрес (необязательно)',s.client,'','text')}
 <button class="btn alt w" id="newCalc">Очистить и начать заново</button>
 </div><div class="card" id="buy"></div><div id="res"></div>`},
orders(){return soon('<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>','Заказы — в следующем этапе','Список заказов и календарь монтажей появятся вместе с сервером и входом по телефону. Пока сохраняйте расчёты на вкладке «Расчёт».')},
clients(){return soon('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>','Клиенты — в следующем этапе','Карточки клиентов с телефоном и адресом появятся вместе с заказами. Сейчас имя клиента можно вписать прямо в расчёт.')},
more(){return card('',`<div class="list menu">${[['price','Мой прайс','Откосы, профиль, подоконники, расходники, работы'],['profile','Профиль',esc(PR.name||'Имя и телефон для сметы')],['install','Установить на телефон','Иконка на главном экране, работает без интернета']].map(([s,t,d])=>`<button class="item" data-go="${s}"><span class="t"><b>${t}</b><span class="muted">${d}</span></span><span class="chev">›</span></button>`).join('')}</div>`)
 +`<p class="note">Все цены и расчёты хранятся только в этом браузере на этом телефоне. Если очистить данные браузера, они пропадут.</p><p class="note">Версия ${VERSION}</p>`},
price(){const pf=(k,l,v,u,t='number')=>fld(k,l,v,u,t);
 return card('Как считать цену для клиента',`${seg('mode',[['pct','Наценка %'],['meter','Цена за п.м. откоса']],P.mode)}
 <div class="grid2">${pf('markup','Наценка на материалы',P.markup,'%')}${pf('meter','Откос клиенту (если «за п.м.»)',P.meter,'₽/п.м.')}</div>
 <p class="note">«Цена за п.м.» заменяет материал и профиль откоса одной ценой за погонный метр. На подоконник и расходники всё равно идёт наценка %.</p>
 <span class="lbl">Подоконник и порог клиенту</span>${seg('sillPrice',[['markup','Закупка + наценка'],['retail','Рекомендов. розница']],P.sillPrice)}`)
 +card('Материал откосов: цена по ширине',`<p class="note" style="margin-top:0">Для ширины откоса берётся первая строка, где «до ширины» не меньше неё.</p>${Object.keys(MATN).map(m=>`<span class="lbl">${MATN[m]}</span>${(P.mt[m]||[]).map((r,i)=>`<div class="grid2">${pf(`mt.${m}.${i}.0`,'До ширины',r[0],'мм')}${pf(`mt.${m}.${i}.1`,'Цена',r[1],'₽/п.м.')}</div>`).join('')}`).join('')}`)
 +GROUPS.map(([g,items])=>card(g,`<div class="grid2">${items.map(([k,l,u])=>pf(k,l,P[k],u)).join('')}</div>`)).join('')
 +card('Подоконники',`<p class="note" style="margin-top:0">Цены за м². Цена за п.м. = цена м² × ширина подоконника. Загружены прайсы Crystallit (02.11.26) и Danke (01.02.2026).</p>${P.sills.map((x,i)=>`<div class="sub"><div class="grid2">${pf(`sills.${i}.b`,'Производитель',x.b,'','text')}${pf(`sills.${i}.n`,'Серия',x.n,'','text')}</div>${pf(`sills.${i}.col`,'Цвета / декоры',x.col,'','text')}<div class="grid2">${pf(`sills.${i}.buy`,'Закупка',x.buy,'₽/м²')}${pf(`sills.${i}.ret`,'Розница',x.ret,'₽/м²')}${pf(`sills.${i}.cap`,'Заглушки',x.cap,'₽/компл.')}${pf(`sills.${i}.max`,'Макс. ширина',x.max,'мм')}</div><button class="btn alt w" data-sdel="${i}">Удалить</button></div>`).join('')}<button class="btn w" id="addSill">+ Добавить подоконник</button>`)
 +card('Расходники',`<p class="note" style="margin-top:0">Пена, герметик и саморезы считаются автоматически, количество можно поправить в расчёте. Для своих расходников количество вписывается в расчёте.</p>${P.cons.map((c,i)=>`<div class="sub">${pf(`cons.${i}.n`,'Название',c.n,'','text')}<div class="grid2">${pf(`cons.${i}.p`,'Цена',c.p,'₽')}${pf(`cons.${i}.u`,'Единица',c.u,'','text')}</div>${c.a?'':`<button class="btn alt w" data-cdel="${i}">Удалить</button>`}</div>`).join('')}<button class="btn w" id="addCons">+ Добавить расходник</button>`)
 +`<p class="note">Цены сохраняются сразу, кнопка «Сохранить» не нужна.</p><button class="btn alt w" id="reset">Вернуть цены по умолчанию</button>`},
profile(){return card('Эти данные попадут в смету клиенту',`${fld('name','Имя или название',PR.name,'','text')}${fld('phone','Телефон',PR.phone,'','tel')}${fld('city','Город',PR.city,'','text')}${fld('sign','Подпись в смете',PR.sign,'','text')}`)},
install(){return card('iPhone (Safari)',`<ol class="steps"><li>Откройте эту страницу в Safari.</li><li>Нажмите «Поделиться» (квадрат со стрелкой вверх).</li><li>Выберите «На экран Домой» и нажмите «Добавить».</li></ol>`)
 +card('Android (Chrome)',`<ol class="steps"><li>Откройте эту страницу в Chrome.</li><li>Нажмите меню ⋮ справа вверху.</li><li>Выберите «Установить приложение» или «Добавить на главный экран».</li></ol>${installEvt?'<button class="btn w" id="doInstall">Установить сейчас</button>':''}`)
 +`<p class="note">После установки приложение открывается с иконки и считает даже без интернета.</p>`}
};

function table(rows,head){return `<table>${rows.map(r=>`<tr><td>${esc(r.n)}</td><td>${r.q} ${r.u}</td><td>${rub(r.c)}</td></tr>`).join('')}${head?`<tr class="sum"><td>${head}</td><td></td><td>${rub(sum(rows))}</td></tr>`:''}</table>`}
let buySig='';
/* Закупка: количество можно вписать своё. Пустое поле — считается автоматически. */
function buyCard(r){
 const sig=r.rows.map(x=>x.key).join('|')+'|'+r.slopes;
 const kp=r.slopes?`<div class="kpis"><div><b id="k1"></b><span>п.м. откосов</span></div><div><b id="k2"></b><span>м² откосов</span></div><div><b id="k3"></b><span>п.м. подоконника</span></div></div>`:
  `<div class="kpis"><div><b id="k3"></b><span>п.м. подоконника</span></div><div><b id="k4"></b><span>п.м. порога</span></div><div><b id="k5"></b><span>проёмов</span></div></div>`;
 if(sig!==buySig||!$('#buy').innerHTML){buySig=sig;
  $('#buy').innerHTML=`<h2>Материалы, закупка</h2>${kp}<p class="note" id="pnote"></p>
  <div class="qt">${r.rows.map(x=>`<div class="qr${x.cons?' cons':''}" id="qr-${x.key}"><span class="qn">${esc(x.n)}<small id="qp-${x.key}"></small></span><span class="in qi"><input data-q="${x.key}" type="number" inputmode="decimal" min="0" step="${x.dec?'0.01':'1'}" value="${x.man?esc(x.q):''}" placeholder="${x.auto}"><i>${esc(x.u)}</i></span><b class="qc" id="qc-${x.key}"></b></div>`).join('')}
  <div class="qr sum"><span class="qn">Итого закупка</span><span></span><b id="qtot"></b></div></div>
  <p class="note">Серым — расчётное количество. Впишите своё, если считаете иначе; очистите поле, чтобы вернуть расчёт.</p>`}
 r.rows.forEach(x=>{const row=$('#qr-'+x.key);if(!row)return;row.classList.toggle('man',x.man);row.classList.toggle('zero',!x.q);
  const inp=row.querySelector('input');inp.placeholder=x.auto;if(document.activeElement!==inp)inp.value=x.man?x.q:'';
  $('#qp-'+x.key).textContent=x.price?` · ${num(x.price,x.price<10?1:0)} ₽/${x.u==='п.м.'?'п.м.':x.u}`:'';$('#qc-'+x.key).textContent=rub(x.c)});
 $('#qtot').textContent=rub(r.cost);
 const set=(id,v)=>{const e=$(id);if(e)e.textContent=v};
 set('#k1',num(r.len,2));set('#k2',num(r.area,2));set('#k3',num(r.sillLen,2));set('#k4',num(r.thrLen,2));set('#k5',r.Q);
 const notes=[];
 if(r.slopes)notes.push(`Стартовый: ${num(r.stM,2)} м, ${S.edge==='sys'?'откосная система':S.edge==='fprof'?'F-профиль':''}${S.edge!=='none'?`: ${num(r.eM,2)} м с запасом`:''}. Раскрой по хлыстам ${num((+P.whip||3000)/1000)} м.`.replace(', : ',' '));
 const sr=r.rows.find(x=>x.key==='sill');if(sr&&sr.w>sillById(S.sill).max)notes.push(`⚠️ Ширина ${sr.w} мм больше максимальной у этой серии (${sillById(S.sill).max} мм).`);
 $('#pnote').textContent=notes.join(' ');
 const tn=$('#tierNote');if(tn&&r.tp)tn.textContent=r.tp.over?`⚠️ Откос шире последней строки прайса (${r.tp.w} мм), взята цена ${r.tp.p} ₽/п.м.`:`Откосы в размер проёма. Цена материала для ширины до ${r.tp.w} мм: ${r.tp.p} ₽/п.м.`;
}
function upd(){
 const r=calcSlopes(S);last=r;store('sokol-calc',S);
 buyCard(r);
 const mk=Math.max(0,r.matClient-r.cost),t=r.total||1;
 $('#res').innerHTML=`<div class="card est"><h2>Смета клиенту</h2>${table(r.client,'Материалы')}${table(r.works,'Работы')}
 <div class="total"><span>Итого для клиента</span><b>${rub(r.total)}</b></div>
 <div class="bar"><i style="width:${r.cost/t*100}%;background:#6b7a99"></i><i style="width:${mk/t*100}%;background:#ffb08a"></i><i style="width:${r.ws/t*100}%;background:var(--acc)"></i></div>
 <div class="legend"><span style="--c:#6b7a99">Закупка ${rub(r.cost)}</span><span style="--c:#ffb08a">Наценка ${rub(r.matClient-r.cost)}</span><span style="--c:var(--acc)">Работы ${rub(r.ws)}</span></div>
 <div class="profit"><span>Моя прибыль<br><span class="muted">наценка + работы</span></span><b>${rub(r.profit)}</b></div>
 <div class="btns"><button class="btn alt" id="showEst">Смета клиенту</button><button class="btn" id="saveCalc">Сохранить</button></div></div>`;
 draw();
}
/* Схема: вид из комнаты. Откосы — полоса материала по сторонам проёма. */
function draw(){
 const svg=$('#pic');if(!svg)return;
 const s=S,what=whatOk(s),sl=['both','s3','s4'].includes(what),si=what==='both'||what==='sill',bal=s.type==='bal',th=bal&&s.thr==='1';
 const mc={sandwich:'#e6ebf1',pvc:'#eef1f5',gkl:'#bfdcc6'}[s.mat],sc='#fbfbfb';
 let ww,wh,dw=0,dh=0;
 if(bal){ww=Math.max(300,+s.ww||0);wh=Math.max(300,+s.wh||0);dw=Math.max(300,+s.dw||0);dh=Math.max(wh,+s.dh||0)}else{ww=Math.max(300,+s.w||0);wh=Math.max(300,+s.h||0)}
 const W=ww+dw,H=Math.max(wh,dh),dl=bal&&s.door==='l';
 const X=x=>dl?W-x:x;
 const wx0=dl?dw:0,dx0=dl?0:ww;
 const dd=sl?Math.max(60,(+s.d||0)*.5):0,ov=+s.ov||0,sh=si?Math.max(70,(+s.sd||0)*.28):0,thh=th?Math.max(50,(+s.td||0)*.28):0,fs=Math.max(W,H)/16,sw=W/300;
 const pad=W*.05+ov,X0=-dd-pad,Y0=-dd-fs*1.6,VW=W+2*dd+2*pad,VH=Math.max(wh+(si?sh+fs*1.5:0),H+thh+(th?fs*1.4:0)+(sl?dd*0:0))+dd+fs*1.6+fs*.6;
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
 ${th?`<rect x="${dx0}" y="${dh}" width="${dw}" height="${thh}" fill="#d9c8a8" stroke="#9aa6b6" stroke-width="${sw}"/><text x="${dx0+dw/2}" y="${dh+thh+fs*1.1}" font-size="${fs*.75}" text-anchor="middle" fill="var(--mute)">порог ${+s.dw||0}×${+s.td||0}</text>`:''}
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
 const nw=t.closest('[data-new]');if(nw){close();Object.assign(S,newS(),{type:S.type,what:S.what,mat:S.mat,edge:S.edge,sill:S.sill});tab='home';stack=['slopes'];render();return}
 const g=t.closest('[data-go]');if(g){close();go(g.dataset.go);return}
 const sb=t.closest('.seg[data-k] button,.pics[data-k] button');
 if(sb){const k=sb.parentElement.dataset.k,v=sb.dataset.v;sb.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===sb));
  const c=view.dataset.calc;if(c==='s'){S[k]=v;if(['type','what','edge','thr'].includes(k)){const y=view.scrollTop;render();view.scrollTop=y}else upd()}else if(c==='p'){P[k]=v;store('sokol-price',P)}return}
 const hi=t.closest('[data-hist]');if(hi){const h=HIST[+hi.dataset.hist];Object.assign(S,newS(),h.s);tab='home';stack=['slopes'];render();toast('Расчёт открыт, цены — из текущего прайса');return}
 const hd=t.closest('[data-hdel]');if(hd){HIST.splice(+hd.dataset.hdel,1);saveHist();render();toast('Расчёт удалён');return}
 if(t.id==='showEst'){sheetEst();return}
 if(t.id==='estTxt'){sheetText(estText(last),'Смета текстом');return}
 if(t.id==='saveCalc'){HIST.unshift({ts:Date.now(),s:{...S},title:last.title,client:S.client,total:Math.round(last.total),profit:Math.round(last.profit)});HIST.length=Math.min(HIST.length,100);saveHist();toast('Расчёт сохранён в «Мои расчёты»');return}
 if(t.id==='newCalc'){Object.assign(S,newS());render();toast('Поля сброшены');return}
 const keepY=f=>{const y=view.scrollTop;f();store('sokol-price',P);render();view.scrollTop=y};
 if(t.id==='addSill'){keepY(()=>P.sills.push({id:'u'+Date.now(),b:'Свой',n:'Новый подоконник',col:'',buy:0,ret:0,cap:0,max:700}));toast('Подоконник добавлен в конец списка');return}
 const sdl=t.closest('[data-sdel]');if(sdl){if(P.sills.length<2){toast('Нужен хотя бы один подоконник');return}if(!confirm('Удалить этот подоконник из прайса?'))return;keepY(()=>P.sills.splice(+sdl.dataset.sdel,1));return}
 if(t.id==='addCons'){keepY(()=>P.cons.push({id:'u'+Date.now(),n:'Новый расходник',u:'шт',p:0,a:null}));toast('Расходник добавлен');return}
 const cdl=t.closest('[data-cdel]');if(cdl){keepY(()=>P.cons.splice(+cdl.dataset.cdel,1));return}
 if(t.id==='reset'){if(!confirm('Вернуть все цены по умолчанию? Ваши цены будут заменены.'))return;Object.assign(P,clone(DEF));store('sokol-price',P);render();toast('Цены сброшены');return}
 if(t.id==='copyMsg'){copy($('#msg').value).then(()=>toast('Скопировано, вставьте в любой мессенджер')).catch(()=>toast('Не удалось скопировать, выделите текст вручную'));return}
 if(t.id==='shareMsg'){navigator.share({text:$('#msg').value}).catch(()=>{});return}
 if(t.id==='doInstall'&&installEvt){installEvt.prompt();installEvt=null;return}
});
sh.addEventListener('input',e=>{if(e.target.id==='msg')msgLinks()});
const setPath=(o,path,v)=>{const p=path.split('.');let x=o;for(let i=0;i<p.length-1;i++)x=x[p[i]];x[p[p.length-1]]=v};
view.addEventListener('input',e=>{const t=e.target;
 if(t.dataset.q){const q=t.dataset.q;if(t.value==='')delete S.qty[q];else S.qty[q]=+String(t.value).replace(',','.')||0;upd();return}
 const k=t.dataset.k;if(!k)return;
 if(k.includes('.')&&view.dataset.calc==='p'){setPath(P,k,t.type==='number'?(t.value===''?0:+t.value):t.value);store('sokol-price',P);return}
 if(k==='sill'||k==='thrId'){const n=$('#col-'+k);if(n)n.textContent=sillById(t.value).col||''}const c=view.dataset.calc,v=t.type==='number'?(t.value===''?0:+String(t.value).replace(',','.')):t.value;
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

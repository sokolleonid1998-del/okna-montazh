'use strict';
/* «Сокол» — калькуляторы откосов, подоконников и москитных сеток для монтажников окон ПВХ.
   Этап 1: все данные хранятся только в этом телефоне (localStorage). */
{
const VERSION='1.7.0';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rub=n=>Math.round(n||0).toLocaleString('ru-RU')+' ₽';
const num=(n,d=1)=>(+(+n||0).toFixed(d)).toLocaleString('ru-RU');
const sum=a=>a.reduce((s,r)=>s+r.c,0);
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){toast('Не удалось сохранить: память телефона для приложения заполнена. Удалите часть фото.');return false}};
const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const plural=(n,a,b,c)=>{const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<10||h>=20)?b:c};
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=()=>'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);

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
 {id:'dk5',b:'Danke',n:'Komfort+',col:'ПВХ, декоры 208, 209',buy:5200,ret:7800,cap:180,max:500},
 {id:'ru1',b:'Россия',n:'',col:'Белый матовый',buy:1700,ret:0,cap:0}];   // цена от Леонида 17.12.2026; заглушки — впишите в «Материалы и работы»
/* Материал откоса: цена за п.м. зависит от ширины откоса. [до ширины, мм; ₽/п.м.] */
const MT_DEF={sandwich:[[250,280],[350,350],[500,480],[700,650]],pvc:[[250,240],[350,300],[500,420],[700,560]],gkl:[[250,90],[350,120],[500,170],[700,230]]};
const CONS_DEF=[{id:'foam',n:'Пена монтажная',u:'балл.',p:650,a:'foam'},{id:'seal',n:'Герметик белый',u:'туба',p:350,a:'seal'},{id:'screw',n:'Саморез',u:'шт',p:2,a:'screw'}];
/* Москитные сетки: цена = (рамка за м² + надбавка за полотно за м²) × площадь (мин. 0,5 м²) + крепёж за сетку (если у рамки отмечено), вверх до 10 ₽.
   Тарифы как в «Распил»: Дилер, Розница, Галя, Монтаж. Для «Дилер» надбавки дилерские, для остальных — розничные. */
const NET_DEF={sup:'',tariff:'dealer',min:0.5,
 frames:[['Белая','накладная',700,900,1400,1600,1],['Коричневая','накладная',750,950,1450,1650,1],['Серая','накладная',950,1200,1700,1900,1],['Белая 32мм','дверная',1600,2000,2500,2700,1],
  ['Коричневая 42мм','дверная',2300,2900,3400,3600,0],['Белая VSN','VSN',2100,2450,2700,2800,0],['Корич VSN','VSN',2250,2750,3000,3100,0],['Серая VSN','VSN',2450,3000,3250,3350,0]]
  .map(([n,kind,dealer,retail,galya,mont,fix])=>({n,kind,p:{dealer,retail,galya,mont},fix:!!fix})),
 cloths:[['Стандарт',0,0],['Антикошка',800,950],['Антипыль',1700,2050],['Антимошка',700,800]].map(([n,d,o])=>({n,d,o})),
 fasts:[['Пластик',0,0],['Металл',30,50],['Дверной',250,350]].map(([n,d,o])=>({n,d,o})),
 kbe:{rama:80,ri:55,ii:36,h:80}};
const TARIFF=[['dealer','Дилер'],['retail','Розница'],['galya','Галя'],['mont','Монтаж']];
const DEF={
 start:120,fprof:180,sys_base:220,sys_cap:260,whip:3000,
 z_edge:100,z_edge_h:200,zTot:1,sillPlus:'1',   // запас наличника на всю деталь: вертикаль / верх и низ (с v1.5.3 — общий, не на сторону); sillPlus — предлагать подоконник = откос + 50 мм
 net:NET_DEF,   // москитные сетки под заказ у поставщика (по прайсу «Распил»)
 w_slope:650,w_sill:700,w_thr:600,w_demount:500,w_trip:800,w_mfab:400,w_minst:200,
 mode:'pct',markup:30,meter:900,sillPrice:'markup',
wc:{prof:[{id:'p1',n:'ORTEX Classic 58',d:'3 камеры, монтажная ширина 58 мм',p:5200,ch:3},{id:'p2',n:'ORTEX Optima 70',d:'5 камер, 70 мм, для тёплых квартир',p:6400,ch:5},{id:'p3',n:'Эконом 60',d:'3 камеры, 60 мм, для дач и балконов',p:4300,ch:3}],
  glass:[{id:'g1',n:'СПД 32 прозрачный',d:'двухкамерный, 4-10-4-10-4',p:1900,k:3},{id:'g2',n:'СПД 40 MF',d:'двухкамерный, энергосберегающий',p:2700,k:3},{id:'g3',n:'СПО 24',d:'однокамерный, для балконов',p:1300,k:2}],
  fur:[{id:'f1',n:'REZE П/О',d:'поворотно-откидная',p:2900},{id:'f2',n:'REZE поворотная',d:'только поворот',p:1900},{id:'f3',n:'Премиум с микропроветриванием',d:'щелевое проветривание, антивзлом',p:4200}],
  col:[{id:'c1',n:'Белый',d:'базовый',p:0,hex:'#ffffff'},{id:'c2',n:'Золотой дуб',d:'ламинация с одной стороны',p:35,hex:'#c8913f'},{id:'c3',n:'Антрацит',d:'ламинация с одной стороны',p:40,hex:'#3b4048'}]},
 w_win:1500,w_wdem:600,w_deliv:1500,kpm:25,   // КП на окна: каталог (закупка), монтаж ₽/м², демонтаж ₽/шт, доставка, наценка %
 mt:MT_DEF,sills:SILLS_DEF,cons:CONS_DEF,wx:[]};
const P=Object.assign(clone(DEF),load('sokol-price')||{});
['mt','sills','cons','wx','net','wc'].forEach(k=>{if(!P[k]||typeof P[k]!=='object')P[k]=clone(DEF[k])});
['prof','glass','fur','col'].forEach(k=>{if(!Array.isArray(P.wc[k])||!P.wc[k].length)P.wc[k]=clone(DEF.wc[k])});
if(!P.ruSill){if(!P.sills.some(x=>x.id==='ru1'))P.sills.push(clone(SILLS_DEF.find(x=>x.id==='ru1')));P.ruSill=1}
if(!Array.isArray(P.net.frames))P.net=clone(NET_DEF);
/* Полотно без толщины: «стандарт 1.4» → «Стандарт», повторы убираем */
const clothName=n=>{const t=String(n||'').replace(/\s*\d+[.,]\d+\s*$/,'').trim();return t.charAt(0).toUpperCase()+t.slice(1)};
{const seen=new Set();P.net.cloths=P.net.cloths.map(c=>({...c,n:clothName(c.n)})).filter(c=>{const k=c.n.toLowerCase();if(seen.has(k))return false;seen.add(k);return true})}
const PR=Object.assign({name:'',phone:'',city:'',sign:'Монтаж откосов и подоконников под ключ'},load('sokol-profile')||{});
const META=load('sokol-meta')||{};            // свои названия, размеры, поставщики позиций
const PH=load('sokol-photos')||{};            // свои фото позиций
const savePrice=()=>store('sokol-price',P),saveMeta=()=>store('sokol-meta',META);
const nm=(k,d)=>(META[k]&&META[k].n)||d;
const MATD={sandwich:'Сэндвич-панель 10 мм',pvc:'ПВХ панель 8 мм',gkl:'ГКЛ влагостойкий'};
const matn=k=>nm('mat_'+k,MATD[k]);
const sillById=id=>P.sills.find(x=>x.id===id)||P.sills[0]||{id:'',b:'',n:'Подоконник',col:'',buy:0,ret:0,cap:0,max:700};
const sillName=x=>(x.b&&x.n&&x.b.toLowerCase()===x.n.toLowerCase()?[x.b]:[x.b,x.n]).filter(Boolean).join(' ');
const unit=(u,q)=>u==='хлыст'?plural(Math.round(q),'хлыст','хлыста','хлыстов'):u;
const tierPrice=(mat,D)=>{const t=(P.mt[mat]||[]).map(r=>[+r[0]||0,+r[1]||0]).filter(r=>r[0]>0).sort((a,b)=>a[0]-b[0]);if(!t.length)return{p:0,w:0,over:false};const f=t.find(r=>r[0]>=D);return f?{p:f[1],w:f[0],over:false}:{p:t[t.length-1][1],w:t[t.length-1][0],over:true}};

/* ---------- каталог «Материалы и работы» ---------- */
/* Каждая позиция: key (для фото и своих названий), раздел, название, подпись, поля цен (путь в прайсе). */
const PLACEHOLDER=`<svg viewBox="0 0 120 90"><rect width="120" height="90" fill="#dfe5ee"/><path d="M44 36h32v24H44z M52 36l4-6h8l4 6" fill="none" stroke="#8d97a6" stroke-width="3"/><circle cx="60" cy="48" r="6" fill="none" stroke="#8d97a6" stroke-width="3"/></svg>`;
const ph=(k,art)=>`<span class="ph">${PH[k]?`<img alt="" src="${PH[k]}">`:(ART[art||k]||PLACEHOLDER)}</span>`;
function catalog(){
 const wl=`хлыст ${num((+P.whip||3000)/1000)} м`,m=k=>META[k]||{};
 const fixed=(key,cat,d,size,fields,art)=>({key,cat,n:nm(key,d),size:m(key).size??size,fields,art,fixedName:1});
 const mats=[
  ...Object.keys(MATD).map(k=>Object.assign(fixed('mat_'+k,'Откосы',MATD[k],'',[['tiers',k]],k),{sub:'цена за п.м. зависит от ширины'})),
  fixed('start','Профиль','Стартовый профиль',wl,[['start','Цена','₽/хлыст']]),
  fixed('fprof','Профиль','F-профиль',wl,[['fprof','Цена','₽/хлыст']]),
  fixed('sys_base','Профиль','Откосная система: основание',wl,[['sys_base','Цена','₽/хлыст']],'start'),
  fixed('sys_cap','Профиль','Откосная система: крышка',wl,[['sys_cap','Цена','₽/хлыст']],'nal'),
  ...P.sills.map((x,i)=>({key:'sill_'+x.id,cat:'Подоконники',n:sillName(x),size:x.col,namePaths:[[`sills.${i}.b`,'Производитель'],[`sills.${i}.n`,'Серия']],sizePath:`sills.${i}.col`,sizeLabel:'Цвета / декоры',
   fields:[[`sills.${i}.buy`,'Закупка','₽/м²'],[`sills.${i}.ret`,'Рекомендов. розница','₽/м²'],[`sills.${i}.cap`,'Заглушки','₽/компл.'],[`sills.${i}.max`,'Макс. ширина','мм']],price:x.buy,pu:'м²',del:['sills',i],art:'sill_w'})),
  ...P.cons.map((c,i)=>({key:'cons_'+c.id,cat:'Расходники',n:c.n,size:m('cons_'+c.id).size||'',namePaths:[[`cons.${i}.n`,'Название']],fields:[[`cons.${i}.p`,'Цена','₽'],[`cons.${i}.u`,'Единица','','text']],price:c.p,pu:c.u,del:c.a?null:['cons',i]})),
  {key:'net',cat:'Сетки',n:nm('net','Москитные сетки под заказ'),size:(META.net||{}).size||'',netEdit:1,fields:[],price:(P.net.frames[0]||{p:{}}).p[P.net.tariff],pu:'м², '+((P.net.frames[0]||{}).n||'').toLowerCase(),art:'net',supPath:'net.sup'}];
 const works=[
  fixed('w_slope','Откосы','Монтаж откосов','',[['w_slope','Моя цена','₽/п.м.']]),
  fixed('w_sill','Откосы','Установка подоконника','',[['w_sill','Моя цена','₽/п.м.']]),
  fixed('w_thr','Откосы','Установка порога','',[['w_thr','Моя цена','₽/п.м.']]),
  fixed('w_demount','Откосы','Демонтаж старых откосов','',[['w_demount','Моя цена','₽/проём']]),
  fixed('w_minst','Сетки','Установка сетки','',[['w_minst','Моя цена','₽/шт']]),
  fixed('w_trip','Все расчёты','Выезд','',[['w_trip','Моя цена','₽']]),
  ...P.wx.map((w,i)=>({key:'wx_'+w.id,cat:'Дополнительные',n:w.n,size:m('wx_'+w.id).size||'',namePaths:[[`wx.${i}.n`,'Название работы']],fields:[[`wx.${i}.p`,'Моя цена','₽'],[`wx.${i}.u`,'Единица','','text']],price:w.p,pu:w.u,del:['wx',i],work:1}))];
 works.forEach(w=>w.work=1);
 [...mats,...works].forEach(it=>{if(it.price===undefined&&it.fields[0][0]!=='tiers'){it.price=P[it.fields[0][0]];it.pu=it.fields[0][2].replace('₽/','').replace('₽','')}});
 return {mats,works};
}
const NETCOL=['Белый','Коричневый','Антрацит','Под дерево'];
const itemByKey=k=>{const c=catalog();return [...c.mats,...c.works].find(x=>x.key===k)};

/* ---------- расчёт ---------- */
/* Раскрой отрезков по хлыстам длиной L: сначала самые длинные, каждый кладём в первый подходящий остаток. */
const pack=(pcs,L)=>{const b=[];pcs.filter(p=>p>0).flatMap(p=>{const a=[];while(p>L){a.push(L);p-=L}if(p>0)a.push(p);return a}).sort((x,y)=>y-x).forEach(p=>{const i=b.findIndex(r=>r>=p);i<0?b.push(L-p):b[i]-=p});return b.length};
/* Строки закупки: q — количество (ручное, если монтажник вписал своё), auto — расчётное, c — закупка, cl — цена клиенту. */
function rowsBuilder(st,k){const rows=[],removed=[],qo=st.qty||{},rm=st.rm||{};
 const add=(key,n,auto,u,price,g,extra={})=>{if(rm[key]){removed.push({key,n});return}const man=qo[key]!==undefined&&qo[key]!==''&&qo[key]!==null;const q=man?Math.max(0,+qo[key]||0):auto;
  const c=q*price;rows.push({key,n,auto,q,man,u,price,c,cl:extra.cl!==undefined?q*extra.cl:c*k,g,...extra})};
 return {rows,add,removed}}
/* Свои позиции, добавленные монтажником в расчёт (кнопка «+ Добавить материал»). */
const addX=(st,add)=>(st.xm||[]).forEach(x=>add('x_'+x.id,x.n,1,x.u||'шт',+x.p||0,'o',{x:1}));
/* Дополнительные работы из каталога: количество вписывается в расчёте, по умолчанию 0. */
const extraWorks=wq=>P.wx.map(w=>({key:w.id,n:w.n,u:w.u||'шт',p:+w.p||0,q:Math.max(0,+(wq||{})[w.id]||0)}));

/* type: win — окно, bal — балконный блок (окно + дверь, верх на одном уровне)
   what: both — откосы + подоконник, s3 — только откосы 3 стороны, s4 — откосы 4 стороны (окно), sill — только подоконник, none — без откосов и подоконника */
const newS=()=>({type:'win',w:1400,h:1400,ww:1200,wh:1400,dw:700,dh:2100,door:'r',d:400,q:1,what:'both',
 mat:'sandwich',edge:'fprof',sill:(P.sills[0]||{}).id,sc:'',tc:'',sd:450,ov:50,thr:'0',thrId:(P.sills[0]||{}).id,td:200,
 zEdge:+P.z_edge,zEdgeH:+P.z_edge_h,zTot:1,dem:'0',trip:'1',client:'',qty:{},wq:{}});
const S=Object.assign(newS(),load('sokol-calc')||{});
/* До v1.5.3 запас был «на сторону» — переводим в общий запас на деталь (×2). */
const zFix=o=>{if(o&&!o.zTot){if(o.zEdge!=null&&o.zEdge!=='')o.zEdge=2*(+o.zEdge||0);if(o.zEdgeH!=null&&o.zEdgeH!=='')o.zEdgeH=2*(+o.zEdgeH||0);o.zTot=1}};
{const rp=load('sokol-price');if(rp&&!rp.zTot){P.z_edge=rp.z_edge!=null?2*(+rp.z_edge||0):100;P.z_edge_h=rp.z_edge_h!=null?2*(+rp.z_edge_h||0):200;P.zTot=1;store('sokol-price',P)}const rc=load('sokol-calc');if(rc&&!rc.zTot){S.zEdge=rc.zEdge!=null&&rc.zEdge!==''?2*(+rc.zEdge||0):+P.z_edge;S.zEdgeH=rc.zEdgeH!=null&&rc.zEdgeH!==''?2*(+rc.zEdgeH||0):+P.z_edge_h;S.zTot=1;store('sokol-calc',S)}}
if(S.edge==='nal')S.edge='sys';if(S.zEdgeH==null||S.zEdgeH==='')S.zEdgeH=+P.z_edge_h||200;if(P.z_edge_h==null)P.z_edge_h=200;if(P.sillPlus==null)P.sillPlus='1';if(!S.qty||typeof S.qty!=='object')S.qty={};if(!S.wq)S.wq={};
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

function finish(r,works,wq,meterLine){
 const used=r.rows.filter(x=>x.q>0);
 const client=meterLine?[meterLine].concat(used.filter(x=>x.g==='o').map(x=>({n:x.n,q:num(x.q,2),u:unit(x.u,x.q),c:x.cl})))
  :used.map(x=>({n:x.n,q:num(x.q,2),u:unit(x.u,x.q),c:x.cl}));
 extraWorks(wq).filter(w=>w.q>0).forEach(w=>works.push({n:w.n,q:num(w.q,2),u:w.u,c:w.q*w.p}));
 const cost=sum(r.rows),matClient=sum(client),ws=sum(works),total=matClient+ws;
 return Object.assign(r,{client,works,cost,matClient,ws,total,profit:total-cost});
}

function calcSlopes(s){
 const Q=Math.max(1,Math.round(+s.q||1)),D=+s.d||0,WH=+P.whip||3000,what=whatOk(s),sd=sides(s),bal=s.type==='bal';
 const slopes=what==='both'||what==='s3'||what==='s4',sill=what==='both'||what==='sill',thr=bal&&s.thr==='1';
 const ze=Math.max(0,+s.zEdge||0),zh=Math.max(0,s.zEdgeH===''||s.zEdgeH==null?+P.z_edge_h||0:+s.zEdgeH),k=1+(+P.markup||0)/100;
 const rep=a=>Array(Q).fill(a).flat(),tot=a=>a.reduce((x,y)=>x+y,0)/1000;
 const one=slopes?[...sd.top,...sd.vert,...sd.bottom].filter(p=>p>0):[];
 const vert=slopes?sd.vert.filter(p=>p>0):[];
 const len=tot(rep(one)),area=len*D/1000;
 const {rows,add,removed}=rowsBuilder(s,k);
 let tp=null,stM=0,eM=0,cutMat=[],cutE=[],cutSt=[];
 if(slopes){
  tp=tierPrice(s.mat,D);
  add('mat',`${matn(s.mat)}, откос ${D} мм`,+len.toFixed(2),'п.м.',tp.p,'s',{dec:1});
  cutMat=rep(one);
  const stPcs=rep([...sd.top,...sd.bottom].filter(p=>p>0).concat(vert)).concat(rep(vert.flatMap(()=>[D,D])));   // периметр + по глубине сверху и снизу
  stM=tot(stPcs);cutSt=rep([...sd.top,...sd.bottom].filter(p=>p>0).concat(vert));const nd=vert.length*2*Q;if(nd>1)cutSt.push(...Array(Math.floor(nd/2)).fill(2*D));if(nd%2)cutSt.push(D);
  add('start',`${nm('start','Стартовый профиль')} ${num(WH/1000)} м`,pack(stPcs,WH),'хлыст',+P.start||0,'s');
  if(s.edge!=='none'){const ePcs=rep([...sd.vert.map(p=>p+ze),...sd.top.map(p=>p+zh),...sd.bottom.map(p=>p+zh)].filter(p=>p>Math.max(ze,zh))),e=pack(ePcs,WH);eM=tot(ePcs);cutE=ePcs;
   if(s.edge==='fprof')add('fprof',`${nm('fprof','F-профиль')} ${num(WH/1000)} м`,e,'хлыст',+P.fprof||0,'s');
   else{add('sys_base',`${nm('sys_base','Откосная система: основание')} ${num(WH/1000)} м`,e,'хлыст',+P.sys_base||0,'s');add('sys_cap',`${nm('sys_cap','Откосная система: крышка')} ${num(WH/1000)} м`,e,'хлыст',+P.sys_cap||0,'s')}}
 }
 const pd=v=>Math.ceil((+v||0)/50)*50;   // ширина подоконника по прайсу: вверх до 50 мм
 let sillLen=0,thrLen=0;
 if(sill){const sx=sillById(s.sill),L=sd.sillW+sd.sillOv*(+s.ov||0),w=pd(s.sd);sillLen=L*Q/1000;
  add('sill',`Подоконник ${sillName(sx)}${s.sc?' ('+s.sc+')':''}, ${w} мм`,+sillLen.toFixed(2),'п.м.',(+sx.buy||0)*w/1000,'o',{dec:1,...(P.sillPrice==='retail'&&+sx.ret?{cl:(+sx.ret)*w/1000}:{}),L,w});
  add('caps','Заглушки к подоконнику',Q,'компл.',+sx.cap||0,'o')}
 if(thr){const tx=sillById(s.thrId),w=pd(s.td);thrLen=sd.thrW*Q/1000;
  add('thr',`Порог ${sillName(tx)}${s.tc?' ('+s.tc+')':''}, ${w} мм`,+thrLen.toFixed(2),'п.м.',(+tx.buy||0)*w/1000,'o',{dec:1,...(P.sillPrice==='retail'&&+tx.ret?{cl:(+tx.ret)*w/1000}:{}),w})}
 addX(s,add);
 const autoC={foam:Math.ceil(Q*((slopes?.5:0)+(sill?.25:0)+(thr?.25:0))),seal:(slopes||sill||thr)?Math.ceil(Q*.5):0,screw:slopes?Math.ceil(len/.3):0};
 P.cons.forEach(c=>add('c_'+c.id,c.n||'Расходник',c.a?autoC[c.a]||0:0,c.u||'шт',+c.p||0,'o',{cons:1}));
 const meter=P.mode==='meter'&&slopes;
 const works=[];
 if(slopes)works.push({n:nm('w_slope','Монтаж откосов'),q:num(len,2),u:'п.м.',c:len*P.w_slope});
 if(sill)works.push({n:nm('w_sill','Установка подоконника'),q:num(sillLen,2),u:'п.м.',c:sillLen*P.w_sill});
 if(thr)works.push({n:nm('w_thr','Установка порога'),q:num(thrLen,2),u:'п.м.',c:thrLen*P.w_thr});
 if(slopes&&s.dem==='1')works.push({n:nm('w_demount','Демонтаж старых откосов'),q:Q,u:'проём',c:Q*P.w_demount});
 if(s.trip==='1')works.push({n:nm('w_trip','Выезд'),q:1,u:'',c:+P.w_trip||0});
 const wh=[slopes?{both:'откосы',s3:'откосы 3 стороны',s4:'откосы 4 стороны'}[what]:'',sill?'подоконник':'',thr?'порог':''].filter(Boolean).join(', ')||'работы';
 const notes=[];
 if(slopes)notes.push(`Стартовый: ${num(stM,2)} м${s.edge!=='none'?`, ${s.edge==='sys'?'откосная система':'F-профиль'}: ${num(eM,2)} м с запасом`:''}. Раскрой по хлыстам ${num(WH/1000)} м.`);
 const sr=rows.find(x=>x.key==='sill');if(sr&&sr.w>(+sillById(s.sill).max||9999))notes.push(`⚠️ Ширина ${sr.w} мм больше максимальной у этой серии (${sillById(s.sill).max} мм).`);
 /* Распил для бланка 1С: куски одинаковой длины сводятся в одну строку. */
 const has=k=>rows.some(x=>x.key===k),grp=a=>{const m=new Map();a.forEach(p=>m.set(p,(m.get(p)||0)+1));return [...m].map(([l,q])=>[Math.round(l),q])},cut=[];
 if(has('mat'))cut.push({n:`${matn(s.mat)} ${D} мм`,p:grp(cutMat)});
 if(s.edge==='fprof'&&has('fprof'))cut.push({n:nm('fprof','F-профиль'),p:grp(cutE)});
 if(s.edge==='sys'){if(has('sys_base'))cut.push({n:nm('sys_base','Откосная система: основание'),p:grp(cutE)});if(has('sys_cap'))cut.push({n:nm('sys_cap','Откосная система: крышка'),p:grp(cutE)})}
 if(has('start'))cut.push({n:nm('start','Стартовый профиль'),p:grp(cutSt)});
 const srow=rows.find(x=>x.key==='sill');if(srow)cut.push({n:`Подоконник ${sillName(sillById(s.sill))} ${srow.w} мм${s.sc?' ('+s.sc+')':''}`,p:[[Math.round(srow.L),Q]]});
 if(has('caps'))cut.push({n:'Заглушка на подоконник',p:[['',rows.find(x=>x.key==='caps').q]]});
 const trow=rows.find(x=>x.key==='thr');if(trow)cut.push({n:`Порог ${sillName(sillById(s.thrId))} ${trow.w} мм${s.tc?' ('+s.tc+')':''}`,p:[[Math.round(sd.thrW),Q]]});
 rows.filter(x=>x.x&&x.q>0).forEach(x=>cut.push({n:x.n,p:[['',num(x.q,2)+' '+x.u]]}));
 const r={rows,removed,cut,tp,len,area,sillLen,thrLen,slopes,sill,thr,Q,D,note:notes.join(' '),
  kpis:slopes?[[num(len,2),'п.м. откосов'],[num(area,2),'м² откосов'],[num(sillLen,2),'п.м. подоконника']]:[[num(sillLen,2),'п.м. подоконника'],[num(thrLen,2),'п.м. порога'],[Q,'проёмов']],
  title:`${sd.label}${slopes?`, откос ${D} мм`:''}: ${wh}${Q>1?' × '+Q:''}`};
 return finish(r,works,s.wq,meter?{n:`Откосы: ${matn(s.mat)}${s.edge==='fprof'?', F-профиль':s.edge==='sys'?', откосная система':''}`,q:num(len,2),u:'п.м.',c:P.meter*len}:null);
}

/* ---------- москитная сетка ---------- */
/* Монтажник сетки не собирает: заказывает готовые у поставщика и ставит.
   Цена сетки = площадь (не меньше минимальной) × цена м² по цвету профиля + доплаты за импост и металлические зацепы. */
const newNet=()=>({w:700,h:1300,q:1,frame:(P.net.frames[0]||{}).n,cloth:(P.net.cloths[0]||{}).n,fast:(P.net.fasts[0]||{}).n,fw:'',fh:''});
const newM=()=>({items:[newNet()],trip:'0',client:'',qty:{},wq:{}});
const NS=load('sokol-net')||{},M=Object.assign(newM(),NS);
const COLMAP={'Белый':'Белая','Коричневый':'Коричневая','Антрацит':'Серая'};
if(!Array.isArray(NS.items)||!NS.items.length){const o=NS;M.items=[Object.assign(newNet(),{w:+o.w||700,h:+o.h||1300,q:+o.q||1})];M.qty={}}
M.items.forEach(it=>{if(it.cloth)it.cloth=clothName(it.cloth);if(it.col&&!it.frame){it.frame=COLMAP[it.col]||'Белая';it.fast=it.fix==='metal'?'Металл':'Пластик';delete it.col;delete it.fix;delete it.imp}
 ['frame','cloth','fast'].forEach(k=>{const arr=P.net[k==='frame'?'frames':k==='cloth'?'cloths':'fasts'];if(!arr.some(x=>x.n===it[k]))it[k]=(arr[0]||{}).n})});
if(!M.qty)M.qty={};if(!M.wq)M.wq={};
const byN=(a,n)=>a.find(x=>x.n===n)||a[0]||{};
function netUnit(it){const N=P.net,dl=N.tariff==='dealer',f=byN(N.frames,it.frame),c=byN(N.cloths,it.cloth),fs=byN(N.fasts,it.fast);
 const a=Math.max(+N.min||0,(+it.w||0)*(+it.h||0)/1e6),m2=(+(f.p||{})[N.tariff]||0)+(+(dl?c.d:c.o)||0),fx=f.fix?(+(dl?fs.d:fs.o)||0):0;
 return {a,m2,fx,p:Math.ceil((m2*a+fx)/10)*10}}
const netName=it=>{const f=byN(P.net.frames,it.frame);return `Сетка ${+it.w||0}×${+it.h||0}, рамка ${String(it.frame).toLowerCase()}, ${String(it.cloth).toLowerCase()}${f.fix?', крепёж '+String(it.fast).toLowerCase():''}`};
function calcNet(s){
 const k=1+(+P.markup||0)/100,{rows,add,removed}=rowsBuilder(s,k);let A=0;
 s.items.forEach((it,i)=>{const u=netUnit(it),q=Math.max(1,Math.round(+it.q||1)),own=it.pp!==''&&it.pp!=null&&!isNaN(+it.pp);A+=u.a*q;add('n'+i,netName(it),q,'шт',own?+it.pp:u.p,'o')});
 const Qm=rows.reduce((a,x)=>a+x.q,0);addX(s,add);
 const inst=s.inst!==''&&s.inst!=null&&!isNaN(+s.inst)?+s.inst:+P.w_minst||0;
 const works=[{n:nm('w_minst','Установка сетки'),q:Qm,u:'шт',c:Qm*inst}];
 if(s.trip==='1')works.push({n:nm('w_trip','Выезд'),q:1,u:'',c:+P.w_trip||0});
 const r={rows,Q:Qm,kpis:[[Qm,plural(Qm,'сетка','сетки','сеток')],[num(A,2),'м² всего'],[rub(Qm?sum(rows)/Qm:0),'средняя цена']],
  note:`Цена по тарифу «${(TARIFF.find(t=>t[0]===P.net.tariff)||[,''])[1]}»: (рамка + полотно) × площадь, не меньше ${num(P.net.min,2)} м², + крепёж; вверх до 10 ₽.`,
  title:`Москитные сетки: ${Qm} шт`,removed};
 return finish(r,works,s.wq,null);
}
/* Текст заказа поставщику */
function netOrderText(){const N=P.net||{};
 return [`Здравствуйте${N.sup?', '+N.sup:''}! Заказ москитных сеток${PR.name?' от '+PR.name:''}:`,'',
  ...M.items.map((it,i)=>`${i+1}. ${+it.w||0}×${+it.h||0} мм — ${Math.max(1,Math.round(+it.q||1))} шт, рамка ${it.frame}, полотно ${it.cloth}${byN(P.net.frames,it.frame).fix?', крепёж '+it.fast:''}`),
  '',M.client?`Объект: ${M.client}`:'',PR.phone?`Телефон: ${PR.phone}`:''].filter((x,i,a)=>!(x===''&&a[i-1]==='')).join('\n').trim()}

/* ---------- готовые ответы ---------- */
const ANS_DEF=[
 {c:'Подоконник',s:'Какой подоконник выбрать',t:`Подсказываю по подоконнику:
• ПВХ белый — самый частый выбор. Не боится влаги, легко моется, недорогой. Подходит для кухни и комнат.
• ПВХ под дерево (дуб, орех) — те же свойства, но смотрится теплее, хорошо к деревянной мебели и ламинату.
• Искусственный камень — прочнее и солиднее, не царапается от горшков, но дороже в 2–3 раза.
Если на окне будут цветы или кухня рядом — советую матовую поверхность, на ней не видно разводов.`},
 {c:'Подоконник',s:'Какая глубина подоконника',t:`По глубине: подоконник должен выступать за стену на 5–8 см. Батарею лучше перекрывать не больше чем на треть, иначе тёплый воздух не дойдёт до стекла и окно может запотевать. Я замерю и подскажу точную глубину на месте.`},
 {c:'Откосы',s:'Сэндвич, ПВХ или гипсокартон',t:`По откосам есть три варианта:
• Сэндвич-панель — внутри утеплитель, откос тёплый, не нужно красить. Монтаж за 1 день без грязи. Рекомендую.
• ПВХ лист — тоже не нужно красить, дешевле сэндвича, но без утеплителя (утепляю отдельно).
• Гипсокартон — дешевле всего, но потом нужно шпаклевать и красить, боится сырости.
Штукатурные откосы не советую: долго, грязно и со временем даёт трещины у рамы.`},
 {c:'Откосы',s:'Зачем вообще нужны откосы',t:`Откосы закрывают монтажную пену вокруг окна. Без защиты пена за 1–2 года разрушается от влаги и солнца, окно начинает продувать и промерзать по периметру. Поэтому откосы лучше делать сразу после установки окна.`},
 {c:'Откосы',s:'F-профиль или откосная система',t:`F-профиль — узкая белая планка по краю откоса, аккуратно закрывает стык со стеной. Откосная система (основание + крышка) шире, закрывает неровности стены и выглядит законченнее. Если стена ровная — хватит F-профиля, если есть перепады — советую откосную систему.`},
 {c:'Сетки',s:'Какое крепление сетки',t:`Для москитной сетки есть два крепления:
• Z-образные пластиковые — недорогие, подходят для большинства окон.
• Металлические зацепы — держат крепче, сетку не сдувает ветром. Советую для высоких этажей и окон, которые часто открывают.`},
 {c:'Оплата',s:'Оплата и сроки',t:`По оплате: предоплата 50% — за материалы, остаток после монтажа, когда всё проверите. Окна изготавливают 5–7 рабочих дней, откосы и подоконники ставлю за 1 день. Дату монтажа согласуем заранее.`}];
const ANS=load('sokol-answers')||clone(ANS_DEF);
const saveAns=()=>store('sokol-answers',ANS);
const ACATS=['Подоконник','Откосы','Окна','Сетки','Оплата','Другое'];

/* ---------- история расчётов ---------- */
const HIST=load('sokol-history')||[];
const saveHist=()=>store('sokol-history',HIST);

/* ---------- навигация ---------- */
let tab='home',stack=[],last=null,lastType='s',catTab='mat',ansCat='Все',curItem=null,curAns=null;
const TITLES={home:'Расчёт',orders:'Заказы',clients:'Клиенты',more:'Ещё',slopes:'Откосы и подоконник',net:'Москитная сетка',settings:'Наценка и настройки',cat:'Материалы и работы',item:'Позиция',answers:'Готовые ответы',ans:'Ответ клиенту',profile:'Профиль',install:'Установить на телефон'};
const go=s=>{stack.push(s);render()};
function setTab(t){if(t==='plus'){sheetNew();return}tab=t;stack=[];render()}
const view=$('#view');
const CALC={slopes:'s',net:'m',settings:'p',item:'i',ans:'an',profile:'pr'};
function render(keep){
 const scr=stack.length?stack[stack.length-1]:tab,y=view.scrollTop;
 $('#ttl').textContent=scr==='item'&&curItem?(curItem.work?'Работа':'Материал'):TITLES[scr];$('#back').hidden=!stack.length;$('#eye').hidden=!['slopes','net'].includes(scr);privUI();
 document.querySelectorAll('#nav [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 view.dataset.calc=CALC[scr]||'';
 buySig='';wSig='';view.innerHTML=SCREENS[scr]();view.scrollTop=keep?y:0;hyd(view);kpAfter(scr);
 if(scr==='slopes'||scr==='net')upd();
}
const card=(h,b,cls='')=>`<div class="card ${cls}">${h?`<h2>${h}</h2>`:''}${b}</div>`;
const seg=(k,opts,v)=>`<div class="seg" data-k="${k}">${opts.map(([a,l])=>`<button type="button" data-v="${esc(a)}" class="${a==v?'on':''}">${l}</button>`).join('')}</div>`;
const pics=(k,opts,v)=>`<div class="pics" data-k="${k}">${opts.map(([a,l,key,art])=>`<button type="button" data-v="${a}" class="${a==v?'on':''}">${ph(key||a,art)}${l}</button>`).join('')}</div>`;
const fld=(k,l,v,u,t='number')=>`<label class="f"><span>${l}</span><span class="in"><input id="f-${esc(k)}" data-k="${esc(k)}" type="${t}" ${t==='number'?'inputmode="decimal" min="0"':''} value="${esc(v)}">${u?`<i>${u}</i>`:''}</span></label>`;
const soon=(icon,h,t)=>`<div class="card soon"><svg viewBox="0 0 24 24">${icon}</svg><h2>${h}</h2><p class="muted">${t}</p></div>`;
const dstr=ts=>{const d=new Date(ts);return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+', '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})};
/* Декоры (цвета) подоконников: g — серия из прайса, c — образец цвета. Danke — коды из каталога, Crystallit — по группам прайса. */
const DW='linear-gradient(135deg,';
const DECORS=[
 ['cr1','Белый сатин','#f4f3ef'],['cr1','Белый глянцевый',DW+'#fff,#e6e9ed 50%,#fff)'],['cr1','Мрамор глянцевый',DW+'#f1f0ee,#d9d8d6 40%,#f4f3f1 60%,#cfcfcd)'],['cr1','Белый матовый','#f0efeb'],['cr1','Антрацит','#3b3f45'],
 ['cr1','Белый дуб матовый',DW+'#e9e2d6,#d8cfbf 50%,#ebe4d8)'],['cr1','Венге матовый',DW+'#4a3427,#2f2018 50%,#4b3428)'],['cr1','Мрамор матовый',DW+'#e6e5e2,#cbcac7 45%,#e9e8e5 60%,#c4c3c0)'],
 ['cr2','Белый дуб глянцевый',DW+'#efe8dc,#dcd3c3 50%,#f1eadf)'],['cr2','Дуб натуральный',DW+'#d2a971,#b98a52 50%,#d6ae77)'],['cr2','Бристол',DW+'#cdbfa9,#b4a58d 50%,#d1c3ad)'],['cr2','Орех',DW+'#8a5a36,#6e4426 50%,#8e5e39)'],
 ['cr2','Золотой дуб',DW+'#c98d45,#a96f2e 50%,#cd924b)'],['cr2','Венге глянцевый',DW+'#4e372a,#2c1e16 50%,#52392c)'],['cr2','Палермо',DW+'#b39a7c,#957b5d 50%,#b79e80)'],['cr2','Махагон матовый',DW+'#8a3324,#6a2418 50%,#8e3727)'],
 ['cr3','Чёрный бархат','#1d1e21'],['cr3','Глория глянцевый',DW+'#e8e2da,#bfb4a6 45%,#ece6de 60%,#b3a798)'],['cr3','Бетон матовый',DW+'#a7a6a2,#8e8d89 50%,#acaba7)'],['cr3','Графит клин тач','#4a4d52'],['cr3','Альпийский шифер',DW+'#6d6f70,#545657 50%,#727475)'],
 ['dk1','101 Лучидо Бьянко — белый глянец','#fbfbfa'],['dk1','102 Сатин Бьянко — белый матовый','#efeee9'],['dk1','113 Лалберо STD — золотое дерево',DW+'#c99a5c,#b0803f 50%,#cc9e61)'],['dk1','114 Мармор STD — светлый мрамор',DW+'#e5e2da,#cfcbc2 45%,#e8e5de)'],
 ['dk2','103 Мармор Классико — серый мрамор',DW+'#d9d9d8,#b7b7b6 45%,#dededd 60%,#aeaeae)'],['dk2','104 Лалберо Бьянко — белое дерево',DW+'#ebe3d6,#d9cfbe 50%,#eee6da)'],['dk2','105 Лалберо Классико — светлый дуб',DW+'#dcb78c,#c49a68 50%,#dfbb91)'],
 ['dk2','106 Крем де Турке — бежевый мрамор',DW+'#efe0c6,#d9c3a0 45%,#f1e3cb)'],['dk2','107 Лалберо Бруно — дуб, глянец',DW+'#9a6236,#7a4722 50%,#a0683a)'],['dk2','108 Лалберо Бруно — дуб, матовый',DW+'#8f5c35,#744624 50%,#935f38)'],
 ['dk2','109 Венге — глянец',DW+'#4f382b,#2e2018 50%,#553c2e)'],['dk2','110 Венге — матовый',DW+'#4a3428,#33241b 50%,#4c362a)'],['dk2','111 Оникс Розе — розовый оникс',DW+'#e9cbc0,#d4aa9b 45%,#eccfc4)'],['dk2','112 Махагон — красное дерево',DW+'#8b3a2b,#6a271b 50%,#90402f)'],
 ['dk3','115 Батиан — гранит, глянец',DW+'#8f8f8f,#6b6b6b 45%,#a3a3a3 60%,#5e5e5e)'],['dk3','116 Батиан — гранит, матовый',DW+'#858582,#6c6c69 50%,#8a8a87)'],['dk3','117 Лофт',DW+'#a1958b,#887b70 50%,#a59a90)'],['dk3','118 Акапулько — песчаник',DW+'#d1b896,#bb9f7a 50%,#d4bc9b)'],
 ['dk4','201 Комфорт — белый глянец','#fbfbfa'],['dk4','202 Комфорт — белый матовый','#efeee9'],['dk4','203 Комфорт — серый мрамор',DW+'#d9d9d8,#b7b7b6 45%,#dededd)'],['dk4','204 Комфорт — белый дуб',DW+'#ebe3d6,#d9cfbe 50%,#eee6da)'],
 ['dk4','205 Комфорт — золотой дуб',DW+'#c48d45,#a8742f 50%,#c8924b)'],['dk4','206 Комфорт — бежевый мрамор',DW+'#efe0c6,#d9c3a0 45%,#f1e3cb)'],['dk4','207 Комфорт — орех',DW+'#7e5133,#643d23 50%,#835536)'],
 ['dk5','208 Комфорт+ — антрацит','#3a3d42'],['dk5','209 Комфорт+ — графит','#55585d'],['ru1','Белый матовый','#f0efeb']
].map(([g,n,c])=>({g,n,c}));
const decSw=c=>`<i class="sw" style="background:${c||'repeating-linear-gradient(45deg,#ddd 0 4px,#f4f4f4 4px 8px)'}"></i>`;
const decOf=(id,name)=>DECORS.find(d=>d.g===id&&d.n===name);
/* Окно выбора подоконника: все серии и цвета, поиск по коду и названию. k — sill (подоконник) или thrId (порог). */
function sheetDecor(k){const cur=k==='sill'?S.sc:S.tc,curId=S[k];
 const grp=[...new Set(P.sills.map(x=>x.b||'Другие'))].map(b=>`<div class="dgb">${esc(b)}</div>`+P.sills.filter(x=>(x.b||'Другие')===b).map(x=>{const ds=DECORS.filter(d=>d.g===x.id);
  const items=(ds.length?ds:[{n:'',c:''}]).map(d=>`<button class="dec${x.id===curId&&(d.n||'')===(cur||'')?' on':''}" data-dec="${esc(k)}" data-g="${esc(x.id)}" data-n="${esc(d.n)}" data-s="${esc((sillName(x)+' '+d.n).toLowerCase())}">${decSw(d.c)}<span>${d.n?esc(d.n):'Цвет не указан'}</span></button>`).join('');
  return `<div class="dgs" data-sg><div class="dgh">${esc(sillName(x))} <span class="muted sec">· ${num(x.buy,0)} ₽/м²</span></div><div class="decs">${items}</div></div>`}).join('')).join('');
 open(`<h3>${k==='sill'?'Подоконник':'Порог'}: серия и цвет</h3><input class="dsearch" id="decQ" type="search" placeholder="Поиск: код или цвет" autocomplete="off"><div id="decL">${grp}</div><p class="note">Цвета и коды — по каталогам Crystallit и Danke. Свою серию можно добавить в «Ещё → Материалы и работы».</p>`)}
const sillSelect=(k,v)=>{const x=sillById(v),c=k==='sill'?S.sc:S.tc,d=decOf(x.id,c);
 return `<label class="f"><span>${k==='sill'?'Подоконник':'Порог'}</span><button type="button" class="decpick" data-decopen="${k}">${decSw(d?d.c:'')}<span><b>${esc(c||'Выберите цвет')}</b><small>${esc(sillName(x))} <span class="sec">· ${num(x.buy,0)} ₽/м²</span></small></span><em>›</em></button></label>
 <div class="sillph" id="sp-${k}">${sillPh(v)}</div>`};
const sillPh=id=>{const x=sillById(id);return `${PH['sill_'+x.id]?`<img alt="" src="${PH['sill_'+x.id]}">`:''}<span class="note">${esc(x.col||'')}</span>`};
const tiles=sheet=>`<div class="tiles"><button class="tile" ${sheet?'data-new="slopes"':'data-go="slopes"'}><span class="ph tl">${ART.sill_w}</span><b>Откосы и подоконник</b>${sheet?'':'<span class="muted">Окно, балконный блок</span>'}</button>
 <button class="tile" ${sheet?'data-new="net"':'data-go="net"'}><span class="ph tl">${ART.net}</span><b>Москитная сетка</b>${sheet?'':'<span class="muted">Рамка, полотно, крепления</span>'}</button>
 <button class="tile wide" ${sheet?'data-newmz=""':'data-go="meas"'}><span class="ph tl mzic">${MZ_ART}</span><span><b>${sheet?'Замер окон на просчёт':'Окна: замер на просчёт'}</b><br><span class="muted">${sheet?'Фото листка менеджеру':'Фото листка → менеджер → КП'}</span></span></button>
 <button class="tile wide" ${sheet?'data-newkp=""':'data-go="kps"'}><span class="ph tl mzic">${KP_ART}</span><span><b>КП на окна</b><br><span class="muted">PDF или текстом от вашего имени</span></span></button>
 ${sheet?'<button class="tile wide" data-neword=""><span class="ph tl mzic">'+ORD_ART+'</span><span><b>Новый заказ</b><br><span class="muted">Клиент, дата монтажа, сумма</span></span></button>':''}</div>`;
const MZ_ART='<svg viewBox="0 0 96 70"><rect x="10" y="6" width="76" height="58" rx="4" fill="#fbfaf4" stroke="#c9c3b0"/><path d="M10 18h76M10 30h76M10 42h76M10 54h76M22 6v58M34 6v58M46 6v58M58 6v58M70 6v58" stroke="#d7e3f2" stroke-width=".8"/><rect x="28" y="16" width="38" height="40" fill="none" stroke="#1f3fae" stroke-width="2"/><path d="M47 16v40M28 16l19 20M47 16 28 36" stroke="#1f3fae" stroke-width="1.6" fill="none"/><text x="38" y="13" font-size="7" fill="#1f3fae">1440</text></svg>';
const KP_ART='<svg viewBox="0 0 96 70"><rect x="26" y="6" width="44" height="58" rx="4" fill="#fff" stroke="#1f5eff" stroke-width="3"/><rect x="34" y="16" width="14" height="16" fill="#bfe3f6" stroke="#5b6476"/><path d="M52 18h10M52 24h10M52 30h8M34 40h28M34 46h28M34 52h18" stroke="#9aa5b4" stroke-width="2"/></svg>';
const ORD_ART='<svg viewBox="0 0 96 70"><rect x="24" y="10" width="48" height="50" rx="6" fill="#fff" stroke="#1f5eff" stroke-width="3"/><path d="M24 24h48M36 4v12M60 4v12" stroke="#1f5eff" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="42" r="6" fill="#ff6b2c"/></svg>';
const extraCard=wq=>P.wx.length?`<div class="card"><h2>Дополнительные работы</h2><div class="qt">${extraWorks(wq).map(w=>`<div class="qr"><span class="qn">${esc(w.n)}<small>${num(w.p,0)} ₽/${esc(w.u)}</small></span><span class="in qi"><input data-w="${esc(w.key)}" type="number" inputmode="decimal" min="0" value="${w.q||''}" placeholder="0"><i>${esc(w.u)}</i></span><b class="qc" id="wc-${esc(w.key)}">${rub(w.q*w.p)}</b></div>`).join('')}</div><p class="note">Впишите количество, и работа попадёт в смету. Список работ — в «Ещё → Материалы и работы».</p></div>`:'';

const SCREENS={
home(){return `${tiles(false)}
 ${card('Мои расчёты',HIST.length?`<div class="list">${HIST.map((h,i)=>`<div class="item"><button class="t" data-hist="${i}" style="border:0;background:none;text-align:left;padding:0"><b>${esc(h.client||h.title)}</b><span class="muted">${h.client?esc(h.title)+' · ':''}${dstr(h.ts)}</span></button><span class="r">${rub(h.total)}</span><button class="del" data-hdel="${i}" aria-label="Удалить расчёт">×</button></div>`).join('')}</div>`:'<p class="muted" style="margin:0">Здесь появятся сохранённые расчёты. Посчитайте проём или сетку и нажмите «Сохранить».</p>')}
 ${P.markup==DEF.markup&&!PR.name?`<div class="card"><h2>Первый запуск</h2><p class="muted" style="margin:0 0 10px">Цены примерные (подоконники — из прайсов Crystallit и Danke). Поставьте свои цены в «Материалы и работы», а в профиле — имя и телефон для сметы.</p><div class="btns"><button class="btn alt" data-go="cat">Материалы и работы</button><button class="btn alt" data-go="profile">Профиль</button></div></div>`:''}`},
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
 <span class="lbl">Материал откоса</span>${pics('mat',Object.keys(MATD).map(k=>[k,esc(matn(k)),'mat_'+k,k]),s.mat)}
 <span class="lbl">Наличник</span>${pics('edge',[['fprof','F-профиль','fprof'],['sys','Откосная система','sys_cap','nal'],['none','Без наличника','none','start']],s.edge)}
 ${s.edge!=='none'?`<div class="grid2">${fld('zEdge','Запас: бока, на деталь',s.zEdge,'мм')}${fld('zEdgeH','Запас: верх и низ, на деталь',s.zEdgeH,'мм')}</div>`:''}
 <p class="note">${s.edge==='sys'?'Откосная система из двух частей: основание и крышка. ':''}Стартовый профиль: по периметру проёма + куски по глубине откоса сверху и снизу каждого вертикального откоса.</p>`:''}
 ${si?`${sillSelect('sill',s.sill)}
 <div class="grid2">${fld('sd','Ширина (глубина)',s.sd,'мм')}${fld('ov',bal?'Заход в стену':'Заход с каждой стороны',s.ov,'мм')}</div>
 <p class="note">Цена считается по ширине из прайса с шагом 50 мм, заглушки — 1 комплект на проём.${bal?' Подоконник под окном: ширина окна + заход со стороны стены.':''}</p>`:''}
 ${bal&&s.thr==='1'?`${sillSelect('thrId',s.thrId)}<div class="grid2">${fld('td','Ширина порога',s.td,'мм')}<div></div></div><p class="note">Длина порога = ширина двери.</p>`:''}
 <span class="lbl">Дополнительно</span>${sl?seg('dem',[['0','Без демонтажа'],['1','Демонтаж старых']],s.dem):''}${seg('trip',[['1','Выезд платный'],['0','Без выезда']],s.trip)}
 ${fld('client','Клиент или адрес (необязательно)',s.client,'','text')}
 <button class="btn alt w" id="newCalc">Очистить и начать заново</button>
 </div><div class="card" id="buy"></div><div class="card" id="cut"></div>${extraCard(s.wq)}<div id="res"></div>`},
net(){const s=M;return `
 <div class="card"><svg class="pic" id="pic" role="img" aria-label="Схема москитной сетки"></svg><p class="note" style="text-align:center;margin:4px 0 0">Сетки заказываются готовыми${P.net.sup?' у '+esc(P.net.sup):' у поставщика'}, вы их ставите.</p></div>
 ${s.items.map((it,i)=>{const f=byN(P.net.frames,it.frame);return `<div class="card"><div class="mh"><b>Сетка ${i+1}</b>${s.items.length>1?`<button class="del" data-ndel="${i}" aria-label="Удалить сетку">×</button>`:''}</div>
 <div class="grid2">${fld(`items.${i}.w`,'Ширина сетки',it.w,'мм')}${fld(`items.${i}.h`,'Высота сетки',it.h,'мм')}${fld(`items.${i}.q`,'Количество',it.q,'шт')}<div></div></div>
 <span class="lbl">Рамка</span>${seg(`items.${i}.frame`,P.net.frames.map(x=>[x.n,esc(x.n)]),it.frame)}
 <span class="lbl">Полотно</span>${seg(`items.${i}.cloth`,P.net.cloths.map(x=>[x.n,esc(x.n)]),it.cloth)}
 ${f.fix?`<span class="lbl">Крепёж</span>${seg(`items.${i}.fast`,P.net.fasts.map(x=>[x.n,esc(x.n)]),it.fast)}`:`<p class="note">Для этой рамки крепёж не считается отдельно.</p>`}
 <label class="f"><span>Цена закупки за 1 шт (можно своя)</span><span class="in sec"><input id="f-items.${i}.pp" data-k="items.${i}.pp" data-opt="1" type="number" inputmode="decimal" min="0" value="${esc(it.pp??'')}" placeholder="${netUnit(it).p}"><i>₽</i></span></label>
 <p class="note sec" id="nu-${i}"></p></div>`}).join('')}
 <button class="btn w" id="addNet">+ Добавить сетку другого размера</button>
 <div class="card" style="margin-top:12px"><h2>Размер сетки по размеру рамы</h2><p class="note" style="margin-top:0">KBE-образные. Впишите размер рамы и нажмите нужный вариант — сетка добавится в список.</p>
 <div class="grid2">${fld('fw','Ширина рамы',s.fw||'','мм')}${fld('fh','Высота рамы',s.fh||'','мм')}</div>
 <div class="kb">${[['rama','Рама'],['ri','Рама + импост'],['ii','Импост + импост']].map(([t,l])=>`<button class="btn alt" data-kbe="${t}">${l}<small></small></button>`).join('')}</div></div>
 <div class="card" style="margin-top:12px"><label class="f"><span>Установка сетки в этом заказе</span><span class="in"><input id="f-inst" data-k="inst" data-opt="1" type="number" inputmode="decimal" min="0" value="${esc(s.inst??'')}" placeholder="${+P.w_minst||0}"><i>₽/шт</i></span></label>
 <p class="note" style="margin-top:-6px">Серым — цены из прайса. Впишите свою, если в этом заказе цена другая; очистите поле, чтобы вернуть прайс.</p>
 <span class="lbl">Дополнительно</span>${seg('trip',[['0','Без выезда'],['1','Выезд платный']],s.trip)}
 ${fld('client','Клиент или адрес (необязательно)',s.client,'','text')}
 <div class="btns"><button class="btn alt" id="newCalc">Очистить</button><button class="btn" id="netOrder">Заказать сетки</button></div></div>
 <div class="card" id="buy"></div>${extraCard(s.wq)}<div id="res"></div>`},
more(){return card('',`<div class="list menu">${[['kps','КП на окна','Коммерческие предложения в PDF и текстом'],['cat','Материалы и работы','Фото, названия, размеры, цены, поставщики'],['wcat','Каталог окон','Профили, стеклопакеты, фурнитура, цвета'],['answers','Готовые ответы клиентам','Какой подоконник, какой откос, оплата'],['settings','Наценка и настройки','Наценка %, цена за п.м., хлыст, запас'],['profile','Профиль',esc(PR.name||'Имя и телефон для сметы')],['install','Установить на телефон','Иконка на главном экране, работает без интернета']].map(([s,t,d])=>`<button class="item" data-go="${s}"><span class="t"><b>${t}</b><span class="muted">${d}</span></span><span class="chev">›</span></button>`).join('')}</div>`)
 +`<p class="note">Все цены, фото и расчёты хранятся только в этом браузере на этом телефоне. Если очистить данные браузера, они пропадут.</p><p class="note">Версия ${VERSION}</p>`},
settings(){return card('Как считать цену для клиента',`${seg('mode',[['pct','Наценка %'],['meter','Цена за п.м. откоса']],P.mode)}
 <div class="grid2">${fld('markup','Наценка на материалы',P.markup,'%')}${fld('meter','Откос клиенту (если «за п.м.»)',P.meter,'₽/п.м.')}</div>
 <p class="note">«Цена за п.м.» заменяет материал и профиль откоса одной ценой за погонный метр. На подоконник, расходники и сетки всё равно идёт наценка %.</p>
 <span class="lbl">Подоконник и порог клиенту</span>${seg('sillPrice',[['markup','Закупка + наценка'],['retail','Рекомендов. розница']],P.sillPrice)}
 <span class="lbl">Подсказка «подоконник = откос + 50 мм»</span>${seg('sillPlus',[['1','Предлагать'],['0','Не предлагать']],P.sillPlus)}
 <p class="note">Когда меняете ширину откоса, приложение предложит поставить подоконник на 50 мм шире.</p>`)
 +card('Профиль',`<div class="grid2">${fld('whip','Длина хлыста',P.whip,'мм')}${fld('z_edge','Запас: бока, на деталь',P.z_edge,'мм')}</div><div class="grid2">${fld('z_edge_h','Запас: верх и низ, на деталь',P.z_edge_h,'мм')}<div></div></div><p class="note">Запас наличника (F-профиль или откосная система) по умолчанию. Верх и низ длиннее, потому что заходят на боковые. В расчёте можно поменять.</p>`)
 +`<p class="note">Цены материалов и работ — в «Ещё → Материалы и работы». Всё сохраняется сразу.</p><button class="btn alt w" id="reset">Вернуть все цены по умолчанию</button>`},
cat(){const c=catalog(),list=catTab==='mat'?c.mats:c.works,cats=[...new Set(list.map(x=>x.cat))];
 return seg('ctab',[['mat','Материалы · '+c.mats.length],['work','Работы · '+c.works.length]],catTab)
 +cats.map(g=>card(esc(g),`<div class="list">${list.filter(x=>x.cat===g).map(x=>`<button class="item" data-item="${esc(x.key)}">${x.work?'':ph(x.key,x.art).replace('<span class="ph">','<span class="ph sm">')}<span class="t"><b>${esc(x.n)}</b><span class="muted">${esc(x.size||x.sub||(x.pu?'за '+x.pu:''))}${META[x.key]&&META[x.key].sup?' · '+esc(META[x.key].sup):''}</span></span><span class="r">${x.price!==undefined?rub(x.price):`от ${rub(Math.min(...(P.mt[x.fields[0][1]]||[[0,0]]).map(r=>+r[1]||0)))}`}</span></button>`).join('')}</div>`)).join('')
 +(catTab==='mat'?`<div class="btns"><button class="btn" id="addCons">+ Расходник</button><button class="btn" id="addSill">+ Подоконник</button></div>`:`<button class="btn w" id="addWork">+ Добавить работу</button>`)
 +`<p class="note">${catTab==='mat'?'Нажмите на позицию, чтобы поменять фото, название, размер, цену или поставщика. Свои расходники появятся в расчёте откосов, количество вписывается там.':'Свои работы появятся в расчётах в блоке «Дополнительные работы».'}</p>`},
item(){const it=curItem&&itemByKey(curItem.key);if(!it)return '<p class="muted">Позиция не найдена</p>';curItem=it;const m=META[it.key]||{};
 const fields=it.fields.map(f=>f[0]==='tiers'?`<span class="lbl">Цена по ширине откоса</span><p class="note" style="margin-top:0">Берётся первая строка, где «до ширины» не меньше ширины откоса.</p>${(P.mt[f[1]]||[]).map((r,i)=>`<div class="grid2">${fld(`mt.${f[1]}.${i}.0`,'До ширины',r[0],'мм')}${fld(`mt.${f[1]}.${i}.1`,'Цена',r[1],'₽/п.м.')}</div>`).join('')}`:fld(f[0],f[1],getPath(P,f[0]),f[2],f[3]||'number')).join('');
 return `${it.work?'':`<div class="card"><span class="ph big">${PH[it.key]?`<img alt="" src="${PH[it.key]}">`:(ART[it.art||it.key]||PLACEHOLDER)}</span>
 <div class="btns"><label class="btn alt upl">Сфотографировать<input type="file" accept="image/*" capture="environment" data-photo="${esc(it.key)}"></label><label class="btn alt upl">Из галереи<input type="file" accept="image/*" data-photo="${esc(it.key)}"></label></div>
 ${PH[it.key]?`<button class="btn alt w" data-rmphoto="${esc(it.key)}" style="margin-top:8px">Убрать фото</button>`:''}</div>`}
 <div class="card">${it.namePaths?it.namePaths.map(([p,l])=>fld(p,l,getPath(P,p),'','text')).join(''):fld(`meta.${it.key}.n`,'Название',it.n,'','text')}
 ${it.sizePath?fld(it.sizePath,it.sizeLabel,getPath(P,it.sizePath),'','text'):fld(`meta.${it.key}.size`,it.work?'Описание':'Размер / описание',it.size||'','','text')}
 ${fields}${it.netEdit?netEditor():''}
 ${it.work?'':it.supPath?fld(it.supPath,'Поставщик (у кого заказываете)',getPath(P,it.supPath),'','text'):fld(`meta.${it.key}.sup`,'Поставщик или артикул',m.sup||'','','text')}
 <div class="btns">${it.del?`<button class="btn alt danger" id="delItem">Удалить</button>`:'<span></span>'}<button class="btn" id="doneItem">Готово</button></div>
 <p class="note">Изменения сохраняются сразу.</p></div>`},
answers(){const cats=['Все',...new Set(ANS.map(a=>a.c))];return `<div class="chips">${cats.map(c=>`<button data-acat="${esc(c)}" class="${c===ansCat?'on':''}">${esc(c)}</button>`).join('')}</div>
 ${ANS.map((a,i)=>[a,i]).filter(([a])=>ansCat==='Все'||a.c===ansCat).map(([a,i])=>`<div class="card"><span class="st st0">${esc(a.c)}</span><h2 style="margin:6px 0 0">${esc(a.s)}</h2><p class="ans">${esc(a.t)}</p><div class="btns3"><button class="btn alt" data-acopy="${i}">Копировать</button><button class="btn alt" data-aedit="${i}">Изменить</button><button class="btn" data-asend="${i}">Отправить</button></div></div>`).join('')}
 <button class="btn w" id="newAns">+ Свой ответ</button><p class="note">Ответы можно переписать своими словами. Их же можно добавить в сообщение со сметой.</p>`},
ans(){const a=curAns;return `<div class="card">${fld('s','Вопрос клиента',a.s,'','text')}<span class="lbl">Раздел</span>${seg('c',ACATS.map(x=>[x,x]),a.c)}
 <span class="lbl">Ответ</span><textarea id="f-t" data-k="t" style="min-height:280px">${esc(a.t)}</textarea>
 <div class="btns"><button class="btn alt danger" id="delAns">Удалить</button><button class="btn" id="saveAnsB">Готово</button></div></div>`},
profile(){return card('Эти данные попадут в смету клиенту',`${fld('name','Имя или название',PR.name,'','text')}${fld('phone','Телефон',PR.phone,'','tel')}${fld('city','Город',PR.city,'','text')}${fld('addr','Адрес (для шапки КП)',PR.addr||'','','text')}${fld('sign','Подпись в смете',PR.sign,'','text')}${fld('kpNo','Номер следующего КП',PR.kpNo||1,'')}`)
 +card('Логотип для КП',`<div class="kplogo">${logo()}</div><div class="btns"><label class="btn alt upl">Загрузить логотип<input type="file" accept="image/*" data-photo="logo"></label>${PH.logo?'<button class="btn alt" data-rmphoto="logo">Убрать</button>':'<span></span>'}</div><p class="note">Логотип появится в шапке КП. Без него — стандартный значок.</p>`)},
install(){return card('iPhone (Safari)',`<ol class="steps"><li>Откройте эту страницу в Safari.</li><li>Нажмите «Поделиться» (квадрат со стрелкой вверх).</li><li>Выберите «На экран Домой» и нажмите «Добавить».</li></ol>`)
 +card('Android (Chrome)',`<ol class="steps"><li>Откройте эту страницу в Chrome.</li><li>Нажмите меню ⋮ справа вверху.</li><li>Выберите «Установить приложение» или «Добавить на главный экран».</li></ol>${installEvt?'<button class="btn w" id="doInstall">Установить сейчас</button>':''}`)
 +`<p class="note">После установки приложение открывается с иконки и считает даже без интернета.</p>`}
};
function netEditor(){const N=P.net,tl=TARIFF;
 return `<span class="lbl">Мой тариф у поставщика</span>${seg('net.tariff',tl,N.tariff)}
 ${fld('net.min','Минимальная площадь сетки',N.min,'м²')}
 <span class="lbl">Рамки, ₽/м²</span>${N.frames.map((f,i)=>`<div class="sub"><div class="grid2">${fld(`net.frames.${i}.n`,'Рамка',f.n,'','text')}${fld(`net.frames.${i}.kind`,'Вид',f.kind,'','text')}${tl.map(([k,l])=>fld(`net.frames.${i}.p.${k}`,l,f.p[k],'₽/м²')).join('')}</div>${seg(`net.frames.${i}.fix`,[['1','+ крепёж'],['0','Без крепежа']],f.fix?'1':'0')}</div>`).join('')}
 <span class="lbl">Полотно: надбавка, ₽/м²</span>${N.cloths.map((c,i)=>`<div class="grid3">${fld(`net.cloths.${i}.n`,'Полотно',c.n,'','text')}${fld(`net.cloths.${i}.d`,'Дилер',c.d,'₽')}${fld(`net.cloths.${i}.o`,'Остальные',c.o,'₽')}</div>`).join('')}
 <span class="lbl">Крепёж, ₽ за сетку</span>${N.fasts.map((c,i)=>`<div class="grid3">${fld(`net.fasts.${i}.n`,'Крепёж',c.n,'','text')}${fld(`net.fasts.${i}.d`,'Дилер',c.d,'₽')}${fld(`net.fasts.${i}.o`,'Остальные',c.o,'₽')}</div>`).join('')}
 <span class="lbl">Размер сетки от рамы: вычеты, мм</span><div class="grid2">${fld('net.kbe.rama','Рама: по ширине',N.kbe.rama,'мм')}${fld('net.kbe.ri','Рама + импост',N.kbe.ri,'мм')}${fld('net.kbe.ii','Импост + импост',N.kbe.ii,'мм')}${fld('net.kbe.h','По высоте',N.kbe.h,'мм')}</div>
 <p class="note">Цены и вычеты — из вашего справочника «Распил» на 17.12.2026.</p>`}
const getPath=(o,path)=>path.split('.').reduce((x,k)=>x==null?x:x[k],o);
const setPath=(o,path,v)=>{const p=path.split('.');let x=o;for(let i=0;i<p.length-1;i++){if(x[p[i]]==null||typeof x[p[i]]!=='object')x[p[i]]={};x=x[p[i]]}x[p[p.length-1]]=v};

function table(rows,head){return `<table>${rows.map(r=>`<tr><td>${esc(r.n)}</td><td>${r.q} ${r.u}</td><td>${rub(r.c)}</td></tr>`).join('')}${head?`<tr class="sum"><td>${head}</td><td></td><td>${rub(sum(rows))}</td></tr>`:''}</table>`}
let buySig='',wSig='';
/* Закупка: количество можно вписать своё. Пустое поле — считается автоматически. */
function buyCard(r){
 const sig=r.rows.map(x=>x.key+x.n).join('|')+'|'+r.kpis.map(k=>k[1]).join()+'|'+(r.removed||[]).map(x=>x.key).join();
 if(sig!==buySig||!$('#buy').innerHTML){buySig=sig;
  $('#buy').innerHTML=`<h2>Материалы, закупка</h2><div class="kpis">${r.kpis.map((k,i)=>`<div><b id="k${i}"></b><span>${k[1]}</span></div>`).join('')}</div><p class="note" id="pnote"></p>
  <div class="qt">${r.rows.map(x=>`<div class="qr" id="qr-${x.key}"><span class="qn">${esc(x.n)}<small class="sec" id="qp-${x.key}"></small></span><span class="in qi"><input data-q="${x.key}" type="number" inputmode="decimal" min="0" step="${x.dec?'0.01':'1'}" value="${x.man?esc(x.q):''}" placeholder="${x.auto}"><i>${esc(x.u)}</i></span><b class="qc sec" id="qc-${x.key}"></b>${/^n\d+$/.test(x.key)?'<span></span>':`<button class="qx" data-rm="${esc(x.key)}" aria-label="Убрать">×</button>`}</div>`).join('')}
  <div class="qr sum"><span class="qn">Итого закупка</span><span></span><b class="sec" id="qtot"></b><span></span></div></div>
  ${(r.removed||[]).length?`<p class="note">Убрано из расчёта: ${r.removed.map(x=>`<button class="chip" data-unrm="${esc(x.key)}">↺ ${esc(x.n)}</button>`).join(' ')}</p>`:''}
  <button class="btn alt w" id="addMat">+ Добавить материал</button>
  <p class="note">Серым — расчётное количество. Впишите своё, если считаете иначе; очистите поле, чтобы вернуть расчёт.</p>`}
 r.rows.forEach(x=>{const row=$('#qr-'+x.key);if(!row)return;row.classList.toggle('man',x.man);row.classList.toggle('zero',!x.q);
  const inp=row.querySelector('input');inp.placeholder=x.auto;if(document.activeElement!==inp)inp.value=x.man?x.q:'';
  $('#qp-'+x.key).textContent=x.price?` · ${num(x.price,x.price<10?1:0)} ₽/${x.u}`:'';$('#qc-'+x.key).textContent=rub(x.c)});
 $('#qtot').textContent=rub(r.cost);
 r.kpis.forEach((k,i)=>{const e=$('#k'+i);if(e)e.textContent=k[0]});
 $('#pnote').textContent=r.note||'';
 const tn=$('#tierNote');if(tn&&r.tp)tn.textContent=r.tp.over?`⚠️ Откос шире последней строки прайса (${r.tp.w} мм), взята цена ${r.tp.p} ₽/п.м.`:`Откосы в размер проёма. Цена материала для ширины до ${r.tp.w} мм: ${r.tp.p} ₽/п.м.`;
}
/* Режим «при клиенте»: закупка и прибыль размыты, пока монтажник не нажмёт на глаз в шапке. По умолчанию скрыто. */
let PRIV=load('sokol-priv')!==false;
const EYE_ON='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 EYE_OFF='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
function privUI(){document.body.classList.toggle('priv',PRIV);const e=$('#eye');e.innerHTML=PRIV?EYE_OFF:EYE_ON;e.classList.toggle('on',!PRIV)}
const cur=()=>view.dataset.calc==='m'?M:S;
/* Что можно добавить в расчёт: профили, расходники и свои позиции из «Материалы и работы». */
const addMatOpts=()=>[['start','Стартовый профиль'],['fprof','F-профиль'],['sys_base','Откосная система: основание'],['sys_cap','Откосная система: крышка']].map(([k,d])=>({n:nm(k,d),u:'хлыст',p:+P[k]||0}))
 .concat(P.cons.map(c=>({n:c.n||'Расходник',u:c.u||'шт',p:+c.p||0})));
function sheetAddMat(){open(`<h3>Добавить материал</h3><div class="list">${addMatOpts().map((o,i)=>`<button class="item" data-addm="${i}"><span class="t"><b>${esc(o.n)}</b><span class="muted sec">${num(o.p,0)} ₽ / ${esc(o.u)}</span></span><span class="r">+</span></button>`).join('')}</div>
 <span class="lbl">Своя позиция</span><label class="f"><span>Название</span><span class="in"><input id="xmN" type="text" placeholder="Например, уголок ПВХ"></span></label>
 <div class="grid2"><label class="f"><span>Цена закупки за ед.</span><span class="in"><input id="xmP" type="number" inputmode="decimal" min="0"><i>₽</i></span></label><label class="f"><span>Единица</span><span class="in"><input id="xmU" type="text" value="шт"></span></label></div>
 <button class="btn w" id="addOwn">Добавить</button><p class="note">Количество поменяете в списке материалов.</p>`)}
/* Текст заявки на распил: как в бланке «Распил» — наименование, длина, количество. */
function cutText(){const r=calcSlopes(S),L=[`Заявка на распил`,r.title];if(S.client)L.push('Клиент/адрес: '+S.client);L.push('');
 r.cut.forEach(c=>c.p.forEach(([l,q],j)=>L.push(`${j?'   ':c.n+': '}${l?l+' мм — ':''}${q} шт`.replace(/ шт шт$/,' шт'))));
 if(PR.name||PR.phone)L.push('',[PR.name,PR.phone].filter(Boolean).join(', '));return L.join('\n')}
/* Подсказка: подоконник на 50 мм шире откоса. Выключается в «Ещё → Настройки». */
let sillSug=0;
function sillSuggest(){if(P.sillPlus==='0'||view.dataset.calc!=='s')return;const w=whatOk(S);if(w!=='both')return;const d=+S.d||0;if(!d)return;const v=d+50;if(+S.sd===v)return;sillSug=v;
 open(`<h3>Поменять подоконник?</h3><p>Откос ${d} мм. Предлагаем подоконник <b>${v} мм</b> (откос + 50 мм). Сейчас ${+S.sd||0} мм. Можно вписать свой размер.</p>
 <label class="f"><span>Ширина подоконника</span><span class="in"><input id="sillSugIn" type="number" inputmode="decimal" min="0" value="${v}"><i>мм</i></span></label>
 <div class="btns"><button class="btn alt" id="sillNo">Оставить ${+S.sd||0}</button><button class="btn" id="sillYes">Применить</button></div><p class="note">Отключить подсказку: «Ещё → Настройки».</p>`)}
function upd(){
 const isS=view.dataset.calc==='s',st=cur(),r=isS?calcSlopes(S):calcNet(M);last=r;lastType=isS?'s':'m';store(isS?'sokol-calc':'sokol-net',st);
 buyCard(r);
 const cc=$('#cut');if(cc)cc.innerHTML=r.cut&&r.cut.length?`<h2>Распил <span class="muted">для бланка 1С</span></h2><table class="cut"><tr><th>Наименование</th><th>Длина</th><th>Кол-во</th></tr>${r.cut.map(c=>c.p.map(([l,q],j)=>`<tr${j?' class="cont"':''}><td>${j?'':esc(c.n)}</td><td>${l}</td><td>${q}</td></tr>`).join('')).join('')}</table>
  <button class="btn w" id="cutOrder">Заявка на распил</button><p class="note">Длины в мм. Наличник: бока + ${num(+S.zEdge||0)} мм, верх и низ + ${num(+S.zEdgeH||0)} мм к размеру проёма. Стартовый: в размер проёма + куски по глубине откоса (по два в одном отрезке).</p>`:'<p class="muted">Нечего пилить</p>';
 if(!isS)document.querySelectorAll('[data-kbe]').forEach(b=>{const ty=b.dataset.kbe;b.querySelector('small').textContent=+M.fw&&+M.fh?`${(+M.fw)-P.net.kbe[ty]}×${(+M.fh)-P.net.kbe.h}`:''});
 if(!isS)M.items.forEach((it,i)=>{const e=$('#nu-'+i);if(e){const u=netUnit(it),pin=document.getElementById(`f-items.${i}.pp`);if(pin)pin.placeholder=u.p;const own=it.pp!==''&&it.pp!=null;e.textContent=(own?`Своя цена ${rub(+it.pp)}. По прайсу было бы `:'По прайсу: ')+`${rub(u.p)} за шт — ${num(u.m2,0)} ₽/м² × ${num(u.a,2)} м²${u.fx?` + крепёж ${rub(u.fx)}`:''}`;$(`#qr-n${i}`)?.classList.toggle('man',own)}});
 extraWorks(st.wq).forEach(w=>{const e=document.getElementById('wc-'+w.key);if(e)e.textContent=rub(w.q*w.p)});
 const mk=r.matClient-r.cost,t=r.total||1;
 $('#res').innerHTML=`<div class="card est"><h2>Смета клиенту</h2>${table(r.client,'Материалы')}${table(r.works,'Работы')}
 <div class="total"><span>Итого для клиента</span><b>${rub(r.total)}</b></div>
 <div class="sec"><div class="bar"><i style="width:${r.cost/t*100}%;background:#6b7a99"></i><i style="width:${Math.max(0,mk)/t*100}%;background:#ffb08a"></i><i style="width:${r.ws/t*100}%;background:var(--acc)"></i></div>
 <div class="legend"><span style="--c:#6b7a99">Закупка ${rub(r.cost)}</span><span style="--c:#ffb08a">Наценка ${rub(mk)}</span><span style="--c:var(--acc)">Работы ${rub(r.ws)}</span></div>
 <div class="profit"><span>Моя прибыль <span class="muted">(наценка + работы)</span></span><b>${rub(r.profit)}</b></div></div>
 <div class="btns"><button class="btn alt" id="showEst">Смета клиенту</button><button class="btn" id="saveCalc">Сохранить</button></div></div>`;
 isS?drawS():drawM();
}
/* Схема: вид из комнаты. Откосы — полоса материала по сторонам проёма. */
function drawS(){
 const svg=$('#pic');if(!svg)return;
 const s=S,what=whatOk(s),sl=['both','s3','s4'].includes(what),si=what==='both'||what==='sill',bal=s.type==='bal',th=bal&&s.thr==='1';
 const mc={sandwich:'#e6ebf1',pvc:'#eef1f5',gkl:'#bfdcc6'}[s.mat],sc='#fbfbfb';
 let ww,wh,dw=0,dh=0;
 if(bal){ww=Math.max(300,+s.ww||0);wh=Math.max(300,+s.wh||0);dw=Math.max(300,+s.dw||0);dh=Math.max(wh,+s.dh||0)}else{ww=Math.max(300,+s.w||0);wh=Math.max(300,+s.h||0)}
 const W=ww+dw,H=Math.max(wh,dh),dl=bal&&s.door==='l';
 const X=x=>dl?W-x:x;
 const wx0=dl?dw:0,dx0=dl?0:ww;
 const dd=sl?Math.max(60,(+s.d||0)*.5):0,ov=+s.ov||0,sh=si?Math.max(70,(+s.sd||0)*.28):0,thh=th?Math.max(50,(+s.td||0)*.28):0,fs=Math.max(W,H)/16,sw=W/300;
 const pad=W*.05+ov,X0=-dd-pad-fs*2.6,Y0=-dd-fs*2,VW=W+2*dd+2*pad+fs*5.2,VH=Math.max(wh+(si?sh+fs*1.5:0),H+thh+(th?fs*1.4:0)+(sl?dd*0:0))+dd+fs*2+fs*.6;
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
 ${dimH(0,W,-dd-fs*.7,`Ш=${bal?(+s.ww||0)+(+s.dw||0):+s.w||0}`,fs)}
 ${dimV(0,wh,(dl?W+dd+fs*.7:-dd-fs*2.2),`Н=${bal?+s.wh||0:+s.h||0}`,fs)}
 ${bal?dimV(0,dh,(dl?-dd-fs*2.2:W+dd+fs*.7),`Н=${+s.dh||0}`,fs):''}`;
}

/* Размерные линии с засечками: подпись привязана к стороне, которую меряем. */
const dimH=(x0,x1,y,t,fs)=>{const k=fs*.35,sw=fs*.08;return `<g stroke="var(--ink)" stroke-width="${sw}"><path d="M${x0},${y}H${x1}M${x0},${y-k}V${y+k*2.5}M${x1},${y-k}V${y+k*2.5}M${x0+k},${y-k}L${x0-k},${y+k}M${x1+k},${y-k}L${x1-k},${y+k}"/></g><text x="${(x0+x1)/2}" y="${y-fs*.3}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="var(--ink)">${t}</text>`};
const dimV=(y0,y1,x,t,fs)=>{const k=fs*.35,sw=fs*.08,ym=(y0+y1)/2;return `<g stroke="var(--ink)" stroke-width="${sw}"><path d="M${x},${y0}V${y1}M${x-k*2.5},${y0}H${x+k}M${x-k*2.5},${y1}H${x+k}M${x-k},${y0+k}L${x+k},${y0-k}M${x-k},${y1+k}L${x+k},${y1-k}"/></g><text x="${x+fs*1.15}" y="${ym}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="var(--ink)" transform="rotate(-90 ${x+fs*1.15} ${ym})" dy="0">${t}</text>`};
function drawM(){
 const svg=$('#pic');if(!svg)return;
 const it0=M.items[0]||newNet(),W=Math.max(200,+it0.w||0),H=Math.max(200,+it0.h||0),imp=false,fw=Math.max(W,H)*.035,fs=Math.max(W,H)/14;
 const fn=String(it0.frame||'').toLowerCase(),col=fn.includes('корич')?'#6b4226':fn.includes('сер')?'#8a9099':'#ffffff';
 svg.setAttribute('viewBox',`${-W*.6} ${-fw*2.2-fs*2} ${W*2.2} ${H+fw*4.4+fs*2.4}`);
 let mesh='';for(let x=fw;x<W-fw;x+=W/14)mesh+=`M${x},${fw}V${H-fw}`;for(let y=fw;y<H-fw;y+=W/14)mesh+=`M${fw},${y}H${W-fw}`;
 svg.innerHTML=`<rect x="${-fw*2.2}" y="${-fw*2.2}" width="${W+fw*4.4}" height="${H+fw*4.4}" rx="${fw*.6}" fill="#c3ccd8"/><rect x="0" y="0" width="${W}" height="${H}" fill="#e8edf3"/><rect x="0" y="0" width="${W}" height="${H}" fill="#7d8796" opacity=".35"/><path d="${mesh}" stroke="#3d4654" stroke-width="${W/500}"/>
 <rect x="${fw/2}" y="${fw/2}" width="${W-fw}" height="${H-fw}" fill="none" stroke="#2b3240" stroke-width="${fw+W/30}"/><rect x="${fw/2}" y="${fw/2}" width="${W-fw}" height="${H-fw}" fill="none" stroke="${col}" stroke-width="${fw}"/>
 ${imp?`<rect x="0" y="${H/2-fw/2}" width="${W}" height="${fw}" fill="${col}"/>`:''}
 ${[[0,0],[W,0],[0,H],[W,H]].map(([x,y])=>`<rect x="${x-fw*.9}" y="${y-fw*.9}" width="${fw*1.8}" height="${fw*1.8}" rx="${fw*.3}" fill="#a0a8b4"/>`).join('')}
 ${dimH(0,W,-fw*2.2-fs*.7,`${+it0.w||0} мм`,fs)}${dimV(0,H,W+fw*2.2+fs*.6,`${+it0.h||0} мм`,fs)}`;
}

/* ---------- смета текстом ---------- */
function estText(r){
 const me=[PR.name,PR.phone,PR.city].filter(Boolean).join(' · '),cl=(lastType==='m'?M:S).client;
 return [`Здравствуйте${cl?', '+cl:''}!`,`Смета: ${r.title}`,'',
  'Материалы:',...r.client.map(x=>`• ${x.n}: ${x.q} ${x.u} — ${rub(x.c)}`),'',
  'Работы:',...r.works.map(x=>`• ${x.n}${x.u?`: ${x.q} ${x.u}`:''} — ${rub(x.c)}`),'',
  `Итого: ${rub(r.total)}`,'',PR.sign,me].filter((x,i,a)=>x!==undefined&&!(x===''&&a[i-1]==='')).join('\n').trim()}
function sheetText(txt,h){open(`<h3>${h}</h3><textarea id="msg" aria-label="Текст сообщения">${esc(txt)}</textarea>
 <div class="btns3"><button class="btn" id="copyMsg">Копировать</button><a class="btn wa" id="waL" href="#" target="_blank" rel="noopener">WhatsApp</a><a class="btn tg" id="tgL" href="#" target="_blank" rel="noopener">Telegram</a></div>
 ${navigator.share?'<button class="btn alt w" id="shareMsg" style="margin-top:8px">Другое приложение…</button>':''}
 ${ANS.length?`<span class="lbl" style="margin-top:12px">Добавить готовый ответ</span><div class="chips wrap">${ANS.map((a,i)=>`<button data-ins="${i}">${esc(a.s)}</button>`).join('')}</div>`:''}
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
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)}
function sheetNew(){open(`<h3>Создать</h3>${tiles(true)}`)}

/* Фото: уменьшаем до 600 px по большей стороне, чтобы помещалось в память браузера. */
function savePhoto(key,file){const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 const old=PH[key];PH[key]=c.toDataURL('image/jpeg',.75);if(store('sokol-photos',PH)){render(true);toast('Фото сохранено')}else{if(old)PH[key]=old;else delete PH[key]}};im.onerror=()=>toast('Не удалось открыть фото');im.src=fr.result};fr.readAsDataURL(file)}

$('#nav').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)setTab(b.dataset.tab)});
$('#back').addEventListener('click',()=>{stack.pop();render()});
$('#eye').addEventListener('click',()=>{PRIV=!PRIV;store('sokol-priv',PRIV);privUI();toast(PRIV?'Закупка и прибыль скрыты':'Закупка и прибыль видны')});
document.addEventListener('click',e=>{
 const t=e.target;
 if(t===ov){close();return}
 const tt=t.closest('[data-toast]');if(tt){toast(tt.dataset.toast);return}
 const nw=t.closest('[data-new]');if(nw){close();if(nw.dataset.new==='net'){const p=M.items[0]||{};Object.assign(M,newM());Object.assign(M.items[0],{frame:p.frame||M.items[0].frame,cloth:p.cloth||M.items[0].cloth,fast:p.fast||M.items[0].fast})}else Object.assign(S,newS(),{type:S.type,what:S.what,mat:S.mat,edge:S.edge,sill:S.sill});tab='home';stack=[nw.dataset.new];render();return}
 const dO=t.closest('[data-decopen]');if(dO){sheetDecor(dO.dataset.decopen);return}
 const dc=t.closest('[data-dec]');if(dc){const k=dc.dataset.dec;S[k]=dc.dataset.g;S[k==='sill'?'sc':'tc']=dc.dataset.n;close();render(true);return}
 const g=t.closest('[data-go]');if(g){close();go(g.dataset.go);return}
 const sb=t.closest('.seg[data-k] button,.pics[data-k] button');
 if(sb){const k=sb.parentElement.dataset.k,v=sb.dataset.v;sb.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===sb));
  const c=view.dataset.calc;
  if(k==='ctab'){catTab=v;render();return}
  if(c==='s'){S[k]=v;if(['type','what','edge','thr'].includes(k))render(true);else upd()}
  else if(c==='m'){if(k.includes('.')){setPath(M,k,v);render(true)}else{M[k]=v;upd()}}
  else if(c==='p'){P[k]=v;savePrice()}
  else if(c==='i'){setPath(P,k,k.endsWith('.fix')?v==='1':v);savePrice()}
  else if(c==='an'){curAns[k]=v;saveAns()}
  return}
 const hi=t.closest('[data-hist]');if(hi){const h=HIST[+hi.dataset.hist];tab='home';if(h.type==='m'){Object.assign(M,newM(),h.s);stack=['net']}else{const hs=clone(h.s);zFix(hs);Object.assign(S,newS(),hs);stack=['slopes']}render();toast('Расчёт открыт, цены — из текущего прайса');return}
 const hd=t.closest('[data-hdel]');if(hd){HIST.splice(+hd.dataset.hdel,1);saveHist();render();toast('Расчёт удалён');return}
 if(t.id==='showEst'){sheetEst();return}
 if(t.id==='estTxt'){sheetText(estText(last),'Смета текстом');return}
 if(t.id==='saveCalc'){const st=cur();HIST.unshift({ts:Date.now(),type:lastType,s:clone(st),title:last.title,client:st.client,total:Math.round(last.total),profit:Math.round(last.profit)});HIST.length=Math.min(HIST.length,100);saveHist();toast('Расчёт сохранён в «Мои расчёты»');return}
 const rmb=t.closest('[data-rm]');if(rmb){const st=cur(),k=rmb.dataset.rm;if(k.startsWith('x_'))st.xm=(st.xm||[]).filter(x=>'x_'+x.id!==k);else{st.rm=st.rm||{};st.rm[k]=1}delete (st.qty||{})[k];upd();toast('Позиция убрана');return}
 const urb=t.closest('[data-unrm]');if(urb){const st=cur();delete (st.rm||{})[urb.dataset.unrm];upd();return}
 if(t.id==='addMat'){sheetAddMat();return}
 const am=t.closest('[data-addm]');if(am){const o=addMatOpts()[+am.dataset.addm];const st=cur();st.xm=st.xm||[];st.xm.push({id:uid(),n:o.n,u:o.u,p:o.p});close();upd();toast('Добавлено: '+o.n);return}
 if(t.id==='addOwn'){const n=$('#xmN').value.trim();if(!n){toast('Впишите название');return}const st=cur();st.xm=st.xm||[];st.xm.push({id:uid(),n,u:$('#xmU').value.trim()||'шт',p:+String($('#xmP').value).replace(',','.')||0});close();upd();toast('Добавлено: '+n);return}
 if(t.id==='cutOrder'){sheetText(cutText(),'Заявка на распил');return}
 if(t.id==='sillYes'){const iv=+String(($('#sillSugIn')||{}).value||'').replace(',','.');const v=iv>0?Math.round(iv):sillSug;S.sd=v;close();render(true);toast('Подоконник '+v+' мм');return}
 if(t.id==='sillNo'){close();return}
 if(t.id==='newCalc'){if(view.dataset.calc==='m')Object.assign(M,newM());else Object.assign(S,newS());render();toast('Поля сброшены');return}
 if(t.id==='addNet'){const p=M.items[M.items.length-1];M.items.push({...newNet(),frame:p.frame,cloth:p.cloth,fast:p.fast});M.qty={};render(true);return}
 const nd=t.closest('[data-ndel]');if(nd){M.items.splice(+nd.dataset.ndel,1);M.qty={};render(true);return}
 const kb=t.closest('[data-kbe]');if(kb){const ty=kb.dataset.kbe;if(!(+M.fw)||!(+M.fh)){toast('Впишите ширину и высоту рамы');return}const w=(+M.fw)-P.net.kbe[ty],h=(+M.fh)-P.net.kbe.h,l=M.items[M.items.length-1],d=newNet();
  if(M.items.length===1&&l.w==d.w&&l.h==d.h&&+l.q===1){l.w=w;l.h=h}else M.items.push({...newNet(),w,h,frame:l.frame,cloth:l.cloth,fast:l.fast});M.qty={};render(true);toast(`Сетка ${w}×${h} добавлена в список`);return}
 if(t.id==='netOrder'){sheetText(netOrderText(),'Заказ сеток поставщику');return}
 /* каталог */
 const itb=t.closest('[data-item]');if(itb){curItem=itemByKey(itb.dataset.item);go('item');return}
 if(t.id==='doneItem'){stack.pop();render();return}
 if(t.id==='delItem'&&curItem&&curItem.del){const [arr,i]=curItem.del;if(arr==='sills'&&P.sills.length<2){toast('Нужен хотя бы один подоконник');return}if(!confirm(`Удалить «${curItem.n}»?`))return;P[arr].splice(i,1);delete PH[curItem.key];delete META[curItem.key];savePrice();saveMeta();store('sokol-photos',PH);stack.pop();render();toast('Удалено');return}
 const rmp=t.closest('[data-rmphoto]');if(rmp){delete PH[rmp.dataset.rmphoto];store('sokol-photos',PH);render(true);toast('Фото убрано');return}
 const addTo=(arr,obj,key)=>{P[arr].push(obj);savePrice();curItem=itemByKey(key);go('item')};
 if(t.id==='addCons'){const id=uid();addTo('cons',{id,n:'Новый расходник',u:'шт',p:0,a:null},'cons_'+id);return}
 if(t.id==='addSill'){const id=uid();addTo('sills',{id,b:'Свой',n:'Новый подоконник',col:'',buy:0,ret:0,cap:0,max:700},'sill_'+id);return}
 if(t.id==='addWork'){const id=uid();addTo('wx',{id,n:'Новая работа',u:'шт',p:0},'wx_'+id);return}
 if(t.id==='reset'){if(!confirm('Вернуть все цены по умолчанию? Ваши цены, свои подоконники, расходники и работы будут заменены. Фото останутся.'))return;Object.keys(P).forEach(k=>delete P[k]);Object.assign(P,clone(DEF));savePrice();render();toast('Цены сброшены');return}
 /* готовые ответы */
 const ac=t.closest('[data-acat]');if(ac){ansCat=ac.dataset.acat;render();return}
 const acp=t.closest('[data-acopy]');if(acp){copy(ANS[+acp.dataset.acopy].t).then(()=>toast('Скопировано')).catch(()=>toast('Не удалось скопировать'));return}
 const aed=t.closest('[data-aedit]');if(aed){curAns=ANS[+aed.dataset.aedit];go('ans');return}
 const asd=t.closest('[data-asend]');if(asd){sheetText(ANS[+asd.dataset.asend].t,'Ответ клиенту');return}
 if(t.id==='newAns'){curAns={c:'Другое',s:'Новый вопрос',t:''};ANS.push(curAns);saveAns();go('ans');return}
 if(t.id==='saveAnsB'){saveAns();stack.pop();render();toast('Ответ сохранён');return}
 if(t.id==='delAns'){if(!confirm('Удалить этот ответ?'))return;ANS.splice(ANS.indexOf(curAns),1);saveAns();stack.pop();render();toast('Ответ удалён');return}
 const ins=t.closest('[data-ins]');if(ins){const m=$('#msg');m.value=m.value.replace(/\s*$/,'')+'\n\n'+ANS[+ins.dataset.ins].t;msgLinks();toast('Ответ добавлен в сообщение');return}
 if(t.id==='copyMsg'){copy($('#msg').value).then(()=>toast('Скопировано, вставьте в любой мессенджер')).catch(()=>toast('Не удалось скопировать, выделите текст вручную'));return}
 if(t.id==='shareMsg'){navigator.share({text:$('#msg').value}).catch(()=>{});return}
 if(t.id==='doInstall'&&installEvt){installEvt.prompt();installEvt=null;return}
});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.k==='d'&&view.dataset.calc==='s')sillSuggest();if(t.dataset.photo&&t.files&&t.files[0])savePhoto(t.dataset.photo,t.files[0])});
sh.addEventListener('input',e=>{if(e.target.id==='msg')msgLinks();if(e.target.id==='decQ'){const q=e.target.value.trim().toLowerCase();sh.querySelectorAll('[data-dec]').forEach(b=>b.hidden=!!q&&!b.dataset.s.includes(q));sh.querySelectorAll('[data-sg]').forEach(g=>g.hidden=![...g.querySelectorAll('[data-dec]')].some(b=>!b.hidden));sh.querySelectorAll('.dgb').forEach(h=>{let n=h.nextElementSibling,vis=false;while(n&&!n.classList.contains('dgb')){if(!n.hidden)vis=true;n=n.nextElementSibling}h.hidden=!vis})}});
const numv=t=>t.value===''?0:+String(t.value).replace(',','.')||0;
view.addEventListener('input',e=>{const t=e.target,c=view.dataset.calc;
 if(t.dataset.q){const st=cur(),q=t.dataset.q;if(t.value==='')delete st.qty[q];else st.qty[q]=numv(t);upd();return}
 if(t.dataset.w){const st=cur();if(t.value===''||numv(t)===0)delete st.wq[t.dataset.w];else st.wq[t.dataset.w]=numv(t);upd();return}
 const k=t.dataset.k;if(!k)return;const v=t.type==='number'?(t.dataset.opt&&t.value===''?'':numv(t)):t.value;
 if(c==='i'){if(k.startsWith('meta.')){setPath(META,k.slice(5),v);saveMeta()}else{setPath(P,k,v);savePrice()}return}
 if(k==='sill'||k==='thrId'){const n=$('#sp-'+k);if(n)n.innerHTML=sillPh(t.value)}
 if(c==='s'){S[k]=v;upd()}else if(c==='m'){if(k.includes('.'))setPath(M,k,v);else M[k]=v;upd()}else if(c==='p'){P[k]=v;savePrice()}else if(c==='pr'){PR[k]=v;store('sokol-profile',PR)}else if(c==='an'&&curAns){curAns[k]=t.value;saveAns()}
});
view.addEventListener('focusin',e=>{if(e.target.type==='number')setTimeout(()=>e.target.select(),0)});
sh.addEventListener('focusin',e=>{if(e.target.type==='number')setTimeout(()=>e.target.select(),0)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!ov.hidden)close()});

/* ---------- установка как приложение ---------- */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e});
/* Обновления: новый service worker сразу берёт управление — перезагружаем страницу один раз.
   Плюс проверяем version.json при запуске и при возвращении в приложение. */
if('serviceWorker' in navigator&&location.protocol==='https:'){
 const had=!!navigator.serviceWorker.controller;let reloaded=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!reloaded){reloaded=true;location.reload()}});
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{reg.update();addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update()})}).catch(()=>{});
}
async function checkVersion(){try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});const v=(await r.json()).version;if(v&&v!==VERSION)showUpdate(v)}catch(e){}}
function showUpdate(v){if($('#upd'))return;const b=document.createElement('button');b.id='upd';b.className='updbar';b.textContent=`Вышла версия ${v} — нажмите, чтобы обновить`;
 b.onclick=async()=>{b.textContent='Обновляю…';try{const rs=await navigator.serviceWorker?.getRegistrations?.()||[];await Promise.all(rs.map(r=>r.unregister()));const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch(e){}location.reload()};
 $('#app').prepend(b)}
if(location.protocol==='https:'){checkVersion();addEventListener('visibilitychange',()=>{if(!document.hidden)checkVersion()})}

/* ---------- v1.6: заказы, клиенты, замеры с фото ----------
   Всё хранится только в этом телефоне: заказы и клиенты — в localStorage, фото замеров — в IndexedDB (там больше места). */
const CLI=load('sokol-clients')||[];
const ORD=load('sokol-orders')||[];
const MZ=load('sokol-meas')||[];
const saveCli=()=>store('sokol-clients',CLI),saveOrd=()=>store('sokol-orders',ORD),saveMz=()=>store('sokol-meas',MZ);
const OST=[['zamer','Замер','st0'],['agree','Согласование','st1'],['mont','Монтаж','st2'],['done','Готово','st3']];
const ost=k=>OST.find(x=>x[0]===k)||OST[0];
const MST={draft:['Не отправлен','stD'],wait:['На просчёте','st1'],ready:['Расчёт готов','st3'],sent:['КП отправлено','st0']};
const MON=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const MONS=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pdate=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const dshort=s=>{if(!s)return '';const d=pdate(s);return d.getDate()+' '+MONS[d.getMonth()]};
const dts=ts=>{const d=new Date(ts);return d.getDate()+' '+MONS[d.getMonth()]};
const cliById=id=>CLI.find(c=>c.id===id);
const cliName=id=>(cliById(id)||{}).name||'Без имени';
const digits=p=>{let d=String(p||'').replace(/\D/g,'');if(d.length===11&&d[0]==='8')d='7'+d.slice(1);if(d.length===10)d='7'+d;return d};
const cliOrders=id=>ORD.filter(o=>o.cid===id),cliMz=id=>MZ.filter(m=>m.cid===id);
/* Клиент по имени: если такой уже есть — берём его, иначе создаём. Телефон и адрес дописываем, если они новые. */
function cliResolve(name,phone,addr,cid){name=String(name||'').trim();phone=String(phone||'').trim();addr=String(addr||'').trim();if(!name&&!phone)return '';
 let c=cid&&cliById(cid);if(c&&name&&c.name.trim().toLowerCase()!==name.toLowerCase())c=null;
 if(!c&&name)c=CLI.find(x=>x.name.trim().toLowerCase()===name.toLowerCase());
 if(!c&&phone)c=CLI.find(x=>digits(x.phone)&&digits(x.phone)===digits(phone));
 if(!c){c={id:uid(),name:name||phone,phone:'',addr:'',note:'',ts:Date.now()};CLI.unshift(c)}
 if(phone)c.phone=phone;if(addr)c.addr=addr;saveCli();return c.id}
const cliList=()=>`<datalist id="cliL">${CLI.map(c=>`<option value="${esc(c.name)}">`).join('')}</datalist>`;

/* ---------- фото в IndexedDB ---------- */
const IDB=(()=>{let p;const db=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('sokol',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 const tx=(m,f)=>db().then(d=>new Promise((res,rej)=>{const t=d.transaction('f',m),q=f(t.objectStore('f'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}));
 return{get:k=>tx('readonly',s=>s.get(k)),put:(k,v)=>tx('readwrite',s=>s.put(v,k)),del:k=>tx('readwrite',s=>s.delete(k))}})();
const BLOB={},URLS={};
const fileOf=k=>BLOB[k]?BLOB[k]:IDB.get(k).then(v=>{if(v)BLOB[k]=v;return v});
/* Картинки с data-idb подгружаем после отрисовки. */
function hyd(root){root.querySelectorAll('[data-idb]').forEach(el=>{const k=el.dataset.idb;
 const set=u=>{if(el.tagName==='IMG')el.src=u;else el.href=u};
 if(URLS[k]){set(URLS[k]);return}
 Promise.resolve(fileOf(k)).then(b=>{if(!b)return;URLS[k]=URLS[k]||URL.createObjectURL(b.blob||b);set(URLS[k])}).catch(()=>{})})}
function dropFile(k){delete BLOB[k];if(URLS[k]){URL.revokeObjectURL(URLS[k]);delete URLS[k]}IDB.del(k).catch(()=>{})}
/* Фото листка с замером: до 1600 px по большей стороне — цифры остаются читаемыми. */
function shrink(file,max=1600){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();
 im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?res(b):rej(),'image/jpeg',.82)};
 im.onerror=()=>{URL.revokeObjectURL(u);rej()};im.src=u})}

/* ---------- состояние экранов ---------- */
let ordView='list',ordFilt='all',calM=null,calSel=iso(new Date()),cliQ='',curO=null,curC=null,curM=null;
const newOrder=o=>Object.assign({id:uid(),cid:'',name:'',phone:'',addr:'',date:iso(new Date()),time:'',what:'',sum:'',status:'zamer',note:'',calc:null,ts:Date.now()},o||{});
function editOrder(o){const c=o.cid&&cliById(o.cid);curO=clone(o);if(c){curO.name=c.name;curO.phone=c.phone;curO.addr=c.addr}go('order')}
function editMz(m){curM=m;go('mz')}
function newMz(cid){const c=cid&&cliById(cid);const m={id:uid(),cid:cid||'',name:c?c.name:'',phone:c?c.phone:'',addr:c?c.addr:'',photos:[],mont:'1',slopes:'1',sills:'0',comment:'',status:'draft',ts:Date.now(),sent:0,kp:null};MZ.unshift(m);saveMz();editMz(m)}
const isEmptyMz=m=>m.status==='draft'&&!m.photos.length&&!m.name&&!m.phone&&!m.comment;
function cleanMz(){for(let i=MZ.length-1;i>=0;i--)if(isEmptyMz(MZ[i])&&MZ[i]!==curM)MZ.splice(i,1);saveMz()}

const ordSort=a=>a.slice().sort((x,y)=>{const dx=x.status==='done',dy=y.status==='done';if(dx!==dy)return dx?1:-1;
 const kx=(x.date||'9999')+(x.time||''),ky=(y.date||'9999')+(y.time||'');return dx?ky.localeCompare(kx):kx.localeCompare(ky)});
const ordRow=o=>{const s=ost(o.status),d=o.date&&pdate(o.date);return `<button class="item" data-ord="${esc(o.id)}"><span class="date">${d?`${d.getDate()}<small>${MONS[d.getMonth()]}</small>`:'—'}</span>
 <span class="t"><b>${esc(o.cid?cliName(o.cid):(o.name||'Без имени'))}</b><span class="muted">${esc([o.time,o.what].filter(Boolean).join(' · ')||'Без описания')}</span><br><span class="st ${s[2]}">${s[1]}</span></span>
 <span class="r">${+o.sum?rub(+o.sum):'—'}</span></button>`};
const mzThumb=m=>m.photos[0]?`<span class="ph mzt"><img alt="" data-idb="${esc(m.photos[0])}"></span>`:`<span class="ph mzt">${PLACEHOLDER}</span>`;
const mzBadge=m=>{const s=MST[m.status]||MST.draft;return `<span class="st ${s[1]}">${s[0]}${m.kp&&m.kp.no&&m.status!=='wait'?' · КП № '+esc(m.kp.no):''}</span>`};
const mzRow=m=>`<button class="item" data-mz="${esc(m.id)}">${mzThumb(m)}<span class="t"><b>${esc(m.cid?cliName(m.cid):(m.name||'Клиент не указан'))}</b><span class="muted">${dts(m.sent||m.ts)} · фото: ${m.photos.length}</span><br>${mzBadge(m)}</span><span class="chev">›</span></button>`;
const callBtns=(phone,addr)=>{const d=digits(phone);return (d||addr)?`<div class="btns3 cbt">${d?`<a class="btn alt" href="tel:+${d}">Позвонить</a><a class="btn wa" href="https://wa.me/${d}" target="_blank" rel="noopener">WhatsApp</a>`:''}${addr?`<a class="btn alt" href="https://yandex.ru/maps/?text=${encodeURIComponent(addr)}" target="_blank" rel="noopener">На карте</a>`:''}</div>`:''};
const efld=(k,l,v,t='text',ph='',extra='')=>`<label class="f"><span>${l}</span><span class="in"><input data-e="${k}" type="${t}" value="${esc(v)}" ${ph?`placeholder="${esc(ph)}"`:''} ${t==='number'?'inputmode="decimal" min="0"':''} ${extra}>${t==='number'?'<i>₽</i>':''}</span></label>`;
const eseg=(k,opts,v)=>`<div class="seg" data-e2="${k}">${opts.map(([a,l])=>`<button type="button" data-v="${esc(a)}" class="${a==v?'on':''}">${l}</button>`).join('')}</div>`;

function calendar(){const t=new Date(),m=calM||new Date(t.getFullYear(),t.getMonth(),1),first=(m.getDay()+6)%7,start=new Date(m.getFullYear(),m.getMonth(),1-first),today=iso(t);
 const by={};ORD.forEach(o=>{if(o.date)(by[o.date]=by[o.date]||[]).push(o)});
 let cells='';for(let i=0;i<42;i++){const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),k=iso(d),n=(by[k]||[]).length;
  if(i===35&&d.getMonth()!==m.getMonth())break;
  cells+=`<button data-day="${k}" class="${d.getMonth()!==m.getMonth()?'o ':''}${k===today?'td ':''}${k===calSel?'sel':''}">${d.getDate()}${n?`<i>${'<b></b>'.repeat(Math.min(3,n))}</i>`:''}</button>`}
 const list=ordSort(by[calSel]||[]);
 return `<div class="card"><div class="mh"><button data-calm="-1" aria-label="Прошлый месяц">‹</button><b>${MON[m.getMonth()][0].toUpperCase()+MON[m.getMonth()].slice(1)} ${m.getFullYear()}</b><button data-calm="1" aria-label="Следующий месяц">›</button></div>
 <div class="cal">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=>`<span class="h">${x}</span>`).join('')}${cells}</div></div>
 ${card(esc(dshort(calSel)),list.length?`<div class="list">${list.map(ordRow).join('')}</div>`:'<p class="muted" style="margin:0">На этот день заказов нет.</p>')}
 <button class="btn w" data-neword="${calSel}">+ Заказ на ${esc(dshort(calSel))}</button>`}

Object.assign(TITLES,{order:'Заказ',client:'Клиент',meas:'Окна · замеры',mz:'Замер'});
Object.assign(SCREENS,{
orders(){const cnt=k=>ORD.filter(o=>o.status===k).length;
 const head=`<div class="seg" data-ov>${[['list','Список'],['cal','Календарь']].map(([a,l])=>`<button type="button" data-ov="${a}" class="${a===ordView?'on':''}">${l}</button>`).join('')}</div>`;
 if(ordView==='cal')return head+calendar();
 const list=ordSort(ordFilt==='all'?ORD:ORD.filter(o=>o.status===ordFilt));
 return head+`<div class="chips"><button data-of="all" class="${ordFilt==='all'?'on':''}">Все · ${ORD.length}</button>${OST.map(([k,l])=>`<button data-of="${k}" class="${ordFilt===k?'on':''}">${l} · ${cnt(k)}</button>`).join('')}</div>
 ${list.length?card('',`<div class="list">${list.map(ordRow).join('')}</div>`):card('',`<p class="muted" style="margin:0">${ORD.length?'Заказов с таким статусом нет.':'Заказов пока нет. Добавьте первый: клиент, дата монтажа, что делаем и сумма. Сумму можно взять из сохранённого расчёта.'}</p>`)}
 <button class="btn w" data-neword="">+ Новый заказ</button>`},
order(){const o=curO;if(!o)return '<p class="muted">Заказ не найден</p>';const isNew=!ORD.some(x=>x.id===o.id);
 return `${cliList()}<div class="card">${efld('name','Клиент',o.name,'text','Имя или организация','list="cliL" autocomplete="off"')}
 <div class="grid2">${efld('phone','Телефон',o.phone,'tel','+7')}${efld('addr','Адрес',o.addr,'text','Улица, дом')}</div>${callBtns(o.phone,o.addr)}</div>
 <div class="card"><div class="grid2"><label class="f"><span>Дата монтажа</span><span class="in"><input data-e="date" type="date" value="${esc(o.date)}"></span></label><label class="f"><span>Время</span><span class="in"><input data-e="time" type="time" value="${esc(o.time)}"></span></label></div>
 ${efld('what','Что делаем',o.what,'text','Откосы 3 окна, подоконники')}
 ${efld('sum','Сумма для клиента',o.sum,'number','0')}
 <button class="btn alt w" id="ordCalc" style="margin-bottom:12px">${o.calc?'Заменить расчёт':'Взять сумму из сохранённого расчёта'}</button>
 ${o.calc?`<div class="item" style="padding-top:0"><span class="t"><b>Расчёт: ${esc(o.calc.title)}</b><span class="muted">${rub(o.calc.total)}</span></span><button class="btn alt" id="ordCalcOpen" style="min-height:40px">Открыть</button></div>`:''}
 ${o.kpId?'<button class="btn alt w" id="ordKpOpen" style="margin-bottom:12px">Открыть КП</button>':''}<span class="lbl">Статус</span>${eseg('status',OST.map(x=>[x[0],x[1]]),o.status)}
 <span class="lbl">Заметка</span><textarea data-e="note" style="min-height:90px" placeholder="Этаж, домофон, что взять с собой">${esc(o.note)}</textarea>
 <div class="btns">${isNew?'<span></span>':'<button class="btn alt danger" id="ordDel">Удалить</button>'}<button class="btn" id="ordSave">Сохранить</button></div></div>`},
clients(){const q=cliQ.trim().toLowerCase(),list=CLI.filter(c=>!q||[c.name,c.phone,c.addr].join(' ').toLowerCase().includes(q)||digits(c.phone).includes(q.replace(/\D/g,'')||'@'));
 return `<input class="dsearch" id="cliQ" type="search" placeholder="Поиск по имени, телефону, адресу" value="${esc(cliQ)}" autocomplete="off">
 <div id="cliRes">${cliRows(list)}</div><button class="btn w" id="cliNew">+ Новый клиент</button>
 <p class="note">Клиенты добавляются сами, когда вы сохраняете заказ или замер с именем клиента.</p>`},
client(){const c=curC&&cliById(curC);if(!c)return '<p class="muted">Клиент не найден</p>';const os=ordSort(cliOrders(c.id)),ms=cliMz(c.id);
 return `<div class="card"><div class="item" style="padding-top:0;border:0"><span class="ava">${esc((c.name||'?').trim()[0]||'?').toUpperCase()}</span><span class="t"><b style="font-size:18px">${esc(c.name)}</b><span class="muted">${esc(c.phone||'Телефон не указан')}</span></span></div>
 ${callBtns(c.phone,c.addr)}</div>
 <div class="card">${efld('name','Имя или организация',c.name)}<div class="grid2">${efld('phone','Телефон',c.phone,'tel','+7')}${efld('addr','Адрес',c.addr)}</div>
 <span class="lbl">Заметка</span><textarea data-e="note" style="min-height:80px" placeholder="Например: звонить после 18:00">${esc(c.note)}</textarea><p class="note">Изменения сохраняются сразу.</p></div>
 ${card('Заказы · '+os.length,os.length?`<div class="list">${os.map(ordRow).join('')}</div>`:'<p class="muted" style="margin:0">Заказов пока нет.</p>')}
 ${ms.length?card('Замеры · '+ms.length,`<div class="list">${ms.map(mzRow).join('')}</div>`):''}
 <div class="btns"><button class="btn" data-neword="" data-cid="${esc(c.id)}">+ Заказ</button><button class="btn alt" data-newmz="${esc(c.id)}">+ Замер на просчёт</button></div>
 <button class="btn alt danger w" id="cliDel" style="margin-top:8px">Удалить клиента</button>`},
meas(){cleanMz();return `<div class="card"><div class="steps3"><div><b>1</b>Фото замера с листка</div><div><b>2</b>Менеджер считает и шлёт КП</div><div><b>3</b>Отмечаете «Расчёт пришёл» и отправляете клиенту</div></div></div>
 <button class="btn w" data-newmz="">+ Новый замер на просчёт</button>
 ${card('Мои замеры',MZ.length?`<div class="list">${MZ.map(mzRow).join('')}</div>`:'<p class="muted" style="margin:0">Замеров пока нет. Сфотографируйте листок с размерами и отправьте менеджеру.</p>','mzc')}`},
mz(){const m=curM;if(!m||!MZ.includes(m))return '<p class="muted">Замер не найден</p>';
 const ph=m.photos.map((k,i)=>`<div class="mzp"><button class="mzimg" data-mzview="${esc(k)}"><img alt="Фото ${i+1}" data-idb="${esc(k)}"></button>${m.status==='draft'?`<button class="lnk" data-mzrm="${i}">Фото ${i+1} · убрать</button>`:''}</div>`).join('');
 if(m.status==='draft')return `${cliList()}<div class="card">${efld('name','Клиент',m.name,'text','Имя клиента','list="cliL" autocomplete="off"')}
 <div class="grid2">${efld('phone','Телефон',m.phone,'tel','+7')}${efld('addr','Адрес',m.addr)}</div>
 <span class="lbl">Фото замера</span><div class="mzps">${ph}<label class="mzadd"><input type="file" accept="image/*" multiple data-mzadd="1">+ Фото листка</label></div>
 <p class="note">Можно снять камерой или выбрать из галереи, сразу несколько.</p>
 <span class="lbl">Что ещё посчитать</span>${eseg('mont',[['1','С монтажом'],['0','Без монтажа']],m.mont)}${eseg('slopes',[['1','Откосы'],['0','Без откосов']],m.slopes)}${eseg('sills',[['1','Подоконники'],['0','Без подоконников']],m.sills)}
 <span class="lbl">Комментарий для менеджера</span><textarea data-e="comment" style="min-height:100px" placeholder="2 окна в зале, верх П/О. Монтаж и откосы.">${esc(m.comment)}</textarea>
 <button class="btn w" id="mzSend" style="margin-top:12px">Отправить на просчёт</button>
 <p class="note">Откроется выбор мессенджера: фото и текст уйдут менеджеру одним сообщением. Замер сохраняется в телефоне сразу.</p>
 <button class="btn alt danger w" id="mzDel">Удалить замер</button></div>`;
 const k=m.kp||{},opts=[m.mont==='1'?'с монтажом':'без монтажа',m.slopes==='1'?'откосы':'без откосов',m.sills==='1'?'подоконники':'без подоконников'].join(', ');
 return `<div class="card">${mzBadge(m)}<h2 style="margin:8px 0 2px">${esc(m.cid?cliName(m.cid):(m.name||'Клиент не указан'))}</h2><p class="muted" style="margin:0 0 10px">Отправлено ${dts(m.sent||m.ts)} · ${opts}</p>
 ${m.comment?`<p style="margin:0 0 10px;white-space:pre-line">${esc(m.comment)}</p>`:''}<div class="mzps">${ph}</div>
 <button class="btn alt w" id="mzResend" style="margin-top:10px">Отправить менеджеру ещё раз</button></div>
 ${m.status==='wait'?`<div class="card"><h2>Ждём расчёт</h2><p class="muted" style="margin:0 0 12px">Менеджер получил фото. Когда он пришлёт КП в мессенджер, нажмите кнопку ниже и впишите номер КП и сумму.</p><button class="btn w" id="mzReady">Расчёт пришёл</button></div>`
 :`<div class="card est"><h2>Расчёт от менеджера</h2><p style="margin:0 0 6px">${k.no?'КП № '+esc(k.no):'КП'}${k.date?' от '+esc(pdate(k.date).toLocaleDateString('ru-RU')):''}${k.file?` · <a data-idb="${esc(k.file)}" download="${esc(k.fname||'КП')}" target="_blank" style="color:#9cc4ff">${esc(k.fname||'файл')}</a>`:''}</p>
 ${+k.buy?`<p class="sec" style="margin:0 0 6px">Закупка: <b>${rub(+k.buy)}</b></p>`:''}${+k.client?`<p style="margin:0 0 6px">Клиенту: <b>${rub(+k.client)}</b></p>`:''}
 <button class="btn w" id="mzKp" style="margin:6px 0 0">${k.kpId&&KPS.some(x=>x.id===k.kpId)?'Открыть моё КП':'Оформить КП от своего имени'}</button><div class="btns"><button class="btn alt" id="mzReady">Изменить</button>${m.status==='ready'?'<button class="btn" id="mzSent">КП отправлено клиенту</button>':'<button class="btn" id="mzOrder">Создать заказ</button>'}</div>
 ${m.status==='ready'?'<button class="btn alt w" id="mzOrder" style="margin-top:8px">Создать заказ</button>':''}</div>`}
 <button class="btn alt danger w" id="mzDel">Удалить замер</button>`}
});
const cliRows=list=>list.length?card('',`<div class="list">${list.map(c=>{const n=cliOrders(c.id).length;return `<button class="item" data-cli="${esc(c.id)}"><span class="ava">${esc((c.name||'?').trim()[0]||'?').toUpperCase()}</span><span class="t"><b>${esc(c.name)}</b><span class="muted">${esc(c.phone||c.addr||'')}</span></span><span class="muted">${n?n+' зак.':''}</span></button>`}).join('')}</div>`)
 :card('',`<p class="muted" style="margin:0">${CLI.length?'Никого не нашли.':'Клиентов пока нет.'}</p>`);

/* Текст для менеджера: клиент, что считать, комментарий. */
function mzText(m){const c=m.cid&&cliById(m.cid);return ['Замер на просчёт',`Клиент: ${c?c.name:(m.name||'—')}`,(c?c.phone:m.phone)?`Телефон: ${c?c.phone:m.phone}`:'',(c?c.addr:m.addr)?`Адрес: ${c?c.addr:m.addr}`:'',
 `Посчитать: ${[m.mont==='1'?'с монтажом':'без монтажа',m.slopes==='1'?'откосы':'без откосов',m.sills==='1'?'подоконники':'без подоконников'].join(', ')}`,m.comment?'Комментарий: '+m.comment:'',`Фото: ${m.photos.length}`,
 PR.name||PR.phone?'\n'+[PR.name,PR.phone].filter(Boolean).join(', '):''].filter(Boolean).join('\n')}
/* Отправка: фото + текст через «Поделиться» телефона. Если телефон не умеет делиться файлами — копируем текст. */
function mzShare(m){const fs=m.photos.map((k,i)=>{const b=BLOB[k];return b?new File([b],`zamer-${i+1}.jpg`,{type:'image/jpeg'}):null});const txt=mzText(m);
 const mark=()=>{if(m.status==='draft'){m.status='wait';m.sent=Date.now()}saveMz();render()};
 if(fs.length&&fs.every(Boolean)&&navigator.canShare&&navigator.canShare({files:fs})){navigator.share({files:fs,text:txt,title:'Замер на просчёт'}).then(()=>{mark();toast('Отправлено, ждём расчёт')}).catch(e=>{if(e&&e.name==='AbortError')return;mark();sheetText(txt,'Текст для менеджера')});return}
 mark();sheetText(txt,'Текст для менеджера');setTimeout(()=>{const n=document.createElement('p');n.className='note';n.textContent=m.photos.length?'Этот телефон не умеет отправлять фото из приложения. Отправьте текст, а фото приложите из галереи.':'';sh.append(n)},0)}
function sheetReady(m){const k=m.kp||{};open(`<h3>Расчёт от менеджера</h3><div class="grid2"><label class="f"><span>Номер КП</span><span class="in"><input id="kpNo" type="text" value="${esc(k.no||'')}" placeholder="460"></span></label><label class="f"><span>Дата КП</span><span class="in"><input id="kpDate" type="date" value="${esc(k.date||iso(new Date()))}"></span></label></div>
 <div class="grid2"><label class="f"><span>Закупка (от менеджера)</span><span class="in"><input id="kpBuy" type="number" inputmode="decimal" min="0" value="${esc(k.buy||'')}"><i>₽</i></span></label><label class="f"><span>Цена клиенту</span><span class="in"><input id="kpCli" type="number" inputmode="decimal" min="0" value="${esc(k.client||'')}"><i>₽</i></span></label></div>
 <label class="btn alt w upl" style="margin-bottom:8px">${k.file?'Заменить файл КП':'Прикрепить файл КП (PDF или фото)'}<input type="file" accept="application/pdf,image/*" id="kpFile"></label><p class="note" id="kpFn">${k.fname?'Файл: '+esc(k.fname):'Необязательно. Файл хранится в телефоне.'}</p>
 <button class="btn w" id="kpSave">Сохранить</button>`)}
let kpPick=null;

document.addEventListener('click',e=>{const t=e.target;
 const ovb=t.closest('[data-ov]');if(ovb&&ovb.dataset.ov){ordView=ovb.dataset.ov;render();return}
 const of=t.closest('[data-of]');if(of){ordFilt=of.dataset.of;render();return}
 const cm=t.closest('[data-calm]');if(cm){const b=calM||new Date(new Date().getFullYear(),new Date().getMonth(),1);calM=new Date(b.getFullYear(),b.getMonth()+ +cm.dataset.calm,1);render(true);return}
 const dy=t.closest('[data-day]');if(dy){calSel=dy.dataset.day;const d=pdate(calSel),b=calM||new Date();if(d.getMonth()!==b.getMonth()||d.getFullYear()!==b.getFullYear())calM=new Date(d.getFullYear(),d.getMonth(),1);render(true);return}
 const no=t.closest('[data-neword]');if(no){close();const c=no.dataset.cid&&cliById(no.dataset.cid);curO=newOrder({date:no.dataset.neword||iso(new Date())});if(c)Object.assign(curO,{cid:c.id,name:c.name,phone:c.phone,addr:c.addr});go('order');return}
 const ob=t.closest('[data-ord]');if(ob){const o=ORD.find(x=>x.id===ob.dataset.ord);if(o)editOrder(o);return}
 const e2=t.closest('.seg[data-e2] button');if(e2){const k=e2.parentElement.dataset.e2,v=e2.dataset.v;e2.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===e2));
  const scr=stack[stack.length-1];if(scr==='order'&&curO)curO[k]=v;else if(scr==='mz'&&curM){curM[k]=v;saveMz()}return}
 if(t.id==='ordSave'){const o=curO;o.cid=cliResolve(o.name,o.phone,o.addr,o.cid);const keep={...o};delete keep.name;delete keep.phone;delete keep.addr;if(!o.cid){keep.name=o.name}
  const i=ORD.findIndex(x=>x.id===o.id);if(i<0)ORD.push(keep);else ORD[i]=keep;saveOrd();calSel=o.date||calSel;if(o.date){const d=pdate(o.date);calM=new Date(d.getFullYear(),d.getMonth(),1)}stack.pop();render();toast('Заказ сохранён');return}
 if(t.id==='ordDel'){if(!confirm('Удалить этот заказ?'))return;const i=ORD.findIndex(x=>x.id===curO.id);if(i>=0)ORD.splice(i,1);saveOrd();stack.pop();render();toast('Заказ удалён');return}
 if(t.id==='ordCalc'){if(!HIST.length){toast('Сохранённых расчётов нет. Посчитайте и нажмите «Сохранить».');return}
  open(`<h3>Какой расчёт взять?</h3><div class="list">${HIST.map((h,i)=>`<button class="item" data-ohist="${i}"><span class="t"><b>${esc(h.client||h.title)}</b><span class="muted">${h.client?esc(h.title)+' · ':''}${dstr(h.ts)}</span></span><span class="r">${rub(h.total)}</span></button>`).join('')}</div>`);return}
 const oh=t.closest('[data-ohist]');if(oh&&curO){const h=HIST[+oh.dataset.ohist];curO.calc={type:h.type,s:clone(h.s),title:h.title,total:h.total};curO.sum=h.total;if(!curO.what)curO.what=h.title;if(!curO.name&&h.client)curO.name=h.client;close();render(true);toast('Сумма из расчёта: '+rub(h.total));return}
 if(t.id==='ordCalcOpen'&&curO&&curO.calc){const h=curO.calc;tab='home';if(h.type==='m'){Object.assign(M,newM(),clone(h.s));stack=['net']}else{const hs=clone(h.s);zFix(hs);Object.assign(S,newS(),hs);stack=['slopes']}render();toast('Расчёт открыт, цены — из текущего прайса');return}
 const cb=t.closest('[data-cli]');if(cb){curC=cb.dataset.cli;go('client');return}
 if(t.id==='cliNew'){const c={id:uid(),name:'Новый клиент',phone:'',addr:'',note:'',ts:Date.now()};CLI.unshift(c);saveCli();curC=c.id;go('client');setTimeout(()=>{const i=view.querySelector('[data-e=name]');if(i){i.focus();i.select()}},50);return}
 if(t.id==='cliDel'){const c=cliById(curC);if(!c)return;if(cliOrders(c.id).length||cliMz(c.id).length){toast('Сначала удалите заказы и замеры этого клиента');return}if(!confirm(`Удалить клиента «${c.name}»?`))return;CLI.splice(CLI.indexOf(c),1);saveCli();stack.pop();render();toast('Клиент удалён');return}
 const nm2=t.closest('[data-newmz]');if(nm2){close();newMz(nm2.dataset.newmz);return}
 const mb=t.closest('[data-mz]');if(mb){const m=MZ.find(x=>x.id===mb.dataset.mz);if(m)editMz(m);return}
 const mr=t.closest('[data-mzrm]');if(mr&&curM){const k=curM.photos.splice(+mr.dataset.mzrm,1)[0];dropFile(k);saveMz();render(true);return}
 const mv=t.closest('[data-mzview]');if(mv){open(`<img class="mzfull" alt="Фото замера" data-idb="${esc(mv.dataset.mzview)}">`);hyd(sh);return}
 if(t.id==='mzSend'&&curM){const m=curM;if(!m.photos.length&&!m.comment.trim()){toast('Добавьте фото листка или комментарий');return}if(!(m.name||'').trim()){toast('Впишите имя клиента');return}
  m.cid=cliResolve(m.name,m.phone,m.addr,m.cid);saveMz();mzShare(m);return}
 if(t.id==='mzResend'&&curM){mzShare(curM);return}
 if(t.id==='mzReady'&&curM){kpPick=null;sheetReady(curM);return}
 if(t.id==='kpSave'&&curM){const m=curM,k=m.kp||{};k.no=$('#kpNo').value.trim();k.date=$('#kpDate').value;k.buy=$('#kpBuy').value;k.client=$('#kpCli').value;
  const fin=()=>{m.kp=k;if(m.status==='wait')m.status='ready';saveMz();close();render();toast('Расчёт сохранён')};
  if(kpPick){const key='kp_'+m.id+'_'+Date.now(),f=kpPick;IDB.put(key,f).then(()=>{if(k.file)dropFile(k.file);k.file=key;k.fname=f.name||'КП';BLOB[key]=f;fin()}).catch(()=>toast('Не удалось сохранить файл: мало памяти'));return}
  fin();return}
 if(t.id==='mzSent'&&curM){curM.status='sent';saveMz();render();toast('Отмечено: КП отправлено клиенту');return}
 if(t.id==='mzOrder'&&curM){const m=curM,c=m.cid&&cliById(m.cid);curO=newOrder({status:'agree',what:'Окна'+(m.kp&&m.kp.no?', КП № '+m.kp.no:''),sum:(m.kp&&+m.kp.client)||''});if(c)Object.assign(curO,{cid:c.id,name:c.name,phone:c.phone,addr:c.addr});go('order');return}
 if(t.id==='mzDel'&&curM){if(!confirm('Удалить этот замер вместе с фото?'))return;const m=curM;m.photos.forEach(dropFile);if(m.kp&&m.kp.file)dropFile(m.kp.file);MZ.splice(MZ.indexOf(m),1);saveMz();curM=null;stack.pop();render();toast('Замер удалён');return}
});
view.addEventListener('input',e=>{const t=e.target,k=t.dataset.e;
 if(t.id==='cliQ'){cliQ=t.value;const q=cliQ.trim().toLowerCase();$('#cliRes').innerHTML=cliRows(CLI.filter(c=>!q||[c.name,c.phone,c.addr].join(' ').toLowerCase().includes(q)||(q.replace(/\D/g,'')&&digits(c.phone).includes(q.replace(/\D/g,'')))));return}
 if(!k)return;const scr=stack[stack.length-1];
 if(scr==='order'&&curO){curO[k]=t.value;if(k==='name'){const c=CLI.find(x=>x.name.trim().toLowerCase()===t.value.trim().toLowerCase());if(c){const p=view.querySelector('[data-e=phone]'),a=view.querySelector('[data-e=addr]');if(p&&!p.value){p.value=c.phone;curO.phone=c.phone}if(a&&!a.value){a.value=c.addr;curO.addr=c.addr}}}}
 else if(scr==='client'){const c=cliById(curC);if(c){c[k]=t.value;saveCli()}}
 else if(scr==='mz'&&curM){curM[k]=t.value;if(k==='name'){const c=CLI.find(x=>x.name.trim().toLowerCase()===t.value.trim().toLowerCase());if(c){const p=view.querySelector('[data-e=phone]'),a=view.querySelector('[data-e=addr]');if(p&&!p.value){p.value=c.phone;curM.phone=c.phone}if(a&&!a.value){a.value=c.addr;curM.addr=c.addr}}}saveMz()}
});
document.addEventListener('change',e=>{const t=e.target;
 if(t.dataset.mzadd&&t.files&&t.files.length&&curM){const m=curM,fl=[...t.files];toast('Сохраняю фото…');
  (async()=>{for(const f of fl){try{const b=await shrink(f),key='mz_'+uid();await IDB.put(key,b);BLOB[key]=b;m.photos.push(key)}catch(err){toast('Не удалось сохранить фото');break}}saveMz();render(true);toast(fl.length>1?'Фото добавлены':'Фото добавлено')})();t.value='';return}
 if(t.id==='kpFile'&&t.files&&t.files[0]){kpPick=t.files[0];const n=$('#kpFn');if(n)n.textContent='Файл: '+kpPick.name}
});

/* ---------- v1.7: КП на окна ----------
   Монтажник собирает окна (по каталогу или по закупке из КП менеджера), ставит наценку и работы,
   отправляет клиенту КП от своего имени: PDF или текстом. Закупка и прибыль в КП не попадают. */
const KPS=load('sokol-kps')||[];
const saveKps=()=>store('sokol-kps',KPS);
const WT={fix1:{n:'Глухое',c:1},s1:{n:'Одностворчатое',c:1},s2:{n:'Двухстворчатое',c:2},s3:{n:'Трёхстворчатое',c:3},tr2:{n:'С фрамугой',c:2,tr:1},door:{n:'Балконный блок',c:2,door:1}};
const OPN={f:'глухая',p:'поворотная',po:'поворотно-откидная'};
const defOp=t=>Array(WT[t].c).fill('f').map((x,i)=>t==='fix1'?'f':t==='door'&&i===0?'po':i===WT[t].c-1?'po':'f');
const WSEC={prof:['Профильные системы','м²'],glass:['Стеклопакеты','м²'],fur:['Фурнитура','створку'],col:['Цвета профиля','%']};
const wcat=sec=>(P.wc&&P.wc[sec])||[];
const wf=(sec,id)=>wcat(sec).find(i=>i.id===id)||wcat(sec)[0]||{n:'—',p:0};
const winBuy=o=>{if(o.pm==='manual')return +o.buy||0;const a=(+o.w||0)*(+o.h||0)/1e6,open=(o.op||[]).filter(x=>x!=='f').length;return Math.round((a*((+wf('prof',o.prof).p||0)+(+wf('glass',o.glass).p||0))+open*(+wf('fur',o.fur).p||0))*(1+(+wf('col',o.col).p||0)/100))};
const ddmm=d=>`${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;
const addDays=(s,n)=>{const d=pdate(s);d.setDate(d.getDate()+n);return d};
const cimg=(sec,it)=>{
 if(sec==='prof'){let c='';const n=+it.ch||3,w=70/n;for(let i=0;i<n;i++)c+=`<rect x="${25+i*w}" y="${i%2?30:24}" width="${w-3}" height="${i%2?34:42}" fill="#f4f6f9" stroke="#9aa5b4" stroke-width="1.5"/>`;return `<svg viewBox="0 0 120 90"><rect width="120" height="90" fill="#e1e6ed"/><rect x="20" y="18" width="80" height="54" rx="4" fill="#fff" stroke="#8d97a6" stroke-width="2"/>${c}</svg>`}
 if(sec==='glass'){const k=+it.k||3;let g='';for(let i=0;i<k;i++)g+=`<rect x="${30+i*24}" y="14" width="6" height="62" fill="#a8d8f0" stroke="#6aa8cc"/>`;return `<svg viewBox="0 0 120 90"><rect width="120" height="90" fill="#e1e6ed"/>${g}<rect x="36" y="16" width="${(k-1)*24-6}" height="5" fill="#9aa5b4"/><rect x="36" y="69" width="${(k-1)*24-6}" height="5" fill="#9aa5b4"/></svg>`}
 if(sec==='fur')return `<svg viewBox="0 0 120 90"><rect width="120" height="90" fill="#e1e6ed"/><rect x="50" y="18" width="20" height="40" rx="6" fill="#fff" stroke="#9aa5b4" stroke-width="2"/><rect x="56" y="36" width="44" height="10" rx="5" fill="#fff" stroke="#9aa5b4" stroke-width="2"/></svg>`;
 return `<svg viewBox="0 0 120 90"><rect width="120" height="90" fill="#e1e6ed"/><rect x="24" y="16" width="72" height="58" rx="8" fill="${esc(it.hex||'#ccc')}" stroke="#9aa5b4" stroke-width="2"/></svg>`};
const cprice=(sec,it)=>sec==='col'?(+it.p?'+'+it.p+'%':'без доплаты'):num(it.p,0)+' ₽ за '+WSEC[sec][1];
/* Эскиз окна с размерами: створки, открывание, фрамуга, балконная дверь. */
function sketch(o,lbl=true){
 const t=WT[o.t]||WT.s2,W=Math.max(300,+o.w||0),H=Math.max(300,+o.h||0),M=Math.max(W,H),fr=M*.035,fs=M*.075,sw=M*.004,st='#5b6476';
 const trH=t.tr?Math.round(H*.3):0,cols=[];
 if(t.door){const dw=Math.round(W*.42);cols.push([0,dw],[dw,W-dw])}else{const cw=Math.round(W/t.c);for(let i=0;i<t.c;i++)cols.push([i*cw,i===t.c-1?W-i*cw:cw])}
 let g=`<rect x="0" y="0" width="${W}" height="${H}" fill="#fff" stroke="${st}" stroke-width="${sw*2}"/>`;
 if(trH)g+=`<rect x="${fr}" y="${fr}" width="${W-2*fr}" height="${trH-1.5*fr}" fill="#bfe3f6" stroke="${st}" stroke-width="${sw}"/>`;
 cols.forEach(([x,w],i)=>{
  const top=trH?trH+fr*.5:fr,x0=x+fr*(i?.5:1),x1=x+w-fr*(i<cols.length-1?.5:1);let yb=H-fr;
  if(i)g+=`<line x1="${x}" y1="${trH||0}" x2="${x}" y2="${H}" stroke="${st}" stroke-width="${sw}"/>`;
  if(t.door&&i===1){const sy=top+(H-top)*.6;g+=`<rect x="${x0}" y="${sy+fr*.5}" width="${x1-x0}" height="${yb-sy-fr*.5}" fill="#eef1f5" stroke="${st}" stroke-width="${sw}"/>`;yb=sy-fr*.5}
  const op=(o.op||[])[i]||'f',sx=op==='f'?0:fr*.5,gx0=x0+sx,gx1=x1-sx,gy0=top+sx,gy1=yb-sx;
  if(op!=='f')g+=`<rect x="${x0}" y="${top}" width="${x1-x0}" height="${yb-top}" fill="#fff" stroke="${st}" stroke-width="${sw}"/>`;
  g+=`<rect x="${gx0}" y="${gy0}" width="${gx1-gx0}" height="${gy1-gy0}" fill="#bfe3f6" stroke="${st}" stroke-width="${sw}"/>`;
  const da=`fill="none" stroke="#33404f" stroke-width="${sw}" stroke-dasharray="${sw*5} ${sw*3}"`;
  if(op!=='f'){const ax=(t.door?i===0:i%2===1||cols.length===1)?gx0:gx1,bx=ax===gx0?gx1:gx0;g+=`<path d="M${bx},${gy0}L${ax},${(gy0+gy1)/2}L${bx},${gy1}" ${da}/>`;
   g+=`<rect x="${ax===gx0?gx0-sx*.8:gx1+sx*.1}" y="${(gy0+gy1)/2-fr*.6}" width="${sx*.7}" height="${fr*1.2}" rx="${sx*.3}" fill="${st}"/>`}
  if(op==='po')g+=`<path d="M${gx0},${gy1}L${(gx0+gx1)/2},${gy0}L${gx1},${gy1}" ${da}/>`;
 });
 if(!lbl)return `<svg viewBox="${-fr} ${-fr} ${W+2*fr} ${H+2*fr}">${g}</svg>`;
 const tx=(x,y,v,r)=>`<text x="${x}" y="${y}" font-size="${fs}" fill="#33404f" text-anchor="middle" dominant-baseline="middle" font-family="Arial,sans-serif"${r?` transform="rotate(-90 ${x} ${y})"`:''}>${v}</text>`;
 const dl=`stroke="#7a8494" stroke-width="${sw}"`;
 let d='';const y1=H+fs*1.5,y2=H+fs*3,xr=W+fs*1.5,xr2=W+fs*3;
 if(cols.length>1)cols.forEach(([x,w])=>{d+=`<line x1="${x}" y1="${y1}" x2="${x+w}" y2="${y1}" ${dl}/><line x1="${x}" y1="${H}" x2="${x}" y2="${y1+fs*.4}" ${dl}/>`+tx(x+w/2,y1-fs*.6,w)});
 d+=`<line x1="0" y1="${y2}" x2="${W}" y2="${y2}" ${dl}/><line x1="${W}" y1="${H}" x2="${W}" y2="${y2+fs*.4}" ${dl}/><line x1="0" y1="${H}" x2="0" y2="${y2+fs*.4}" ${dl}/>`+tx(W/2,y2-fs*.6,W);
 if(trH){d+=`<line x1="${xr}" y1="0" x2="${xr}" y2="${H}" ${dl}/><line x1="${W}" y1="${trH}" x2="${xr+fs*.4}" y2="${trH}" ${dl}/>`+tx(xr-fs*.6,trH/2,trH,1)+tx(xr-fs*.6,(trH+H)/2,H-trH,1)}
 d+=`<line x1="${xr2}" y1="0" x2="${xr2}" y2="${H}" ${dl}/><line x1="${W}" y1="0" x2="${xr2+fs*.4}" y2="0" ${dl}/><line x1="${W}" y1="${H}" x2="${xr2+fs*.4}" y2="${H}" ${dl}/>`+tx(xr2-fs*.6,H/2,H,1);
 return `<svg viewBox="${-fr} ${-fr} ${W+fs*3.4+fr} ${H+fs*3.4+fr}">${g}${d}</svg>`;
}

let curK=null,curW=null,curWi=-1;
const newWin=()=>({t:'s2',w:1300,h:1400,q:1,op:defOp('s2'),prof:wcat('prof')[0]?.id,glass:wcat('glass')[0]?.id,fur:wcat('fur')[0]?.id,col:wcat('col')[0]?.id,pm:'cat',buy:'',name:''});
function newKp(o){const k=Object.assign({id:uid(),no:+PR.kpNo||1,date:iso(new Date()),cid:'',name:'',phone:'',addr:'',mzId:'',src:'',srcBuy:'',items:[],kpm:+P.kpm||0,mount:'1',dem:'0',deliv:'1',disc:'',days:5,valid:10,ts:Date.now(),sent:0},o||{});
 PR.kpNo=k.no+1;store('sokol-profile',PR);KPS.unshift(k);saveKps();return k}
const kpCli=k=>{const c=k.cid&&cliById(k.cid);return c?{n:c.name,ph:c.phone,a:c.addr}:{n:k.name,ph:k.phone,a:k.addr}};
function calcKP(K){const m=1+(+K.kpm||0)/100;
 const it=K.items.map(o=>{const a=(+o.w||0)*(+o.h||0)/1e6,b=winBuy(o),q=Math.max(1,Math.round(+o.q||1));return {...o,q,a,unit:Math.round(b*m),sum:Math.round(b*m)*q,cost:b*q}});
 const q=it.reduce((s,o)=>s+o.q,0),area=it.reduce((s,o)=>s+o.a*o.q,0),works=[];
 if(K.mount==='1')works.push({n:'Монтаж окон',q:num(area,2),u:'м²',c:Math.round(area*(+P.w_win||0))});
 if(K.dem==='1')works.push({n:'Демонтаж старых окон',q,u:'шт',c:q*(+P.w_wdem||0)});
 if(K.deliv==='1')works.push({n:'Доставка',q:1,u:'',c:+P.w_deliv||0});
 const items=it.reduce((s,o)=>s+o.sum,0),cost=it.reduce((s,o)=>s+o.cost,0),ws=sum(works),disc=+K.disc||0,total=items+ws-disc;
 return {it,q,area,works,items,ws,disc,cost,total,profit:total-cost,title:`КП № ${K.no}: окна ${q} шт`}}
const winTitle=o=>o.name&&o.pm==='manual'?o.name:`Окно ПВХ ${+o.w||0}×${+o.h||0} мм`;
const winLines=o=>[(WT[o.t]||{}).n,o.pm==='manual'&&o.desc?o.desc:`Профиль: ${wf('prof',o.prof).n}, цвет ${String(wf('col',o.col).n).toLowerCase()}`,o.pm==='manual'&&o.desc?'':`Стеклопакет: ${wf('glass',o.glass).n}`,
 (o.op||[]).some(x=>x!=='f')&&!(o.pm==='manual'&&o.desc)?`Фурнитура: ${wf('fur',o.fur).n}`:'',`Открывание: ${(o.op||[]).map(x=>OPN[x]).join(', ')}`,`Площадь: ${num((+o.w||0)*(+o.h||0)/1e6,2)} м²`].filter(Boolean);
const logo=()=>PH.logo?`<img alt="" src="${PH.logo}">`:`<svg viewBox="0 0 84 84"><rect width="84" height="84" rx="16" fill="#1f5eff"/><path d="M18 56 L42 22 L66 56Z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><rect x="34" y="42" width="16" height="14" fill="#ff6b2c"/></svg>`;
function paperHTML(K){const r=calcKP(K),c=kpCli(K),till=addDays(K.date,+K.valid||0);
 return `<div class="hd"><div class="lg">${logo()}</div><div class="org"><b>${esc(PR.name||'Ваше имя — «Ещё → Профиль»')}</b>${PR.sign?'<br>'+esc(PR.sign):''}${PR.city||PR.addr?'<br>'+esc([PR.city,PR.addr].filter(Boolean).join(', ')):''}${PR.phone?'<br>тел.: '+esc(PR.phone):''}</div></div>
 <h1>Коммерческое предложение</h1>
 <div class="meta"><span>№ ${esc(K.no)} от ${ddmm(pdate(K.date))}</span><span>${c.n?`Клиент: <b>${esc(c.n)}</b>${c.ph?', '+esc(c.ph):''}${c.a?'<br>'+esc(c.a):''}`:''}</span></div>
 <table><thead><tr><th>№</th><th>Эскиз</th><th>Описание</th><th>Кол.</th><th>Цена</th><th>Сумма</th></tr></thead><tbody>
 ${r.it.map((o,i)=>`<tr><td>${i+1}</td><td class="skc"><div class="sk">${sketch(o)}</div></td><td><b>${esc(winTitle(o))}</b><br>${winLines(o).map(esc).join('<br>')}</td><td class="n">${o.q} шт</td><td class="n">${rub(o.unit)}</td><td class="n">${rub(o.sum)}</td></tr>`).join('')}
 <tr class="tot"><td></td><td></td><td>Итого окна</td><td class="n">${r.q} шт</td><td></td><td class="n">${rub(r.items)}</td></tr>
 ${r.works.map(w=>`<tr><td></td><td></td><td>${w.n}</td><td class="n">${w.q} ${w.u}</td><td></td><td class="n">${rub(w.c)}</td></tr>`).join('')}
 ${r.disc?`<tr><td></td><td></td><td>Скидка</td><td></td><td></td><td class="n">−${rub(r.disc)}</td></tr>`:''}
 </tbody></table>
 <div class="grand"><span>Итого к оплате</span><b>${rub(r.total)}</b></div>
 <p>Срок изготовления — ${esc(K.days)} рабочих дней с момента предоплаты и согласования спецификации.<br>Предложение действительно ${esc(K.valid)} дней, до ${ddmm(till)}.</p>
 <div class="sig"><div>Подготовил: ${esc(PR.name)}</div><div>С конфигурацией и стоимостью согласен (подпись клиента)</div></div>`}
function kpText(K){const r=calcKP(K),c=kpCli(K);
 return [`Здравствуйте${c.n?', '+c.n:''}! Отправляю коммерческое предложение № ${K.no} от ${ddmm(pdate(K.date))}.`,'',
 ...r.it.map((o,i)=>`${i+1}. ${winTitle(o)}, ${String((WT[o.t]||{}).n||'').toLowerCase()} — ${o.q} шт × ${rub(o.unit)} = ${rub(o.sum)}\n   ${winLines(o).slice(1,-1).join('; ')}`),
 '',...r.works.map(w=>`${w.n}${w.u?`: ${w.q} ${w.u}`:''} — ${rub(w.c)}`),r.disc?`Скидка: −${rub(r.disc)}`:'','',`Итого к оплате: ${rub(r.total)}`,'',
 `Срок изготовления — ${K.days} рабочих дней. Предложение действует до ${ddmm(addDays(K.date,+K.valid||0))}.`,[PR.name,PR.phone].filter(Boolean).join(', ')].filter((x,i,a)=>!(x===''&&a[i-1]==='')).join('\n').trim()}

/* ---------- PDF: картинка КП (html2canvas) в простом PDF A4 ---------- */
let h2cP=null;
const h2c=()=>window.html2canvas?Promise.resolve():h2cP||(h2cP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/html2canvas.min.js?v='+VERSION;s.onload=res;s.onerror=()=>{h2cP=null;rej()};document.head.append(s)}));
function jpegsToPdf(pages){/* pages: [{data:Uint8Array,w,h}] — каждая страница A4 595×842 pt */
 const enc=new TextEncoder(),parts=[],offs=[];let len=0;const add=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length};
 const obj=(n,body)=>{offs[n]=len;add(`${n} 0 obj\n`);body();add('\nendobj\n')};
 add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');const N=pages.length,kids=pages.map((_,i)=>`${3+i*3} 0 R`).join(' ');
 obj(1,()=>add('<< /Type /Catalog /Pages 2 0 R >>'));obj(2,()=>add(`<< /Type /Pages /Kids [${kids}] /Count ${N} >>`));
 pages.forEach((p,i)=>{const o=3+i*3,ph=842*p.h/p.w*(595/842)*(842/595);const hh=Math.min(842,595*p.h/p.w),cs=`q 595 0 0 ${hh.toFixed(2)} 0 ${(842-hh).toFixed(2)} cm /Im0 Do Q`;
  obj(o,()=>add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ${o+1} 0 R >> >> /Contents ${o+2} 0 R >>`));
  obj(o+1,()=>{add(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.data.length} >>\nstream\n`);add(p.data);add('\nendstream')});
  obj(o+2,()=>add(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`))});
 const xref=len,n=3+N*3;add(`xref\n0 ${n}\n0000000000 65535 f \n`+offs.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
 return new Blob(parts,{type:'application/pdf'})}
const b64u8=s=>{const b=atob(s.split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
async function kpPdf(K){await h2c();if(document.fonts&&document.fonts.ready)await document.fonts.ready;
 const host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0;background:#fff';host.innerHTML=`<div class="paper">${paperHTML(K)}</div>`;document.body.append(host);
 try{const el=host.firstChild,sc=2;const cv=await window.html2canvas(el,{scale:sc,backgroundColor:'#fff',logging:false,useCORS:true});
  /* режем на страницы A4 по высоте, стараясь не резать строки таблицы */
  const pw=cv.width,ph=Math.floor(pw*842/595),rows=[...el.querySelectorAll('tr,.grand,p,.sig')].map(r=>(r.offsetTop+r.offsetHeight)*sc),pages=[];let y=0;
  while(y<cv.height-2){let end=Math.min(cv.height,y+ph);if(end<cv.height){const cut=rows.filter(b=>b>y+ph*.4&&b<=end).pop();if(cut)end=Math.ceil(cut)}
   const c=document.createElement('canvas');c.width=pw;c.height=ph;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,pw,ph);x.drawImage(cv,0,y,pw,end-y,0,0,pw,end-y);
   pages.push({data:b64u8(c.toDataURL('image/jpeg',.9)),w:pw,h:ph});y=end}
  return new File([jpegsToPdf(pages)],`КП_${K.no}.pdf`,{type:'application/pdf'})}
 finally{host.remove()}}
function markKpSent(K){K.sent=Date.now();saveKps();const m=K.mzId&&MZ.find(x=>x.id===K.mzId);if(m&&m.status!=='sent'){m.status='sent';saveMz()}}

Object.assign(TITLES,{kps:'КП на окна',kp:'КП на окна',win:'Окно',kpdoc:'КП для клиента',wcat:'Каталог окон'});
Object.assign(CALC,{wcat:'i'});
Object.assign(SCREENS,{
kps(){return `<div class="card"><p class="muted" style="margin:0">Соберите окна, поставьте наценку и работы — клиент получит КП от вашего имени в PDF или текстом. Закупку и прибыль клиент не видит.</p></div>
 <button class="btn w" data-newkp="">+ Новое КП</button>
 ${card('Мои КП',KPS.length?`<div class="list">${KPS.map(k=>{const r=calcKP(k),c=kpCli(k);return `<button class="item" data-kp="${esc(k.id)}"><span class="ph mzt" style="background:#fff">${k.items[0]?sketch(k.items[0],false):PLACEHOLDER}</span><span class="t"><b>${esc(c.n||'Клиент не указан')}</b><span class="muted">КП № ${esc(k.no)} · ${dshort(k.date)} · окон: ${r.q}</span>${k.sent?'<br><span class="st st0">Отправлено</span>':''}</span><span class="r">${r.total?rub(r.total):'—'}</span></button>`}).join('')}</div>`:'<p class="muted" style="margin:0">КП пока нет.</p>')}`},
kp(){const K=curK;if(!K||!KPS.includes(K))return '<p class="muted">КП не найдено</p>';const m=K.mzId&&MZ.find(x=>x.id===K.mzId),r=calcKP(K);
 return `${K.src||+K.srcBuy?`<div class="card est"><span class="st st3">Расчёт от менеджера</span><h2 style="margin:8px 0 4px">${K.src?'КП № '+esc(K.src):'КП менеджера'}</h2><span class="muted sec">${+K.srcBuy?'Закупка по КП менеджера: '+rub(+K.srcBuy)+' · в позициях: '+rub(r.cost):''}</span></div>`:''}
 ${cliList()}<div class="card">${efld('name','Клиент',kpCli(K).n,'text','Имя клиента','list="cliL" autocomplete="off"')}<div class="grid2">${efld('phone','Телефон',kpCli(K).ph,'tel','+7')}${efld('addr','Адрес',kpCli(K).a)}</div>
 <div class="grid2">${efld('no','Номер КП',K.no,'text')}<label class="f"><span>Дата</span><span class="in"><input data-e="date" type="date" value="${esc(K.date)}"></span></label></div>
 ${K.src?'<p class="note" style="margin-bottom:0">Впишите окна из КП менеджера: размеры и закупку за штуку («Цена закупки → Вручную»). Клиент получит КП № '+esc(K.no)+' от вашего имени.</p>':''}</div>
 ${card('Окна · '+K.items.length,`${K.items.length?`<div class="list">${K.items.map((o,i)=>`<button class="wi" data-win="${i}"><span class="sk">${sketch(o,false)}</span><span class="t"><b>${esc(winTitle(o))}</b>${winLines(o).slice(0,3).map(esc).join('<br>')}<br><span class="muted">${Math.max(1,Math.round(+o.q||1))} шт × <span class="sec">закупка ${rub(winBuy(o))}</span></span></span></button>`).join('')}</div>`:'<p class="muted" style="margin:0 0 10px">Окон пока нет.</p>'}<button class="btn alt w" id="addWin">+ Окно</button>`)}
 <div class="card"><h2>Наценка, работы, условия</h2>${efld2('kpm','Наценка на окна',K.kpm,'%')}
 <span class="lbl">Работы в КП</span>${eseg('mount',[['1','Монтаж'],['0','Без монтажа']],K.mount)}${eseg('dem',[['1','Демонтаж старых'],['0','Без демонтажа']],K.dem)}${eseg('deliv',[['1','Доставка'],['0','Самовывоз']],K.deliv)}
 <p class="note" style="margin-top:-6px">Монтаж ${num(P.w_win,0)} ₽/м², демонтаж ${num(P.w_wdem,0)} ₽/шт, доставка ${num(P.w_deliv,0)} ₽ — меняются в «Ещё → Каталог окон».</p>
 ${efld2('disc','Скидка клиенту',K.disc,'₽')}<div class="grid2">${efld2('days','Срок изготовления',K.days,'раб. дн.')}${efld2('valid','КП действует',K.valid,'дней')}</div></div>
 <div id="kres"></div><button class="btn alt danger w" id="kpDel">Удалить КП</button>`},
win(){const o=curW;if(!o)return '<p class="muted">Окно не найдено</p>';const tp=Object.keys(WT);
 return `<div class="card"><div id="wsk"></div></div>
 <div class="card"><span class="lbl">Тип окна</span><div class="pics" data-wt>${tp.map(t=>`<button type="button" data-wtype="${t}" class="${t===o.t?'on':''}"><span class="ph w">${sketch({t,w:1200,h:1400,op:defOp(t)},false)}</span>${WT[t].n}</button>`).join('')}</div>
 <div class="grid2">${efld2('w','Ширина',o.w,'мм')}${efld2('h','Высота',o.h,'мм')}</div>${efld2('q','Количество',o.q,'шт')}
 ${(o.op||[]).map((x,i)=>`<span class="lbl">Створка ${i+1}${WT[o.t].door&&i===0?' (дверь)':''}</span>${eseg('op'+i,[['f','Глухая'],['p','Поворотная'],['po','Поворотно-откидная']],x)}`).join('')}
 <span class="lbl">Цена закупки</span>${eseg('pm',[['cat','По каталогу'],['manual','Вручную, из КП менеджера']],o.pm)}
 ${o.pm==='manual'?`${efld2('buy','Цена закупки за 1 шт',o.buy,'₽')}${efld('name','Название в КП',o.name,'text',winTitle({...o,name:''}))}${efld('desc','Описание (профиль, стеклопакет)',o.desc||'','text','Профиль: ORTEX Classic 58, белый; СПД 32')}`
 :['prof','glass','fur','col'].map(sec=>`<span class="lbl">${WSEC[sec][0]}</span><div class="pics">${wcat(sec).map(it=>`<button type="button" data-wsec="${sec}" data-v="${esc(it.id)}" class="${it.id===o[sec]?'on':''}"><span class="ph">${cimg(sec,it)}</span>${esc(it.n)}<span class="muted sec">${cprice(sec,it)}</span></button>`).join('')}</div>`).join('')}
 <div id="wres" style="margin:0 0 4px"></div><p class="note">Клиент закупку не видит, в КП только ваша цена.</p>
 <div class="btns"><button class="btn alt danger" id="delWin">Удалить</button><button class="btn" id="doneWin">Готово</button></div></div>`},
kpdoc(){const K=curK;if(!K)return '';return `<div class="pwrap"><div class="paper">${paperHTML(K)}</div></div>
 <div class="btns3"><button class="btn alt" id="kpPdf">PDF</button><button class="btn alt" id="kpPdfSend">Отправить PDF</button><button class="btn" id="kpTxt">Текстом</button></div>
 <p class="note">Так КП выглядит в PDF. Закупка и ваша прибыль в него не попадают. Логотип и данные в шапке — в «Ещё → Профиль».</p>`},
wcat(){return Object.keys(WSEC).map(sec=>card(WSEC[sec][0],wcat(sec).map((it,i)=>`<div class="sub"><div class="grid2">${fld(`wc.${sec}.${i}.n`,'Название',it.n,'','text')}${fld(`wc.${sec}.${i}.p`,sec==='col'?'Доплата':'Закупка',it.p,sec==='col'?'%':'₽/'+WSEC[sec][1])}</div>${fld(`wc.${sec}.${i}.d`,'Описание',it.d||'','','text')}<button class="btn alt danger w" data-wcdel="${sec}:${i}">Удалить</button></div>`).join('')+`<button class="btn alt w" data-wcadd="${sec}">+ Добавить</button>`)).join('')
 +card('Работы и наценка по умолчанию',`<div class="grid2">${fld('w_win','Монтаж окон',P.w_win,'₽/м²')}${fld('w_wdem','Демонтаж старого',P.w_wdem,'₽/шт')}${fld('w_deliv','Доставка',P.w_deliv,'₽')}${fld('kpm','Наценка на окна',P.kpm,'%')}</div>`)
 +`<p class="note">Цены — закупка у завода. Профиль и стеклопакет считаются за м² окна, фурнитура — за открывающуюся створку, цвет — процент к цене окна. Загрузка каталога из Excel будет в следующем этапе.</p>`}
});
const efld2=(k,l,v,u)=>`<label class="f"><span>${l}</span><span class="in"><input data-e="${k}" type="number" inputmode="decimal" min="0" value="${esc(v)}"><i>${u}</i></span></label>`;
function updKP(){const K=curK,el=$('#kres');if(!el||!K)return;const r=calcKP(K),t=r.total||1,mk=r.items-r.cost;
 el.innerHTML=`<div class="card est"><h2>Итог по КП</h2><table><tr class="sec"><td>Окна, закупка у завода</td><td></td><td>${rub(r.cost)}</td></tr><tr class="sec"><td>Наценка ${num(K.kpm,0)}%</td><td></td><td>${rub(mk)}</td></tr><tr><td>Окна для клиента</td><td>${r.q} шт</td><td>${rub(r.items)}</td></tr>${r.works.map(w=>`<tr><td>${w.n}</td><td>${w.q} ${w.u}</td><td>${rub(w.c)}</td></tr>`).join('')}${r.disc?`<tr><td>Скидка клиенту</td><td></td><td>−${rub(r.disc)}</td></tr>`:''}</table>
 <div class="total"><span>Итого для клиента</span><b>${rub(r.total)}</b></div>
 <div class="sec"><div class="bar"><i style="width:${r.cost/t*100}%;background:#6b7a99"></i><i style="width:${Math.max(0,mk-r.disc)/t*100}%;background:#ffb08a"></i><i style="width:${r.ws/t*100}%;background:var(--acc)"></i></div>
 <div class="legend"><span style="--c:#6b7a99">Закупка</span><span style="--c:#ffb08a">Наценка за вычетом скидки</span><span style="--c:var(--acc)">Работы</span></div>
 <div class="profit"><span>Моя прибыль <span class="muted">(наценка + работы − скидка)</span></span><b>${rub(r.profit)}</b></div></div>
 <div class="btns"><button class="btn alt" id="kpView">Смотреть КП</button><button class="btn" id="kpOrder">В заказ</button></div></div>`}
function updWin(){const o=curW;if(!o||!$('#wsk'))return;const m=1+(+curK.kpm||0)/100;$('#wsk').innerHTML=sketch(o);
 const b=winBuy(o),a=(+o.w||0)*(+o.h||0)/1e6,op=(o.op||[]).filter(x=>x!=='f').length,pr=wf('prof',o.prof),gl=wf('glass',o.glass),fu=wf('fur',o.fur),cl=wf('col',o.col),q=Math.max(1,Math.round(+o.q||1));
 $('#wres').innerHTML=(o.pm==='manual'?'':`<table class="sec"><tr><td>Профиль ${esc(pr.n)}</td><td>${num(a,2)} м²</td><td>${rub(a*pr.p)}</td></tr><tr><td>Стеклопакет ${esc(gl.n)}</td><td>${num(a,2)} м²</td><td>${rub(a*gl.p)}</td></tr><tr><td>Фурнитура ${esc(fu.n)}</td><td>${op} ств.</td><td>${rub(op*fu.p)}</td></tr>${+cl.p?`<tr><td>Цвет ${esc(cl.n)}</td><td>+${cl.p}%</td><td></td></tr>`:''}<tr class="sum"><td>Закупка за 1 шт</td><td></td><td>${rub(b)}</td></tr></table>`)
  +`<p style="margin:8px 0 0">Клиенту: <b>${rub(Math.round(b*m))}</b> за шт${q>1?`, ${rub(Math.round(b*m)*q)} за ${q} шт`:''} <span class="muted">(наценка ${num(curK.kpm,0)}%)</span></p>`}
function fitPaper(){const p=view.querySelector('.pwrap .paper');if(p)p.style.zoom=(view.clientWidth-32)/794}
function kpAfter(scr){if(scr==='kp')updKP();if(scr==='win')updWin();if(scr==='kpdoc')fitPaper()}
function openKp(k){curK=k;go('kp')}
function kpFromMz(m){const c=m.cid&&cliById(m.cid),k=newKp({cid:m.cid||'',name:c?c.name:m.name,phone:c?c.phone:m.phone,addr:c?c.addr:m.addr,mzId:m.id,src:(m.kp&&m.kp.no)||'',srcBuy:(m.kp&&m.kp.buy)||''});if(m.kp){m.kp.kpId=k.id;saveMz()}openKp(k)}

document.addEventListener('click',e=>{const t=e.target;
 const nk=t.closest('[data-newkp]');if(nk){close();const c=nk.dataset.newkp&&cliById(nk.dataset.newkp);openKp(newKp(c?{cid:c.id}:{}));return}
 const kb=t.closest('[data-kp]');if(kb){const k=KPS.find(x=>x.id===kb.dataset.kp);if(k)openKp(k);return}
 if(t.id==='mzKp'&&curM){const k=curM.kp&&curM.kp.kpId&&KPS.find(x=>x.id===curM.kp.kpId);if(k)openKp(k);else kpFromMz(curM);return}
 if(t.id==='addWin'&&curK){curW=newWin();const p=curK.items[curK.items.length-1];if(p)Object.assign(curW,{prof:p.prof,glass:p.glass,fur:p.fur,col:p.col,pm:p.pm});curWi=-1;go('win');return}
 const wb=t.closest('[data-win]');if(wb&&curK){curWi=+wb.dataset.win;curW=clone(curK.items[curWi]);go('win');return}
 const wt=t.closest('[data-wtype]');if(wt&&curW){curW.t=wt.dataset.wtype;curW.op=defOp(curW.t);render(true);return}
 const ws=t.closest('[data-wsec]');if(ws&&curW){curW[ws.dataset.wsec]=ws.dataset.v;ws.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===ws));updWin();return}
 const e2=t.closest('.seg[data-e2] button');if(e2){const k=e2.parentElement.dataset.e2,v=e2.dataset.v,scr=stack[stack.length-1];
  if(scr==='win'&&curW){if(k.startsWith('op')){curW.op[+k.slice(2)]=v;updWin()}else{curW[k]=v;if(k==='pm')render(true);else updWin()}}
  else if(scr==='kp'&&curK){curK[k]=v;saveKps();updKP()}return}
 if(t.id==='doneWin'&&curK&&curW){if(curWi<0)curK.items.push(curW);else curK.items[curWi]=curW;saveKps();stack.pop();render();return}
 if(t.id==='delWin'&&curK){if(curWi>=0)curK.items.splice(curWi,1);saveKps();stack.pop();render();return}
 if(t.id==='kpDel'&&curK){if(!confirm(`Удалить КП № ${curK.no}?`))return;KPS.splice(KPS.indexOf(curK),1);saveKps();curK=null;stack.pop();render();toast('КП удалено');return}
 if(t.id==='kpView'&&curK){if(!curK.items.length){toast('Добавьте хотя бы одно окно');return}go('kpdoc');return}
 if(t.id==='kpOrder'&&curK){const K=curK,r=calcKP(K),c=kpCli(K),ex=ORD.find(o=>o.kpId===K.id);
  if(ex){editOrder(ex);curO.sum=r.total;toast('Сумма в заказе обновлена — нажмите «Сохранить»');return}
  curO=newOrder({status:'agree',what:`Окна ${r.q} шт, КП № ${K.no}`,sum:r.total,kpId:K.id,name:c.n,phone:c.ph,addr:c.a,cid:K.cid});go('order');return}
 if(t.id==='ordKpOpen'&&curO&&curO.kpId){const k=KPS.find(x=>x.id===curO.kpId);if(k)openKp(k);else toast('КП удалено');return}
 if(t.id==='kpTxt'&&curK){markKpSent(curK);sheetText(kpText(curK),'КП текстом');return}
 if((t.id==='kpPdf'||t.id==='kpPdfSend')&&curK){const K=curK,send=t.id==='kpPdfSend',b=t,txt=b.textContent;b.textContent='Готовлю…';b.disabled=true;
  kpPdf(K).then(f=>{b.textContent=txt;b.disabled=false;
   if(send&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:f.name}).then(()=>{markKpSent(K);toast('КП отправлено')}).catch(()=>{});return}
   const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
   if(send)toast('Этот телефон не умеет отправлять файлы из приложения — PDF скачан, отправьте его из «Загрузок»');else toast('PDF сохранён: '+f.name)})
  .catch(()=>{b.textContent=txt;b.disabled=false;toast('Не удалось сделать PDF. Проверьте интернет при первом запуске или отправьте текстом.')});return}
 const wa=t.closest('[data-wcadd]');if(wa){const sec=wa.dataset.wcadd;P.wc[sec].push({id:uid(),n:'Новая позиция',d:'',p:0,...(sec==='col'?{hex:'#cccccc'}:{})});savePrice();render(true);return}
 const wd=t.closest('[data-wcdel]');if(wd){const [sec,i]=wd.dataset.wcdel.split(':');if(P.wc[sec].length<2){toast('Нужна хотя бы одна позиция');return}if(!confirm('Удалить позицию из каталога?'))return;P.wc[sec].splice(+i,1);savePrice();render(true);return}
});
view.addEventListener('input',e=>{const t=e.target,k=t.dataset.e;if(!k)return;const scr=stack[stack.length-1];
 if(scr==='win'&&curW){curW[k]=t.type==='number'?t.value:t.value;updWin()}
 else if(scr==='kp'&&curK){if(['name','phone','addr'].includes(k)){const cur=kpCli(curK);curK.name=cur.n;curK.phone=cur.ph;curK.addr=cur.a;curK[k]=t.value;
   if(k==='name'){const c=CLI.find(x=>x.name.trim().toLowerCase()===t.value.trim().toLowerCase());curK.cid=c?c.id:'';if(c){['phone','addr'].forEach(f=>{const el=view.querySelector(`[data-e=${f}]`);const v=c[f];if(el&&!el.value&&v){el.value=v;curK[f]=v}})}}
   else if(curK.cid){const c=cliById(curK.cid);if(c){c[k]=t.value;saveCli()}}}
  else curK[k]=t.value;saveKps();updKP()}
});
/* клиент из КП попадает в «Клиенты», когда КП открывают для отправки или в заказ */
const kpCliSave=K=>{if(!K.cid&&(K.name||K.phone)){K.cid=cliResolve(K.name,K.phone,K.addr,'');saveKps()}};
document.addEventListener('click',e=>{if(['kpView','kpOrder'].includes(e.target.id)&&curK)kpCliSave(curK)},true);

render();
}

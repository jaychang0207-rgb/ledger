{
const START=new Date(2027,0,25);
const WD='日一二三四五六';
const DAYS=Array.from({length:9},(_,i)=>{const d=new Date(2027,0,25+i);return{i,m:d.getMonth()+1,d:d.getDate(),w:WD[d.getDay()]}});
const KINDS=['交通','景點','餐廳','住宿','購物','其他'];
const CATS=['餐飲','交通','住宿','門票','購物','藥妝','其他'];
const SECS={flight:'機票・航班',hotel:'住宿',ticket:'票券・預約',doc:'證件・保險'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('zh-TW');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const $=id=>document.getElementById(id);

const LS='trip2027-v1';
let base={rev:0,meta:{rate:0.21,members:[],cities:[]},events:[],cards:[],checks:[]};
let loc={edits:{events:{},cards:{},checks:{}},del:{events:[],cards:[],checks:[]},expenses:{},meta:{},lastBackup:null,seenRev:0};
let st={meta:{},events:{},cards:{},checks:{},expenses:{}};
let cur=0,list='pack',expF='all';
try{const s=JSON.parse(localStorage.getItem(LS));if(s&&s.edits)loc={...loc,...s}}catch(e){}
const saveLocal=()=>{try{localStorage.setItem(LS,JSON.stringify(loc))}catch(e){toast('無法儲存，請不要用無痕模式')}};
function build(){
  for(const c of ['events','cards','checks']){
    const o={};const gone=new Set(loc.del[c]);
    (base[c]||[]).forEach(x=>{if(!gone.has(x.id))o[x.id]={...x}});
    Object.values(loc.edits[c]).forEach(x=>{if(!gone.has(x.id))o[x.id]={...x}});
    st[c]=o;
  }
  st.expenses=loc.expenses;st.meta={...base.meta,...loc.meta};
}
function put(col,o){if(col==='expenses')loc.expenses[o.id]=o;else loc.edits[col][o.id]=o;saveLocal();build();render()}
function del(col,id){if(col==='expenses')delete loc.expenses[id];else{delete loc.edits[col][id];if((base[col]||[]).some(x=>x.id===id)&&!loc.del[col].includes(id))loc.del[col].push(id)}saveLocal();build();render()}
function putMeta(m){loc.meta={...loc.meta,...m};saveLocal();build();render()}
const arr=c=>Object.values(st[c]);
const toast=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),1800)};
const mapUrl=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
const safeUrl=u=>/^https:\/\//.test(u||'')?u:'';
const dayLabel=d=>`${d.m}/${d.d}（${d.w}）`;

function todayIdx(){const n=new Date();const t=new Date(n.getFullYear(),n.getMonth(),n.getDate());return Math.round((t-START)/864e5)}
function renderHead(){
  const k=todayIdx();
  $('cd').innerHTML=k<0?`<span>出發倒數</span><b>${-k}</b><span>天</span>`:k<9?`<span>旅程第</span><b>${k+1}</b><span>天</span>`:`<span>旅程已結束，歡迎回家</span>`;
  $('route').innerHTML=DAYS.map(d=>`<button type="button" data-d="${d.i}" class="${d.i===cur?'on':''}" aria-label="${dayLabel(d)}"><i></i><span>${d.m}/${d.d}</span></button>`).join('');
}
function renderPlan(){
  const d=DAYS[cur];
  $('dayName').textContent=`第 ${cur+1} 天・${d.m}月${d.d}日（${d.w}）`;
  $('dayCity').textContent=[(st.meta.cities||[])[cur],(st.meta.titles||[])[cur]].filter(Boolean).join('・');
  $('prev').textContent=cur>0?'← '+dayLabel(DAYS[cur-1]):'';$('prev').disabled=cur===0;
  $('next').textContent=cur<8?dayLabel(DAYS[cur+1])+' →':'';$('next').disabled=cur===8;
  const ev=arr('events').filter(e=>e.day===cur).sort((a,b)=>a.time&&b.time&&a.time!==b.time?a.time.localeCompare(b.time):(a.seq??1e15)-(b.seq??1e15));
  $('tl').innerHTML=ev.length?ev.map(e=>`<li><div class="t">${e.time?esc(e.time):'<i class="dot"></i>'}</div><div><button class="ev" type="button" data-id="${esc(e.id)}"><b><span class="tag k-${esc(e.kind)}">${esc(e.kind)}</span>${esc(e.title)}</b>${e.place?`<span class="pl">${esc(e.place)}</span>`:''}${e.note?`<span class="nt">${esc(e.note)}</span>`:''}</button><div>${e.place?`<a class="lnk" href="${esc(mapUrl(e.place))}" target="_blank" rel="noopener">地圖導航</a>`:''}${safeUrl(e.link)?` ・ <a class="lnk" href="${esc(e.link)}" target="_blank" rel="noopener">相關連結</a>`:''}</div></div></li>`).join(''):`<li style="display:block" class="empty">這天還沒有行程</li>`;
}
function renderInfo(){
  $('infoSecs').innerHTML=Object.entries(SECS).map(([k,n])=>{const cs=arr('cards').filter(c=>c.sec===k);return `<div class="sec-${k}"><h3>${n}</h3><div class="cards">${cs.map(c=>`<button type="button" class="card ticket" data-card="${esc(c.id)}"><b>${esc(c.title)}</b><p>${esc(c.lines)}</p>${safeUrl(c.link)?'<p class="lnk">有附連結・點開編輯</p>':''}</button>`).join('')}<button type="button" class="btn add" style="margin:0" data-newcard="${k}">＋ 新增${n}</button></div></div>`}).join('');
}
function renderMoney(){
  const r=+st.meta.rate||0,ms=st.meta.members||[],ex=arr('expenses');
  const tot=ex.reduce((s,e)=>s+(+e.amt||0),0);
  const k=Math.min(Math.max(todayIdx(),0),8);const td=ex.filter(e=>e.day===k).reduce((s,e)=>s+(+e.amt||0),0);
  $('sum').innerHTML=`<div><small>總花費</small><b>¥${fmt(tot)}</b><small>約 NT$${fmt(tot*r)}</small></div><div><small>每人平均（${ms.length} 人）</small><b>¥${fmt(ms.length?tot/ms.length:0)}</b><small>約 NT$${fmt(ms.length?tot*r/ms.length:0)}</small></div><div><small>${dayLabel(DAYS[k])} 花費</small><b>¥${fmt(td)}</b><small>共 ${ex.length} 筆</small></div>`;
  const by=CATS.map(c=>[c,ex.filter(e=>e.cat===c).reduce((s,e)=>s+(+e.amt||0),0)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
  const mx=by[0]?.[1]||1;
  $('bars').innerHTML=by.length?by.map(([c,v])=>`<div class="br"><span>${c}</span><span class="tr"><i style="width:${v/mx*100}%"></i></span><span>¥${fmt(v)}</span></div>`).join(''):'<p class="empty">還沒有花費</p>';
  const paid={};ms.forEach(m=>paid[m]=0);ex.forEach(e=>{if(e.payer in paid)paid[e.payer]+=+e.amt||0});
  const share=ms.length?tot/ms.length:0;const bal=ms.map(m=>({m,v:paid[m]-share}));
  const cr=bal.filter(b=>b.v>.5).sort((a,b)=>b.v-a.v),db_=bal.filter(b=>b.v<-.5).sort((a,b)=>a.v-b.v);const tx=[];
  let i=0,j=0;while(i<cr.length&&j<db_.length){const x=Math.min(cr[i].v,-db_[j].v);tx.push(`${esc(db_[j].m)} 要給 ${esc(cr[i].m)} <b>¥${fmt(x)}</b>（約 NT$${fmt(x*r)}）`);cr[i].v-=x;db_[j].v+=x;if(cr[i].v<.5)i++;if(db_[j].v>-.5)j++}
  $('settle').innerHTML=ms.map(m=>`<div>${esc(m)} 已付 ¥${fmt(paid[m])}</div>`).join('')+(tx.length?tx.map(t=>`<div>${t}</div>`).join(''):'<div>目前大家付得一樣多，不用找錢</div>');
  $('expFilter').innerHTML=[['all','全部'],...DAYS.map(d=>[d.i,`${d.m}/${d.d}`])].map(([v,n])=>`<button type="button" data-ef="${v}" class="${String(expF)===String(v)?'on':''}">${n}</button>`).join('');
  const rows=ex.filter(e=>expF==='all'||e.day===+expF).sort((a,b)=>b.day-a.day||String(b.id).localeCompare(String(a.id)));
  $('exps').innerHTML=rows.length?rows.map(e=>`<li data-exp="${esc(e.id)}"><div><b>${esc(e.title)}</b><br><small>${dayLabel(DAYS[e.day]||DAYS[0])}・${esc(e.cat)}・${esc(e.payer)} 付</small></div><div class="amt">¥${fmt(+e.amt||0)}<small>NT$${fmt((+e.amt||0)*r)}</small></div></li>`).join(''):'<li class="empty" style="display:block">這天還沒有記帳</li>';
}
function renderList(){
  $('listSeg').innerHTML=[['pack','行李清單'],['buy','購物清單']].map(([v,n])=>`<button type="button" data-ls="${v}" class="${list===v?'on':''}">${n}</button>`).join('');
  const it=arr('checks').filter(c=>c.list===list);const dn=it.filter(c=>c.done).length;
  $('progBar').style.width=(it.length?dn/it.length*100:0)+'%';
  const gs=[...new Set(it.map(c=>c.group||'其他'))];
  $('chkGroups').innerHTML=(it.length?'':'<p class="empty">清單是空的，從下面加入第一項</p>')+gs.map(g=>`<h3>${esc(g)} <small style="color:var(--mute);font-weight:400">${it.filter(c=>(c.group||'其他')===g&&c.done).length}/${it.filter(c=>(c.group||'其他')===g).length}</small></h3><ul class="chk">${it.filter(c=>(c.group||'其他')===g).map(c=>`<li class="${c.done?'done':''}"><label><input type="checkbox" data-ck="${esc(c.id)}" ${c.done?'checked':''}><span>${esc(c.text)}</span></label><button type="button" class="x" data-rm="${esc(c.id)}" aria-label="刪除 ${esc(c.text)}">×</button></li>`).join('')}</ul>`).join('');
  $('qaGroup').innerHTML=[...new Set([...gs,list==='pack'?'衣物':'伴手禮','其他'])].map(g=>`<option>${esc(g)}</option>`).join('');
}
function renderTools(){
  const r=+st.meta.rate||0;
  if(document.activeElement!==$('rate'))$('rate').value=r;
  if(document.activeElement!==$('members'))$('members').value=(st.meta.members||[]).join('，');
  if(document.activeElement!==$('cvT'))$('cvT').value=Math.round((+$('cvJ').value||0)*r);
  $('cvR').textContent=`¥${fmt(+$('cvJ').value||0)} ≈ NT$${fmt((+$('cvJ').value||0)*r)}`;
}
const PHR=[['すみません','sumimasen','不好意思（叫人、借過）'],['これをください','kore o kudasai','我要這個'],['おいくらですか','oikura desu ka','多少錢？'],['カードで払えますか','kādo de haraemasu ka','可以刷卡嗎？'],['免税できますか','menzei dekimasu ka','可以免稅嗎？'],['4人です','yonin desu','我們 4 個人'],['トイレはどこですか','toire wa doko desu ka','廁所在哪裡？'],['〇〇駅はどこですか','〇〇 eki wa doko desu ka','〇〇車站在哪裡？'],['お会計お願いします','okaikei onegaishimasu','麻煩結帳'],['写真を撮ってもらえますか','shashin o totte moraemasu ka','可以幫我們拍照嗎？'],['助けてください','tasukete kudasai','請幫幫我'],['病院に行きたいです','byōin ni ikitai desu','我想去醫院']];
$('phr').innerHTML=PHR.map(p=>`<button type="button" data-jp="${p[0]}"><span class="jp">${p[0]}</span><span class="ro">${p[1]}</span><span>${p[2]}</span></button>`).join('');

function render(){renderHead();renderPlan();renderInfo();renderMoney();renderList();renderTools();$('sampleNote').style.display=''}

// ---- dialog ----
let dlgSave=null,dlgDel=null;
function field(f,v){const id='f_'+f.k;if(f.opts)return `<label>${f.l}<select id="${id}">${f.opts.map(o=>{const a=Array.isArray(o)?o:[o,o];return `<option value="${esc(a[0])}" ${String(a[0])===String(v)?'selected':''}>${esc(a[1])}</option>`}).join('')}</select></label>`;if(f.area)return `<label>${f.l}<textarea id="${id}" rows="4">${esc(v)}</textarea></label>`;return `<label>${f.l}<input id="${id}" type="${f.t||'text'}" ${f.t==='number'?'inputmode="numeric"':''} value="${esc(v)}" ${f.req?'required':''}></label>`}
function open(title,fields,obj,onSave,onDel){
  $('dlgTitle').textContent=title;
  $('dlgBody').innerHTML=fields.map(row=>Array.isArray(row)?`<div class="two">${row.map(f=>field(f,obj[f.k]??'')).join('')}</div>`:field(row,obj[row.k]??'')).join('');
  dlgSave=()=>{const o={...obj};fields.flat().forEach(f=>{let v=$('f_'+f.k).value;if(f.t==='number'||f.num)v=+v;o[f.k]=v});onSave(o)};
  dlgDel=onDel;$('dlgDel').style.display=onDel?'':'none';
  $('dlg').showModal();
}
$('dlgForm').addEventListener('submit',e=>{e.preventDefault();dlgSave&&dlgSave();$('dlg').close()});
$('dlgCancel').onclick=()=>$('dlg').close();
$('dlgDel').onclick=()=>{if($('dlgDel').dataset.arm){delete $('dlgDel').dataset.arm;$('dlgDel').textContent='刪除';dlgDel&&dlgDel();$('dlg').close()}else{$('dlgDel').dataset.arm=1;$('dlgDel').textContent='再按一次確認刪除'}};
$('dlg').addEventListener('close',()=>{delete $('dlgDel').dataset.arm;$('dlgDel').textContent='刪除'});
const dayOpts=DAYS.map(d=>[d.i,`第${d.i+1}天 ${dayLabel(d)}`]);
const EVF=[{k:'title',l:'行程名稱',req:1},[{k:'time',l:'時間',t:'time'},{k:'kind',l:'類型',opts:KINDS}],{k:'day',l:'日期',opts:dayOpts,num:1},{k:'place',l:'地點（會產生地圖導航）'},{k:'note',l:'備註',area:1},{k:'link',l:'連結（https://…）',t:'url'}];
const editEv=e=>open(e.id?'編輯行程':'新增行程',EVF,e,o=>{o.id=o.id||uid();if(o.seq==null)o.seq=Date.now();put('events',o);toast('已儲存')},e.id?()=>del('events',e.id):null);
const CDF=[{k:'title',l:'標題',req:1},{k:'sec',l:'分類',opts:Object.entries(SECS)},{k:'lines',l:'內容（班機、地址、訂位代號…）',area:1},{k:'link',l:'連結（https://…，例如訂房確認信）',t:'url'}];
const editCard=c=>open(c.id?'編輯資訊':'新增資訊',CDF,c,o=>{o.id=o.id||uid();put('cards',o);toast('已儲存')},c.id?()=>del('cards',c.id):null);
const editExp=e=>{const ms=st.meta.members||[];open(e.id?'編輯花費':'記一筆',[{k:'title',l:'項目',req:1},[{k:'amt',l:'金額（日圓）',t:'number',req:1},{k:'cat',l:'類別',opts:CATS}],[{k:'day',l:'日期',opts:dayOpts,num:1},{k:'payer',l:'誰付的',opts:ms.length?ms:['我']}]],e,o=>{o.id=o.id||uid();put('expenses',o);toast('已記帳')},e.id?()=>del('expenses',e.id):null)};

// ---- events ----
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-d],[data-id],[data-card],[data-newcard],[data-exp],[data-ef],[data-ls],[data-rm],[data-jp]');if(!t)return;
  const ds=t.dataset;
  if(ds.d!=null){cur=+ds.d;location.hash='plan';render();return}
  if(ds.id)return editEv(st.events[ds.id]);
  if(ds.card)return editCard(st.cards[ds.card]);
  if(ds.newcard)return editCard({sec:ds.newcard,title:'',lines:'',link:''});
  if(ds.exp)return editExp(st.expenses[ds.exp]);
  if(ds.ef!=null){expF=ds.ef==='all'?'all':+ds.ef;renderMoney();return}
  if(ds.ls){list=ds.ls;renderList();return}
  if(ds.rm)return del('checks',ds.rm);
  if(ds.jp){(navigator.clipboard?navigator.clipboard.writeText(ds.jp):Promise.reject()).then(()=>toast('已複製：'+ds.jp),()=>toast('無法複製，請長按文字'));}
});
document.addEventListener('change',e=>{const id=e.target.dataset?.ck;if(id){put('checks',{...st.checks[id],done:e.target.checked})}});
$('prev').onclick=()=>{if(cur>0){cur--;render()}};
$('next').onclick=()=>{if(cur<8){cur++;render()}};
$('addEv').onclick=()=>editEv({day:cur,time:'',title:'',place:'',kind:'景點',note:'',link:''});
$('addExp').onclick=()=>editExp({day:Math.min(Math.max(todayIdx(),0),8),title:'',amt:'',cat:'餐飲',payer:(st.meta.members||[])[0]||''});
$('qa').addEventListener('submit',e=>{e.preventDefault();const t=$('qaText').value.trim();if(!t)return;put('checks',{id:uid(),list,group:$('qaGroup').value,text:t,done:false,who:''});$('qaText').value='';$('qaText').focus()});
$('cvJ').oninput=()=>{$('cvT').value=Math.round((+$('cvJ').value||0)*(+st.meta.rate||0));renderTools()};
$('cvT').oninput=()=>{const r=+st.meta.rate||0;$('cvJ').value=r?Math.round((+$('cvT').value||0)/r):0;renderTools()};
$('rate').onchange=()=>{const v=+$('rate').value;if(v>0)putMeta({rate:v})};
$('members').onchange=()=>{const m=$('members').value.split(/[,，、\s]+/).map(s=>s.trim()).filter(Boolean);if(m.length)putMeta({members:m})};
document.addEventListener('keydown',e=>{if($('dlg').open||!$('v-plan').classList.contains('on')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowLeft'&&cur>0){cur--;render()}if(e.key==='ArrowRight'&&cur<8){cur++;render()}});

// ---- routing ----
const VIEWS=['plan','info','money','list','tools'];
function route(){const v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'plan';VIEWS.forEach(x=>{$('v-'+x).classList.toggle('on',x===v)});document.querySelectorAll('#tabs a').forEach(a=>a.classList.toggle('on',a.dataset.v===v))}
window.addEventListener('hashchange',()=>{route();scrollTo(0,0)});
const k0=todayIdx();cur=k0>=0&&k0<9?k0:0;
build();route();render();

// ---- data, backup, offline ----
async function loadBase(){
  try{const r=await fetch('data/trip.json',{cache:'no-cache'});if(!r.ok)throw 0;base=await r.json()}
  catch(e){$('sync').textContent='無法讀取共用行程，請連網後再開一次';return}
  if(loc.seenRev&&base.rev>loc.seenRev&&(Object.keys(loc.edits.events).length||loc.del.events.length))$('baseNew').hidden=false;
  loc.seenRev=base.rev;saveLocal();build();render();status();
}
function status(){const n=Object.keys(loc.edits.events).length+Object.keys(loc.edits.cards).length+loc.del.events.length+loc.del.cards.length;$('sync').textContent=`共用行程第 ${base.rev} 版${n?`・這支手機改過 ${n} 處`:''}・資料存在這支手機`}
async function saveFile(name,text,mime){
  const blob=new Blob([text],{type:mime});const file=new File([blob],name,{type:mime});
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});return true}catch(e){if(e&&e.name==='AbortError')return false}}
  const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);return true;
}
const ymd=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function backupInfo(){$('lastBackup').textContent=loc.lastBackup?`上次備份：${new Date(loc.lastBackup).toLocaleDateString('zh-TW')}`:'還沒有備份過。'}
$('backup').onclick=async()=>{const ok=await saveFile(`日本旅行備份-${ymd()}.json`,JSON.stringify({app:'trip2027',version:1,exportedAt:new Date().toISOString(),data:loc},null,1),'application/json');if(ok){loc.lastBackup=new Date().toISOString();saveLocal();backupInfo();toast('備份檔已產生，請存到「檔案」或 iCloud')}};
$('restoreFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const j=JSON.parse(await f.text());if(j.app!=='trip2027'||!j.data||!j.data.edits)throw 0;const d=j.data;
  for(const c of ['events','cards','checks']){Object.assign(loc.edits[c],d.edits[c]||{});loc.del[c]=[...new Set([...loc.del[c],...(d.del?.[c]||[])])]}
  Object.assign(loc.expenses,d.expenses||{});loc.meta={...d.meta,...loc.meta};saveLocal();build();render();status();toast('已合併還原，同一筆不會重複')}catch(err){toast('這不是旅行 App 的備份檔')}};
$('csv').onclick=()=>{const r=+st.meta.rate||0;const rows=arr('expenses').sort((a,b)=>a.day-b.day);if(!rows.length){toast('還沒有花費可以匯出');return}
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  saveFile(`日本旅行花費-${ymd()}.csv`,'\ufeff'+[['日期','項目','類別','誰付的','日圓','台幣'],...rows.map(e=>[dayLabel(DAYS[e.day]||DAYS[0]),e.title,e.cat,e.payer,e.amt,Math.round(e.amt*r)])].map(x=>x.map(q).join(',')).join('\n'),'text/csv')};
$('resetBase').onclick=()=>{const b=$('resetBase');if(!b.dataset.arm){b.dataset.arm=1;b.textContent='再按一次：清掉這支手機對行程與資訊的修改';return}
  delete b.dataset.arm;b.textContent='還原成共用行程';loc.edits.events={};loc.edits.cards={};loc.del.events=[];loc.del.cards=[];saveLocal();build();render();status();$('baseNew').hidden=true;toast('已換成最新的共用行程')};
$('baseApply').onclick=()=>{$('resetBase').dataset.arm=1;$('resetBase').click()};
$('baseKeep').onclick=()=>{$('baseNew').hidden=true};

if('serviceWorker' in navigator){
  const had=!!navigator.serviceWorker.controller;let re=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||re)return;re=true;location.reload()});
  navigator.serviceWorker.register('sw.js').then(reg=>{
    const offer=w=>{$('update').hidden=false;$('updateBtn').onclick=()=>w.postMessage('skip-waiting')};
    if(reg.waiting&&had)offer(reg.waiting);
    reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&had)offer(w)})});
  }).catch(()=>{});
}
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
backupInfo();loadBase();
}

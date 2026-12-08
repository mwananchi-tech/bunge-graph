// Selecting a bill or topic in the everyone view: highlight, labels, panel and URL. Loaded as classic scripts in order (see index.html), so they share top-level scope.
/* ---------- item selection ---------- */
const BILLJ=new Map(),TOPJ=new Map();
const topicKey=j=>G.i[j][0]+'-'+encodeURIComponent(G.i[j][1].toLowerCase().replace(/\s+/g,'-'));
function indexItems(){for(let j=0;j<G.i.length;j++){const it=G.i[j];if(it[0]==='B'&&it[3])BILLJ.set(it[3],j);else TOPJ.set(topicKey(j),j)}}
const itemHash=j=>G.i[j][0]==='B'&&G.i[j][3]?'#b-'+G.i[j][3]:'#t-'+topicKey(j);
function itemFromHash(h){let m=h.match(/^#b-([0-9a-f-]{36})$/);if(m)return BILLJ.has(m[1])?BILLJ.get(m[1]):null;m=h.match(/^#t-(.+)$/);return m&&TOPJ.has(m[1])?TOPJ.get(m[1]):null}
const sel=()=>!iso&&pinned&&pinned.t==='i'?pinned.j:null;

/** Who spoke on item j: [{a, w}] by speeches, most first. */
function speakersOf(j){return G.iE[j].map(r=>({a:G.e[r],w:G.e[r+2]})).sort((x,y)=>y.w-x.w)}

function selectGlobal(j,{cam=true}={}){
  if(!ready||j==null)return;
  if(iso){release();setTimeout(()=>selectGlobal(j,{cam}),820);return}
  pinned={t:'i',j};
  const h=itemHash(j);if(location.hash!==h)history.replaceState(null,'',h);
  document.title=`${G.i[j][1]} · Bunge Graph`;
  card.hidden=true;$('empty').hidden=true;if(W<=720)setPanel(false,false);dr.hidden=false;sheetOpen();dr.dataset.mode='item';renderItemPanel(j);dr.scrollTop=0;
  paint();
  if(cam){const P=pos,pts=[nM+j,...G.iE[j].map(r=>G.e[r]).filter(a=>vm[a])];
    const xs=pts.map(p=>P[2*p]),ys=pts.map(p=>P[2*p+1]),pad=60;
    camTo(fitBox([d3.min(xs)-pad,d3.min(ys)-pad,d3.max(xs)+pad,d3.max(ys)+pad]),700)}
}
function clearGlobal(){
  if(sel()==null&&dr.dataset.mode!=='item')return;
  pinned=null;dr.dataset.mode='';dr.hidden=true;card.hidden=false;if(W<=720)setPanel(panelWant,false);
  if(/^#[bt]-/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
  document.title='Bunge Graph';updateEmpty();paint();
}

const ishards=new Map();
/** Bill or topic detail for item j (summary, sittings), from data/i/<j % 40>.json; undefined while loading. */
function itemDetail(j){
  const k=j%40;if(ishards.has(k)){const s=ishards.get(k);return s instanceof Promise?undefined:(s[j]||null)}
  ishards.set(k,getJSON(`data/i/${k}.json`).then(s=>{ishards.set(k,s);if(sel()===j)renderItemPanel(j)},()=>{ishards.set(k,{});if(sel()===j)renderItemPanel(j)}));
  return undefined;
}
/** A summary block; long ones start clamped with a Read more toggle. */
const sumHTML=s=>s.length>450?`<div class="sum clamp">${md(s)}</div><button type="button" class="link more" aria-expanded="false">Read more</button>`:`<div class="sum">${md(s)}</div>`;
const AI='<p class="ai">AI-generated from the Hansard and can be wrong. Check the sitting on Bunge Hub before quoting.</p>';
function billMeta(j){const d=G.i[j][0]==='B'?itemDetail(j):null;if(!d)return '';const m=[d.num,d.stage?'now at '+d.stage:'',d.by?'sponsored by '+d.by:''].filter(Boolean).join(' · ');return m?`<p class="meta">${esc(m)}</p>`:''}
function detailHTML(j){
  const it=G.i[j],d=itemDetail(j);
  if(d===undefined)return '<p class="hint">Loading summary…</p>';
  if(!d)return '';
  if(it[0]==='B'){
    return `${d.s?`<h3>Summary</h3>${AI}${sumHTML(d.s)}`:''}`;
  }
  const n=d.length,withS=d.filter(o=>o.s).length,show=itemShowAll===j?d:d.slice(0,5);
  return `<h3>${n===1?'Summary':`In ${plural(n,'sitting')}`}</h3>${withS?AI:''}
  ${show.map(o=>`<div class="occ"><div class="d"><b>${esc(fmtD(o.d))}</b><span>${esc(houseName(o.h))}</span></div>${o.s?sumHTML(o.s):'<p class="hint">No summary yet for this sitting.</p>'}${ext(bh('sittings',o.sid),'Sitting')} · ${ext(bh('topics',o.tid),'Topic')}</div>`).join('')}
  ${n>show.length?`<button type="button" class="mini" id="imore">Show all ${n} sittings</button>`:''}`;
}
let itemShowAll=null,whoN=20,whoFor=null;
function renderItemPanel(j){
  if(whoFor!==j){whoFor=j;whoN=20;itemShowAll=null}
  const it=G.i[j],sp=speakersOf(j),total=sp.reduce((s,x)=>s+x.w,0),hidden=sp.filter(x=>!vm[x.a]).length;
  const link=it[0]==='B'&&it[3]?ext(bh('bills',it[3]),'Bill on Bunge Hub'):ext(`${BH}/search?q=${encodeURIComponent(it[1])}`,'Find on Bunge Hub');
  dr.innerHTML=`<button type="button" class="back" id="iback">← Everyone</button>
  <p class="kind"><i style="background:var(${CATS[it[0]]})"></i>${esc(CATN[it[0]])}</p>
  <h2>${esc(it[1])}</h2>
  ${billMeta(j)}<p class="meta">${plural(sp.length,'member')} spoke on it · ${plural(total,'speech')}${it[0]!=='B'?' · across every sitting with this title':''}</p>
  <p style="margin:8px 0 0">${link}</p>
  ${detailHTML(j)}
  <h3>Who spoke</h3><p class="hint">Most speeches first. Pick a member to read their summaries for this ${it[0]==='B'?'bill':'item'}.${hidden?` ${plural(hidden,'member')} hidden by your filters.`:''}</p>
  <ul class="list who">${sp.slice(0,whoN).map(({a,w})=>{const r=G.m[a];return `<li data-a="${a}"${vm[a]?'':' class="off"'}><span>${esc(r[1])}<small>${esc([houseName(r[2]),r[3]].filter(Boolean).join(' · '))}</small></span><small>${w}</small></li>`}).join('')}</ul>
  ${sp.length>whoN?`<div class="pager"><button type="button" class="mini" id="wmore">Show ${Math.min(20,sp.length-whoN)} more</button><button type="button" class="mini" id="wall">Show all ${sp.length}</button><span class="hint">${whoN} of ${sp.length}</span></div>`:''}`;
  $('iback').addEventListener('click',clearGlobal);
  const keep=fn=>()=>{const y=dr.scrollTop;fn();renderItemPanel(j);dr.scrollTop=y};
  if($('wmore')){$('wmore').addEventListener('click',keep(()=>whoN+=20));$('wall').addEventListener('click',keep(()=>whoN=Infinity))}
  dr.querySelectorAll('.more').forEach(b=>b.addEventListener('click',()=>{const s=b.previousElementSibling,open=s.classList.toggle('clamp');b.textContent=open?'Read more':'Show less';b.setAttribute('aria-expanded',!open)}));
  const more=$('imore');if(more)more.addEventListener('click',()=>{itemShowAll=j;const y=dr.scrollTop;renderItemPanel(j);dr.scrollTop=y});
  dr.querySelector('.who').addEventListener('click',e=>{const li=e.target.closest('li[data-a]');if(!li)return;const a=+li.dataset.a;clearGlobal();isolate(a,j)});
}

/** Labels for the selected item and the members who spoke on it, in screen space, avoiding overlaps. */
function itemLabels(k){
  const j=sel();if(j==null||fade<.5)return;
  ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;ctx.lineJoin='round';
  const sx=p=>pos[2*p]*k+T.x,sy=p=>pos[2*p+1]*k+T.y,placed=[];
  const hit=r=>placed.some(o=>r[0]<o[2]&&r[2]>o[0]&&r[1]<o[3]&&r[3]>o[1]);
  // ring on the item itself
  const q=nM+j,ix=sx(q),iy=sy(q),ir=Math.max(5,1.6*(1+Math.sqrt(G.i[j][2])*.25)*Math.max(1,k*.6)+4);
  ctx.beginPath();ctx.arc(ix,iy,ir,0,7);ctx.lineWidth=2.5;ctx.strokeStyle=col.ink;ctx.stroke();
  const txt=(t,x,y,font,color,align='center')=>{ctx.font=font;const w=ctx.measureText(t).width,x0=align==='center'?x-w/2:x,r=[x0-3,y-13,x0+w+3,y+5];
    if(hit(r))return false;placed.push(r);ctx.textAlign=align;ctx.lineWidth=4;ctx.strokeStyle=col.bg;ctx.strokeText(t,x,y);ctx.fillStyle=color;ctx.fillText(t,x,y);return true};
  const name=G.i[j][1].length>60?G.i[j][1].slice(0,59)+'…':G.i[j][1];
  txt(name,ix,iy-ir-8,'600 15px "Newsreader",Georgia,serif',col.ink);
  let n=0;
  for(const {a} of speakersOf(j)){
    if(n>=60)break;if(!vm[a])continue;const x=sx(a),y=sy(a),r=G.r[a]*k;
    if(x<-40||x>W+40||y<-20||y>H+20)continue;
    if(txt(G.m[a][1],x,y+r+14,'600 12px "Inter",sans-serif',col.ink))n++;
  }
  ctx.restore();
}

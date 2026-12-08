// Isolating a member, hit testing, tooltips and the member panel. Loaded as classic scripts in order (see index.html), so they share top-level scope.
/* ---------- isolate / release ---------- */
async function isolate(a,selJ=null){
  if(!ready)return;
  const id=G.m[a][0];pinned=null;
  if(location.hash!=='#m-'+id)history.replaceState(null,'','#m-'+id);
  document.title=`${G.m[a][1]} · Bunge Graph`;
  iso={a,data:shards.get(id)||null,sel:null,view:'over',L:null,inM:new Uint8Array(nM),inI:new Uint8Array(G.i.length)};
  card.hidden=true;$('empty').hidden=true;dr.hidden=false;sheetOpen();dr.dataset.mode='member';renderDrawer();dr.scrollTop=0;
  setPanel(false,false);$('fopen').hidden=true;
  // The layout only needs the graph, so the focus animation starts at once; the member's
  // details (summaries, peers) load alongside it behind a spinner.
  const L=isoLayout(a,iso.data);iso.L=L;
  iso.inM[a]=1;for(const [p] of L.tgt)iso.inI[p-nM]=1;
  const end=Float32Array.from(G.xy);for(const [p,[x,y]] of L.tgt){end[2*p]=x;end[2*p+1]=y}
  if(selJ!=null&&iso.inI[selJ]){iso.sel=selJ;iso.view='item'}
  renderDrawer();tweenTo(end,0,800);camTo(fitBox(L.box),900);
  if(iso.data)return;
  const me=iso;me.loading=true;spin();
  try{await loadShard(id)}catch(err){if(iso===me)dr.insertAdjacentHTML('beforeend',`<p class="hint">Could not load details: ${esc(err.message)}</p>`)}
  me.loading=false;paint();
  if(iso!==me)return;
  iso.data=shards.get(id)||null;
  iso.L.groups=isoLayout(a,iso.data).groups;   // same positions, now with peers
  renderDrawer();
}
const shardP=new Map();
/** Fetch (once) the shard holding member id's details. */
function loadShard(id){
  const sk=parseInt(id.slice(0,8),16)%40;
  if(!shardP.has(sk))shardP.set(sk,getJSON(`data/s/${sk}.json`).then(sh=>{for(const k in sh)shards.set(k,sh[k])},err=>{shardP.delete(sk);throw err}));
  return shardP.get(sk);
}
let spinT=null;
/** Keep repainting while a member's details load, so the canvas spinner turns. */
function spin(){if(spinT||reduce)return;spinT=d3.timer(()=>{if(!iso||!iso.loading){spinT.stop();spinT=null;paint();return}paint()})}
function release(){
  if(!iso)return;
  history.replaceState(null,'',location.pathname+location.search);document.title='Bunge Graph';
  const keep=iso;iso.sel=null;dr.hidden=true;dr.dataset.mode='';card.hidden=false;$('fopen').hidden=true;setPanel(panelWant);
  tweenTo(Float32Array.from(G.xy),1,800,()=>{if(iso===keep)iso=null;updateEmpty()});
  camTo(fitBox(homeBox()),800);
}

/* ---------- picking ---------- */
function buildQT(){
  const pts=[];
  if(iso&&iso.L){pts.push([pos[2*iso.a],pos[2*iso.a+1],'m',iso.a,iso.L.R0]);for(const [p] of iso.L.tgt)pts.push([pos[2*p],pos[2*p+1],'i',p-nM,iso.L.nodeR.get(p)])}
  else{for(let a=0;a<nM;a++)if(vm[a])pts.push([pos[2*a],pos[2*a+1],'m',a,G.r[a]]);for(let j=0;j<G.i.length;j++)if(iv[j]&&F.cat.has(G.i[j][0]))pts.push([pos[2*(nM+j)],pos[2*(nM+j)+1],'i',j,2])}
  qt=d3.quadtree().x(d=>d[0]).y(d=>d[1]).addAll(pts);
}
function pickAt(px,py){
  if(!qt||tweening)return null;const [x,y]=T.invert([px,py]);
  let best=null,bd=Infinity;const reach=30+12/T.k;
  qt.visit((n,x0,y0,x1,y1)=>{if(!n.length){let d=n;do{const p=d.data,dist=(Math.hypot(p[0]-x,p[1]-y)-p[4])*T.k;const tol=p[2]==='i'?10:2;const score=p[2]==='m'?dist-6:dist;if(dist<=tol&&score<bd){bd=score;best=p}}while(d=d.next)}return x0>x+reach||x1<x-reach||y0>y+reach||y1<y-reach});
  return best?{t:best[2],j:best[3]}:null;
}
function goneNote(ix){return ix&&ix.end?`${ix.end==='deceased'?'Died':'Term ended'}${ix.endon?' '+fmtD(ix.endon):''}`:''}
function tipFor(f){
  const {m,i:items}=G;
  if(f.t==='m'){const r=m[f.j],ix=BYID[r[0]],gn=goneNote(ix);if(iso&&f.j===iso.a)return `<b>${esc(r[1])}</b>${esc(houseName(r[2]))}`;
    const pk=iso&&iso.data&&iso.data.peers.find(p=>p.id===r[0]);
    return `<b>${esc(r[1])}</b>${esc([houseName(r[2]),r[3]].filter(Boolean).join(' · '))}${gn?'<br>'+esc(gn):''}<br>${pk?`Spoke on ${pk.k} of the same items · click to switch`:`${plural(G.mE[f.j].length,'item')} · ${plural(r[5],'speech')}`}`}
  const it=items[f.j];
  if(iso){const r=G.mE[iso.a].find(r=>G.e[r+1]===f.j);return `<b>${esc(it[1])}</b>${esc(CATN[it[0]])} · ${plural(r?G.e[r+2]:0,'speech')} by ${esc(m[iso.a][1])}`}
  return `<b>${esc(it[1])}</b>${esc(CATN[it[0]])} · ${plural(it[2],'member')} spoke on it${sel()===f.j?'':' · click to select'}`;
}
cv.addEventListener('pointermove',ev=>{
  if(!ready||ev.buttons)return;const b=cv.getBoundingClientRect(),px=ev.clientX-b.left,py=ev.clientY-b.top;const f=pickAt(px,py);
  if(f){tip.innerHTML=tipFor(f);tip.hidden=false;let x=px+14,y=py+14;if(x>b.width-310)x=px-310;if(y>b.height-100)y=py-90;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px'}else tip.hidden=true;
  const same=(f&&hot&&f.t===hot.t&&f.j===hot.j)||(!f&&!hot);if(same)return;
  if(f&&f.t==='m'&&!iso)loadShard(G.m[f.j][0]).catch(()=>{});hot=f;cv.classList.toggle('hot',!!f);paint()});
cv.addEventListener('pointerleave',()=>{hot=null;tip.hidden=true;paint()});
cv.addEventListener('click',ev=>{
  if(!ready)return;const b=cv.getBoundingClientRect();const f=pickAt(ev.clientX-b.left,ev.clientY-b.top);
  if(iso){
    if(!f){if(iso.sel!=null){iso.sel=null;iso.view='over';renderDrawer();paint()}return}
    if(f.t==='m'){if(f.j===iso.a){iso.sel=null;iso.view='over';renderDrawer();paint()}else isolate(f.j);return}
    selectItem(f.j);return;
  }
  if(f&&f.t==='m'){clearGlobal();isolate(f.j);return}
  if(f)selectGlobal(f.j);else clearGlobal();
});
addEventListener('keydown',e=>{if(e.key!=='Escape'||e.target.closest('input'))return;if(iso)release();else clearGlobal()});

/* ---------- member drawer ---------- */
function memberItem(j){
  const d=iso&&iso.data;if(!d)return null;const it=G.i[j];
  if(it[0]==='B')return d.bills.find(b=>b.id===it[3])||null;
  const lt=it[1].toLowerCase();return d.topics.find(t=>t.c===it[0]&&t.t.toLowerCase()===lt)||null;
}
function selectItem(j){iso.sel=j;iso.view='item';renderDrawer();paint();dr.scrollTop=0}
function occHTML(o){
  const link=[o.sid?ext(bh('sittings',o.sid),'Sitting'):'',o.tid?ext(bh('topics',o.tid),'Topic'):''].filter(Boolean).join(' · ');
  return `<div class="occ"><div class="d"><b>${esc(fmtD(o.d))}</b><span>${o.st?esc(o.st)+' · ':''}${plural(o.n||0,'speech')}</span></div>${o.s?md(o.s):'<p class="hint">No summary yet for this contribution.</p>'}${link}</div>`;
}
function groupItems(c){return iso.L?(iso.L.groups.find(g=>g.c===c)||{nodes:[]}).nodes:[]}
function listHTML(c,f){
  f=(f||'').toLowerCase();
  const rows=groupItems(c).map(n=>c==='P'?{key:'p'+n.p,label:G.m[n.p][1],w:n.w}:{key:'i'+(n.p-nM),label:G.i[n.p-nM][1],w:n.w}).filter(r=>!f||r.label.toLowerCase().includes(f));
  return `<ul class="list">${rows.slice(0,400).map(r=>`<li data-k="${esc(r.key)}"><span>${esc(r.label)}</span><small>${esc(r.w)}</small></li>`).join('')}</ul>${rows.length>400?`<p class="hint">Showing 400 of ${rows.length}. Filter to narrow down.</p>`:''}`;
}
function renderDrawer(){
  if(!iso)return;
  const a=iso.a,r=G.m[a],ix=BYID[r[0]]||{},d=iso.data,gn=goneNote(ix);
  let h=`<button type="button" class="back" id="back">← Everyone</button>
  <h2>${esc(r[1])}</h2><p class="meta">${esc([ix.con,r[3],houseName(r[2])].filter(Boolean).join(' · '))}</p>`;
  if(gn)h+=`<p class="gone">Not currently serving. ${esc(gn)}.</p>`;
  h+=`<p style="margin:8px 0 0">${ext(bh('members',r[0]),'Profile on Bunge Hub')}</p>`;
  if(!d){h+=`<div class="loading" role="status"><span class="spinner" aria-hidden="true"></span>Loading contributions…</div><div class="skel"><i></i><i></i><i></i><i></i></div>`;dr.innerHTML=h;bindDrawer();return}
  const nt=d.topics.length,spk=d.topics.reduce((s,t)=>s+sumN(t.o),0)+d.bills.reduce((s,b)=>s+sumN(b.o),0);
  const same=INDEX.filter(x=>x.h===r[2]),rank=same.findIndex(x=>x.id===r[0])+1;
  h+=`<div class="stats"><div><b>${spk.toLocaleString()}</b><span>speeches</span></div><div><b>${nt.toLocaleString()}</b><span>topics</span></div><div><b>${d.bills.length}</b><span>bills</span></div><div><b>${d.bills.filter(b=>b.sp).length}</b><span>sponsored</span></div></div>
  <p class="hint">${spk?`Ranks ${rank} of ${same.length} in the ${esc(houseName(r[2]))} by recorded speeches${ix.f?`, ${esc(fmtD(ix.f))} to ${esc(fmtD(ix.l))}`:''}.`:'No recorded contributions are linked to this member yet.'}</p>`;
  if(iso.view==='item'&&iso.sel!=null){
    const it=memberItem(iso.sel),g=G.i[iso.sel][0];
    h+=`<div class="det"><button type="button" class="link" data-v="over">← All groups</button>`;
    if(!it)h+=`<h3>${esc(G.i[iso.sel][1])}</h3><p class="hint">Details not found.</p>`;
    else{const o=it.o;
      h+=`<h3>${esc(it.t)}${it.sp?'<span class="chip">Sponsor</span>':''}</h3><p class="meta">${esc(CATN[g])}${it.num?' · '+esc(it.num):''}${it.stage?' · now at '+esc(it.stage):''}${it.id?' · '+ext(bh('bills',it.id),'Bill on Bunge Hub'):''}<br>${plural(sumN(o),'speech')} over ${plural(o.length,'sitting')} · ${plural(G.i[iso.sel][2],'member')} spoke on it in total</p>
      ${o.length?'<p class="ai">Summaries are AI-generated from the Hansard and can be wrong. Check the sitting on Bunge Hub before quoting.</p>'+o.slice().reverse().map(occHTML).join(''):'<p class="hint">Sponsored by this member; no recorded speech on it yet.</p>'}`}
    h+='</div>';
  }else if(iso.view.startsWith('g:')){
    const c=iso.view.slice(2);
    h+=`<div class="det"><button type="button" class="link" data-v="over">← All groups</button><h3>${esc(CATN[c])}</h3><p class="meta">${c==='P'?'Members who spoke on the most of the same bills and topics. Shared debate, not political alignment.':'Most speeches first'}</p>
    <input class="filter" id="lf" type="search" placeholder="Filter this list" aria-label="Filter this list"><div id="lb">${listHTML(c)}</div></div>`;
  }else{
    const gs=iso.L?iso.L.groups:[];
    h+=`<div class="det"><h3>Everything, by group</h3><p class="meta">Click a dot or face in the graph, or a group here.</p>
    <ul class="list">${gs.map(g=>`<li data-v="g:${g.c}"><span><i style="background:var(${CATS[g.c]})"></i>${esc(CATN[g.c])}</span><small>${g.nodes.length}</small></li>`).join('')}</ul></div>`;
    const com=(d.p.com||[]).filter(s=>/^(member|chair|vice|deputy)/i.test(String(s).trim())&&/committee/i.test(String(s))).map(s=>String(s).replace(/^Member of the\s+/i,'').replace(/\s*committee\.?$/i,''));
    if(com.length)h+=`<div class="det"><h3>Committees</h3><ul class="list plain">${com.map(s=>`<li><span>${esc(s)}</span></li>`).join('')}</ul></div>`;
  }
  dr.innerHTML=h;bindDrawer();
}
function bindDrawer(){
  $('back').addEventListener('click',release);
  dr.querySelectorAll('[data-v]').forEach(el=>el.addEventListener('click',()=>{iso.view=el.dataset.v;if(iso.view==='over')iso.sel=null;renderDrawer();paint();dr.scrollTop=0}));
  const bindList=()=>dr.querySelectorAll('[data-k]').forEach(li=>li.addEventListener('click',()=>{const k=li.dataset.k;if(k[0]==='p')isolate(+k.slice(1));else selectItem(+k.slice(1))}));
  const lf=$('lf');if(lf)lf.addEventListener('input',()=>{$('lb').innerHTML=listHTML(iso.view.slice(2),lf.value);bindList()});
  bindList();
}

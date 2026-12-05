// The floating filters panel and which members pass it. Loaded as classic scripts in order (see index.html), so they share top-level scope.
/* ---------- filters ---------- */
const keyOf={party:m=>m.party||'',county:m=>m.county||'',st:m=>m.st||'',end:m=>m.end||'',h:m=>m.h};
const nameOf={party:v=>v||'No party listed',county:v=>v||'No county',st:v=>v||'Not listed',end:v=>endName[v]||v,h:houseName};
function passes(m,skip){
  for(const k of ['h','end','st','party','county']){if(k===skip||!F[k])continue;if(!F[k].has(keyOf[k](m)))return false}
  if(m.sp<F.min)return false;if(F.sp&&!m.ns)return false;return true;
}
function optsHTML(k,query){
  const counts=new Map();for(const m of INDEX){const v=keyOf[k](m);counts.set(v,(counts.get(v)||0)+1)}
  const live=new Map();for(const m of INDEX)if(passes(m,k)){const v=keyOf[k](m);live.set(v,(live.get(v)||0)+1)}
  let vals=[...counts.keys()];
  if(k==='h')vals=['NA','S'];else if(k==='end')vals=['','deceased','term_ended'].filter(v=>counts.has(v));
  else vals.sort((x,y)=>(counts.get(y)-counts.get(x))||nameOf[k](x).localeCompare(nameOf[k](y)));
  const q=(query||'').toLowerCase();
  return vals.filter(v=>!q||nameOf[k](v).toLowerCase().includes(q)).map(v=>{
    const on=!F[k]||F[k].has(v);
    return `<label class="opt"><input type="checkbox" data-f="${k}" value="${esc(v)}" ${on?'checked':''}><span>${esc(nameOf[k](v))}</span>${k==='party'||k==='county'?`<button type="button" class="only" data-only="${k}" data-v="${esc(v)}" aria-label="Only ${esc(nameOf[k](v))}">only</button>`:''}<small>${live.get(v)||0}/${counts.get(v)}</small></label>`}).join('');
}
function renderFilters(){
  for(const k of ['h','end','st','party','county'])$('f-'+k).innerHTML=optsHTML(k,k==='party'?$('fs-party').value:k==='county'?$('fs-county').value:'');
  const per=Object.fromEntries(IC.map(c=>[c,0]));for(const it of G.i)per[it[0]]++;
  $('f-cat').innerHTML=IC.map(c=>`<label class="opt"><input type="checkbox" data-c="${c}" ${F.cat.has(c)?'checked':''}><i style="background:var(${CATS[c]})"></i><span>${esc(CATN[c])}</span><small>${per[c].toLocaleString()}</small></label>`).join('');
  const n=vm.reduce((s,v)=>s+v,0);
  $('fcount').innerHTML=`Showing <b>${n}</b> of ${INDEX.length} members`;
}
function allOf(k){return new Set(INDEX.map(keyOf[k]))}
$('fp').addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.f){const k=t.dataset.f;if(!F[k])F[k]=allOf(k);t.checked?F[k].add(t.value):F[k].delete(t.value);norm(k)}
  else if(t.dataset.c){t.checked?F.cat.add(t.dataset.c):F.cat.delete(t.dataset.c)}
  else if(t.id==='f-min')F.min=+t.value;else if(t.id==='f-sp')F.sp=t.checked;else return;
  filtersChanged();
});
const qOf=k=>k==='party'?$('fs-party').value.trim().toLowerCase():k==='county'?$('fs-county').value.trim().toLowerCase():'';
function shown(k){const q=qOf(k);return [...allOf(k)].filter(v=>!q||nameOf[k](v).toLowerCase().includes(q))}
function norm(k){if(F[k]&&F[k].size===allOf(k).size)F[k]=null}
$('fp').addEventListener('click',e=>{
  const o=e.target.closest('[data-only]');
  if(o){e.preventDefault();const k=o.dataset.only,v=o.dataset.v;if(k==='cat')F.cat=new Set([v]);else F[k]=new Set([v]);filtersChanged();return}
  const b=e.target.closest('[data-all],[data-none]');if(!b)return;
  const k=b.dataset.all||b.dataset.none,on=!!b.dataset.all;
  if(k==='cat'){F.cat=on?new Set(IC):new Set();filtersChanged();return}
  if(!qOf(k)){F[k]=on?null:new Set()}
  else{if(!F[k])F[k]=allOf(k);for(const v of shown(k))on?F[k].add(v):F[k].delete(v);norm(k)}
  filtersChanged();
});
$('fs-party').addEventListener('input',()=>$('f-party').innerHTML=optsHTML('party',$('fs-party').value));
$('fs-county').addEventListener('input',()=>$('f-county').innerHTML=optsHTML('county',$('fs-county').value));
$('freset').addEventListener('click',()=>{F.h=F.end=F.st=F.party=F.county=null;F.cat=new Set(IC);F.min=0;F.sp=false;$('f-min').value='0';$('f-sp').checked=false;$('fs-party').value=$('fs-county').value='';filtersChanged()});
let refit=0;
function filtersChanged(){applyShow();renderFilters();setPanel(!$('fp').hidden,false);updateEmpty();
  if(dr.dataset.mode==='item'){if(sel()==null)clearGlobal();else renderItemPanel(pinned.j)}
  paint();if(!iso&&sel()==null){clearTimeout(refit);refit=setTimeout(()=>camTo(fitBox(homeBox()),650),250)}}
function updateEmpty(){$('empty').hidden=!!iso||vm.some(v=>v)}
function applyShow(){
  vm=G.m.map(r=>passes(BYID[r[0]])?1:0);iv=new Uint8Array(G.i.length);
  for(let r=0;r<G.e.length;r+=3)if(vm[G.e[r]])iv[G.e[r+1]]=1;
  if(pinned&&(pinned.t==='m'?!vm[pinned.j]:!iv[pinned.j]||!F.cat.has(G.i[pinned.j][0])))pinned=null;
  if(!iso)buildQT();
}
let panelWant=innerWidth>600;
function activeCount(){let n=0;for(const k of ['h','end','st','party','county'])if(F[k])n++;if(F.cat.size<IC.length)n++;if(F.min>0)n++;if(F.sp)n++;return n}
const FOPEN_IC=document.querySelector('#fopen svg').outerHTML;
function setPanel(open,remember=true){if(remember)panelWant=open;$('fp').hidden=!open;$('fopen').hidden=open;$('fopen').setAttribute('aria-expanded',open);const n=activeCount();$('fopen').innerHTML=FOPEN_IC+'<span>Filters</span>'+(n?`<b>${n}</b>`:'');$('fopen').setAttribute('aria-label',n?`Filters, ${n} active`:'Filters')}
$('fopen').addEventListener('click',()=>{setPanel(true);$('fclose').focus()});
$('fclose').addEventListener('click',()=>{setPanel(false);$('fopen').focus()});
setPanel(panelWant);

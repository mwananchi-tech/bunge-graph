// Boot: load data, wire events, follow the URL hash. Loaded as classic scripts in order (see index.html), so they share top-level scope.
/* ---------- boot ---------- */
function fit(){const b=cv.getBoundingClientRect();W=b.width;H=b.height;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;paint()}
const ro=new ResizeObserver(fit);ro.observe($('web'));
const mo=new MutationObserver(recolor);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',recolor);
face.onload=paint;face.src='faces.jpg';
Promise.all([getJSON('data/index.json'),getJSON('data/all.json',got=>{$('wl').textContent=`Loading everyone… ${(got/1024).toFixed(0)} KB`})]).then(([idx,d])=>{
  INDEX=idx;for(const m of INDEX)BYID[m.id]=m;
  G=d;nM=d.m.length;d.m.forEach((r,a)=>AIDX.set(r[0],a));
  const max=d3.max(d.m,r=>+r[5])||1;G.r=d.m.map(r=>9+17*Math.sqrt((+r[5]||0)/max));
  G.byCat={};for(const c of IC)G.byCat[c]=[];G.mE=d.m.map(()=>[]);G.iE=d.i.map(()=>[]);
  for(let r=0;r<d.e.length;r+=3){G.byCat[d.i[d.e[r+1]][0]].push(r);G.mE[d.e[r]].push(r);G.iE[d.e[r+1]].push(r)}
  indexItems();pos=Float32Array.from(d.xy);applyShow();renderFilters();
  $('wl').remove();ready=true;recolor();fit();
  const end=fitBox(homeBox());
  const hm=location.hash.match(/^#m-([0-9a-f-]{36})$/),start=hm&&AIDX.has(hm[1])?AIDX.get(hm[1]):null;
  if(start!=null){camTo(end,0);isolate(start);return}
  const sj=itemFromHash(location.hash);if(sj!=null){camTo(end,0);selectGlobal(sj);return}
  if(reduce)camTo(end,0);
  else{d3.select(cv).call(zoom.transform,d3.zoomIdentity.translate(W/2,H/2).scale(end.k*.35).translate(-(W/2-end.x)/end.k,-(H/2-end.y)/end.k));d3.select(cv).transition().duration(1600).ease(d3.easeCubicOut).call(zoom.transform,end)}
}).catch(err=>{const l=$('wl');if(l)l.textContent='Could not load the graph: '+err.message});
addEventListener('hashchange',()=>{if(!ready)return;const hm=location.hash.match(/^#m-([0-9a-f-]{36})$/);if(hm&&AIDX.has(hm[1])){const a=AIDX.get(hm[1]);if(!iso||iso.a!==a){clearGlobal();isolate(a)}return}
  const sj=itemFromHash(location.hash);if(sj!=null){if(sel()!==sj)selectGlobal(sj);return}
  if(iso)release();else clearGlobal()});

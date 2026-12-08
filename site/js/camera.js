// A member's isolated layout, plus camera fit, zoom and tweens. Loaded as classic scripts in order (see index.html), so they share top-level scope.
/* ---------- isolation layout ---------- */
/** A member's neighbourhood, in place: their items keep their positions in the full graph. */
function isoLayout(a,data){
  const {e,i:items}=G,mx=G.xy[2*a],my=G.xy[2*a+1];
  const rows=G.mE[a].map(r=>({p:nM+e[r+1],j:e[r+1],w:e[r+2]}));
  const maxw=d3.max(rows,d=>d.w)||1,groups=[];
  for(const c of IC){
    const nodes=rows.filter(d=>items[d.j][0]===c).sort((x,y)=>y.w-x.w);
    nodes.forEach(n=>n.r=1.6+4.4*Math.sqrt(n.w/maxw));
    if(nodes.length)groups.push({c,nodes});
  }
  // peers are listed in the panel only; on the canvas they fade with everyone else
  const peers=((data&&data.peers)||[]).map(p=>({p:AIDX.get(p.id),w:p.k})).filter(d=>d.p!=null&&d.p!==a);
  if(peers.length)groups.push({c:'P',nodes:peers});
  const nodeR=new Map(),tgt=new Map();
  // Far-off items (shared with many members, so laid out elsewhere) are pulled in along their own
  // direction: within R they stay put, beyond it distance grows only logarithmically.
  const its0=groups.filter(g=>g.c!=='P').flatMap(g=>g.nodes);
  const dist=its0.map(n=>Math.hypot(G.xy[2*n.p]-mx,G.xy[2*n.p+1]-my)).sort((x,y)=>x-y);
  const Rk=Math.max(140,d3.quantile(dist,.5)||0);
  for(const n of its0){
    const dx=G.xy[2*n.p]-mx,dy=G.xy[2*n.p+1]-my,d=Math.hypot(dx,dy)||1,d2=d<=Rk?d:Rk*(1+.45*Math.log(d/Rk));
    nodeR.set(n.p,n.r);tgt.set(n.p,[mx+dx*d2/d,my+dy*d2/d]);
  }
  // labels: heaviest item of each group in turn
  const order=[];const its=groups.filter(g=>g.c!=='P');
  for(let i=0;;i++){let any=false;for(const g of its){const n=g.nodes[i];if(n){any=true;order.push({p:n.p,txt:G.i[n.p-nM][1]})}}if(!any)break}
  const xs=[mx],ys=[my];for(const [x,y] of tgt.values()){xs.push(x);ys.push(y)}
  // room for labels, which run sideways from their dots
  const x0=d3.min(xs),x1=d3.max(xs),y0=d3.min(ys),y1=d3.max(ys),px=40+(x1-x0)*.18,py=40;
  return {groups,tgt,nodeR,R0:Math.max(16,G.r[a]*1.3),order,box:[x0-px,y0-py,x1+px,y1+py]};
}

/* ---------- camera + tween ---------- */
const zoom=d3.zoom().scaleExtent([.04,10]).on('zoom',ev=>{T=ev.transform;paint()});
d3.select(cv).call(zoom).on('dblclick.zoom',null);
function viewArea(){const on=(iso||sel()!=null)&&!dr.hidden,side=on&&W>720?Math.min(410,W):0,bottom=on&&W<=720?Math.min(sheetH()||H*.56,H*.56):0,fp=$('fp'),left=!fp.hidden&&W>600?fp.offsetWidth+24:0;return {left,w:W-side-left,h:H-bottom,top:16}}
function fitBox(box){if(!box)return null;const [x0,y0,x1,y1]=box;const v=viewArea(),s=Math.min(6,v.w/((x1-x0)*1.08+30),(v.h-v.top)/((y1-y0)*1.08+30));return d3.zoomIdentity.translate(v.left+v.w/2-s*(x0+x1)/2,v.top+(v.h-v.top)/2-s*(y0+y1)/2).scale(s)}
function homeBox(){
  const con=[];for(let a=0;a<nM;a++)if(vm[a]&&G.mE[a].length)con.push(a);
  if(!con.length)for(let a=0;a<nM;a++)if(vm[a])con.push(a);
  if(!con.length)return null;
  const xs=con.map(a=>G.xy[2*a]),ys=con.map(a=>G.xy[2*a+1]);const x0=d3.min(xs),x1=d3.max(xs),y0=d3.min(ys),y1=d3.max(ys),px=Math.max(80,(x1-x0)*.1),py=Math.max(80,(y1-y0)*.1);
  return [x0-px,y0-py,x1+px,y1+py];
}
function camTo(t,ms){if(!t)return;if(reduce||!ms)d3.select(cv).call(zoom.transform,t);else d3.select(cv).transition().duration(ms).ease(d3.easeCubicInOut).call(zoom.transform,t)}
let tw=null;
function tweenTo(end,fadeTo,ms,done){
  if(tw)tw.stop();const start=pos.slice(),f0=fade;tweening=true;hot=null;tip.hidden=true;
  const fin=()=>{pos=end;fade=fadeTo;tweening=false;tw=null;done&&done();buildQT();paint()};
  if(reduce){fin();return}
  tw=d3.timer(el=>{const u=Math.min(1,el/ms),q=d3.easeCubicInOut(u);
    for(let n=0;n<pos.length;n++)pos[n]=start[n]+(end[n]-start[n])*q;fade=f0+(fadeTo-f0)*q;paint();if(u>=1){tw.stop();fin()}});
}

// A member's isolated layout, plus camera fit, zoom and tweens. Loaded as classic scripts in order (see index.html), so they share top-level scope.
/* ---------- isolation layout ---------- */
function isoLayout(a,data){
  const {e,i:items}=G,mx=G.xy[2*a],my=G.xy[2*a+1];
  const rows=G.mE[a].map(r=>({p:nM+e[r+1],j:e[r+1],w:e[r+2]}));
  const maxw=d3.max(rows,d=>d.w)||1,groups=[];
  for(const c of IC){
    const nodes=rows.filter(d=>items[d.j][0]===c).sort((x,y)=>y.w-x.w);
    nodes.forEach(n=>n.r=1.8+5.5*Math.sqrt(n.w/maxw));
    if(nodes.length)groups.push({c,nodes,s:7.5});
  }
  const peers=((data&&data.peers)||[]).map(p=>({p:AIDX.get(p.id),w:p.k})).filter(d=>d.p!=null&&d.p!==a);
  if(peers.length){const mk=d3.max(peers,d=>d.w);peers.forEach(n=>n.r=8+8*Math.sqrt(n.w/mk));groups.push({c:'P',nodes:peers,s:27})}
  const R0=30;groups.forEach(g=>{g.rc=g.s*Math.sqrt(g.nodes.length)+6;g.wt=g.rc+40});
  const tot=d3.sum(groups,g=>g.wt)||1;let acc=-Math.PI/2;
  const tgt=new Map(),nodeR=new Map();
  for(const g of groups){
    const sec=2*Math.PI*g.wt/tot;g.ang=acc+sec/2;acc+=sec;
    const D=Math.max(R0+g.rc+90,(g.rc+18)/Math.sin(Math.min(sec/2,1.4)));
    const ux=Math.cos(g.ang),uy=Math.sin(g.ang);
    g.cx=mx+ux*D;g.cy=my+uy*D;g.hx=mx+ux*(D-g.rc-16);g.hy=my+uy*(D-g.rc-16);
    g.nodes.forEach((n,i)=>{const rr=g.s*Math.sqrt(i+.5),th=i*2.399963+g.ang;tgt.set(n.p,[g.cx+rr*Math.cos(th),g.cy+rr*Math.sin(th)]);nodeR.set(n.p,n.r)});
  }
  const order=[];const items0=groups.filter(g=>g.c!=='P');
  for(let i=0;;i++){let any=false;for(const g of items0){const n=g.nodes[i];if(n){any=true;order.push({p:n.p,txt:G.i[n.p-nM][1]})}}if(!any)break}
  const xs=[mx-R0-60,mx+R0+60],ys=[my-R0,my+R0+30];
  for(const g of groups){const lx=Math.cos(g.ang),ly=Math.sin(g.ang);xs.push(g.cx-g.rc-10+(lx<-.35?-230:0),g.cx+g.rc+10+(lx>.35?230:0));ys.push(g.cy-g.rc-(ly<-.35?40:20),g.cy+g.rc+(ly>.35?40:20))}
  return {groups,tgt,nodeR,R0,order,box:[d3.min(xs),d3.min(ys),d3.max(xs),d3.max(ys)]};
}

/* ---------- camera + tween ---------- */
const zoom=d3.zoom().scaleExtent([.04,10]).on('zoom',ev=>{T=ev.transform;paint()});
d3.select(cv).call(zoom).on('dblclick.zoom',null);
function viewArea(){const on=(iso||sel()!=null)&&!dr.hidden,side=on&&W>720?Math.min(410,W):0,bottom=on&&W<=720?H*.56:0,fp=$('fp'),left=!fp.hidden&&W>600?fp.offsetWidth+24:0;return {left,w:W-side-left,h:H-bottom,top:16}}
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

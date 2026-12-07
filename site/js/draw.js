// Canvas rendering: edges, dots, faces and labels. Loaded as classic scripts in order (see index.html), so they share top-level scope.
/* ---------- drawing ---------- */
function paint(){cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}
function faceAt(a,x,y,r,ring,lw,k){
  ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.closePath();ctx.clip();
  const f=G.m[a][4];
  if(f>=0&&face.complete&&face.naturalWidth)ctx.drawImage(face,(f%21)*96,Math.floor(f/21)*96,96,96,x-r,y-r,2*r,2*r);else{ctx.fillStyle=col.mute;ctx.fill()}
  ctx.restore();ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.lineWidth=lw/k;ctx.strokeStyle=ring;ctx.stroke();
}
function label(text,x,y,k,size,weight,color,align){
  ctx.font=`${weight} ${size/k}px ${weight>=800?'"Newsreader",Georgia,serif':'"Inter",sans-serif'}`;ctx.textAlign=align||'center';ctx.lineWidth=4/k;ctx.lineJoin='round';
  ctx.strokeStyle=col.bg;ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);
}
const seatOf=a=>{const ix=BYID[G.m[a][0]]||{};if(ix.st==='Nominated')return 'nom';if(ix.st==="Women's Representative")return 'wr';return G.m[a][2]==='S'?'sen':'mp'};
const ringOf=a=>({mp:col.red,wr:col.green,sen:col.gold,nom:col.grey})[seatOf(a)];
function frame(){
  if(!ready||!W)return;
  const {m,i:items,e}=G,k=T.k,P=pos;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=col.bg;ctx.fillRect(0,0,W,H);
  ctx.setTransform(dpr*k,0,0,dpr*k,dpr*T.x,dpr*T.y);
  const focus=!iso&&(pinned||hot);
  const inI=iso?iso.inI:null,inM=iso?iso.inM:null;
  if(fade>.01){
    const dim=!!focus;ctx.lineWidth=.6/k;
    for(const c of IC){
      if(!F.cat.has(c))continue;ctx.beginPath();
      for(const r of G.byCat[c]){const a=e[r];if(!vm[a]||(inM&&inM[a]))continue;const b=nM+e[r+1];ctx.moveTo(P[2*a],P[2*a+1]);ctx.lineTo(P[2*b],P[2*b+1])}
      ctx.strokeStyle=col[c];ctx.globalAlpha=fade*(dim?.03:Math.min(.22,.07*Math.sqrt(k)+.04));ctx.stroke();
    }
    if(focus){
      ctx.globalAlpha=.9;ctx.lineWidth=1.2/k;const rows=focus.t==='m'?G.mE[focus.j]:G.iE[focus.j];
      for(const c of IC){if(!F.cat.has(c))continue;ctx.beginPath();let any=false;
        for(const r of rows){const it=e[r+1];if(items[it][0]!==c||!vm[e[r]])continue;any=true;const a=e[r],b=nM+it;ctx.moveTo(P[2*a],P[2*a+1]);ctx.lineTo(P[2*b],P[2*b+1])}
        if(any){ctx.strokeStyle=col[c];ctx.stroke()}}
    }
    ctx.globalAlpha=fade*(dim?.35:.9);const ds=Math.max(1.2,1.6/Math.sqrt(k));
    for(const c of IC){if(!F.cat.has(c))continue;ctx.fillStyle=col[c];ctx.beginPath();
      for(let j=0;j<items.length;j++){if(items[j][0]!==c||!iv[j]||(inI&&inI[j]))continue;const x=P[2*(nM+j)],y=P[2*(nM+j)+1],r=ds*(1+Math.sqrt(items[j][2])*.25);ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,7)}
      ctx.fill()}
    const lit=focus?(focus.t==='m'?new Set([focus.j]):new Set(G.iE[focus.j].map(r=>e[r]))):null;
    for(let a=0;a<nM;a++){
      if(!vm[a]||(inM&&inM[a]))continue;const x=P[2*a],y=P[2*a+1],r=G.r[a];
      if(x*k+T.x<-r*k||x*k+T.x>W+r*k||y*k+T.y<-r*k||y*k+T.y>H+r*k)continue;
      const off=lit&&!lit.has(a);ctx.globalAlpha=fade*(off?.25:1);
      const me=focus&&focus.t==='m'&&focus.j===a;
      faceAt(a,x,y,r,me?col.ink:ringOf(a),(me?4:2)*Math.max(1,k*.6),k);
      if(k>1.4&&!off&&sel()==null)label(m[a][1],x,y+r+13/k,k,12,600,col.ink);
    }
  }
  if(iso&&iso.L){
    // the member's own neighbourhood, drawn where it already sits in the full graph
    const L=iso.L,t=1-fade,ma=iso.a,mx=P[2*ma],my=P[2*ma+1],grow=Math.max(1,.9/Math.sqrt(k));
    ctx.lineWidth=1/k;
    for(const g of L.groups){if(g.c==='P')continue;ctx.strokeStyle=col[g.c];ctx.globalAlpha=.14+.3*t;ctx.beginPath();
      for(const n of g.nodes){ctx.moveTo(mx,my);ctx.lineTo(P[2*n.p],P[2*n.p+1])}ctx.stroke()}
    if(iso.sel!=null){const q=nM+iso.sel;ctx.globalAlpha=1;ctx.lineWidth=2.2/k;ctx.strokeStyle=col[G.i[iso.sel][0]];ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(P[2*q],P[2*q+1]);ctx.stroke()}
    ctx.globalAlpha=1;
    for(const g of L.groups){if(g.c==='P')continue;ctx.fillStyle=col[g.c];ctx.beginPath();
      for(const n of g.nodes){const x=P[2*n.p],y=P[2*n.p+1],r=n.r*grow;ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,7)}ctx.fill()}
    const ring=(q,extra,w,c)=>{const r=(L.nodeR.get(q)||3)*grow;ctx.beginPath();ctx.arc(P[2*q],P[2*q+1],r+extra/k,0,7);ctx.lineWidth=w/k;ctx.strokeStyle=c;ctx.stroke()};
    if(iso.sel!=null)ring(nM+iso.sel,3,3,col.red);
    if(hot&&hot.t==='i')ring(nM+hot.j,2,2,col.ink);
    faceAt(ma,mx,my,L.R0,ringOf(ma),4,k);
    if(iso.loading){const a0=performance.now()/180;ctx.beginPath();ctx.arc(mx,my,L.R0+7/k,a0,a0+Math.PI*1.2);ctx.lineWidth=3/k;ctx.lineCap='round';ctx.strokeStyle=col.ink;ctx.globalAlpha=.85;ctx.stroke();ctx.lineCap='butt';ctx.globalAlpha=1}
    if(t>.6)isoLabels(L,k);
    if(k*L.R0>14)label(m[ma][1],mx,my+L.R0+20/k,k,16,800,col.ink);
  }
  ctx.globalAlpha=1;
  if(!iso)itemLabels(k);
}

function isoLabels(L,k){
  ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;
  ctx.font='500 12px "Inter",sans-serif';ctx.textAlign='left';ctx.lineJoin='round';
  const placed=[],va=viewArea();
  const sx=q=>pos[2*q]*k+T.x,sy=q=>pos[2*q+1]*k+T.y;
  // keep clear of the member's own face and name
  const mx=sx(iso.a),my=sy(iso.a),mr=L.R0*k;placed.push([mx-mr-90,my-mr,mx+mr+90,my+mr+28]);
  const hit=r=>placed.some(o=>r[0]<o[2]&&r[2]>o[0]&&r[1]<o[3]&&r[3]>o[1]);
  ctx.textAlign='left';
  const draw=(q,txt,bold)=>{
    const x=sx(q),y=sy(q),r=(L.nodeR.get(q)||3)*Math.max(1,.9/Math.sqrt(k))*k;if(x<-50||x>W+50||y<-20||y>H+20)return false;
    ctx.font=`${bold?600:500} 12px "Inter",sans-serif`;
    const w=ctx.measureText(txt).width,left=x>mx,rx=left?x+r+4:x-r-4-w,rect=[rx-2,y-8,rx+w+2,y+8];
    if(!bold&&(hit(rect)||rect[0]<va.left+4||rect[2]>va.left+va.w-4||rect[1]<4||rect[3]>va.h-4))return false;placed.push(rect);
    ctx.lineWidth=4;ctx.strokeStyle=col.bg;ctx.strokeText(txt,rx,y+4);ctx.fillStyle=bold?col.ink:col.mute;ctx.fillText(txt,rx,y+4);return true;
  };
  const cut=s=>s.length>34?s.slice(0,33)+'…':s;
  // the selected and hovered items claim their space first, so the rest make way
  const hp=hot&&hot.t==='i'?nM+hot.j:-1,sp=iso.sel!=null?nM+iso.sel:-1;
  if(sp>=0)draw(sp,cut(G.i[iso.sel][1]),true);
  if(hp>=0&&hp!==sp)draw(hp,cut(G.i[hot.j][1]),true);
  let n=0;
  for(const c of L.order){if(n>=140)break;if(c.p===hp||c.p===sp)continue;if(draw(c.p,cut(c.txt),false))n++}
  ctx.restore();
}

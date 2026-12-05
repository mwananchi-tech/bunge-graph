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
    const L=iso.L,t=1-fade,ma=iso.a,mx=P[2*ma],my=P[2*ma+1];
    for(const g of L.groups){
      ctx.strokeStyle=col.ink;ctx.lineWidth=1.6/k;ctx.globalAlpha=t*.55;ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(g.hx,g.hy);ctx.stroke();
      ctx.strokeStyle=col[g.c];ctx.lineWidth=.7/k;ctx.globalAlpha=t*.28;ctx.beginPath();
      for(const n of g.nodes){ctx.moveTo(g.hx,g.hy);ctx.lineTo(P[2*n.p],P[2*n.p+1])}ctx.stroke();
    }
    ctx.globalAlpha=t;
    for(const g of L.groups){if(g.c==='P')continue;ctx.fillStyle=col[g.c];ctx.beginPath();
      for(const n of g.nodes){const x=P[2*n.p],y=P[2*n.p+1];ctx.moveTo(x+n.r,y);ctx.arc(x,y,n.r,0,7)}ctx.fill()}
    if(iso.sel!=null){const q=nM+iso.sel,n=L.nodeR.get(q)||3;ctx.beginPath();ctx.arc(P[2*q],P[2*q+1],n+3/k,0,7);ctx.lineWidth=3/k;ctx.strokeStyle=col.red;ctx.stroke()}
    if(hot&&hot.t==='i'){const q=nM+hot.j,n=L.nodeR.get(q)||3;ctx.beginPath();ctx.arc(P[2*q],P[2*q+1],n+2/k,0,7);ctx.lineWidth=2/k;ctx.strokeStyle=col.ink;ctx.stroke()}
    const pg=L.groups.find(g=>g.c==='P');
    if(pg)for(const n of pg.nodes){const x=P[2*n.p],y=P[2*n.p+1];faceAt(n.p,x,y,n.r,hot&&hot.t==='m'&&hot.j===n.p?col.green||col.ink:ringOf(n.p),2,k);if(t>.6&&k*n.r>24)label(m[n.p][1],x,y+n.r+13/k,k,11,600,col.mute)}
    for(const g of L.groups){
      ctx.globalAlpha=t;ctx.beginPath();ctx.arc(g.hx,g.hy,9,0,7);ctx.fillStyle=col.bg;ctx.fill();ctx.lineWidth=3/k;ctx.strokeStyle=col[g.c];ctx.stroke();
      if(t>.5&&t<=.9){ctx.globalAlpha=(t-.5)*2;const ox=Math.cos(g.ang),oy=Math.sin(g.ang);
        const ex=g.cx+ox*(g.rc+8/k),ey=g.cy+oy*(g.rc+8/k)+(oy>.35?14/k:oy<-.35?-4/k:5/k);
        label(`${CATN[g.c]} ${g.nodes.length}`,ex,ey,k,14,800,col.ink,ox>.35?'start':ox<-.35?'end':'center')}
    }
    ctx.globalAlpha=1;faceAt(ma,mx,my,L.R0,ringOf(ma),4,k);
    if(t>.9)isoLabels(L,k);
    if(t>.5&&k*L.R0>22){ctx.globalAlpha=(t-.5)*2;label(m[ma][1],mx,my+L.R0+20/k,k,16,800,col.ink)}
  }
  ctx.globalAlpha=1;
  if(!iso)itemLabels(k);
}

function isoLabels(L,k){
  ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;
  ctx.font='500 12px "Inter",sans-serif';ctx.textAlign='left';ctx.lineJoin='round';
  const placed=[];
  const sx=q=>pos[2*q]*k+T.x,sy=q=>pos[2*q+1]*k+T.y;
  // keep clear of the member's own face and name
  const mx=sx(iso.a),my=sy(iso.a),mr=L.R0*k;placed.push([mx-mr-90,my-mr,mx+mr+90,my+mr+28]);
  const hit=r=>placed.some(o=>r[0]<o[2]&&r[2]>o[0]&&r[1]<o[3]&&r[3]>o[1]);
  ctx.font='600 16px "Newsreader",Georgia,serif';
  for(const g of L.groups){
    const ox=Math.cos(g.ang),oy=Math.sin(g.ang),wx=g.cx+ox*(g.rc+8/k),wy=g.cy+oy*(g.rc+8/k)+(oy>.35?14/k:oy<-.35?-4/k:5/k);
    const x=wx*k+T.x,y=wy*k+T.y,txt=`${CATN[g.c]} ${g.nodes.length}`,w=ctx.measureText(txt).width;
    const al=ox>.35?'left':ox<-.35?'right':'center',x0=al==='left'?x:al==='right'?x-w:x-w/2;
    placed.push([x0-3,y-14,x0+w+3,y+5]);
    ctx.textAlign=al;ctx.lineWidth=4;ctx.strokeStyle=col.bg;ctx.strokeText(txt,x,y);ctx.fillStyle=col.ink;ctx.fillText(txt,x,y);
  }
  ctx.textAlign='left';
  const draw=(q,txt,bold)=>{
    const x=sx(q),y=sy(q),r=(L.nodeR.get(q)||3)*k;if(x<-50||x>W+50||y<-20||y>H+20)return false;
    ctx.font=`${bold?600:500} 12px "Inter",sans-serif`;
    const w=ctx.measureText(txt).width,left=x>mx,rx=left?x+r+4:x-r-4-w,rect=[rx-2,y-8,rx+w+2,y+8];
    if(!bold&&hit(rect))return false;placed.push(rect);
    ctx.lineWidth=4;ctx.strokeStyle=col.bg;ctx.strokeText(txt,rx,y+4);ctx.fillStyle=bold?col.ink:col.mute;ctx.fillText(txt,rx,y+4);return true;
  };
  const cut=s=>s.length>34?s.slice(0,33)+'…':s;
  let n=0;
  for(const c of L.order){if(n>=140)break;if(c.p===(hot&&hot.t==='i'?nM+hot.j:-1))continue;if(draw(c.p,cut(c.txt),false))n++}
  if(iso.sel!=null)draw(nM+iso.sel,cut(G.i[iso.sel][1]),true);
  if(hot&&hot.t==='i')draw(nM+hot.j,cut(G.i[hot.j][1]),true);
  ctx.restore();
}

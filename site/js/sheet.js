// On phones the panel is a bottom sheet: drag its top (or the content, when scrolled to the top) down to
// collapse it, up to expand it; tap the handle to toggle. Loaded as classic scripts in order (see index.html).
/* ---------- bottom sheet ---------- */
const PEEK=118,mobile=()=>W<=720;
const snaps=()=>({peek:PEEK,half:Math.round(H*.56),full:Math.round(H*.92)});
let sheet='half';
/** The sheet's current height in px (0 when the panel is a side drawer or hidden). */
const sheetH=()=>mobile()&&!dr.hidden?dr.offsetHeight:0;

function setSheet(s,{animate=true,recenter=true}={}){
  if(!mobile()){dr.style.height='';dr.classList.remove('peek');return}
  const before=sheetH(),h=snaps()[s];sheet=s;
  dr.classList.toggle('anim',animate&&!reduce);dr.style.height=h+'px';dr.classList.toggle('peek',s==='peek');
  if(s==='peek')dr.scrollTop=0;
  // keep whatever is centred above the sheet centred: shift the camera by half the change in visible height
  const vis=x=>Math.min(x,snaps().half),d=vis(before)-vis(h);
  if(recenter&&before&&d)camTo(d3.zoomIdentity.translate(T.x,T.y+d/2).scale(T.k),animate?250:0);
}
/** Called whenever the panel opens: start at half height. */
function sheetOpen(){if(mobile())setSheet('half',{animate:false,recenter:false})}

(()=>{
  let y0=0,h0=0,t0=0,lastY=0,lastT=0,v=0,drag=false,maybe=false,onHandle=false;
  dr.addEventListener('touchstart',e=>{
    if(!mobile()||e.touches.length!==1)return;
    const y=e.touches[0].clientY;y0=lastY=y;t0=lastT=e.timeStamp;h0=dr.offsetHeight;v=0;drag=false;maybe=true;
    onHandle=y-dr.getBoundingClientRect().top<28;
  },{passive:true});
  dr.addEventListener('touchmove',e=>{
    if(!maybe)return;
    const y=e.touches[0].clientY,dy=y-y0;
    if(!drag){
      if(Math.abs(dy)<6)return;
      // drag the sheet: from the handle; down when the content is at its top; up while the sheet is not full
      drag=onHandle||(dy>0&&dr.scrollTop<=0)||(dy<0&&sheet!=='full');
      if(!drag){maybe=false;return}
      dr.classList.remove('anim');
    }
    e.preventDefault();
    const {peek,full}=snaps();dr.style.height=Math.max(peek,Math.min(full,h0-dy))+'px';
    if(e.timeStamp>lastT){v=(y-lastY)/(e.timeStamp-lastT);lastY=y;lastT=e.timeStamp}
  },{passive:false});
  dr.addEventListener('touchend',e=>{
    if(!maybe)return;maybe=false;
    if(!drag){if(onHandle&&e.timeStamp-t0<300){e.preventDefault();setSheet(sheet==='peek'?'half':'peek')}return}
    e.preventDefault();drag=false;
    const order=['peek','half','full'],S=snaps(),h=dr.offsetHeight;let s;
    if(Math.abs(v)>.4){const i=order.indexOf(sheet),dir=v>0?-1:1;
      // a flick moves one step from wherever the drag ended
      const at=order.reduce((b,k)=>Math.abs(S[k]-h)<Math.abs(S[b]-h)?k:b,'peek');
      s=order[Math.max(0,Math.min(2,(dir<0?Math.min(i,order.indexOf(at)):Math.max(i,order.indexOf(at)))+dir))]}
    else s=order.reduce((b,k)=>Math.abs(S[k]-h)<Math.abs(S[b]-h)?k:b,'peek');
    dr.style.height=h0+'px';setSheet(s);
  });
  dr.addEventListener('touchcancel',()=>{if(drag){drag=false;setSheet(sheet)}maybe=false});
  addEventListener('resize',()=>{if(!dr.hidden)setSheet(mobile()?sheet:'half',{animate:false,recenter:false})});
})();

// Shared helpers, constants and global state. Loaded as classic scripts in order (see index.html), so they share top-level scope.
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const BH='https://bunge-hub.mwananchi.tech';
const bh=(kind,id)=>`${BH}/${kind}/${encodeURIComponent(id)}`;
const ext=(href,txt)=>`<a class="ext" href="${esc(href)}" target="_blank" rel="noopener">${esc(txt)} ↗</a>`;
const CATS={B:'--c-bill',S:'--c-st',Q:'--c-q',M:'--c-mo',C:'--c-ch',P:'--accent'};
const CATN={B:'Bills',S:'Statements',Q:'Questions & statements',M:'Motions',C:'Chair communications',P:'Peers'};
const IC=['B','S','Q','M','C'];
const fmtD=d=>{if(!d)return'';const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
const sumN=a=>a.reduce((s,o)=>s+(+o.n||0),0);
const houseName=h=>h==='S'?'Senate':'National Assembly';
const plural=(n,w)=>`${(+n).toLocaleString()} ${+n===1?w:/(ch|sh|s|x)$/.test(w)?w+'es':w+'s'}`;
/** Minimal, escape-first Markdown for AI summaries: headings, lists, **bold**, *italic*. */
function md(src){
  const inline=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?![*\w])/g,'$1<em>$2</em>');
  return String(src||'').split(/\n{2,}/).map(b=>{
    const L=b.split('\n');
    if(L.every(l=>/^\s*([-*•]|\d+[.)])\s+/.test(l)))return `<ul>${L.map(l=>`<li>${inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/,''))}</li>`).join('')}</ul>`;
    return L.map(l=>{const h=l.match(/^#{1,6}\s+(.*)$/);if(h){const t=h[1].replace(/^summary\s*:\s*/i,'').replace(/^["“]|["”]$/g,'');return t?`<h4>${inline(t)}</h4>`:''}
      return `<p>${inline(l)}</p>`}).join('');
  }).join('');
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const endName={'':'Serving',deceased:'Deceased',term_ended:'Term ended'};

async function getJSON(url,onProg){
  const r=await fetch(url);if(!r.ok)throw new Error(r.status+' '+url);
  if(!r.body||!onProg)return r.json();
  const rd=r.body.getReader();const parts=[];let got=0;
  for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onProg(got)}
  const buf=new Uint8Array(got);let o=0;for(const p of parts){buf.set(p,o);o+=p.length}
  return JSON.parse(new TextDecoder().decode(buf));
}

/* ---------- state ---------- */
let INDEX=[],BYID={},G=null,AIDX=new Map(),nM=0,pos,vm,iv,T=d3.zoomIdentity,W=0,H=0,dpr=1,raf=0,ready=false;
let hot=null,pinned=null,iso=null,fade=1,tweening=false,qt=null;
const F={h:null,end:null,st:null,party:null,county:null,cat:new Set(IC),min:0,sp:false};
const col={},shards=new Map(),face=new Image();
const cv=$('wc'),ctx=cv.getContext('2d'),tip=$('tip'),dr=$('dr');
const probe=document.createElement('i');probe.style.display='none';document.body.append(probe);
const rc=v=>{probe.style.color=`var(${v})`;return getComputedStyle(probe).color};
function recolor(){for(const k in CATS)col[k]=rc(CATS[k]);col.ink=rc('--text');col.bg=rc('--bg');col.mute=rc('--muted');col.rule=rc('--border');col.red=rc('--accent');col.gold=rc('--gold');col.green=rc('--green');col.grey=rc('--grey');paint()}
$('wleg').innerHTML=IC.map(k=>`<span><i style="background:var(${CATS[k]})"></i>${esc(CATN[k])}</span>`).join('')+'<span><i class="ring" style="border-color:var(--accent)"></i>MP</span><span><i class="ring" style="border-color:var(--green)"></i>Woman Rep</span><span><i class="ring" style="border-color:var(--gold)"></i>Senator</span><span><i class="ring" style="border-color:var(--grey)"></i>Nominated</span>';
const card=$('card');if(innerWidth<=600)card.classList.add('min');
$('cardx').addEventListener('click',()=>{card.classList.add('min');$('cardo').focus()});
$('cardo').addEventListener('click',()=>{card.classList.remove('min');$('cardx').focus()});

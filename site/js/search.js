// Header search and Random. Loaded as classic scripts in order (see index.html), so they share top-level scope.
/* ---------- search ---------- */
const q=$('q'),sugg=$('sugg');let hi=0;
function renderSugg(){
  const t=q.value.trim().toLowerCase();if(!t){sugg.hidden=true;q.setAttribute('aria-expanded','false');return}
  const hits=INDEX.filter(m=>(m.name+' '+m.county+' '+m.party+' '+m.con).toLowerCase().includes(t)).slice(0,12);hi=0;
  sugg.innerHTML=hits.length?hits.map((m,i)=>`<li role="option" data-id="${esc(m.id)}" aria-selected="${i===0}"><span>${esc(m.name)}</span><small>${esc(houseName(m.h))}${m.county?' · '+esc(m.county):''}</small></li>`).join(''):'<li>No member matches</li>';
  sugg.hidden=false;q.setAttribute('aria-expanded','true');
}
const hdr=document.querySelector('header');
function openSearch(){hdr.classList.add('searching');q.focus()}
function closeSearch(){hdr.classList.remove('searching');q.value='';sugg.hidden=true;q.blur()}
$('sopen').addEventListener('click',openSearch);
$('sclose').addEventListener('click',closeSearch);
function go(id){q.value='';sugg.hidden=true;hdr.classList.remove('searching');q.blur();const a=AIDX.get(id);if(a!=null)isolate(a)}
q.addEventListener('input',renderSugg);
q.addEventListener('keydown',e=>{if(sugg.hidden)return;const lis=[...sugg.querySelectorAll('li[data-id]')];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!lis.length)return;hi=(hi+(e.key==='ArrowDown'?1:-1)+lis.length)%lis.length;lis.forEach((l,i)=>l.setAttribute('aria-selected',i===hi))}
  else if(e.key==='Enter'&&lis[hi])go(lis[hi].dataset.id);else if(e.key==='Escape')sugg.hidden=true});
q.addEventListener('keydown',e=>{if(e.key==='Escape'&&sugg.hidden&&hdr.classList.contains('searching'))closeSearch()});
sugg.addEventListener('click',e=>{const li=e.target.closest('li[data-id]');if(li)go(li.dataset.id)});
document.addEventListener('click',e=>{if(!e.target.closest('.search'))sugg.hidden=true});
$('rand').addEventListener('click',()=>{const pool=INDEX.filter(m=>m.sp>20&&(!vm||vm[AIDX.get(m.id)]));const p=pool.length?pool:INDEX;go(p[Math.floor(Math.random()*p.length)].id)});

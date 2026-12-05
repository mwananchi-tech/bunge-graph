// Header search and Random. Loaded as classic scripts in order (see index.html), so they share top-level scope.
/* ---------- search ---------- */
const q=$('q'),sugg=$('sugg');let hi=0;
function renderSugg(){
  const t=q.value.trim().toLowerCase();if(!t){sugg.hidden=true;q.setAttribute('aria-expanded','false');return}
  const hits=INDEX.filter(m=>(m.name+' '+m.county+' '+m.party+' '+m.con).toLowerCase().includes(t)).slice(0,8);hi=0;
  const items=[];if(t.length>=3)for(let j=0;j<G.i.length&&items.length<200;j++)if(G.i[j][1].toLowerCase().includes(t))items.push(j);
  items.sort((x,y)=>(G.i[x][0]==='B'?0:1)-(G.i[y][0]==='B'?0:1)||G.i[y][2]-G.i[x][2]);
  const rows=[...hits.map(m=>`<li role="option" data-id="${esc(m.id)}"><span>${esc(m.name)}</span><small>${esc(houseName(m.h))}${m.county?' · '+esc(m.county):''}</small></li>`),
    ...items.slice(0,8).map(j=>`<li role="option" data-j="${j}"><span><i class="dot" style="background:var(${CATS[G.i[j][0]]})"></i>${esc(G.i[j][1])}</span><small>${esc(CATN[G.i[j][0]])} · ${plural(G.i[j][2],'member')}</small></li>`)];
  sugg.innerHTML=rows.length?rows.join(''):'<li>Nothing matches</li>';
  sugg.querySelectorAll('li[role=option]').forEach((l,i)=>l.setAttribute('aria-selected',i===0));
  sugg.hidden=false;q.setAttribute('aria-expanded','true');
}
const hdr=document.querySelector('header');
function openSearch(){hdr.classList.add('searching');q.focus()}
function closeSearch(){hdr.classList.remove('searching');q.value='';sugg.hidden=true;q.blur()}
$('sopen').addEventListener('click',openSearch);
$('sclose').addEventListener('click',closeSearch);
function go(id){q.value='';sugg.hidden=true;hdr.classList.remove('searching');q.blur();const a=AIDX.get(id);if(a!=null){clearGlobal();isolate(a)}}
function pick(li){if(li.dataset.id)go(li.dataset.id);else{q.value='';sugg.hidden=true;hdr.classList.remove('searching');q.blur();selectGlobal(+li.dataset.j)}}
q.addEventListener('input',renderSugg);
q.addEventListener('keydown',e=>{if(sugg.hidden)return;const lis=[...sugg.querySelectorAll('li[role=option]')];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!lis.length)return;hi=(hi+(e.key==='ArrowDown'?1:-1)+lis.length)%lis.length;lis.forEach((l,i)=>l.setAttribute('aria-selected',i===hi))}
  else if(e.key==='Enter'&&lis[hi])pick(lis[hi]);else if(e.key==='Escape')sugg.hidden=true});
q.addEventListener('keydown',e=>{if(e.key==='Escape'&&sugg.hidden&&hdr.classList.contains('searching'))closeSearch()});
sugg.addEventListener('click',e=>{const li=e.target.closest('li[role=option]');if(li)pick(li)});
document.addEventListener('click',e=>{if(!e.target.closest('.search'))sugg.hidden=true});
$('rand').addEventListener('click',()=>{const pool=INDEX.filter(m=>m.sp>20&&(!vm||vm[AIDX.get(m.id)]));const p=pool.length?pool:INDEX;go(p[Math.floor(Math.random()*p.length)].id)});

'use strict';
const $ = id => document.getElementById(id);
const art = $('art');
for (let i=0; i<86; i++) {
  const ring = document.createElementNS(art.namespaceURI, 'ellipse');
  const angle = i * Math.PI / 43;
  const attrs = {cx:270+64*Math.cos(angle),cy:155+31*Math.sin(angle*2),
    rx:158,ry:68,fill:'none',stroke:i<43?'#91f7d8':'#76b4ed',
    'stroke-opacity':.53,'stroke-width':.85,transform:'rotate('+(i*2.1-20)+' 270 155)'};
  for (const [k,v] of Object.entries(attrs)) ring.setAttribute(k,v);
  art.append(ring);
}
const controls = [$('query'),$('topic'),$('type'),$('sort'),$('from'),$('to')];
const [query,topic,type,sort,from,to] = controls;
const results = $('results');
const nav = document.querySelector('nav');
const normalise = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function el(tag, text, cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function row(item) {
  const li = el('li','');
  const a = el('a','','entry');
  a.href = item.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  const detail = el('span','','detail');
  const meta = el('small','');
  meta.append(el('span', item.type,'tag'));
  const site = new URL(item.url).hostname.replace(/^www\./,'');
  meta.append(' · '+[item.author,site==='pubmed.ncbi.nlm.nih.gov'?'PubMed':site].filter(Boolean).join(' · '));
  detail.append(el('strong',item.title),meta);
  a.append(el('span',item.year||'—','year'),detail,el('span','','arrow'));
  li.append(a);
  return li;
}
function start(data) {
  const aliases = {
    'Morphic resonance':'morphic fields campos mórficos resonancia mórfica formative causation',
    'Near-death experiences':'NDE NDEs CPR cardiac arrest',
    'Past-life memories':'past life reincarnation previous lives',
    'Mind and matter':'psychokinesis micro PK',
    'Plant knowledge':'plant teachers botanical peru amazon shaman',
    'Precognition':'presentiment anticipation',
    'Lucidity and end of life':'terminal paradoxical lucidity deathbed',
    'Altered states':'mystical consciousness meditation'
  };
  const entries = Object.entries(data).flatMap(([group,items])=>items.map(item=>({
    ...item,group,keywords:normalise([group,aliases[group],item.title,item.author,item.type,item.year,item.url].join(' '))
  })));
  for(const select of [from,to]){
    select.add(new Option('Any year',''));
    for(const year of [...new Set(entries.map(e=>e.year).filter(Boolean))].sort((a,b)=>b-a))
      select.add(new Option(String(year),String(year)));
  }
  const toggle=$('toggle');
  function labelToggle(){
    toggle.textContent=results.querySelector('details:not([open])')?'Expand all':'Collapse all';
  }
  toggle.onclick=()=>{
    const expand=!!results.querySelector('details:not([open])');
    for(const d of results.querySelectorAll('details')) d.open=expand;
    labelToggle();
  };
  const params = new URLSearchParams(location.search);
  const groups = ['',...Object.keys(data)];
  for (const group of groups) {
    const name=group||'All topics';
    topic.add(new Option(name,group));
    const button=el('button',name);
    button.append(el('span',''));
    button.onclick=()=>{topic.value=group; render(); $('tools').scrollIntoView();};
    nav.append(button);
  }
  for(const kind of [...new Set(entries.map(e=>e.type))].sort()) type.add(new Option(kind,kind));
  for(const control of controls) {
    control.value=params.get(control.id)||'';
    if(control.selectedIndex===-1) control.selectedIndex=0;
  }
  function render() {
    const url=new URL(location.href);
    for(const input of controls) {
      if(input.value) url.searchParams.set(input.id,input.value);
      else url.searchParams.delete(input.id);
    }
    history.replaceState(null,'',url);
    const words=normalise(query.value.trim()).split(/\s+/);
    const pool=entries.filter(e=>
      (!from.value||(e.year&&e.year>=+from.value))&&
      (!to.value||(e.year&&e.year<=+to.value))&&
      (!type.value||e.type===type.value)&&words.every(w=>e.keywords.includes(w)));
    const matches=group=>pool.filter(e=>!group||e.group===group);
    const found=matches(topic.value);
    groups.forEach((g,i)=>{
      const b=nav.children[i];
      b.lastChild.textContent=matches(g).length;
      b.setAttribute('aria-pressed',String(g===topic.value));
    });
    $('count').textContent=found.length+' of '+entries.length+' sources';
    $('clear').hidden=!controls.some(c=>c.value);
    results.replaceChildren();
    function section(name,items) {
      if(!items.length) return;
      const block=el('details','');
      block.open=!!(controls.some(c=>c.value)||(!results.children.length&&innerWidth>900));
      const summary=el('summary','');
      const heading=el('h2',name);
      heading.append(el('span',items.length,'badge'));
      summary.append(heading);
      block.ontoggle=labelToggle;
      const list=el('ol','');
      list.append(...items.map(row));
      block.append(summary,list);
      results.append(block);
    }
    if(!found.length) results.append(el('h2',from.value&&to.value&&+from.value>+to.value?'Choose a start year before the end year':'No matching sources'));
    else if(sort.value) {
      const dir=sort.value==='new'?-1:1;
      found.sort((a,b)=>a.year&&b.year?dir*(a.year-b.year):Number(!a.year)-Number(!b.year));
      section(topic.value||'All topics',found);
    } else for(const g of Object.keys(data)) section(g,found.filter(e=>e.group===g));
    toggle.hidden=!found.length;
    labelToggle();
  }
  $('tools').onsubmit=e=>e.preventDefault();
  $('tools').oninput=render;
  $('clear').onclick=()=>{for(const c of controls)c.value='';render();query.focus();};
  render();
}
fetch('sources.json').then(r=>r.json()).then(start).catch(error=>{
  console.error(error);
  $('count').textContent='Unable to load sources';
  results.append(el('p','Reload the page or open the JSON catalogue below.'));
});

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
const controls = [$('query'),$('topic'),$('type'),$('sort'),$('from'),$('to'),$('review')];
const [query,topic,type,sort,from,to,review] = controls;
const results = $('results');
const nav = document.querySelector('nav');
const normalise = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function el(tag, text, cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
const LEVELS = [
  {name:'Essential',label:'Essential',note:'Showing only the strongest studies on each topic.'},
  {name:'Solid',label:'+ Solid',note:'Adding sound studies that are smaller, disputed or not yet confirmed.'},
  {name:'Exploratory',label:'+ Exploratory',note:'Adding pilots, interviews and experiments with weak controls.'},
  {name:'Cases and archives',label:'Everything',note:'Adding individual cases, testimonies, raw data and collections.'}
];
const REVIEWS = {full:'Full text reviewed',abstract:'Abstract reviewed',pending:'In-depth review pending'};
const NOTES = {
  'Spontaneous remission':'These cases are rare and unpredictable. They are not a reason to delay treatment.',
  'Placebo':'Placebos mostly change how people feel, pain above all. They are not a reason to stop a treatment without medical advice.'
};
function row(item) {
  const li = el('li','');
  const a = el('a','','entry');
  a.href = item.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  const detail = el('span','','detail');
  const meta = el('small','');
  meta.append(el('span',item.level,'tag rank-'+LEVELS.findIndex(l=>l.name===item.level)),' · '+item.type);
  const site = new URL(item.url).hostname.replace(/^www\./,'');
  meta.append(' · '+[item.author,site==='pubmed.ncbi.nlm.nih.gov'?'PubMed':site].filter(Boolean).join(' · '));
  detail.append(el('strong',item.title));
  if(item.finding) detail.append(el('span',item.finding,'finding'));
  detail.append(meta);
  const review=REVIEWS[item.review]?item.review:'pending';
  detail.append(el('small',REVIEWS[review],'review '+review));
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
    'Altered states':'mystical consciousness meditation psychedelics lucid dreams',
    'Mind and body':'mindfulness taichi qigong breathing immune pain',
    'Placebo':'placebos nocebo expectation sham surgery mind body self-healing',
    'Brain and cognition':'coma vegetative state theories of consciousness',
    'Distant intention':'prayer healing reiki energy',
    'Memory in other organisms':'plants animals learning planarian',
    'Overviews and archives':'psi parapsychology sceptic skeptic'
  };
  const entries = Object.entries(data).flatMap(([group,items])=>items.map(item=>({
    ...item,group,rank:LEVELS.findIndex(l=>l.name===item.level),
    keywords:normalise([group,aliases[group],item.title,item.finding,item.level,item.author,item.type,item.year,item.url].join(' '))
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
  let level=Math.max(0,LEVELS.findIndex(l=>l.name.toLowerCase()===(params.get('level')||'').toLowerCase()));
  const setLevel=i=>{level=i; render();};
  LEVELS.forEach((l,i)=>{
    const button=el('button',l.label);
    button.type='button';
    button.onclick=()=>setLevel(i);
    $('level').append(button);
  });
  for(const [value,label] of Object.entries(REVIEWS)) review.add(new Option(label,value));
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
    if(level) url.searchParams.set('level',LEVELS[level].name.toLowerCase());
    else url.searchParams.delete('level');
    history.replaceState(null,'',url);
    [...$('level').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===level)));
    $('levelnote').textContent=LEVELS[level].note;
    const filtered=controls.some(c=>c.value);
    const words=normalise(query.value.trim()).split(/\s+/);
    const pool=entries.filter(e=>
      (!from.value||(e.year&&e.year>=+from.value))&&
      (!to.value||(e.year&&e.year<=+to.value))&&
      (!type.value||e.type===type.value)&&
      (!review.value||(e.review||'pending')===review.value)&&words.every(w=>e.keywords.includes(w)));
    const matches=group=>pool.filter(e=>!group||e.group===group);
    const all=matches(topic.value);
    const found=all.filter(e=>e.rank<=level);
    const ratio=items=>items.filter(e=>e.rank<=level).length+' of '+items.length;
    groups.forEach((g,i)=>{
      const b=nav.children[i];
      b.lastChild.textContent=ratio(matches(g)).replace(' of ','/');
      b.setAttribute('aria-pressed',String(g===topic.value));
    });
    $('count').textContent=ratio(all)+(filtered?' matching sources':' sources');
    $('clear').hidden=!filtered;
    results.replaceChildren();
    function section(name,total) {
      if(!total.length) return;
      const items=total.filter(e=>e.rank<=level);
      const block=el('details','');
      block.open=!!(filtered||(!results.children.length&&innerWidth>900));
      const summary=el('summary','');
      const heading=el('h2',name);
      heading.append(el('span',ratio(total),items.length?'badge':'badge none'));
      summary.append(heading);
      block.ontoggle=labelToggle;
      const list=el('ol','');
      list.append(...items.map(row));
      block.append(summary);
      if(NOTES[name]) block.append(el('p',NOTES[name],'aside'));
      if(items.length) block.append(list);
      const hidden=total.length-items.length;
      if(hidden) {
        const next=Math.min(...total.filter(e=>e.rank>level).map(e=>e.rank));
        const more=el('p',items.length?hidden+' more at other levels. ':'No study here reaches this level yet. ','aside');
        const button=el('button','Show '+LEVELS[next].name.toLowerCase());
        button.type='button';
        button.onclick=()=>{
          setLevel(next);
          const block=[...results.children].find(d=>d.dataset.name===name);
          if(block){block.open=true;block.scrollIntoView();}
        };
        more.append(button);
        block.append(more);
      }
      block.dataset.name=name;
      results.append(block);
    }
    if(!all.length) results.append(el('h2',from.value&&to.value&&+from.value>+to.value?'Choose a start year before the end year':'No matching sources'));
    else if(sort.value) {
      const dir=sort.value==='new'?-1:1;
      all.sort((a,b)=>a.year&&b.year?dir*(a.year-b.year):Number(!a.year)-Number(!b.year));
      section(topic.value||'All topics',all);
    } else for(const g of Object.keys(data)) section(g,all.filter(e=>e.group===g));
    toggle.hidden=!all.length;
    labelToggle();
  }
  $('tools').onsubmit=e=>e.preventDefault();
  $('tools').oninput=render;
  review.onchange=()=>{if(review.value) setLevel(LEVELS.length-1);};
  $('clear').onclick=()=>{for(const c of controls)c.value='';render();query.focus();};
  render();
}
fetch('sources.json').then(r=>r.json()).then(start).catch(error=>{
  console.error(error);
  $('count').textContent='Unable to load sources';
  results.append(el('p','Reload the page or open the JSON catalogue below.'));
});

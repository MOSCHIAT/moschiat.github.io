/* MOSCHIAT OS: widget autônomo. Antes de </body>: <script src="moschiat-os.js" defer></script> */
(() => {
'use strict';
/* CONTEÚDO: edite aqui. Itens "demo" são exemplos, troque pelos seus. */
const D = [ // [id, módulo, título, descrição, categoria, status, link]
 ['fl','radar','FL Studio','DAW para beats, mixagem e sound design.','Música','exemplo','https://www.image-line.com/'],
 ['bl','radar','Blender','Modelagem, render e composição 3D.','3D','exemplo','https://www.blender.org/'],
 ['py','radar','Python','Automação, scripts e experimentos.','Código','exemplo','https://www.python.org/'],
 ['p1','projetos','MOSCHIAT OS','Este ambiente, em construção.','Web','em andamento'],
 ['p2','projetos','Pack de texturas (demo)','Estudo de materiais no Blender.','3D','ideia'],
 ['v1','visual','Estudo de composição (demo)','Grade, contraste e tipografia.','Design','protótipo']
];
const MAP = {Python:['IA','Tecnologia'],IA:['Python','Filosofia','Design'],'Música':['Tecnologia','Design'],Filosofia:['IA'],Tecnologia:['Python','Música'],Design:['IA','Música']};
const M = {inicio:'Início',som:'Sound Lab',radar:'AI Radar',visual:'Visual Lab',mapa:'Mapa',projetos:'Projetos',sobre:'Sobre'};
const store = {get(k,d){try{return JSON.parse(localStorage.getItem('mos.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('mos.'+k,JSON.stringify(v))}catch{}}};
let view = store.get('view','inicio'), cat = '', favs = store.get('fav',[]), ctx, osc, gain, an, raf, taps = [];
if (!M[view]) view = 'inicio';

const host = document.createElement('div');
const R = host.attachShadow({mode:'open'});
R.innerHTML = `<style>
*{box-sizing:border-box;margin:0;font:inherit}
:host{font:15px/1.5 system-ui,sans-serif;color:#F1F2ED}
.open{position:fixed;left:calc(16px + env(safe-area-inset-left));bottom:calc(20px + env(safe-area-inset-bottom));z-index:1001;background:#08090B;color:#D9FF57;border:1px solid #D9FF57;padding:12px 14px;font:700 13px ui-monospace,monospace;cursor:pointer}
dialog{width:min(960px,100%);height:min(680px,100%);max-width:100%;max-height:100%;margin:auto;padding:0;background:#08090B;color:#F1F2ED;border:1px solid #292D35}
dialog[open]{display:grid;grid-template-rows:auto auto 1fr auto}
dialog::backdrop{background:#000c}
header,footer{display:flex;gap:8px;align-items:center;padding:8px 12px;background:#101216;font:12px ui-monospace,monospace}
header input{flex:1;min-width:0;background:#08090B;border:1px solid #292D35;color:inherit;padding:8px;font-size:16px}
nav{display:flex;overflow-x:auto;border-block:1px solid #292D35}
button{background:none;border:0;color:inherit;cursor:pointer;min-height:40px;padding:6px 12px}
nav button{white-space:nowrap;color:#9297A1}
nav [aria-current=page],.on{color:#08090B;background:#D9FF57}
main{overflow:auto;padding:20px;overscroll-behavior:contain}
h2{font:800 clamp(28px,7vw,52px)/1 system-ui;letter-spacing:-.03em;margin-bottom:16px}
article{display:flex;gap:12px;justify-content:space-between;border-top:1px solid #292D35;padding:12px 0}
article small,p.m,footer{color:#9297A1}
a{color:#D9FF57}
.fav{color:#FF4F9A;font-size:20px}
.row{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.row button{border:1px solid #292D35}
canvas{width:100%;height:140px;background:#101216;border:1px solid #292D35}
input[type=range]{width:100%;accent-color:#D9FF57}
:focus-visible{outline:2px solid #FF4F9A;outline-offset:-2px}
</style>
<button class="open">MOSCHIAT OS</button>
<dialog aria-label="MOSCHIAT OS">
<header><b>MOS</b><input type="search" placeholder="Buscar (Ctrl+K)" aria-label="Busca global"><button data-close>Fechar</button></header>
<nav>${Object.entries(M).map(([k,v])=>`<button data-go="${k}">${v}</button>`).join('')}</nav>
<main></main>
<footer><span id="clock"></span></footer>
</dialog>`;
document.body.append(host);
const $ = s => R.querySelector(s), dlg = $('dialog'), main = $('main'), q = $('input');
const norm = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();

const item = ([id,,t,d,c,s,u]) => `<article><div><b>${t}</b><br>${d}<br><small>${c}, ${s}</small>${u?` <a href="${u}" target="_blank" rel="noopener noreferrer">Abrir site</a>`:''}</div><button class="fav" data-fav="${id}" aria-pressed="${favs.includes(id)}" aria-label="Favoritar ${t}">${favs.includes(id)?'★':'☆'}</button></article>`;
function list(items){
  const cats = [...new Set(items.map(i=>i[4]))];
  const shown = items.filter(i=>!cat||i[4]===cat);
  return `<div class="row">${['',...cats].map(c=>`<button data-cat="${c}" class="${c===cat?'on':''}" aria-pressed="${c===cat}">${c||'Tudo'}</button>`).join('')}</div>${shown.map(item).join('')}`;
}
const views = {
  inicio: () => { const f = D.filter(i=>favs.includes(i[0])); return `<h2>Ideas become experiments.</h2><p class="m">Toque um som, explore o mapa ou busque um assunto.</p><div class="row"><button data-go="som">Tocar um sub-bass</button><button data-go="projetos">Ver projetos</button></div>${f.length?'<p>Seus favoritos</p>'+f.map(item).join(''):'<p class="m">Marque itens com ☆ para vê-los aqui.</p>'}`; },
  som: () => `<h2>Sound Lab</h2><canvas width="600" height="140" aria-label="Forma de onda"></canvas><label>Frequência: <output id="hz">55</output> Hz<input type="range" id="freq" min="30" max="220" value="55"></label><div class="row"><button id="play">Tocar tom</button><button id="tap">Marcar BPM</button><output id="bpm" aria-live="polite">Toque no ritmo</output></div><p class="m">Alto-falantes de celular quase não reproduzem sub-bass; use fones em volume baixo.</p>`,
  radar: () => '<h2>AI Radar</h2>'+list(D.filter(i=>i[1]==='radar')),
  visual: () => '<h2>Visual Lab</h2>'+list(D.filter(i=>i[1]==='visual')),
  projetos: () => '<h2>Projetos</h2>'+list(D.filter(i=>i[1]==='projetos')),
  mapa: () => `<h2>Mapa</h2><p class="m">Escolha um assunto para ver as conexões.</p><div class="row">${Object.keys(MAP).map(k=>`<button data-node="${k}">${k}</button>`).join('')}</div>`,
  sobre: () => '<h2>Sobre</h2><p>MOSCHIAT é um laboratório criativo independente: música, design, código e inteligência artificial, aprendidos fazendo.</p>'
};
function stop(){ cancelAnimationFrame(raf); if(osc){osc.stop();osc=null} }
function render(){
  stop(); const term = norm(q.value.trim());
  if(term){
    const hit = D.filter(i=>norm(i.slice(2,6).join(' ')).includes(term));
    const topics = Object.keys(MAP).filter(k=>norm(k).includes(term));
    main.innerHTML = hit.length||topics.length ? Object.keys(M).map(m=>{const h=hit.filter(i=>i[1]===m);return h.length?`<p>${M[m]}</p>${h.map(item).join('')}`:''}).join('') + (topics.length?`<div class="row">${topics.map(t=>`<button data-go="mapa">Mapa: ${t}</button>`).join('')}</div>`:'') : '<p>Nada encontrado.</p><div class="row"><button data-clear>Limpar busca</button></div>';
  } else main.innerHTML = views[view]();
  R.querySelectorAll('nav button').forEach(b=>b.dataset.go===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
}
function go(v){ view=v; cat=''; q.value=''; store.set('view',v); render(); main.scrollTop=0; }
function open(){ if(!dlg.open){dlg.showModal(); document.documentElement.style.overflow='hidden'; render()} }
function play(btn){
  if(osc){stop();btn.textContent='Tocar tom';return}
  ctx ??= new (window.AudioContext||window.webkitAudioContext)(); ctx.resume();
  osc=ctx.createOscillator(); gain=ctx.createGain(); an=ctx.createAnalyser();
  osc.frequency.value=$('#freq').value; gain.gain.value=.15;
  osc.connect(gain).connect(an).connect(ctx.destination); osc.start(); btn.textContent='Parar tom';
  const c=$('canvas').getContext('2d'), data=new Uint8Array(an.fftSize);
  (function draw(){an.getByteTimeDomainData(data);c.clearRect(0,0,600,140);c.strokeStyle='#D9FF57';c.lineWidth=2;c.beginPath();
    for(let x=0;x<600;x++)c.lineTo(x,70+(data[x*3]-128)*2.5);c.stroke();raf=requestAnimationFrame(draw)})();
}
R.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b)return; const d=b.dataset;
  if(b.matches('.open'))open();
  else if('close' in d)dlg.close();
  else if(d.go)go(d.go);
  else if('clear' in d){q.value='';render();q.focus()}
  else if('cat' in d){cat=d.cat;render()}
  else if(d.fav){favs=favs.includes(d.fav)?favs.filter(x=>x!==d.fav):[...favs,d.fav];store.set('fav',favs);const y=main.scrollTop;render();main.scrollTop=y}
  else if(d.node)R.querySelectorAll('[data-node]').forEach(n=>{n.classList.toggle('on',n===b||MAP[d.node].includes(n.dataset.node))});
  else if(b.id==='play')play(b);
  else if(b.id==='tap'){const t=performance.now();if(t-taps.at(-1)>2000)taps=[];taps=[...taps,t].slice(-6);
    $('#bpm').textContent=taps.length>1?Math.round(60000*(taps.length-1)/(t-taps[0]))+' BPM':'Toque de novo'}
});
R.addEventListener('input',e=>{
  if(e.target===q)render();
  else if(e.target.id==='freq'){$('#hz').textContent=e.target.value;if(osc)osc.frequency.value=e.target.value}
});
dlg.addEventListener('cancel',e=>{e.preventDefault(); if(q.value||view!=='inicio')go('inicio'); else dlg.close()});
dlg.addEventListener('close',()=>{stop();document.documentElement.style.overflow=''});
host.addEventListener('keydown',e=>{ if(dlg.open && !((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')) e.stopPropagation(); }); // não move a galeria do site
document.addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();q.focus()} });
const tick=()=>$('#clock').textContent=new Date().toLocaleString('pt-BR',{dateStyle:'medium',timeStyle:'medium'})+(navigator.onLine?' · online':' · offline');
tick(); setInterval(tick,1000);
})();

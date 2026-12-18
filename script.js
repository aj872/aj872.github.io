"use strict";
function ctxFor(el){const ctx=el.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,el.width,el.height);return ctx}
const teal='#317a72',ochre='#b77b36',blue='#3c608c',ink='#171717',muted='#595959';
function line(c,points,color,width=2,dash=[]){c.beginPath();c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.stroke();c.setLineDash([])}
function txt(c,s,x,y,size=20,color=ink,align='left',bold=false){c.font=(bold?'bold ':'')+size+'px LM, "Times New Roman", serif';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y)}
function arrow(c,x1,y1,x2,y2,col,width=2.4,dash=[]){line(c,[[x1,y1],[x2,y2]],col,width,dash);const a=Math.atan2(y2-y1,x2-x1);c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-10*Math.cos(a-.48),y2-10*Math.sin(a-.48));c.lineTo(x2-10*Math.cos(a+.48),y2-10*Math.sin(a+.48));c.closePath();c.fillStyle=col;c.fill()}
function loop(){const el=document.querySelector('.loop-art'),c=ctxFor(el);
 const boxes=[{x:310,y:59,w:232,t:'Model',sub:'hypothesis'},{x:469,y:254,w:228,t:'Experiment',sub:'biological system'},{x:151,y:254,w:228,t:'Measurement',sub:'observed outcome'}];
 for(const b of boxes){c.strokeStyle=ink;c.lineWidth=1.8;c.strokeRect(b.x-b.w/2,b.y-40,b.w,80);txt(c,b.t,b.x,b.y-3,27,ink,'center',true);txt(c,b.sub,b.x,b.y+26,22,muted,'center')}
 arrow(c,414,103,468,206,ink,2.3);arrow(c,346,254,275,254,ink,2.3);arrow(c,151,206,208,103,ink,2.3);
 txt(c,'Feedback',310,176,24,teal,'center',true);txt(c,'Biology as verifier',310,337,24,ink,'center',true)
}
function fitness(){const el=document.querySelector('.fitness-art'),c=ctxFor(el),x0=70,x1=586,y0=248,y1=39;[80,130,180,230].forEach(y=>line(c,[[x0,y],[x1,y]],'#e3e3e3',1));line(c,[[x0,y1],[x0,y0],[x1,y0]],ink,2);line(c,[[323,y1],[323,y0]],'#9ba59b',1.5,[5,5]);txt(c,'0',323,270,20,muted,'center');txt(c,'Fitness effect',332,299,22,ink,'center');c.save();c.translate(23,144);c.rotate(-Math.PI/2);txt(c,'Density (schematic)',0,0,19,ink,'center');c.restore();function bell(mx,col){const p=[];for(let x=x0;x<=x1;x+=2){let y=y0-169*Math.exp(-.5*Math.pow((x-mx)/78,2));p.push([x,y])}c.beginPath();c.moveTo(x0,y0);p.forEach(pt=>c.lineTo(...pt));c.lineTo(x1,y0);c.closePath();c.fillStyle=col+'21';c.fill();line(c,p,col,3)}bell(258,blue);bell(353,teal);line(c,[[87,22],[113,22]],blue,4);txt(c,'Monoculture',122,29,21,ink);line(c,[[321,22],[347,22]],teal,4);txt(c,'Co-culture',356,29,21,ink)}
const gravityCanvas=document.getElementById('gravity');
let n=50,dt=.0025,dx=1/n,D=.0009,elapsed=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function initProfile(phase){return Array.from({length:n},(_,i)=>1+.085*Math.sin((i+.5)/n*Math.PI*2+phase)+.025*Math.sin((i+.5)/n*9*Math.PI+phase))}
const states=[{settling:0,a:initProfile(0),b:initProfile(1.9)},{settling:.085,a:initProfile(0),b:initProfile(1.9)}];
function update(p,v){const flux=[0];for(let i=0;i<n-1;i++)flux.push(v*p[i]-D*(p[i+1]-p[i])/dx);flux.push(0);return p.map((x,i)=>Math.max(0,x-dt*(flux[i+1]-flux[i])/dx))}
function advance(){for(let k=0;k<36;k++){states.forEach(s=>{s.a=update(s.a,s.settling);s.b=update(s.b,s.settling*.69)});elapsed+=dt}}
let endAt=0;
function reset(){states.forEach(s=>{s.a=initProfile(0);s.b=initProfile(1.9)});elapsed=0;endAt=0;drawGravity()}
function drawGravity(){const c=ctxFor(gravityCanvas);const W=620;const top=61,bottom=331,h=bottom-top,width=205;const origins=[72,359];
txt(c,'Microgravity',174,31,24,ink,'center',true);txt(c,'Downward drift',461,31,24,ink,'center',true);
for(let j=0;j<2;j++){const x=origins[j],s=states[j];c.fillStyle='#f4f4f4';c.fillRect(x,top,width,h);
 for(let i=0;i<n;i++){const y=top+i*h/n,a=Math.min(1,s.a[i]/6),b=Math.min(1,s.b[i]/6);c.fillStyle='rgba(49,122,114,'+(.07+.81*a)+')';c.fillRect(x,y,width/2,h/n+.8);c.fillStyle='rgba(183,123,54,'+(.07+.81*b)+')';c.fillRect(x+width/2,y,width/2,h/n+.8)}
 const pA=[],pB=[];for(let i=0;i<n;i++){const y=top+(i+.5)*h/n;pA.push([x+Math.min(s.a[i]/6,1)*(width/2-6),y]);pB.push([x+width/2+Math.min(s.b[i]/6,1)*(width/2-6),y])}
 line(c,pA,'#225d56',2.9);line(c,pB,'#916030',2.9);c.strokeStyle='#777';c.lineWidth=1.5;c.strokeRect(x,top,width,h);line(c,[[x+width/2,top],[x+width/2,bottom]],'#999',1);txt(c,'A',x+width*.25,bottom+24,22,teal,'center',true);txt(c,'B',x+width*.75,bottom+24,22,ochre,'center',true)}
 txt(c,'top',55,top+7,18,muted,'right');txt(c,'bottom',55,bottom,18,muted,'right');arrow(c,584,106,584,276,ink,2.3);txt(c,'g',584,93,20,ink,'center',true);txt(c,'Normalized density · time '+elapsed.toFixed(1),W/2,386,20,muted,'center')
}
const pb=document.getElementById('pause');function syncPause(){pb.textContent=paused?'Play':'Pause';pb.setAttribute('aria-pressed',String(paused))}
pb.addEventListener('click',()=>{paused=!paused;syncPause()});document.getElementById('reset').addEventListener('click',reset);syncPause();drawGravity();
let inView=false;const observe=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting},{threshold:.03});observe.observe(gravityCanvas);
let last=0;function tick(now){if(!paused&&inView&&now-last>28){if(elapsed>=10){if(!endAt)endAt=now;if(now-endAt>1400)reset()}else{advance();drawGravity()}last=now}requestAnimationFrame(tick)}requestAnimationFrame(tick);
document.fonts.ready.then(()=>{loop();drawGravity()});loop();
const bCanvas=document.getElementById('beagle'),cut=document.getElementById('cutoff'),cutLabel=document.getElementById('cutoff-label'),edgeCount=document.getElementById('edge-count'),hoverLabel=document.getElementById('beagle-hover');
let dataset=null,active=[],hovered=null;
const colors=['#335b83','#b27041','#5d8273','#796381','#9b9746','#567b8b','#754d45','#788f44','#9b6c8c','#777777'];
function drawBeagle(){
 const c=ctxFor(bCanvas);const threshold=Number(cut.value);cutLabel.value=threshold.toFixed(2);if(!dataset){txt(c,'Loading network data…',310,215,22,muted,'center');return}
 const edges=dataset.edges.filter(e=>e[2]>=threshold),used=new Set(edges.flatMap(e=>e.slice(0,2))),nodes=dataset.nodes.filter(n=>used.has(n.id)),types=[...new Set(dataset.nodes.map(n=>n.type))].sort();
 const map=new Map();let xMin=Math.min(...nodes.map(o=>o.x)),xMax=Math.max(...nodes.map(o=>o.x)),yMin=Math.min(...nodes.map(o=>o.y)),yMax=Math.max(...nodes.map(o=>o.y));const w=xMax-xMin||1,h=yMax-yMin||1,scale=Math.min(540/w,340/h);
 for(const o of nodes){map.set(o.id,{...o,px:310+(o.x-(xMin+xMax)/2)*scale,py:207+(o.y-(yMin+yMax)/2)*scale,colour:colors[types.indexOf(o.type)%colors.length]})}
 active=[...map.values()];
 for(const [a,b,r] of edges){const A=map.get(a),B=map.get(b);if(A&&B)line(c,[[A.px,A.py],[B.px,B.py]],hovered===a||hovered===b?'#345a8c':'rgba(104,110,122,.30)',hovered===a||hovered===b?2.7:Math.max(1.1,(r-threshold)*5))}
 for(const o of active){c.beginPath();c.arc(o.px,o.py,hovered===o.id?8.5:5.7,0,2*Math.PI);c.fillStyle=o.colour;c.fill();c.lineWidth=hovered===o.id?2.5:1.3;c.strokeStyle=hovered===o.id?'#111':'#fff';c.stroke()}
 if(!nodes.length)txt(c,'No correlations at this cutoff',310,210,20,muted,'center');
 edgeCount.textContent=nodes.length+' nodes · '+edges.length+' edges';
}
cut.addEventListener('input',()=>{hovered=null;hoverLabel.textContent='Point at a node to identify its experiment.';drawBeagle()});
function identifyNode(e){const r=bCanvas.getBoundingClientRect(),x=(e.clientX-r.left)*620/r.width,y=(e.clientY-r.top)*430/r.height;let best=active.map(o=>({o,d:Math.hypot(x-o.px,y-o.py)})).sort((a,b)=>a.d-b.d)[0];const next=best&&best.d<15?best.o:null;const id=next?next.id:null;if(id!==hovered){hovered=id;hoverLabel.textContent=next?next.label+' · '+next.type:'Point at a node to identify its experiment.';drawBeagle()}}
bCanvas.addEventListener('pointermove',identifyNode);bCanvas.addEventListener('pointerdown',identifyNode);
bCanvas.addEventListener('pointerleave',()=>{hovered=null;hoverLabel.textContent='Point at a node to identify its experiment.';drawBeagle()});
drawBeagle();fetch('assets/beagle.json').then(r=>{if(!r.ok)throw Error('Network unavailable');return r.json()}).then(d=>{dataset=d;drawBeagle()}).catch(()=>{hoverLabel.textContent='Preview unavailable; open the live Beagle viewer.';edgeCount.textContent=''});

// Belief-led reading: the URL hash also works as a direct link to any story.
const storySections=Array.from(document.querySelectorAll('[data-story]'));
const beliefLinks=Array.from(document.querySelectorAll('.belief-contents a'));
let currentStory='intelligence';
for(const section of storySections){
 const ret=document.createElement('p');ret.className='story-return';
 const anchor=document.createElement('a');anchor.href='#beliefs';anchor.textContent='To beliefs';ret.append(anchor);section.append(ret);
}
function readBeliefHash(){
 const id=location.hash.slice(1);
 if(!id)currentStory='intelligence';
 else {const story=document.getElementById(id)?.closest('[data-story]');if(story)currentStory=story.id;}
}
function showCurrentStory(){
 for(const section of storySections)section.hidden=section.id!==currentStory;
 const locationId=location.hash.slice(1);
 const activeTarget=document.getElementById(locationId);
 const activeHash=activeTarget?.closest('[data-story]')?.id===currentStory ? '#'+locationId : '#'+currentStory;
 for(const a of beliefLinks){
  const isCurrent=a.hash===activeHash;
  if(isCurrent)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  a.classList.toggle('active-parent',a.hash==='#'+currentStory&&!isCurrent);
 }
}
function syncStory(){
 readBeliefHash();showCurrentStory();
 const id=location.hash.slice(1);
 if(document.getElementById(id)?.closest('[data-story]')){
  requestAnimationFrame(()=>document.getElementById(id).scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
 }
}
showCurrentStory();syncStory();window.addEventListener('hashchange',syncStory);
for(const a of beliefLinks)a.addEventListener('click',()=>{
 const target=document.getElementById(a.hash.slice(1));
 const story=target?.closest('[data-story]');
 if(story){currentStory=story.id;showCurrentStory()}
});


(() => {
  'use strict';
  const map=document.getElementById('smoke-map');
  if(!map) return;
  const fallback=document.getElementById('smoke-fallback');
  const viewport=map.closest('.smoke-viewport');
  const ctx=map.getContext('2d'), W=map.width, H=map.height;
  const controls=[...document.querySelectorAll('[data-smoke-class]')];
  const slider=document.getElementById('smoke-opacity'), value=document.getElementById('smoke-opacity-value'), detail=document.getElementById('smoke-detail');
  const ranges=['','0–4.6','4.6–8.3','8.3–15.4','15.4–22.9','22.9–200.7'];
  const image = src => new Promise((resolve,reject) => {
    const im=new Image(); im.onload=()=>resolve(im); im.onerror=reject; im.src=src;
  });
  let scale=1, ox=0, oy=0, selected=0, opacity=1, drag=null, ready=false;
  let original, base, classPixels, rgba, layers=[];
  const offscreen=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;};
  function clamp(){
    ox=Math.min(0,Math.max(W-W*scale,ox)); oy=Math.min(0,Math.max(H-H*scale,oy));
  }
  function draw(){
    if(!ready) return;
    clamp();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);
    ctx.setTransform(scale,0,0,scale,ox,oy);ctx.imageSmoothingEnabled=true;
    if(!selected && opacity===1) ctx.drawImage(original,0,0,W,H);
    else {
      ctx.drawImage(base,0,0,W,H);
      ctx.globalAlpha=opacity;
      ctx.drawImage(layers[selected],0,0,W,H);
      ctx.globalAlpha=1;
    }
    ctx.setTransform(1,0,0,1,0,0);
  }
  function point(e){const r=map.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
  function zoom(mult,x=W/2,y=H/2){
    let n=Math.max(1,Math.min(7,scale*mult)); ox=x-(x-ox)*n/scale;oy=y-(y-oy)*n/scale;scale=n;draw();
  }
  function reset(){scale=1;ox=0;oy=0;draw();}
  function setFocus(n){
    selected=selected===n?0:n;
    controls.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.smokeClass)===selected)));
    detail.textContent=selected?'Highlighted: '+ranges[selected]+' μg/m³. Select again to restore all classes.':'Select a range to isolate it; zoom and drag to explore.';
    draw();
  }
  function sample(p){
    let x=Math.floor((p.x-ox)/scale), y=Math.floor((p.y-oy)/scale);
    if(x<0||x>=W||y<0||y>=H) return 0;
    const id=classPixels[(y*W+x)*4];
    if(id>=1&&id<=5)return id;
    // County outlines may not have an assigned class; check only the immediate neighborhood.
    const counts=[0,0,0,0,0,0];
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
      if(x+i>=0&&x+i<W&&y+j>=0&&y+j<H) {
        const id=classPixels[((y+j)*W+x+i)*4];if(id<=5)counts[id]++;
      }
    }
    const m=Math.max(...counts.slice(1));
    return m>=5 ? counts.indexOf(m,1):0;
  }
  function inspect(p){
    if(!ready)return;const n=sample(p);
    detail.textContent=n?'Map class: '+ranges[n]+' μg/m³'+(selected&&selected!==n?' (not highlighted)':''):'No mapped concentration class at this point.';
  }
  map.addEventListener('pointerdown',e=>{
    if(!ready)return;
    let p=point(e);drag={x:p.x,y:p.y,ox,oy,moved:false};map.setPointerCapture(e.pointerId);map.classList.add('dragging');
  });
  map.addEventListener('pointermove',e=>{
    if(!ready)return;const p=point(e);
    if(drag){let dx=p.x-drag.x,dy=p.y-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;if(drag.moved&&scale>1){ox=drag.ox+dx;oy=drag.oy+dy;draw();}}
    else if(e.pointerType==='mouse')inspect(p);
  });
  function stop(e){
    if(drag&&!drag.moved)inspect(point(e));
    drag=null;map.classList.remove('dragging');
  }
  map.addEventListener('pointerup',stop);map.addEventListener('pointercancel',()=>{drag=null;map.classList.remove('dragging');});
  map.addEventListener('pointerleave',()=>{if(!drag)detail.textContent=selected?'Highlighted: '+ranges[selected]+' μg/m³.':'Select a range to isolate it; zoom and drag to explore.';});
  map.addEventListener('dblclick',e=>{const p=point(e);zoom(1.45,p.x,p.y);});
  map.addEventListener('keydown',e=>{
    if(e.key==='+'||e.key==='=')zoom(1.35);
    else if(e.key==='-')zoom(1/1.35);
    else if(e.key==='0')reset();
    else if(e.key==='ArrowLeft'){ox+=45;draw();}
    else if(e.key==='ArrowRight'){ox-=45;draw();}
    else if(e.key==='ArrowUp'){oy+=45;draw();}
    else if(e.key==='ArrowDown'){oy-=45;draw();}
    else return;e.preventDefault();
  });
  document.getElementById('smoke-plus').onclick=()=>zoom(1.45);
  document.getElementById('smoke-minus').onclick=()=>zoom(1/1.45);
  document.getElementById('smoke-reset').onclick=reset;
  slider.addEventListener('input',()=>{opacity=Number(slider.value)/100;value.textContent=slider.value+'%';draw();});
  controls.forEach(b=>b.onclick=()=>setFocus(Number(b.dataset.smokeClass)));
  Promise.all([image('assets/smoke-pm25-2023-06-07.png'),image('assets/smoke-pm25-base.png'),image('assets/smoke-pm25-classes.png')]).then(([img,b,mask])=>{
    original=img;base=b;let c=offscreen(), cx=c.getContext('2d',{willReadFrequently:true});
    cx.drawImage(mask,0,0);classPixels=cx.getImageData(0,0,W,H).data;
    cx.clearRect(0,0,W,H);cx.drawImage(original,0,0);rgba=cx.getImageData(0,0,W,H).data;
    for(let layer=0;layer<=5;layer++){
      let l=offscreen(),lc=l.getContext('2d'),pixels=lc.createImageData(W,H);
      for(let i=0;i<rgba.length;i+=4){let n=classPixels[i];if(n&&(layer===0||n===layer)){
        pixels.data[i]=rgba[i];pixels.data[i+1]=rgba[i+1];pixels.data[i+2]=rgba[i+2];pixels.data[i+3]=255;
      }}
      lc.putImageData(pixels,0,0);layers.push(l);
    }
    ready=true;draw();viewport.classList.add('map-ready');fallback.hidden=true;
  }).catch(()=>{detail.textContent='Interactive overlay unavailable; original poster map displayed.';controls.forEach(b=>b.disabled=true);slider.disabled=true;});
})();

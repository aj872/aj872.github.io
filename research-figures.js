"use strict";
(() => {
  // Harmful-association rows with non-zero random error from draft Tables A4–A6.
  // [mean log-RR percent bias, empirical 2.5th and 97.5th percentiles].
  const data={
    same:[
      [[-17.6,-20.8,-14.5],[-47.1,-51.7,-42.9],[-78.6,-82.0,-75.1]],
      [[-17.6,-20.8,-14.5],[-47.1,-51.7,-42.9],[-78.6,-82.4,-75.1]],
      [[-17.6,-20.8,-14.5],[-47.1,-51.7,-42.9],[-78.6,-82.0,-75.1]]],
    less:[
      [[-15.6,-17.4,-13.6],[-43.8,-46.4,-41.2],[-76.3,-78.4,-74.2]],
      [[181.8,180.3,183.4],[99.6,97.5,101.8],[-11.9,-14.1,-9.9]],
      [[-266.8,-269.2,-264.3],[-203.4,-206.1,-200.5],[-142.0,-144.1,-139.8]]],
    more:[
      [[-58.6,-72.3,-48.8],[-85.5,-93.6,-76.8],[-96.2,-100.4,-91.3]],
      [[41.9,30.6,49.7],[-47.3,-54.5,-39.8],[-84.9,-89.2,-80.4]],
      [[-173.0,-186.7,-162.9],[-125.8,-133.7,-117.1],[-107.3,-111.5,-102.7]]],
    less50:[
      [[-3.8,-4.8,-2.7],[-15.7,-17.7,-13.7],[-44.2,-46.8,-41.6]],
      [[112.1,111.3,113.1],[88.8,87.3,90.5],[29.2,26.8,31.7]],
      [[-152.4,-153.6,-151.0],[-144.7,-147.0,-142.4],[-128.5,-131.4,-125.3]]],
    more50:[
      [[-87.7,-92.2,-84.0],[-96.7,-98.9,-94.5],[-99.2,-100.3,-98.1]],
      [[-70.9,-75.4,-67.2],[-92.1,-94.3,-89.9],[-98.0,-99.1,-96.9]],
      [[-104.5,-109.1,-100.0],[-101.3,-103.9,-99.1],[-100.4,-101.5,-99.2]]]
  };
  const canvas=document.querySelector('#exposure-plot'),select=document.querySelector('#exposure-scenario'),
    slider=document.querySelector('#exposure-level'),out=document.querySelector('#exposure-level-value'),results=document.querySelector('#exposure-results');
  if(!canvas||!select||!slider||!results)return;
  const ctx=canvas.getContext('2d'),W=800,H=400,levels=[.5,1,2],trueRR=1.115,
    colors=['#496b98','#a86d32','#397c71'],names=['Random only','Random + 2.5','Random − 2.5'];
  const X=x=>95+(x-.5)/1.5*660,Y=y=>320-(y-.75)/.7*265;
  const rr=bias=>Math.exp(Math.log(trueRR)*(1+bias/100));
  function line(points,col,width=1,dash=[]){ctx.save();ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.restore()}
  function label(txt,x,y,align='left',size=19,col='#333',weight=''){ctx.fillStyle=col;ctx.font=weight+' '+size+'px Georgia, serif';ctx.textAlign=align;ctx.fillText(txt,x,y)}
  function render(){
    ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
    const choice=data[select.value],sel=Number(slider.value);
    out.value=String(levels[sel]);
    // Keep the same y scale for every scenario, reflecting the full dataset.
    for(let y=.8;y<1.41;y+=.1){line([[95,Y(y)],[755,Y(y)]],'#e7e7e7');label(y.toFixed(1),82,Y(y)+6,'right',19,'#666')}
    line([[95,55],[95,320],[755,320]],'#333',1.5);
    for(const x of levels){line([[X(x),320],[X(x),327]],'#333');label(String(x),X(x),350,'center',20)}
    label('Rate ratio (RR)',96,31,'left',22,'#333');
    label('Random error level (× SD)',425,388,'center',20,'#333');
    line([[95,Y(1)],[755,Y(1)]],'#999',1.5,[6,5]);label('Null = 1',743,Y(1)-7,'right',17,'#666');
    line([[95,Y(trueRR)],[755,Y(trueRR)]],'#222',1.8,[8,6]);label('True = 1.115',743,Y(trueRR)-7,'right',17);
    const xSel=X(levels[sel]);line([[xSel,55],[xSel,320]],'#c1c1c1',1,[3,4]);
    choice.forEach((row,j)=>{
      const paths=row.map((v,k)=>[X(levels[k])+((j-1)*5),Y(rr(v[0]))]);
      line(paths,colors[j],2.7);
      row.forEach((v,k)=>{
        const x=paths[k][0],y=paths[k][1],lo=Y(rr(v[1])),hi=Y(rr(v[2]));
        line([[x,lo],[x,hi]],colors[j],1.9);line([[x-5,lo],[x+5,lo]],colors[j],1.7);line([[x-5,hi],[x+5,hi]],colors[j],1.7);
        ctx.beginPath();ctx.arc(x,y,k===sel?6.5:4.5,0,2*Math.PI);ctx.fillStyle=colors[j];ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.2;ctx.stroke();
      });
    });
    results.replaceChildren(...choice.map((v,i)=>{
      const div=document.createElement('div');div.className='result-row';
      const dot=document.createElement('span');dot.className='result-key';dot.style.background=colors[i];
      const lab=document.createElement('span');lab.textContent=names[i]+' μg/m³';
      if(i===0)lab.textContent=names[i];
      const val=document.createElement('strong');val.textContent=rr(v[sel][0]).toFixed(3);
      const bias=document.createElement('span');bias.className='result-bias';bias.textContent=(v[sel][0]>0?'+':'')+v[sel][0].toFixed(1)+'% log-RR bias';
      div.append(dot,lab,val,bias);return div;
    }));
  }
  canvas.addEventListener('pointerdown',e=>{
    const r=canvas.getBoundingClientRect();const cx=(e.clientX-r.left)*W/r.width;
    slider.value=String(levels.map((v,i)=>[Math.abs(X(v)-cx),i]).sort((a,b)=>a[0]-b[0])[0][1]);render();
  });
  slider.addEventListener('input',render);select.addEventListener('change',render);render();
})();
(() => {
  const cells=document.getElementById('cross-cells'),met=document.getElementById('cross-metabolites'),tot=document.getElementById('cross-totals');
  if(!cells||!met||!tot)return;
  const pause=document.getElementById('cross-pause'),reset=document.getElementById('cross-reset'),diff=document.getElementById('cross-diffusion'),release=document.getElementById('cross-release'),dval=document.getElementById('cross-diffusion-val'),rval=document.getElementById('cross-release-val'),time=document.getElementById('cross-time');
  const N=64,M=N*N,dt=.12,Dc=.13,MAXT=115,cap=1.15;
  const contexts=[cells.getContext('2d'),met.getContext('2d')],scratch=document.createElement('canvas');scratch.width=scratch.height=N;
  const sc=scratch.getContext('2d'),img=sc.createImageData(N,N),tc=tot.getContext('2d');
  const colA=[56,105,151],colB=[207,130,57],aCol='#386997',bCol='#cf8239';
  let a,b,ma,mb,na,nb,nma,nmb,t=0,history=[],paused=matchMedia('(prefers-reduced-motion: reduce)').matches,inView=false,last=0;
  const locsA=[[19,20],[18,44],[34,34]],locsB=[[44,21],[44,44],[31,30]];
  function arr(){return new Float32Array(M)}
  function seed(x,y,locs){let z=0;for(const [sx,sy] of locs)z+=.82*Math.exp(-((x-sx)**2+(y-sy)**2)/32);return Math.min(.95,z)}
  function init(){
    a=arr();b=arr();ma=arr();mb=arr();na=arr();nb=arr();nma=arr();nmb=arr();
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const k=y*N+x;a[k]=seed(x,y,locsA);b[k]=seed(x,y,locsB);ma[k]=.015;mb[k]=.015;
    }
    t=0;history=[];snapshot();draw();
  }
  // Explicit forward Euler with a five-point Laplacian and mirrored no-flux boundaries.
  // Max D * dt = .216 < .25 for the 2D diffusion stability bound (dx=dy=1).
  function advance(){
    const Dm=Number(diff.value),q=Number(release.value);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const i=y*N+x,L=x?i-1:i,R=x<N-1?i+1:i,U=y?i-N:i,D=y<N-1?i+N:i;
      const lap=f=>f[L]+f[R]+f[U]+f[D]-4*f[i];
      const av=a[i],bv=b[i],m1=ma[i],m2=mb[i];
      const uA=m2/(.12+m2),uB=m1/(.12+m1),room=Math.max(0,1-(av+bv)/cap);
      na[i]=Math.max(0,av+dt*(Dc*lap(a)+.44*av*uA*room-.025*av));
      nb[i]=Math.max(0,bv+dt*(Dc*lap(b)+.44*bv*uB*room-.025*bv));
      nma[i]=Math.max(0,m1+dt*(Dm*lap(ma)+q*av-.36*bv*uB-.12*m1));
      nmb[i]=Math.max(0,m2+dt*(Dm*lap(mb)+q*bv-.36*av*uA-.12*m2));
    }
    [a,na]=[na,a];[b,nb]=[nb,b];[ma,nma]=[nma,ma];[mb,nmb]=[nmb,mb];t+=dt;
  }
  function map(ctx,f,g,max){
    for(let i=0;i<M;i++){
      const A=Math.min(1,Math.sqrt(f[i]/max)),B=Math.min(1,Math.sqrt(g[i]/max));
      const amount=Math.max(A,B),sum=A+B||1;
      for(let c=0;c<3;c++)img.data[i*4+c]=Math.round(255*(1-amount)+amount*(colA[c]*A+colB[c]*B)/sum);
      img.data[i*4+3]=255;
    }
    sc.putImageData(img,0,0);ctx.imageSmoothingEnabled=true;ctx.clearRect(0,0,320,320);ctx.drawImage(scratch,0,0,320,320);
  }
  function snapshot(){
    let A=0,B=0;for(let i=0;i<M;i++){A+=a[i];B+=b[i]}
    history.push([t,A/M,B/M]);if(history.length>1000)history.shift();
  }
  function trend(){
    const w=800,h=210,x0=68,x1=765,y0=164,y1=28;
    tc.fillStyle='#fff';tc.fillRect(0,0,w,h);
    const max=.65;const X=v=>x0+(v/MAXT)*(x1-x0),Y=v=>y0-v/max*(y0-y1);
    function ln(points,color,width=1){tc.beginPath();tc.moveTo(...points[0]);for(const p of points.slice(1))tc.lineTo(...p);tc.strokeStyle=color;tc.lineWidth=width;tc.stroke()}
    tc.font='18px Georgia, serif';tc.fillStyle='#444';tc.textAlign='right';
    for(const v of [0,.2,.4,.6]){ln([[x0,Y(v)],[x1,Y(v)]],'#e5e5e5');tc.fillText(v.toFixed(1),x0-9,Y(v)+6)}
    ln([[x0,y1],[x0,y0],[x1,y0]],'#666',1.4);tc.textAlign='center';
    for(const x of [0,25,50,75,100])tc.fillText(String(x),X(x),186);
    tc.fillText('Time',408,207);tc.textAlign='left';tc.fillText('Mean cell density',x0,19);
    for(const [j,color] of [[1,aCol],[2,bCol]])ln(history.map(p=>[X(p[0]),Y(p[j])]),color,2.8);
  }
  function draw(){
    map(contexts[0],a,b,1.0);map(contexts[1],ma,mb,2.8);trend();time.value=t.toFixed(1);
  }
  function sync(){pause.textContent=t>=MAXT?'Replay':paused?'Play':'Pause';pause.setAttribute('aria-pressed',String(paused));}
  pause.addEventListener('click',()=>{if(t>=MAXT){init();paused=false}else paused=!paused;sync()});
  reset.addEventListener('click',()=>{init();sync()});
  diff.addEventListener('input',()=>{dval.value=Number(diff.value).toFixed(2)});
  release.addEventListener('input',()=>{rval.value=Number(release.value).toFixed(2)});
  new IntersectionObserver(([e])=>{inView=e.isIntersecting},{threshold:.06}).observe(cells);
  function tick(now){
    if(inView&&!paused&&now-last>32){
      if(t<MAXT){for(let k=0;k<5;k++)advance();snapshot();draw()}else{paused=true;sync()}
      last=now;
    }
    requestAnimationFrame(tick);
  }
  init();sync();requestAnimationFrame(tick);
})();

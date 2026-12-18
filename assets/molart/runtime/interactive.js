// MolArt's MIT-licensed renderer, with a small embeddable portfolio interface.
const stage=document.getElementById('molecule-stage'), canvas=document.getElementById('molart-canvas'), image=document.getElementById('molart-image'), select=document.getElementById('molart-style'), reset=document.getElementById('molart-reset'), hint=document.getElementById('molart-hint');
let renderer=null, styles=null, ready=false;
select.addEventListener('change',()=>{
 const key=select.value;
 image.src='assets/molart/'+key+'.png';
 image.alt='PDB 3CHY in '+select.selectedOptions[0].textContent+' style';
 if(renderer&&styles)renderer.setStyle(styles[key]);
});
reset.addEventListener('click',()=>renderer?.resetCamera());
try{
 const [{MolartRenderer},{loadStructure},{vanGoghStyle},{normalStyle},{klimtStyle},{pollockStyle},{mondrianStyle},THREE,response]=await Promise.all([
 import('./src/renderer/renderer.js'),import('./src/io/load.js'),import('./src/art/vangogh/index.js'),import('./src/art/normal/index.js'),import('./src/art/klimt/index.js'),import('./src/art/pollock/index.js'),import('./src/art/mondrian/index.js'),import('./three/three.module.js'),fetch(new URL('./3CHY.cif',import.meta.url))
 ]);
 if(!response.ok)throw new Error('Protein data unavailable');
 const structure=loadStructure(await response.text(),'3CHY.cif');
 styles={vangogh:vanGoghStyle,ribbon:normalStyle,klimt:klimtStyle,pollock:pollockStyle,mondrian:mondrianStyle};
 renderer=new MolartRenderer(canvas);
 // Keep the small portfolio viewer at native retina resolution, even while dragging.
 renderer.quality={fastPixels:1100000,fullPixels:1100000,maxSupersampledPixels:1800000};
 renderer.controls.rotateSpeed=2.5;
 renderer.onAfterRender=()=>{
  if(!ready){ready=true;stage.classList.add('ready');reset.disabled=false;hint.textContent='Drag to rotate · Scroll or pinch to zoom';}
 };
 renderer.setStyle(styles[select.value]);renderer.setStructure(structure);
 canvas.addEventListener('keydown',e=>{
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','Home'].includes(e.key))return;
  e.preventDefault();if(e.key==='Home'){renderer.resetCamera();return}
  const c=renderer.getCameraState(),t=new THREE.Vector3(...c.target),p=new THREE.Vector3(...c.position).sub(t),u=new THREE.Vector3(...c.up).normalize();
  if(e.key==='+'||e.key==='-')p.multiplyScalar(e.key==='+'?.9:1.11);
  else{const axis=e.key==='ArrowLeft'||e.key==='ArrowRight'?u:new THREE.Vector3().crossVectors(p,u).normalize();const angle=(e.key==='ArrowLeft'||e.key==='ArrowUp'?1:-1)*.17;p.applyAxisAngle(axis,angle);if(axis!==u)u.applyAxisAngle(axis,angle);}
  renderer.setCameraState({...c,position:p.add(t).toArray(),up:u.toArray()});
 });
 canvas.addEventListener('webglcontextlost',()=>{stage.classList.remove('ready');ready=false;reset.disabled=true;hint.textContent='3D view temporarily unavailable';});
 setTimeout(()=>{if(!ready){hint.textContent='3D view unavailable · Select a still image';}},10000);
}catch(err){
 renderer?.dispose();renderer=null;stage.classList.remove('ready');canvas.setAttribute('tabindex','-1');hint.textContent='3D view unavailable · Select a still image';console.warn('MolArt viewer:',err);
}

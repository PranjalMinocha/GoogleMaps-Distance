'use strict';
const $=id=>document.getElementById(id),canvas=$('map'),ctx=canvas.getContext('2d');
const source=document.createElement('canvas'),sourceCtx=source.getContext('2d',{willReadFrequently:true}),mask=document.createElement('canvas'),maskCtx=mask.getContext('2d');
let model=null,point={x:320,y:250},target='any',imageReady=false,requestId=0,worker=null,timer=null,imageRequest=0,activeSample=4;
function startWorker(){
  if(worker)worker.terminate();
  try{
    worker=new Worker('worker.js');
    worker.onmessage=({data})=>{
      if(data.id!==requestId)return;clearTimeout(timer);
      if(data.error){analysisError(data.error);return;}
      model=data.model;buildMask();draw();$('retry').hidden=true;
      const roads=model.regions.filter(r=>r.kind===1).length,buildings=model.regions.filter(r=>r.kind===2).length;
      $('region-count').textContent=`${roads} road regions · ${buildings} building regions`;
      $('status').textContent=model.regions.length?'Ready. Click the image or use arrow keys to move your point.':'No regions matched. Try another sample or adjust color tolerance.';
    };
    worker.onerror=()=>analysisError('The analysis worker could not start. Retry to reload it.');
  }catch{analysisError('This browser could not start local image analysis. Please try a current browser.');}
}
function analysisError(message){clearTimeout(timer);model=null;draw();$('region-count').textContent='Analysis unavailable';$('status').textContent=message;$('retry').hidden=false;}
function analyze(){
  if(!imageReady)return;
  const id=++requestId;model=null;draw();$('region-count').textContent='Analyzing local pixels…';$('status').textContent='';$('retry').hidden=true;
  clearTimeout(timer);
  if(!worker)startWorker();if(!worker)return;
  const pixels=sourceCtx.getImageData(0,0,source.width,source.height).data;
  timer=setTimeout(()=>{if(id!==requestId)return;requestId++;worker?.terminate();worker=null;analysisError('Analysis took too long. Try a smaller image or retry.');},12000);
  worker.postMessage({id,pixels:pixels.buffer,width:source.width,height:source.height,tolerance:Number($('tolerance').value),ignoreBottom:$('footer-mask').checked?Math.round(source.height*.05):0,minArea:30},[pixels.buffer]);
}
function buildMask(){
  mask.width=model.width;mask.height=model.height;const image=maskCtx.createImageData(mask.width,mask.height),boundary=new Set(model.boundaries);
  for(let i=0;i<model.labels.length;i++){
    const kind=model.labels[i];if(!kind)continue;
    const color=kind===1?[51,122,162]:[207,127,57],p=i*4;
    image.data[p]=color[0];image.data[p+1]=color[1];image.data[p+2]=color[2];
    image.data[p+3]=$('edges').checked?(boundary.has(i)?220:0):85;
  }maskCtx.putImageData(image,0,0);
}
function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);if(!imageReady){$('distance').textContent='—';$('unit').textContent='px';$('target-coord').textContent='—';$('result-description').textContent='Choose an image to analyze.';return;}ctx.drawImage(source,0,0);
  if(model&&($('overlay').checked||$('edges').checked))ctx.drawImage(mask,0,0);
  const result=model?MapEngine.nearest(model,point,target,$('skip').checked):null;
  $('origin-coord').textContent=`${point.x}, ${point.y}`;
  if(result){
    const scale=Number($('scale').value),calibrated=$('scale').validity.valid&&Number.isFinite(scale)&&scale>0;
    $('distance').textContent=(result.distance*(calibrated?scale:1)).toLocaleString(undefined,{maximumFractionDigits:1});$('unit').textContent=calibrated?'m':'px';
    $('target-coord').textContent=`${result.x}, ${result.y}`;
    $('result-description').textContent=result.inside?`Your point is already inside a detected ${result.kind===1?'road':'building'} region.`:`Nearest detected ${result.kind===1?'road':'building'}${result.originKind===2&&$('skip').checked?' outside the current footprint':''}. Straight-line distance.`;
    ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#bb5729';ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(point.x,point.y);ctx.lineTo(result.x,result.y);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#bb5729';ctx.strokeStyle='white';ctx.lineWidth=2;ctx.beginPath();ctx.arc(result.x,result.y,6,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  }else{
    $('distance').textContent='—';$('unit').textContent='px';$('target-coord').textContent='—';
    $('result-description').textContent=model?'No eligible feature detected. Try another target or image.':'Waiting for image analysis.';
  }
  ctx.save();ctx.fillStyle='#2d5140';ctx.strokeStyle='white';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(point.x,point.y,7,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#2d5140';ctx.lineWidth=1;ctx.beginPath();ctx.arc(point.x,point.y,13,0,Math.PI*2);ctx.stroke();ctx.restore();
  canvas.setAttribute('aria-label',`Interactive map, ${canvas.width} by ${canvas.height} analysis pixels. Anchor ${point.x}, ${point.y}. ${$('result-description').textContent} ${$('distance').textContent} ${$('unit').textContent}. Click or use arrow keys to move.`);
}
async function loadImage(url,label,sample=null){
  const id=++imageRequest;requestId++;clearTimeout(timer);model=null;imageReady=false;draw();$('status').textContent='Opening image…';$('retry').hidden=true;
  try{
    const image=new Image();image.src=url;let timeout;
    try{await Promise.race([image.decode(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Image loading timed out. Please retry.')),10000);})]);}finally{clearTimeout(timeout);}
    if(id!==imageRequest)return;
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>50000000)throw new Error('Image exceeds the 50-megapixel limit.');
    const ratio=Math.min(1,1000/Math.max(image.naturalWidth,image.naturalHeight));
    source.width=canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));source.height=canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
    sourceCtx.drawImage(image,0,0,source.width,source.height);imageReady=true;point={x:Math.floor(source.width/2),y:Math.floor(source.height/2)};
    $('scale').value='';activeSample=sample;
    $('image-note').textContent=`${label} · ${source.width} × ${source.height} analysis pixels${ratio<1?' (resized)':''}${sample?' · Google attribution retained.':' · Processed on this device only.'}`;
    [...$('samples').children].forEach((b,i)=>b.setAttribute('aria-pressed',sample===i+1));analyze();
  }catch(error){if(id!==imageRequest)return;$('status').textContent=`Could not open this image. ${error.message||'Choose another PNG, JPEG or WebP.'}`;$('region-count').textContent='Image unavailable';$('retry').hidden=false;draw();}
}
function move(event){const rect=canvas.getBoundingClientRect();point={x:Math.max(0,Math.min(canvas.width-1,Math.round((event.clientX-rect.left)*canvas.width/rect.width))),y:Math.max(0,Math.min(canvas.height-1,Math.round((event.clientY-rect.top)*canvas.height/rect.height)))};draw();}
canvas.addEventListener('pointerdown',event=>{if(!imageReady)return;canvas.focus();canvas.setPointerCapture(event.pointerId);move(event);});
canvas.addEventListener('pointermove',event=>{if(canvas.hasPointerCapture(event.pointerId))move(event);});
canvas.addEventListener('keydown',event=>{const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]},d=directions[event.key];if(!d||!imageReady)return;event.preventDefault();const step=event.shiftKey?10:1;point.x=Math.max(0,Math.min(canvas.width-1,point.x+d[0]*step));point.y=Math.max(0,Math.min(canvas.height-1,point.y+d[1]*step));draw();});
for(let i=1;i<=9;i++){const button=document.createElement('button');button.setAttribute('aria-label','Load sample '+i);button.setAttribute('aria-pressed',i===4);const image=document.createElement('img');image.src=`samples/tmp_${i}.png`;image.alt='';image.width=80;image.height=63;const number=document.createElement('span');number.textContent=String(i).padStart(2,'0');button.append(image,number);button.onclick=()=>loadImage(image.src,'Original project sample '+i,i);$('samples').append(button);}
document.querySelectorAll('[data-target]').forEach(button=>button.onclick=()=>{target=button.dataset.target;document.querySelectorAll('[data-target]').forEach(b=>b.setAttribute('aria-pressed',b===button));draw();});
$('center').onclick=()=>{point={x:Math.floor(canvas.width/2),y:Math.floor(canvas.height/2)};draw();};
$('skip').onchange=$('scale').oninput=draw;
for(const id of ['overlay','edges'])$(id).onchange=()=>{if(model)buildMask();draw();};
let debounce;
$('tolerance').oninput=()=>{$('tolerance-value').textContent=$('tolerance').value;clearTimeout(debounce);debounce=setTimeout(analyze,100);};
$('footer-mask').onchange=analyze;
$('retry').onclick=()=>{if(imageReady){startWorker();analyze();}else loadImage(`samples/tmp_${activeSample||4}.png`,'Original project sample '+(activeSample||4),activeSample||4);};
$('upload').onchange=async event=>{const file=event.target.files[0];if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>15000000){$('status').textContent='Choose a PNG, JPEG or WebP under 15 MB.';event.target.value='';return;}const url=URL.createObjectURL(file);await loadImage(url,file.name);URL.revokeObjectURL(url);event.target.value='';};
$('about').onclick=$('method').onclick=()=>$('info').showModal();$('close').onclick=()=>$('info').close();
startWorker();loadImage('samples/tmp_4.png','Original project sample 4',4);

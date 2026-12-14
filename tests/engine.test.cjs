const {test}=require('node:test'),assert=require('node:assert/strict');
const {classify,nearest}=require('../web/engine.js');
function image(w,h,bg=[248,249,250]){const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++)data.set([...bg,255],i*4);return data;}
function rect(data,w,x,y,width,height,color){for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)data.set([...color,255],(j*w+i)*4);}
test('distinguishes background from roads and footprints, computes exact distance',()=>{
 const data=image(30,20);rect(data,30,15,0,4,20,[255,255,255]);rect(data,30,2,2,5,6,[241,243,244]);
 const m=classify(data,30,20,5,0,1);assert.equal(m.regions.length,2);assert.equal(m.labels[10*30+10],0);
 const r=nearest(m,{x:10,y:10},'road');assert.equal(r.x,15);assert.equal(r.y,10);assert.equal(r.distance,5);
 const b=nearest(m,{x:10,y:10},'building');assert.equal(b.x,6);assert.equal(b.y,7);assert.equal(b.distance,5);
});
test('excludes only the building containing the anchor',()=>{
 const data=image(30,20);rect(data,30,2,2,6,8,[241,243,244]);rect(data,30,14,2,5,8,[255,251,240]);
 const m=classify(data,30,20,5,0,1),p={x:4,y:5};
 assert.equal(nearest(m,p,'building',false).distance,0);assert.equal(nearest(m,p,'building',true).distance,10);
 assert.equal(nearest(m,p,'road'),null);
});
test('inside roads returns zero; footer and specks are excluded',()=>{
 const data=image(30,20);rect(data,30,15,0,4,20,[255,255,255]);rect(data,30,1,18,2,2,[241,243,244]);rect(data,30,2,2,1,1,[241,243,244]);
 const m=classify(data,30,20,5,2,3);assert.equal(m.regions.length,1);assert.equal(m.labels[18*30+1],0);assert.equal(m.labels[2*30+2],0);
 assert.equal(nearest(m,{x:16,y:5},'road').distance,0);
});
test('nearest-boundary search agrees with brute-force search over eligible pixels',()=>{
 const data=image(50,35);rect(data,50,5,2,8,6,[241,243,244]);rect(data,50,30,6,6,25,[255,255,255]);rect(data,50,15,24,6,7,[255,251,240]);
 const m=classify(data,50,35,5,0,1);
 for(let y=0;y<35;y+=3)for(let x=0;x<50;x+=3)for(const target of ['road','building','any']){
  const origin=y*50+x,excluded=m.labels[origin]===2?m.components[origin]:0;let expected=Infinity;
  for(let i=0;i<m.labels.length;i++){const kind=m.labels[i];if(!kind||m.components[i]===excluded||(target==='road'&&kind!==1)||(target==='building'&&kind!==2))continue;expected=Math.min(expected,Math.hypot(i%50-x,Math.floor(i/50)-y));}
  const actual=nearest(m,{x,y},target);assert.ok(Math.abs(actual.distance-expected)<1e-10);
 }
});
test('blank images and fully excluded containing buildings have no candidate',()=>{
 const data=image(20,20);assert.equal(nearest(classify(data,20,20),{x:10,y:10}),null);
 rect(data,20,0,0,20,20,[241,243,244]);assert.equal(nearest(classify(data,20,20),{x:10,y:10},'building',true),null);
});

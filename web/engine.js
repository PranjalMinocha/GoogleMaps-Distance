(function(root){
  'use strict';
  const COLORS={road:[[255,255,255]],building:[[241,243,244],[255,251,240],[255,250,241]]};
  function classify(data,width,height,tolerance=5,ignoreBottom=0,minArea=30){
    const size=width*height,labels=new Uint8Array(size),components=new Int32Array(size),queue=new Int32Array(size);
    const cutoff=Math.max(0,height-Math.round(ignoreBottom));
    const threshold=tolerance*tolerance;
    for(let y=0;y<cutoff;y++)for(let x=0;x<width;x++){
      const i=y*width+x,p=i*4;if(data[p+3]<128)continue;
      for(const [kind,palette]of [[1,COLORS.road],[2,COLORS.building]]){
        if(palette.some(c=>(data[p]-c[0])**2+(data[p+1]-c[1])**2+(data[p+2]-c[2])**2<=threshold)){labels[i]=kind;break;}
      }
    }
    let component=0;const regions=[];
    for(let i=0;i<size;i++){
      if(!labels[i]||components[i])continue;
      const kind=labels[i];component++;let head=0,tail=1;queue[0]=i;components[i]=component;
      while(head<tail){
        const p=queue[head++],x=p%width,y=Math.floor(p/width);
        for(const n of [x>0?p-1:-1,x<width-1?p+1:-1,y>0?p-width:-1,y<cutoff-1?p+width:-1]){
          if(n>=0&&labels[n]===kind&&!components[n]){components[n]=component;queue[tail++]=n;}
        }
      }
      if(tail<minArea){for(let j=0;j<tail;j++){labels[queue[j]]=0;components[queue[j]]=-1;}}
      else regions.push({id:component,kind,area:tail});
    }
    const boundaries=[];
    for(let i=0;i<size;i++){
      if(!labels[i])continue;
      const x=i%width,y=Math.floor(i/width),id=components[i];
      if(x===0||y===0||x===width-1||y===cutoff-1||components[i-1]!==id||components[i+1]!==id||components[i-width]!==id||components[i+width]!==id)boundaries.push(i);
    }
    return {width,height,labels,components,boundaries:new Int32Array(boundaries),regions};
  }
  function nearest(model,point,target='any',skipContaining=true){
    const {width,height,labels,components,boundaries}=model;
    const x=Math.max(0,Math.min(width-1,Math.round(point.x))),y=Math.max(0,Math.min(height-1,Math.round(point.y))),origin=y*width+x;
    const allowed=kind=>kind&&(target==='any'||(target==='road'?kind===1:kind===2));
    const originKind=labels[origin],exclude=skipContaining&&originKind===2?components[origin]:0;
    if(allowed(originKind)&&!exclude)return {x,y,distance:0,kind:originKind,component:components[origin],originKind,inside:true};
    let best=-1,squared=Infinity;
    for(const i of boundaries){
      if(!allowed(labels[i])||components[i]===exclude)continue;
      const d=(i%width-x)**2+(Math.floor(i/width)-y)**2;
      if(d<squared){squared=d;best=i;}
    }
    return best<0?null:{x:best%width,y:Math.floor(best/width),distance:Math.sqrt(squared),kind:labels[best],component:components[best],originKind,inside:false};
  }
  const api={classify,nearest,COLORS};if(typeof module!=='undefined')module.exports=api;else root.MapEngine=api;
})(typeof self==='undefined'?globalThis:self);

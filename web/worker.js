importScripts('engine.js');
self.onmessage=({data})=>{
  const {id,pixels,width,height,tolerance,ignoreBottom,minArea}=data;
  try{
    const model=MapEngine.classify(new Uint8ClampedArray(pixels),width,height,tolerance,ignoreBottom,minArea);
    self.postMessage({id,model},[model.labels.buffer,model.components.buffer,model.boundaries.buffer]);
  }catch(error){self.postMessage({id,error:'Could not analyze this image.'});}
};

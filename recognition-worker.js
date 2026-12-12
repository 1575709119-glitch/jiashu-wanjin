'use strict';
// JSFeat's browser bundle exports to window; alias it within this dedicated worker.
self.window=self;
importScripts('vendor/jsfeat-min.js','recognition-core.js','recognition-data.js');
let targets=null;
self.onmessage=async ({data})=>{
  const {requestId,type}=data;
  try {
    if(type==='init') {
      const url='assets/recognition-targets-v2.bin';
      let cache=null,buffer=null,fromCache=false;
      try{if(self.caches){cache=await caches.open('jiashu-scan-v2');const saved=await cache.match(url);if(saved){buffer=await saved.arrayBuffer();try{targets=ExhibitTargetData.decode(buffer);fromCache=true;}catch{buffer=null;await cache.delete(url);}}}}catch{cache=null;buffer=null;}
      if(!targets){
       const response=await fetch(url,{cache:'force-cache'});if(!response.ok)throw Error('识别资料下载失败（'+response.status+'）');
       const total=Number(response.headers?.get('Content-Length'))||0;let received=0;
       self.postMessage({requestId,progress:{received,total}});
       if(response.body?.getReader){const reader=response.body.getReader(),parts=[];while(true){const item=await reader.read();if(item.done)break;parts.push(item.value);received+=item.value.byteLength;self.postMessage({requestId,progress:{received,total}});}const bytes=new Uint8Array(received);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length;}buffer=bytes.buffer;}else buffer=await response.arrayBuffer();
       targets=ExhibitTargetData.decode(buffer);
       if(cache)try{await cache.put(url,new Response(buffer,{headers:{'Content-Type':'application/octet-stream'}}));}catch{}
      }
      self.postMessage({requestId,result:{ready:true,cached:fromCache}});return;
    }
    if(type==='recognize') {
      if(!targets)throw Error('识别资料尚未准备好');
      const pixels=new Uint8ClampedArray(data.buffer);
      if(data.width<40||data.height<40||data.width>1000||data.height>1000||pixels.length!==data.width*data.height*4)throw Error('图像尺寸不正确');
      const gray=new jsfeat.matrix_t(data.width,data.height,jsfeat.U8_t|jsfeat.C1_t);
      jsfeat.imgproc.grayscale(pixels,data.width,data.height,gray);
      const result=ExhibitVision.recognize(gray.data.slice(0,data.width*data.height),data.width,data.height,targets);
      self.postMessage({requestId,result});return;
    }
    throw Error('未知识别请求');
  } catch(error) {self.postMessage({requestId,error:error.message||'识别失败'});}
};

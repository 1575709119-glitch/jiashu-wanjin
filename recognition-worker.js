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
       const sizes=[524288, 524288, 524288, 524288, 524288, 524288, 524288, 184320],received=sizes.map(()=>0),pieces=new Array(sizes.length),total=sizes.reduce((a,b)=>a+b,0);let next=0;
       const report=()=>self.postMessage({requestId,progress:{received:received.reduce((a,b)=>a+b,0),total}});
       async function piece(i){const part='assets/scan-data-v2/part-'+String(i).padStart(2,'0')+'.bin';
        if(cache)try{const saved=await cache.match(part);if(saved){const b=await saved.arrayBuffer();if(b.byteLength===sizes[i]){received[i]=sizes[i];report();return new Uint8Array(b);}await cache.delete(part);}}catch{}
        for(let attempt=0;attempt<2;attempt++)try{
         received[i]=0;const response=await fetch(part,{cache:'force-cache'});if(!response.ok)throw Error('识别资料分段下载失败');let bytes;
         if(response.body?.getReader){const reader=response.body.getReader(),chunks=[];let count=0;while(true){const item=await reader.read();if(item.done)break;chunks.push(item.value);count+=item.value.byteLength;received[i]=count;report();}bytes=new Uint8Array(count);let off=0;for(const c of chunks){bytes.set(c,off);off+=c.length;}}
         else{bytes=new Uint8Array(await response.arrayBuffer());received[i]=bytes.length;report();}
         if(bytes.length!==sizes[i])throw Error('识别资料分段不完整');
         if(cache)try{await cache.put(part,new Response(bytes,{headers:{'Content-Type':'application/octet-stream'}}));}catch{}
         return bytes;
        }catch(e){if(attempt===1)throw e;}
       }
       await Promise.all(Array.from({length:4},async()=>{while(next<sizes.length){const i=next++;pieces[i]=await piece(i);}}));
       const bytes=new Uint8Array(total);let offset=0;for(const p of pieces){bytes.set(p,offset);offset+=p.length;}buffer=bytes.buffer;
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

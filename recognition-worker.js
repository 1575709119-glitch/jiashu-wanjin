'use strict';
// JSFeat's browser bundle exports to window; alias it within this dedicated worker.
self.window=self;
importScripts('vendor/jsfeat-min.js','recognition-core.js');
let targets=null;
self.onmessage=async ({data})=>{
  const {requestId,type}=data;
  try {
    if(type==='init') {
      const response=await fetch('assets/recognition-targets.json');
      if(!response.ok)throw Error('识别资料加载失败');
      const payload=await response.json();
      if(payload.version!==1||!Array.isArray(payload.targets)||payload.targets.length<1||payload.targets.length>100)throw Error('识别资料版本不匹配');
      targets=payload.targets.map(t=>({...t,words:Int32Array.from(t.words)}));
      self.postMessage({requestId,result:{ready:true}});return;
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

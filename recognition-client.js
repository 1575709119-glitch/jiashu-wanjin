(function(root){
 'use strict';
 let worker=null,initializing=null,serial=0,prepared=false;const pending=new Map(),listeners=new Set();
 function destroy(reason=Error('识别已停止，请重试')){if(worker)worker.terminate();worker=null;initializing=null;prepared=false;for(const job of pending.values()){clearTimeout(job.timer);clearTimeout(job.limit);job.reject(reason);}pending.clear();listeners.clear();}
 function request(type,data={},transfer=[]){return new Promise((resolve,reject)=>{
  if(!worker){reject(Error('识别组件未启动'));return;}const requestId=++serial;
  const job={resolve,reject,timer:null,limit:null};job.reset=()=>{clearTimeout(job.timer);job.timer=setTimeout(()=>destroy(Error(type==='init'?'识别资料下载停滞，请检查网络后重试。':'识别处理超时，请重试。')),type==='init'?30000:30000);};job.reset();job.limit=setTimeout(()=>destroy(Error('识别资料未能完成加载，请重试或浏览展品目录。')),type==='init'?120000:45000);pending.set(requestId,job);
  try{worker.postMessage({requestId,type,...data},transfer);}catch(e){clearTimeout(job.timer);clearTimeout(job.limit);pending.delete(requestId);reject(e);}
 });}
 function ready(onProgress){
  if(typeof onProgress==='function'&&!prepared)listeners.add(onProgress);
  if(initializing)return initializing;
  if(typeof Worker==='undefined')return Promise.reject(Error('当前浏览器不支持识别，请换用系统浏览器。'));
  try{worker=new Worker('recognition-worker.js?v=scan13');}catch(e){listeners.clear();return Promise.reject(e);}
  worker.onmessage=({data})=>{const job=pending.get(data.requestId);if(!job)return;if(data.progress){job.reset();for(const fn of listeners)try{fn(data.progress);}catch{}return;}clearTimeout(job.timer);clearTimeout(job.limit);pending.delete(data.requestId);if(data.error)job.reject(Error(data.error));else job.resolve(data.result);};
  worker.onerror=()=>destroy(Error('识别组件加载失败，请重试或浏览展品目录。'));
  initializing=request('init').then(result=>{prepared=true;listeners.clear();return result;}).catch(e=>{destroy(e);throw e;});return initializing;
 }
 async function analyze(imageData){await ready();return request('recognize',{width:imageData.width,height:imageData.height,buffer:imageData.data.buffer},[imageData.data.buffer]);}
 root.ExhibitRecognizer={ready,analyze,destroy};
})(window);

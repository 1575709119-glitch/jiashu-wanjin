(function(root){
  'use strict';
  let worker=null,initializing=null,serial=0;
  const pending=new Map();
  function destroy(){
    if(worker)worker.terminate();worker=null;initializing=null;
    for(const job of pending.values()){clearTimeout(job.timer);job.reject(Error('识别已中止，请重试'));}pending.clear();
  }
  function request(type,data={},transfer=[]){return new Promise((resolve,reject)=>{
    if(!worker){reject(Error('识别组件未启动'));return;}
    const requestId=++serial;
    const timer=setTimeout(()=>{destroy();},type==='init'?45000:30000);
    pending.set(requestId,{resolve,reject,timer});
    try{worker.postMessage({requestId,type,...data},transfer);}catch(error){clearTimeout(timer);pending.delete(requestId);reject(error);}
  });}
  function ready(){
    if(initializing)return initializing;
    if(typeof Worker==='undefined')return Promise.reject(Error('此浏览器不支持本机图像识别，请换用系统浏览器'));
    try{worker=new Worker('recognition-worker.js');}catch(error){return Promise.reject(error);}
    worker.onmessage=({data})=>{const job=pending.get(data.requestId);if(!job)return;clearTimeout(job.timer);pending.delete(data.requestId);if(data.error)job.reject(Error(data.error));else job.resolve(data.result);};
    worker.onerror=()=>destroy();
    initializing=request('init').catch(error=>{destroy();throw error;});return initializing;
  }
  async function analyze(imageData){await ready();return request('recognize',{width:imageData.width,height:imageData.height,buffer:imageData.data.buffer},[imageData.data.buffer]);}
  root.ExhibitRecognizer={ready,analyze,destroy};
})(window);


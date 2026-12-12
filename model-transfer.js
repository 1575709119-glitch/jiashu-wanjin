import {modelPackets} from './model-packets.js?v=model16';
const pending=new Map();
async function valid(buffer,spec){
 const v=new DataView(buffer);if(buffer.byteLength!==spec.bytes||v.getUint32(0,true)!==0x46546c67||v.getUint32(8,true)!==buffer.byteLength)throw Error('人物资源不完整');
 if(globalThis.crypto?.subtle){const hash=await crypto.subtle.digest('SHA-256',buffer);const text=[...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('');if(text!==spec.sha256)throw Error('人物资源校验失败');}
 return buffer;
}
async function read(url,onBytes){
 const control=new AbortController();let timer;const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>control.abort(),30000);};reset();
 try{const r=await fetch(url,{cache:'force-cache',signal:control.signal});if(!r.ok)throw Error('下载失败 '+r.status);if(!r.body?.getReader)return r.arrayBuffer();const reader=r.body.getReader(),parts=[];let size=0;while(true){const item=await reader.read();if(item.done)break;reset();parts.push(item.value);size+=item.value.length;onBytes?.(size);}const result=new Uint8Array(size);let at=0;for(const p of parts){result.set(p,at);at+=p.length;}return result.buffer;}finally{clearTimeout(timer);}
}
export async function optimizedModelBytes(url,onProgress=()=>{}){
 const spec=modelPackets[url.split('/').pop()];if(!spec)return null;
 const key=new URL(url,location.href).href+'?content='+spec.sha256;
 if(pending.has(key)){const p=pending.get(key);p.listeners.add(onProgress);return p.promise;}
 const entry={listeners:new Set([onProgress])};const say=t=>{for(const fn of entry.listeners)fn(t);};
 entry.promise=(async()=>{
  let cache=null;try{if(globalThis.caches)cache=await caches.open('jiashu-model-v1');}catch{}
  if(cache)try{const cached=await cache.match(key);if(cached){say('正在读取人物模型…');try{return await valid(await cached.arrayBuffer(),spec);}catch{await cache.delete(key);}}}catch{}
  let bytes;
  if(typeof DecompressionStream==='function')try{
   const received=spec.parts.map(()=>0),parts=new Array(spec.parts.length);let cursor=0;
   const report=()=>say('正在下载人物模型：'+(received.reduce((a,b)=>a+b,0)/1048576).toFixed(1)+' MB / '+(spec.compressedBytes/1048576).toFixed(1)+' MB…');
   async function piece(i){const part=spec.parts[i];if(cache)try{const saved=await cache.match(part.url);if(saved){const b=await saved.arrayBuffer();if(b.byteLength===part.bytes){received[i]=b.byteLength;report();return b;}await cache.delete(part.url);}}catch{}
    for(let attempt=0;attempt<2;attempt++)try{received[i]=0;const b=await read(part.url,n=>{received[i]=n;report();});if(b.byteLength!==part.bytes)throw Error('分段不完整');received[i]=b.byteLength;report();if(cache)cache.put(part.url,new Response(b)).catch(()=>{});return b;}catch(e){if(attempt===1)throw e;}
   }
   await Promise.all(Array.from({length:Math.min(4,parts.length)},async()=>{while(cursor<parts.length){const i=cursor++;parts[i]=await piece(i);}}));
   bytes=await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();await valid(bytes,spec);
  }catch{say('正在重试人物下载…');bytes=await read(url,n=>say('正在下载人物模型：'+(n/1048576).toFixed(1)+' MB…'));}
  else bytes=await read(url,n=>say('正在下载人物模型：'+(n/1048576).toFixed(1)+' MB…'));
  await valid(bytes,spec);if(cache)cache.put(key,new Response(bytes)).catch(()=>{});return bytes;
 })().finally(()=>pending.delete(key));pending.set(key,entry);return entry.promise;
}

import {modelPackets} from './model-packets.js?v=wei19';
const pending=globalThis[Symbol.for('jiashu.modelDownloads')] ||= new Map();
async function valid(buffer,spec){
 const v=new DataView(buffer);if(buffer.byteLength!==spec.bytes||v.getUint32(0,true)!==0x46546c67||v.getUint32(8,true)!==buffer.byteLength)throw Error('人物资源不完整');
 if(globalThis.crypto?.subtle){const hash=await crypto.subtle.digest('SHA-256',buffer);const text=[...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('');if(text!==spec.sha256)throw Error('人物资源校验失败');}
 return buffer;
}
async function read(url,onBytes,externalSignal){
 const control=new AbortController();let timer;const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>control.abort(),30000);};reset();externalSignal?.addEventListener('abort',()=>control.abort(),{once:true});
 try{const r=await fetch(url,{cache:'force-cache',signal:control.signal});if(!r.ok)throw Error('下载失败 '+r.status);if(!r.body?.getReader)return r.arrayBuffer();const reader=r.body.getReader(),parts=[];let size=0;while(true){const item=await reader.read();if(item.done)break;reset();parts.push(item.value);size+=item.value.length;onBytes?.(size);}const result=new Uint8Array(size);let at=0;for(const p of parts){result.set(p,at);at+=p.length;}return result.buffer;}finally{clearTimeout(timer);}
}
const mirrorBase='https://cdn.jsdelivr.net/gh/1575709119-glitch/jiashu-wanjin@1103f0187397ba88cd61e9e01f8b82cee12829a6/';
async function fastPiece(part,onBytes){
 if(!location.hostname?.endsWith('github.io'))return read(part.url,onBytes);
 const routeKey='jiashu.modelRoute';let routeStore,preferred='local';try{routeStore=globalThis.sessionStorage;preferred=routeStore?.getItem(routeKey)||'local';}catch{}
 const controls=[new AbortController(),new AbortController()];let timer,finished=false,started=false;
 const base=part.revision?'https://cdn.jsdelivr.net/gh/1575709119-glitch/jiashu-wanjin@'+part.revision+'/':mirrorBase;
 const urls=preferred==='mirror'?[base+part.url,part.url]:[part.url,base+part.url];
 let startBackup=()=>{};
 const arm=()=>{clearTimeout(timer);if(!finished&&!started)timer=setTimeout(()=>startBackup(),1800);};
 const checked=async(index)=>{const b=await read(urls[index],n=>{if(index===0)arm();onBytes?.(n);},controls[index].signal);if(b.byteLength!==part.bytes)throw Error('分段不完整');try{routeStore?.setItem(routeKey,urls[index].startsWith('https:')?'mirror':'local');}catch{}return b;};
 const backup=new Promise((resolve,reject)=>{startBackup=()=>{if(finished||started)return;started=true;checked(1).then(resolve,reject);};});
 const primary=checked(0);arm();primary.catch(()=>{clearTimeout(timer);startBackup();});
 try{return await Promise.any([primary,backup]);}finally{finished=true;clearTimeout(timer);controls.forEach(c=>c.abort());}
}
export function decodeModelTransport(buffer,spec){
 if(spec.transport!=='xor-shuffle-v1')return buffer;
 const input=new Uint8Array(buffer),head=new DataView(buffer).getUint32(0,true);
 if(head>input.length-4)throw Error('人物压缩资料不完整');
 const meta=JSON.parse(new TextDecoder().decode(input.subarray(4,4+head))),output=new Uint8Array(spec.bytes),view=new DataView(output.buffer);let cursor=4+head,covered=0;
 if(meta.bytes!==spec.bytes)throw Error('人物压缩资料大小异常');
 for(const r of meta.regions){
  if(r.offset!==covered||!Number.isInteger(r.bytes)||r.bytes<0||r.offset+r.bytes>output.length||cursor+r.bytes>input.length)throw Error('人物压缩资料分段异常');
  if(!r.mode)output.set(input.subarray(cursor,cursor+r.bytes),r.offset);
  else {if(r.bytes%4||r.mode<1||r.mode>17)throw Error('人物压缩资料格式异常');const count=r.bytes/4,step=r.mode-1;for(let i=0;i<count;i++){let value=0;for(let k=0;k<4;k++)value|=input[cursor+k*count+i]<<(k*8);if(step&&i>=step)value^=view.getUint32(r.offset+(i-step)*4,true);view.setUint32(r.offset+i*4,value,true);}}
  cursor+=r.bytes;covered+=r.bytes;
 }
 if(covered!==output.length||cursor!==input.length)throw Error('人物压缩资料缺失');return output.buffer;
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
    for(let attempt=0;attempt<2;attempt++)try{received[i]=0;const b=await fastPiece({...part,revision:spec.revision},n=>{received[i]=Math.max(received[i],n);report();});if(b.byteLength!==part.bytes)throw Error('分段不完整');received[i]=b.byteLength;report();if(cache)cache.put(part.url,new Response(b)).catch(()=>{});return b;}catch(e){if(attempt===1)throw e;}
   }
   await Promise.all(Array.from({length:Math.min(4,parts.length)},async()=>{while(cursor<parts.length){const i=cursor++;parts[i]=await piece(i);}}));
   bytes=decodeModelTransport(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),spec);await valid(bytes,spec);
  }catch{say('正在重试人物下载…');bytes=await read(url,n=>say('正在下载人物模型：'+(n/1048576).toFixed(1)+' MB…'));}
  else bytes=await read(url,n=>say('正在下载人物模型：'+(n/1048576).toFixed(1)+' MB…'));
  await valid(bytes,spec);if(cache)cache.put(key,new Response(bytes)).catch(()=>{});return bytes;
 })().finally(()=>pending.delete(key));pending.set(key,entry);return entry.promise;
}

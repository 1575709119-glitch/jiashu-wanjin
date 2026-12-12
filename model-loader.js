import {optimizedModelBytes} from './model-transfer.js?v=model17';
import {smoothCharacterSurfaces} from './surface-smoothing.js?v=reliable10';
import {GLTFLoader} from './vendor/GLTFLoader.js';
export function validateGLB(buffer){
 if(buffer.byteLength<20||new DataView(buffer).getUint32(0,true)!==0x46546c67)throw Error('模型地址返回的不是GLB文件，请确认整套网站文件已经上传。');
 const v=new DataView(buffer);if(v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength)throw Error('模型文件不完整，请刷新重试或重新上传模型。');
 return buffer;
}
async function request(url){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
 try{const r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error(`资源下载失败（${r.status}）：${url.split('/').pop()}`);return {response:r,finish:()=>clearTimeout(timer)};}catch(e){clearTimeout(timer);throw Error(e.name==='AbortError'?'模型下载超时，请检查网络后重试。':e.message);}
}
export async function loadModel(url,onProgress=()=>{}){
 if(location.protocol==='file:')throw Error('请通过网站网址或本地预览服务打开，直接双击HTML无法可靠加载模型。');
 onProgress('正在下载人物模型…');const packed=await optimizedModelBytes(url,onProgress);if(packed){validateGLB(packed);onProgress('模型下载完成，正在准备贴图与表情…');const gltf=await new GLTFLoader().parseAsync(packed,new URL('.',new URL(url,location.href)).href);smoothCharacterSurfaces(gltf.scene);return gltf;}const {response:r,finish}=await request(url);
 try{
  let bytes;
  if(r.body?.getReader){
   const reader=r.body.getReader(),parts=[];let received=0,last=0;const total=Number(r.headers?.get('Content-Length'))||0;
   while(true){const item=await reader.read();if(item.done)break;parts.push(item.value);received+=item.value.byteLength;
    if(Date.now()-last>350){onProgress(`正在下载人物模型：${(received/1048576).toFixed(1)} MB${total?' / '+(total/1048576).toFixed(1)+' MB':''}…`);last=Date.now();}}
   const joined=new Uint8Array(received);let offset=0;for(const part of parts){joined.set(part,offset);offset+=part.byteLength;}bytes=joined.buffer;
  }else bytes=await r.arrayBuffer();
  validateGLB(bytes);onProgress(`模型下载完成（${(bytes.byteLength/1048576).toFixed(1)} MB），正在准备贴图与表情…`);
  const gltf=await new GLTFLoader().parseAsync(bytes,new URL('.',new URL(url,location.href)).href);smoothCharacterSurfaces(gltf.scene);return gltf;
 }catch(e){throw Error(e.name==='AbortError'?'模型下载超时，请检查网络后重试。':`人物加载失败：${e.message}`);}finally{finish();}
}
export async function loadCharacterModel(fullURL,lightURL,onProgress=()=>{},software=false){
 if(software){const gltf=await loadModel(lightURL,onProgress);gltf.scene.userData.lightweightPreview=true;return gltf;}
 if(new URLSearchParams(location.search||'').get('quality')!=='full'){
  const mobileURL=lightURL.replace('-cpu-preview.glb','-softened-mobile.glb');
  try{const gltf=await loadModel(mobileURL,onProgress);gltf.scene.userData.optimized=true;return gltf;}catch{onProgress('正在重试较小的人物模型…');const gltf=await loadModel(lightURL,onProgress);gltf.scene.userData.lightweightPreview=true;return gltf;}
 }
 try{return await loadModel(fullURL,onProgress);}
 catch(error){
  onProgress('完整人物加载未完成，正在改用较小的三维模型重试…');
  try{const gltf=await loadModel(lightURL,onProgress);gltf.scene.userData.lightweightPreview=true;return gltf;}
  catch{throw Error('完整和轻量人物均未能加载。当前网络可能无法稳定下载GitHub文件，请换网络重试。');}
 }
}
export async function loadSync(url){
 const {response:r,finish}=await request(url);try{const text=await r.text();if(text.trim().startsWith('<'))throw Error('缺少口型数据文件，请上传整套网站资源。');return JSON.parse(text);}finally{finish();}
}

import * as T from './vendor/three.module.min.js';
import {FloorPlacement} from './floor-placement.js';

let enginePromise;
export function worldErrorMessage(error){
 const message=String(error?.message||'');
 if(/[\u4e00-\u9fff]/.test(message))return message;
 if(error?.name==='NotAllowedError')return '请允许摄像头和运动权限，再开始 AR。';
 if(/session manager|not supported|incompatible|unsupported/i.test(message))return '此设备或浏览器暂不支持空间定位。请用手机 Safari 或 Chrome 打开；电脑仍可查看人物。';
 return '空间定位未能启动，请关闭后用手机系统浏览器重试。';
}
export function loadWorldEngine(){
 if(window.XR8?.XrController)return Promise.resolve(window.XR8);
 if(enginePromise)return enginePromise;
 enginePromise=new Promise((resolve,reject)=>{
  window.THREE={...T};
  const script=document.createElement('script');script.src=new URL('./vendor/world-ar/xr.js',import.meta.url).href;
  script.async=true;script.setAttribute('data-preload-chunks','slam');
  const finish=()=>{if(window.XR8?.XrController){cleanup();resolve(window.XR8);}};
  const fail=()=>{cleanup();script.remove();reject(Error('空间定位组件未能加载，请检查网络后重试。'));};
  const timer=setTimeout(fail,45000);
  function cleanup(){clearTimeout(timer);window.removeEventListener('xrloaded',finish);}
  window.addEventListener('xrloaded',finish);script.onerror=fail;script.onload=finish;document.head.append(script);
 }).catch(error=>{enginePromise=null;throw error;});
 return enginePromise;
}
async function motionPermission(){
 // Both requests must be initiated synchronously from the visitor's button gesture.
 const requests=[];
 for(const Type of [globalThis.DeviceMotionEvent,globalThis.DeviceOrientationEvent])if(typeof Type?.requestPermission==='function')requests.push(Type.requestPermission());
 const granted=await Promise.all(requests);
 if(granted.some(value=>value!=='granted'))throw Error('请允许“运动与方向”权限，才能移动手机查看人物。');
}
export function createWorldAR({host,anchor,placement,onFrame,onStatus,onReady=()=>{},onTrackingLost=()=>{},onError=()=>{}}){
 let stopped=false,running=false,xr=null,canvas=null,worldRoot=null,lock=null,lights=[],abort=new AbortController(),cancelStartup;
 let startupTimer,resizeHandler,reticle,cameraVideo,restoreVideo,completeStartup;
 const messages={scanning:'缓慢扫看地面与凳子，点凳子正下方的地面放置人物。',locked:'人物已定位，可以靠近或左右移动观看。',recovering:'空间定位暂不稳定，请缓慢扫看地面；必要时重新定位。'};
 async function start(){
  if(!globalThis.isSecureContext)throw Error('请通过 HTTPS 网页开始 AR。');
  try{
   await motionPermission();if(stopped)return;
   onStatus('正在准备空间定位…');
   const engine=await loadWorldEngine();if(stopped)return;
   xr=engine;canvas=document.createElement('canvas');canvas.className='world-ar-canvas';canvas.setAttribute('aria-label','持续空间定位人物画面');host.append(canvas);
   resizeHandler=()=>{canvas.width=Math.round(innerWidth*Math.min(devicePixelRatio||1,1.5));canvas.height=Math.round(innerHeight*Math.min(devicePixelRatio||1,1.5));};
   resizeHandler();window.addEventListener('resize',resizeHandler);
   worldRoot=new T.Group();worldRoot.visible=false;
   anchor.position.set(0,0,0);anchor.quaternion.identity();anchor.scale.setScalar(placement.seatHeight/.46);anchor.visible=true;worldRoot.add(anchor);
   lock=new FloorPlacement({root:worldRoot,onState:state=>onStatus(messages[state]),onTrackingLost});
   xr.XrController.configure({disableWorldTracking:false,scale:'absolute',enableWorldPoints:true,imageTargetData:[]});
   const ready=new Promise((resolve,reject)=>{
    cancelStartup=()=>reject(new DOMException('已取消','AbortError'));
    startupTimer=setTimeout(()=>reject(Error('相机或空间定位启动超时，请用系统浏览器重新打开。')),30000);
    xr.addCameraPipelineModules([
     xr.GlTextureRenderer.pipelineModule(),
     xr.Threejs.pipelineModule(),
     xr.XrController.pipelineModule(),
     {
      name:'jiashu-persistent-world',
      onStart:()=>{
       if(stopped)return;
       const view=xr.Threejs.xrScene();view.scene.add(worldRoot);
       lights=[new T.HemisphereLight('#fff9ee','#6e7479',1.6),new T.DirectionalLight('#fff4e8',2)];lights[1].position.set(-2,4,4);view.scene.add(...lights);reticle=new T.Mesh(new T.RingGeometry(.07,.09,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#d6a95a',side:T.DoubleSide}));reticle.visible=false;view.scene.add(reticle);
       canvas.addEventListener('pointerup',event=>{if(stopped||lock.locked)return;const rect=canvas.getBoundingClientRect();if(!lock.place(view.camera,(event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2))onStatus('暂未找到可靠的地面位置，请缓慢扫看凳子周围的地面后再点。');});
       view.camera.near=.01;view.camera.far=50;view.camera.updateProjectionMatrix();
       view.renderer.toneMapping=T.ACESFilmicToneMapping;view.renderer.toneMappingExposure=.95;
       completeStartup=()=>{if(running||stopped)return;running=true;clearTimeout(startupTimer);cancelStartup=null;onReady();onStatus(messages.scanning);resolve();};
      },
      onUpdate:({processCpuResult})=>{
       if(stopped)return;
       completeStartup?.();
       const reality=processCpuResult?.reality;
       if(reality?.trackingStatus)lock.tracking(reality.trackingStatus,reality.trackingReason);
       if(reticle){const point=lock.point(xr.Threejs.xrScene().camera,0,0);reticle.visible=!!point;if(point)reticle.position.copy(point).y+=.005;}
       onFrame();
      },
      onCameraStatusChange:({status,video})=>{
       if(stopped)return;
       if(video&&cameraVideo!==video){
        restoreVideo?.();cameraVideo=video;
        const originalStyle=video.getAttribute('style'),originalHidden=video.hidden;
        restoreVideo=()=>{if(originalStyle===null)video.removeAttribute('style');else video.setAttribute('style',originalStyle);video.hidden=originalHidden;};
        // Safari suspends offscreen video, even when its frames are consumed by WebGL.
        video.hidden=false;video.muted=true;video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
        Object.assign(video.style,{position:'fixed',inset:'0',width:'100vw',height:'100svh',objectFit:'cover',display:'block',visibility:'visible',opacity:'1',zIndex:'999',pointerEvents:'none',transform:'none'});
        video.play()?.catch(()=>fail(Error('相机画面播放被阻止，请关闭 AR 后重新点击开始。')));
       }
       if(status==='requesting')onStatus('请允许摄像头访问，正在打开后置相机…');
       if(status==='hasStream')onStatus('相机已连接，正在等待画面…');
       if(status==='hasVideo')onStatus('相机画面已就绪，正在启动空间定位…');
       if(status==='failed')fail(Error('摄像头无法启动：请在 Safari 的网站设置中允许摄像头，并关闭其他正在使用相机的页面。'));
      },
      onException:error=>fail(Error(worldErrorMessage(error))),
      listeners:[
       {event:'reality.trackingstatus',process:({detail})=>lock.tracking(detail.status,detail.reason)}
      ]
     }
    ]);
    const fail=error=>{clearTimeout(startupTimer);if(!running)reject(error);else onError(error);};
   });
   // Suppress a race with synchronous run errors while still awaiting the original promise below.
   ready.catch(()=>{});
   xr.run({canvas,allowedDevices:xr.XrConfig.device().MOBILE,cameraConfig:{direction:xr.XrConfig.camera().BACK},sessionConfiguration:{disableXrTablet:true}});
   await ready;
  }catch(error){if(stopped||error?.name==='AbortError')return;stop();throw Error(worldErrorMessage(error));}
 }
 function stop(){
  if(stopped)return;stopped=true;abort.abort();cancelStartup?.();cancelStartup=null;clearTimeout(startupTimer);lock?.dispose();
  if(xr){try{xr.stop();}catch{}try{xr.clearCameraPipelineModules();}catch{}try{xr.Threejs.xrScene()?.renderer?.dispose();}catch{}}
  if(resizeHandler)window.removeEventListener('resize',resizeHandler);
  if(reticle){reticle.removeFromParent();reticle.geometry.dispose();reticle.material.dispose();}worldRoot?.remove(anchor);worldRoot?.removeFromParent();for(const light of lights)light.removeFromParent();canvas?.remove();restoreVideo?.();cameraVideo=null;running=false;
 }
 function rescan(){lock?.rescan();onTrackingLost();}
 return {start,stop,rescan,get locked(){return !!lock?.locked;}};
}

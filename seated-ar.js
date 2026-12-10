import {createWorldAR} from './world-ar.js?v=camera4';
import {createCPUPreview} from './cpu-preview.js';
import {createWeiAvatar} from './wei-avatar.js?v=mobilelight3';
import {MarkerTracking} from './marker-tracking.js';
import * as T from './vendor/three.module.min.js';
import {createSpeakingAvatar} from './recorded-avatar.js?v=mobilelight3';
import {trackURL} from './speech-sync.js';
// 布展尺寸（米）：图卡中心离地、凳面中心离墙、凳面离地。仅在此校准，不展示游客设置。
const wallPlacement={markerHeight:1.20,seatDepth:1.00,seatHeight:.516};
const person=new URLSearchParams(location.search).get('person')==='wei'?'wei':'yan',isWei=person==='wei',clipCount=isWei?2:3;
const $=s=>document.querySelector(s),voice=$('#interview-audio'),starts=isWei?[0,55]:[0,21,63];
const listenLabel=isWei?'听他讲述':'听她讲述';
$('#person-title').textContent=isWei?'魏志勇 · 坐下来，听他讲':'闫积娥 · 坐下来，听她讲';
document.querySelectorAll('[data-person]').forEach(a=>{if(a.dataset.person===person)a.setAttribute('aria-current','page');});
document.title=(isWei?'坐下来，听他讲':'坐下来，听她讲')+'｜家书万金';
let worldAR=null;
let software=false;let renderer,avatar,session=null,hitSource=null,placed=false,stream=null,token=0,disposed=false,index=0,lastSpeech=0,mode='preview',drag=null,scale=1,turn=0,height=0,baseYaw=0,tracker=null;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.01,30),anchor=new T.Group(),offset=new T.Group();anchor.add(offset);scene.add(anchor);
scene.add(new T.HemisphereLight('#fff9ee','#6e7479',1.6));const light=new T.DirectionalLight('#fff4e8',2);light.position.set(-2,4,4);scene.add(light);
camera.position.set(0,.76,2.7);camera.lookAt(0,.76,0);
const ring=new T.Mesh(new T.RingGeometry(.08,.105,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#93e3bc',side:T.DoubleSide}));ring.matrixAutoUpdate=false;ring.visible=false;scene.add(ring);
function status(s){$('#status').textContent=s;$('#xr-status').textContent=s;}
function playback(){document.querySelectorAll('[data-toggle-play]').forEach(b=>b.textContent=voice.paused?listenLabel:'暂停讲述');}
async function play(){try{await voice.play();}catch{status('请点击“听她讲述”重试播放。');}playback();}
function select(i){voice.pause();index=i;voice.src=isWei?'assets/theatre/wei-clear-'+(index+1)+'.mp3':trackURL('clear',index);voice.currentTime=0;playback();}
select(0);voice.onplay=voice.onpause=playback;voice.onended=()=>{if(index<clipCount-1){select(index+1);play();}else playback();};voice.onerror=()=>status('采访原声加载失败，请刷新后重试。');
document.querySelectorAll('[data-toggle-play]').forEach(b=>b.onclick=()=>voice.paused?play():voice.pause());$('#restart').onclick=()=>{select(0);play();};
function adjust(){anchor.scale.setScalar(scale*(mode==='marker'?wallPlacement.seatHeight/.46:1));
 if(mode==='marker'){anchor.position.set(0,wallPlacement.seatDepth,wallPlacement.markerHeight);anchor.rotation.set(-Math.PI/2,0,0);}
 offset.position.y=(mode==='xr'?-.46:0)+height;offset.position.z=0;offset.rotation.y=turn+baseYaw;
}
function resize(){if(!renderer||session)return;if(mode==='marker'&&tracker){const v=$('#camera'),host=$('#stage'),ratio=(v.videoWidth||640)/(v.videoHeight||480),w=Math.max(host.clientWidth,host.clientHeight*ratio),h=w/ratio;renderer.setSize(w,h);Object.assign(renderer.domElement.style,{position:'absolute',left:((host.clientWidth-w)/2)+'px',top:((host.clientHeight-h)/2)+'px'});return;}Object.assign(renderer.domElement.style,{position:'',left:'',top:''});const host=$('#stage');renderer.setSize(host.clientWidth,host.clientHeight);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();}
function reset(){anchor.position.set(0,0,0);anchor.quaternion.identity();baseYaw=0;if(!session){camera.position.set(0,.76,2.7);camera.quaternion.identity();camera.lookAt(0,.76,0);}adjust();resize();}
function stopCamera(){if(worldAR){worldAR.stop();worldAR=null;if(renderer){renderer.domElement.style.visibility='';if(!disposed)renderer.setAnimationLoop(animate);}scene.add(anchor);}$('#rescan-world').hidden=true;document.body?.classList?.remove('ar-active');token++;if(tracker){tracker.dispose();scene.remove(tracker.root);tracker=null;scene.add(anchor);anchor.visible=true;}stream?.getTracks().forEach(t=>t.stop());stream=null;const v=$('#camera');v.pause();v.srcObject=null;v.hidden=true;$('#stop-camera').hidden=true;if(!session){mode='preview';$('#mode').textContent=software?'电脑兼容预览 · 简化三维':'人物预览';reset();}}
async function startCamera(){
 if(software){status('当前电脑使用简化预览；请用手机开始 AR。');return;}
 if(!renderer||!avatar||session)return;
 stopCamera();const request=token;$('#start-camera').disabled=true;$('#stop-camera').hidden=false;
 mode='world';document.body?.classList?.add('ar-active');$('#mode').textContent='空间 AR · 定位中';
 renderer.setAnimationLoop(null);renderer.domElement.style.visibility='hidden';offset.position.set(0,0,0);offset.rotation.set(0,0,0);
 const current=createWorldAR({host:$('#canvas-host'),anchor,placement:wallPlacement,onFrame:updateAvatar,
  onStatus:message=>{if(request===token){status(message);$('#mode').textContent=message.startsWith('人物已定位')?'空间 AR · 自由观看':'空间 AR · 定位中';}},
  onReady:()=>{if(request===token){$('#rescan-world').hidden=false;}},
  onTrackingLost:()=>voice.pause(),
  onError:error=>{if(request!==token)return;stopCamera();status(error.message);}
 });worldAR=current;
 try{await current.start();if(request!==token){current.stop();return;}}
 catch(error){if(request!==token)return;stopCamera();status(error.message||'空间定位无法启动，请用手机系统浏览器重试。');}
 finally{$('#start-camera').disabled=!avatar;}
}
$('#rescan-world').onclick=()=>{worldAR?.rescan();};
$('#start-camera').onclick=startCamera;$('#stop-camera').onclick=()=>{stopCamera();voice.pause();status('摄像头已关闭。');};
function rePlace(){if(session){placed=false;anchor.visible=false;ring.visible=false;status('对准凳子座面，圆环出现后轻触放置。');}else reset();}
$('#xr-replace').onclick=rePlace;
function place(){if(!session||placed||!ring.visible)return;anchor.position.setFromMatrixPosition(ring.matrix);const eye=camera.getWorldPosition(new T.Vector3());baseYaw=Math.atan2(eye.x-anchor.position.x,eye.z-anchor.position.z);anchor.visible=true;placed=true;ring.visible=false;adjust();status('人物已放置，移动手机即可换角度观看。');play();}
async function startAR(){if(software)return;if(!renderer||!avatar||session)return;stopCamera();$('#start-ar').disabled=true;
 try{const s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay'],domOverlay:{root:$('#xr-ui')}});session=s;mode='xr';placed=false;anchor.visible=false;$('#xr-ui').hidden=false;renderer.xr.setReferenceSpaceType('local');
  s.addEventListener('end',()=>{hitSource?.cancel();hitSource=null;session=null;mode='preview';placed=false;anchor.visible=true;ring.visible=false;$('#xr-ui').hidden=true;voice.pause();$('#start-ar').disabled=false;$('#mode').textContent=software?'电脑兼容预览 · 简化三维':'人物预览';reset();status('已退出空间 AR。');});
  s.addEventListener('select',place);$('#xr-ui').addEventListener('beforexrselect',e=>{if(e.target.closest('button'))e.preventDefault();});
  await renderer.xr.setSession(s);const viewer=await s.requestReferenceSpace('viewer');if(session!==s)return;hitSource=await s.requestHitTestSource({space:viewer});status('对准凳子座面，圆环出现后轻触放置。');adjust();
 }catch(e){if(session)await session.end().catch(()=>{});status(e.name==='NotAllowedError'?'空间 AR 未获许可。':'此浏览器暂时无法开启空间 AR，可使用图卡 AR。');$('#start-ar').disabled=false;}}
$('#start-ar').onclick=startAR;$('#xr-exit').onclick=()=>session?.end();
function updateAvatar(){const talking=!voice.paused&&!voice.ended&&voice.readyState>=3&&!voice.seeking;if(talking)lastSpeech=starts[index]+voice.currentTime;avatar?.tick(lastSpeech,0,talking);}
function animate(_,frame){if(disposed)return;updateAvatar();
 if(frame&&hitSource&&!placed){const hits=frame.getHitTestResults(hitSource);ring.visible=false;if(hits.length){const pose=hits[0].getPose(renderer.xr.getReferenceSpace());if(pose&&pose.transform.matrix[5]>.75){ring.matrix.fromArray(pose.transform.matrix);ring.visible=true;}}}
 if(mode==='marker'&&tracker){tracker.update();renderer.render(scene,tracker.camera);}else renderer.render(scene,camera);}
async function init(){let phase='renderer';try{let fallback=false;try{if(new URLSearchParams(location.search).has('compat'))throw Error('compat');try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'default'});}catch{fallback=true;renderer=new T.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});}}catch{software=true;renderer=createCPUPreview($('#canvas-host'));} renderer.setPixelRatio(Math.min(devicePixelRatio||1,fallback?1:1.5));renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.xr.enabled=true;$('#canvas-host').append(renderer.domElement);resize();phase='model';status('正在准备人物资源…');avatar=await (isWei?createWeiAvatar({onProgress:status,software}):createSpeakingAvatar({onProgress:status,software}));offset.add(avatar.group);renderer.setAnimationLoop(animate);$('#start-camera').disabled=false;adjust();status('人物已准备好。开始 AR 后扫看地面，点凳子正下方的地面放置人物。');
  if(software){renderer.xr.enabled=false;$('#start-camera').disabled=true;$('#start-ar').disabled=true;$('#start-camera').hidden=true;$('#start-ar').hidden=true;$('#mode').textContent='电脑兼容预览 · 简化三维';status('已切换电脑兼容预览，可查看人物并听原声；画质与动作帧率较低，此模式不支持AR。');}else{let supported=false;try{supported=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar');}catch{}$('#start-ar').disabled=!supported;$('#start-ar').hidden=true;if(!supported){$('#start-ar').hidden=true;status('人物已准备好。开始 AR 后扫看地面，点凳子正下方的地面放置人物。');}}
  if(!software&&avatar.model?.userData?.lightweightPreview){$('#mode').textContent='人物预览 · 轻量模型';status('已显示轻量三维人物，可开始 AR；细节和身体动作较少。');const highDetail=new URL(location.href);highDetail.searchParams.set('quality','full');$('#high-detail').href=highDetail.href;$('#high-detail').hidden=false;}
  const c=renderer.domElement;c.addEventListener('webglcontextlost',e=>{e.preventDefault();voice.pause();stopCamera();status('三维显示已中断，请点击重新加载人物。');$('#retry-model').hidden=false;});c.onpointerdown=e=>{if(session||mode==='marker'||mode==='world')return;drag=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId);};c.onpointerup=c.onpointercancel=()=>drag=null;c.onpointermove=e=>{if(!drag||session||mode==='marker'||mode==='world')return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(mode==='manual'){anchor.position.x+=dx*.0025;anchor.position.y-=dy*.0025;}else{turn+=dx*.008;adjust();}drag=[e.clientX,e.clientY];};
 }catch(e){voice.pause();const detail=e?.message||'未知错误';status(phase==='renderer'?'电脑浏览器未能初始化三维显示：'+detail:'人物资源没有加载完成：'+detail);$('#retry-model').hidden=false;$('#start-camera').disabled=true;$('#start-ar').disabled=true;}}
$('#camera').addEventListener?.('resize',resize);$('#retry-model').onclick=()=>location.reload();window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden){voice.pause();stopCamera();session?.end();}});window.addEventListener('pagehide',()=>{disposed=true;voice.pause();stopCamera();session?.end();renderer?.setAnimationLoop(null);});window.addEventListener('pageshow',e=>{if(e.persisted){disposed=false;renderer?.setAnimationLoop(animate);resize();}});init();





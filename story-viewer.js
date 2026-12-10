import * as T from './vendor/three.module.min.js';
import {createCPUPreview} from './cpu-preview.js';
import {createSpeakingAvatar} from './recorded-avatar.js?v=story1';
import {createWeiAvatar} from './wei-avatar.js?v=story1';
export function createStool(person){
 const group=new T.Group();group.name='Simple_Wooden_Stool';
 const wood=new T.MeshStandardMaterial({color:'#76543b',roughness:.88});
 const box=(w,h,d,x,y,z)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),wood);mesh.position.set(x,y,z);group.add(mesh);};
 const z=person==='wei'?-.055:-.035;
 box(.40,.045,.34,0,.4375,z);
 for(const x of [-.155,.155])for(const dz of [-.12,.12])box(.038,.415,.038,x,.2075,z+dz);
 for(const x of [-.155,.155])box(.026,.026,.24,x,.19,z);
 for(const dz of [-.12,.12])box(.31,.026,.026,0,.17,z+dz);
 return group;
}
export function captionAt(cues,time){return cues.find(c=>time>=c[0]&&time<c[1])?.[2]||'';}
export function matchStories(question,stories){
 const q=question.normalize('NFKC').toLowerCase().replace(/\s/g,'');
 if(!q)return [];
 return stories.map((s,index)=>({index,score:s.keywords.reduce((n,k)=>n+(q.includes(k)?k.length:0),0)})).filter(s=>s.score>0).sort((a,b)=>b.score-a.score).map(s=>s.index);
}
const $=s=>document.querySelector(s),person=new URLSearchParams(location.search).get('person')==='wei'?'wei':'yan';
const audio=$('#interview-audio'),stage=$('#stage'),host=$('#canvas-host'),subtitle=$('#subtitle');
const starts=person==='wei'?[0,55]:[0,21,63];let stories=[],selected=0,avatar,renderer,software=false,disposed=false,lastFrame=0,slow=0,frameSamples=0,captions=true;
let yaw=0,pitch=.06,distance=2.65,pointers=new Map(),pinch=null;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.02,20),target=new T.Vector3(0,.76,0);
scene.add(new T.HemisphereLight('#fff8ed','#8e8b85',1.8));const light=new T.DirectionalLight('#fff5e8',2.1);light.position.set(-2,4,4);scene.add(light);
const stool=createStool(person);scene.add(stool);
$('#person-title').textContent=person==='wei'?'魏志勇 · 坐下来，听他讲':'闫积娥 · 坐下来，听她讲';
document.title=$('#person-title').textContent+'｜家书万金';
document.querySelectorAll('[data-person]').forEach(a=>{if(a.dataset.person===person)a.setAttribute('aria-current','page');});
$('#question').placeholder=person==='wei'?'例如：小时候吃什么？':'例如：小时候的学校是什么样的？';
const status=text=>$('#status').textContent=text;
function resize(){if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
function poseCamera(){camera.position.set(Math.sin(yaw)*Math.cos(pitch)*distance,target.y+Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(target);}
function reset(){yaw=0;pitch=.06;distance=2.65;poseCamera();}
function updateCaption(){const text=captions?captionAt(stories[selected]?.cues||[],audio.currentTime):'';if(subtitle.textContent!==text)subtitle.textContent=text;subtitle.hidden=!text;}
async function select(index,play=false){
 audio.pause();selected=index;audio.src=`assets/theatre/${person}-clear-${index+1}.mp3`;
 $('#chapter-title').textContent=stories[index].title;$('#transcript').textContent=stories[index].cues.map(c=>c[2]).join('');
 document.querySelectorAll('[data-topic]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.topic)===index)));
 updateCaption();if(play)try{await audio.play();}catch{status('故事已选好，请点击播放器的播放按钮。');}
}
function animate(now){
 if(disposed||document.hidden)return;
 if(now-lastFrame<1000/(software?7:30))return;
 const dt=now-lastFrame;lastFrame=now;
 if(!software&&frameSamples++<100&&dt>65)slow++;
 if(frameSamples===100&&slow>35){renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));resize();}
 const talking=!audio.paused&&!audio.ended&&!audio.seeking&&audio.readyState>=3;
 avatar?.tick(starts[selected]+audio.currentTime,0,talking);updateCaption();renderer.render(scene,camera);
}
function attachGestures(canvas){
 canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);pinch=null;});
 canvas.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===1){yaw=T.MathUtils.clamp(yaw-(e.clientX-old[0])*.007,-Math.PI*.65,Math.PI*.65);pitch=T.MathUtils.clamp(pitch+(e.clientY-old[1])*.004,-.12,.36);}
  else{const [a,b]=[...pointers.values()],span=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&span>0)distance=T.MathUtils.clamp(distance*pinch/span,1.1,3.6);pinch=span;}
  poseCamera();
 });
 const release=e=>{pointers.delete(e.pointerId);pinch=null;};for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);
 canvas.addEventListener('wheel',e=>{e.preventDefault();distance=T.MathUtils.clamp(distance*Math.exp(e.deltaY*.001),1.1,3.6);poseCamera();},{passive:false});
 canvas.tabIndex=0;canvas.setAttribute('aria-label','三维人物，方向键转动，加减键缩放');canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')yaw-=.1;if(e.key==='ArrowRight')yaw+=.1;if(e.key==='ArrowUp')pitch+=.06;if(e.key==='ArrowDown')pitch-=.06;if(e.key==='+'||e.key==='=')distance-=.15;if(e.key==='-')distance+=.15;yaw=T.MathUtils.clamp(yaw,-Math.PI*.65,Math.PI*.65);pitch=T.MathUtils.clamp(pitch,-.12,.36);distance=T.MathUtils.clamp(distance,1.1,3.6);poseCamera();}});
}
$('#reset-view').onclick=reset;
$('#toggle-captions').onclick=()=>{captions=!captions;$('#toggle-captions').textContent='字幕：'+(captions?'开':'关');$('#toggle-captions').setAttribute('aria-pressed',String(captions));updateCaption();};
for(const event of ['timeupdate','seeked','loadedmetadata','pause','play','ended'])audio.addEventListener(event,updateCaption);
audio.addEventListener('error',()=>status('采访原声未能加载，请换网络或重新打开页面。'));
$('#question-form').onsubmit=e=>{
 e.preventDefault();const q=$('#question').value.trim(),related=$('#related-answers');related.replaceChildren();
 if(!q){$('#answer-feedback').textContent='请先写下你想了解的问题。';return;}
 const matches=/^(还有呢|然后呢|继续|再讲一点|还有吗)[？?！!。]*$/.test(q)?[(selected+1)%stories.length]:matchStories(q,stories);
 if(!matches.length){$('#answer-feedback').textContent='现有采访节选暂未涉及这个问题。你可以从上面的故事开始听。';return;}
 $('#answer-feedback').textContent='找到相关采访原声。这里播放本人讲述，不生成受访者没有说过的话。';
 matches.forEach(i=>{const b=document.createElement('button');b.type='button';b.textContent='听听：'+stories[i].title;b.onclick=()=>select(i,true);related.append(b);});
 select(matches[0],true);
};
$('#retry-model').onclick=()=>location.reload();
async function init(){
 try{
  const data=await fetch('assets/theatre/story-captions.json?v=story1');if(!data.ok)throw Error('字幕资料加载失败');stories=(await data.json())[person];
  stories.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.textContent=s.title;b.dataset.topic=i;b.onclick=()=>select(i,true);$('#topics').append(b);});await select(0);
  try{if(new URLSearchParams(location.search).has('compat'))throw Error('compat');renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'default'});}catch{software=true;renderer=createCPUPreview(host);}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  if(!software)host.append(renderer.domElement);resize();reset();
  avatar=await (person==='wei'?createWeiAvatar: createSpeakingAvatar)({onProgress:status,software});scene.add(avatar.group);
  $('#mode').textContent=software?'兼容三维预览':'三维人物';status(software?'当前为简化预览，画质与动作流畅度较低；原声和字幕正常可用。':'人物已准备好，可以转动观看或选择一段故事。');
  attachGestures(renderer.domElement);renderer.setAnimationLoop(animate);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();audio.pause();status('三维显示已中断，请重新加载人物。');$('#retry-model').hidden=false;});
 }catch(e){status('人物准备未完成：'+e.message);$('#retry-model').hidden=false;}
}
window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden){audio.pause();renderer?.setAnimationLoop(null);}else{lastFrame=0;renderer?.setAnimationLoop(animate);}});window.addEventListener('pagehide',()=>{disposed=true;audio.pause();renderer?.setAnimationLoop(null);});window.addEventListener('pageshow',e=>{if(e.persisted){disposed=false;lastFrame=0;renderer?.setAnimationLoop(animate);resize();}});init();

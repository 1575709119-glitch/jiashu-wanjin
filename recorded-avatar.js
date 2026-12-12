import * as T from './vendor/three.module.min.js';
import {loadCharacterModel,loadSync} from './model-loader.js?v=model17';
import {speechPose} from './phonetic-sync.js';
const modelURL='assets/theatre/yan-interview-complete.glb';
export async function createSpeakingAvatar({onProgress,software=false,externalSpeech=false}={}){
 let sync=[];if(!externalSpeech)loadSync('assets/theatre/yan-sync.json').then(data=>sync=data).catch(()=>{});const gltf=await loadCharacterModel(modelURL,'assets/theatre/yan-cpu-preview.glb',onProgress,software);const group=new T.Group(),model=gltf.scene;
 group.name='Yan_Interview_Character';model.scale.setScalar(.72);model.position.y=.952006*.72;group.add(model);
 const jaw=model.getObjectByName('Jaw'),jawRest=jaw?.quaternion.clone();
 const mixer=new T.AnimationMixer(model),actions=[];
 for(const clip of gltf.animations){const action=mixer.clipAction(clip);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();actions.push(action);}
 const duration=69.3,morphs=[];
 model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;if(o.morphTargetDictionary)morphs.push(o);}});
 let lastSpeech=0,lastFrame=performance.now()/1000;const smoothed=new Map();let smoothJaw=jawRest?.clone();
 function tick(time,level,talking){
  if((talking||externalSpeech)&&Number.isFinite(time))lastSpeech=externalSpeech?time%63:T.MathUtils.clamp(time,0,duration);
  for(const action of actions){action.paused=false;action.enabled=true;}
  mixer.setTime(lastSpeech<63?lastSpeech:63+(lastSpeech-63)*5/6.3);
  const pose=speechPose(sync,[0,21,63],lastSpeech,talking);
  for(const mesh of morphs)for(const [name,value] of Object.entries({Jaw_Open:pose.open,Lip_Round:pose.round,Lip_Wide:pose.wide,Lip_Press:pose.press})){const i=mesh.morphTargetDictionary[name];if(i!==undefined)mesh.morphTargetInfluences[i]=value;}
  if(jaw&&jawRest&&pose.open<.02)jaw.quaternion.copy(jawRest);
  if(!talking){for(const mesh of morphs)for(const key of ['Jaw_Open','Lip_Round','Lip_Wide','Lip_Press']){const i=mesh.morphTargetDictionary[key];if(i!==undefined)mesh.morphTargetInfluences[i]=0;}if(jaw&&jawRest)jaw.quaternion.copy(jawRest);}
  const now=performance.now()/1000,dt=Math.min(.1,Math.max(.001,now-lastFrame));lastFrame=now;
  for(const mesh of morphs){let previous=smoothed.get(mesh);if(!previous){previous=[...mesh.morphTargetInfluences];smoothed.set(mesh,previous);}for(const [key,i] of Object.entries(mesh.morphTargetDictionary)){const target=mesh.morphTargetInfluences[i];const tau=/blink|eye/i.test(key)?.025:.06;previous[i]+=(target-previous[i])*(1-Math.exp(-dt/tau));mesh.morphTargetInfluences[i]=previous[i];}}
  if(jaw&&smoothJaw){smoothJaw.slerp(jaw.quaternion,1-Math.exp(-dt/.055));jaw.quaternion.copy(smoothJaw);}
  group.userData.audioTime=lastSpeech;group.userData.talking=!!talking;
 }
 const head=model.getObjectByName('Head')||new T.Object3D(),arms=['Hand_L','Hand_R'].map(n=>model.getObjectByName(n)||new T.Object3D());
 return {group,head,arms,tick,duration,model,mixer,async exportGLB(){const r=await fetch(modelURL);if(!r.ok)throw Error('人物模型下载失败');return r.arrayBuffer();}};
}


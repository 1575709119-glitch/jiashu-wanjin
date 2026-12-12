import * as T from './vendor/three.module.min.js';
import {loadCharacterModel,loadSync} from './model-loader.js?v=model17';
import {speechPoseBlended} from './phonetic-sync.js';
export async function createWeiAvatar({onProgress,software=false,externalSpeech=false}={}){
 let envelopes=[{duration:0,step:.05,levels:[0],cues:[]},{duration:0,step:.05,levels:[0],cues:[]}];if(!externalSpeech)loadSync('assets/theatre/wei-sync.json').then(data=>envelopes=data).catch(()=>{});const gltf=await loadCharacterModel('assets/theatre/wei-speaking.glb','assets/theatre/wei-cpu-preview.glb',onProgress,software);
 const group=new T.Group(),model=gltf.scene,meshes=[];group.name='Wei_Interview_Character';group.add(model);
 model.traverse(o=>{if(o.isMesh){o.frustumCulled=false;if(o.morphTargetDictionary)meshes.push(o);}});
 function set(key,value){for(const m of meshes){const i=m.morphTargetDictionary[key];if(i!==undefined)m.morphTargetInfluences[i]=value;}}
 let last=performance.now()/1000,jaw=0,round=0,velocity=0;
 const noise=(t,seed)=>{const i=Math.floor(t),f=t-i,u=f*f*(3-2*f),hash=n=>{const q=Math.sin(n*127.1+seed*311.7)*43758.5453;return(q-Math.floor(q))*2-1;};return hash(i)*(1-u)+hash(i+1)*u;};
 const clockStart=last,blinks=[2.8,6.6,10.9,13.8,19.1,23.7,29.2,32.8,37.9,43.4,46.8,52.5,57.3];
 function tick(time,_,talking){
  const now=performance.now()/1000,dt=Math.min(.1,Math.max(.001,now-last));last=now;
  const t=Math.max(0,Number(time)||0),i=t>=55?1:0,clip=envelopes[i],local=t-(i?55:0),n=Math.min(clip.levels.length-1,Math.floor(local/clip.step));
  const pose=speechPoseBlended(envelopes,[0,55],t,talking),target=pose.open*.8;
  for(let h=0;h<4;h++){const step=dt/4,accel=240*(target-jaw)-31*velocity;velocity+=accel*step;jaw+=velocity*step;}
  jaw=T.MathUtils.clamp(jaw,0,1);round+=(pose.round-round)*(1-Math.exp(-dt/.095));set('Jaw_Open',jaw);set('Lip_Round',round*.8);
  const elapsed=(now-clockStart)%60,blink=Math.max(0,...blinks.map(at=>Math.exp(-Math.pow((elapsed-at)/.075,2))))*.97;
  set('Blink',Math.min(1,blink+Math.max(0,jaw-.35)*.06));set('Head_Nod',.16*noise(t*.35,1)+jaw*.08);set('Head_Turn',.28*noise(t*.22,3)+.06*noise(t*.7,7));set('Body_Lean',.22+.12*noise(t*.17,5)+jaw*.06);
 }
 return {group,model,tick,duration:130};
}

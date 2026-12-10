import * as T from './vendor/three.module.min.js';

// Image poses and camera poses share the SLAM world coordinate system.
// After acquisition the image pose is latched; only the engine's CAMERA keeps moving.
export class WorldPlacement {
 constructor({root,target,onState=()=>{},onTrackingLost=()=>{},now=()=>performance.now()}={}){
  this.root=root;this.target=target;this.onState=onState;this.onTrackingLost=onTrackingLost;this.now=now;
  this.normal=false;this.locked=false;this.candidate=null;this.disposed=false;this.state='scanning';root.visible=false;
 }
 announce(state){if(this.state!==state){this.state=state;this.onState(state);}}
 tracking(status,reason){
  if(this.disposed)return;
  const normal=status==='NORMAL';
  if(!normal&&this.normal)this.onTrackingLost();
  this.normal=normal;
  // An engine/map reset invalidates the previous origin. Never reuse an old pose in a new map.
  if(!normal&&reason==='INITIALIZING'&&this.locked){this.locked=false;this.candidate=null;}
  this.root.visible=this.locked&&normal;
  this.announce(normal?(this.locked?'locked':'scanning'):'recovering');
 }
 image(detail){
  if(this.disposed||this.locked||!this.normal||detail?.name!==this.target.name)return;
  const {position,rotation,scale,scaledHeight=1}=detail;
  if(!position||!rotation)return;
  const values=[position.x,position.y,position.z,rotation.x,rotation.y,rotation.z,rotation.w,scale,scaledHeight];
  if(!values.every(Number.isFinite)||scale<=0||scaledHeight<=0)return;
  const unit=scale*scaledHeight/this.target.metadata.physicalHeight;
  const q=new T.Quaternion(rotation.x,rotation.y,rotation.z,rotation.w);
  if(q.lengthSq()<.9||q.lengthSq()>1.1)return;
  q.normalize();const p=new T.Vector3(position.x,position.y,position.z),time=this.now();
  const previous=this.candidate;
  if(!previous||time-previous.last>500||p.distanceTo(previous.p)/unit>.025||q.angleTo(previous.q)>.08||Math.abs(unit/previous.unit-1)>.06){
   this.candidate={p,q,unit,start:time,last:time,count:1};this.announce('aligning');return;
  }
  previous.p.lerp(p,.25);previous.q.slerp(q,.25);previous.unit+=(unit-previous.unit)*.25;previous.last=time;previous.count++;
  if(previous.count<10||time-previous.start<600)return;
  this.root.position.copy(previous.p);this.root.quaternion.copy(previous.q);this.root.scale.setScalar(previous.unit);
  this.locked=true;this.root.visible=true;this.candidate=null;this.announce('locked');
 }
 imageLost(detail){if(!this.disposed&&!this.locked&&detail?.name===this.target.name){this.candidate=null;this.announce('scanning');}}
 rescan(){if(this.disposed)return;this.locked=false;this.candidate=null;this.root.visible=false;this.announce(this.normal?'scanning':'recovering');}
 dispose(){this.disposed=true;this.root.visible=false;this.candidate=null;this.locked=false;}
}

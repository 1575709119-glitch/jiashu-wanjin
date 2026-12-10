import * as T from './vendor/three.module.min.js';
export class MarkerTracking{
 constructor(video,onState,onError){this.video=video;this.onState=onState;this.onError=onError;this.raw=new T.Group();this.raw.visible=false;this.root=new T.Group();this.camera=new T.Camera();this.root.visible=false;this.disposed=false;this.seen=false;this.ready=false;}
 async init(){let importTimer;const {ArToolkitContext,ArMarkerControls}=await Promise.race([import('./vendor/marker-ar/ar-threex.js'),new Promise((_,reject)=>{importTimer=setTimeout(()=>reject(Error('图卡识别组件加载超时')),15000);})]).finally(()=>clearTimeout(importTimer));if(this.disposed)return;
  this.sourceWidth=this.video.videoWidth||640;this.sourceHeight=this.video.videoHeight||480;const dimensions=trackingDimensions(this.sourceWidth,this.sourceHeight);this.raw.visible=false;this.root.visible=false;this.seen=false;this.context=new ArToolkitContext({cameraParametersUrl:'assets/ar/camera_para.dat',detectionMode:'mono',patternRatio:.65,maxDetectionRate:24,canvasWidth:dimensions.width,canvasHeight:dimensions.height});
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('图卡识别准备超时')),15000);this.context.init(()=>{clearTimeout(timer);if(this.disposed){this.context.dispose();resolve();return;}this.context.arController.orientation='landscape';this.camera.projectionMatrix.copy(this.context.getProjectionMatrix());this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();this.controls=new ArMarkerControls(this.context,this.raw,{type:'pattern',patternUrl:'assets/ar/patt.jiashu',size:160,changeMatrixMode:'modelViewMatrix',smooth:false});this.ready=true;resolve();});});
 }
 update(){if(this.disposed||!this.ready||!this.context?.arController||this.video.readyState<2)return;if(this.video.videoWidth&&this.video.videoHeight&&(this.video.videoWidth!==this.sourceWidth||this.video.videoHeight!==this.sourceHeight)){this.ready=false;this.root.visible=false;this.context.dispose();this.context=null;this.init().catch(e=>this.onError?.(e));return;}this.context.update(this.video);const visible=this.raw.visible;
  if(visible){const metres=this.raw.position.clone().multiplyScalar(.001);if(!this.root.visible){this.root.position.copy(metres);this.root.quaternion.copy(this.raw.quaternion);}else{this.root.position.lerp(metres,.45);this.root.quaternion.slerp(this.raw.quaternion,.45);}this.root.visible=true;}
  else this.root.visible=false;
  if(visible!==this.seen){this.seen=visible;this.onState?.(visible);}
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.root.visible=false;try{this.context?.dispose();}catch{}this.controls=null;}
}
export function trackingDimensions(width,height){const longest=Math.max(width,height,1),scale=640/longest;return {width:Math.max(2,Math.round(width*scale)),height:Math.max(2,Math.round(height*scale))};}



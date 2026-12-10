import * as T from './vendor/three.module.min.js';
// Absolute-scale SLAM supplies the ground plane y=0 and the moving camera pose.
// A visitor selects the stool's ground position once; there is no image target.
export class FloorPlacement{
 constructor({root,onState=()=>{},onTrackingLost=()=>{}}){this.root=root;this.onState=onState;this.onTrackingLost=onTrackingLost;this.normal=false;this.locked=false;this.disposed=false;this.state='scanning';root.visible=false;}
 announce(state){if(this.state!==state){this.state=state;this.onState(state);}}
 tracking(status,reason){if(this.disposed)return;const normal=status==='NORMAL';if(!normal&&this.normal)this.onTrackingLost();this.normal=normal;if(!normal&&reason==='INITIALIZING')this.locked=false;this.root.visible=normal&&this.locked;this.announce(normal?(this.locked?'locked':'scanning'):'recovering');}
 point(camera,x,y){if(!this.normal||this.disposed||this.locked)return null;camera.updateMatrixWorld();const origin=camera.getWorldPosition(new T.Vector3());if(origin.y<.1)return null;const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x,y),camera);const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());if(!point||!Number.isFinite(point.lengthSq()))return null;const distance=origin.distanceTo(point);return distance>=.3&&distance<=5?point:null;}
 place(camera,x,y){const point=this.point(camera,x,y);if(!point)return false;const eye=camera.getWorldPosition(new T.Vector3());this.root.position.copy(point);this.root.rotation.set(0,Math.atan2(eye.x-point.x,eye.z-point.z),0);this.root.scale.setScalar(1);this.locked=true;this.root.visible=true;this.announce('locked');return true;}
 rescan(){if(this.disposed)return;this.locked=false;this.root.visible=false;this.announce(this.normal?'scanning':'recovering');}
 dispose(){this.disposed=true;this.locked=false;this.root.visible=false;}
}

import {createSoftwareRenderer} from './software-renderer.js';
export function createCPUPreview(host){
 const renderer=createSoftwareRenderer(host);let callback=null,frame=null,last=-Infinity;
 function loop(now){if(!callback)return;if(now-last>=150){last=now;callback(now);}frame=requestAnimationFrame(loop);}
 return {...renderer,isCPUPreview:true,xr:{enabled:false},setPixelRatio(){},setClearColor(){},setAnimationLoop(fn){if(frame!==null)cancelAnimationFrame(frame);callback=fn;if(fn)frame=requestAnimationFrame(loop);},dispose(){callback=null;if(frame!==null)cancelAnimationFrame(frame);host.replaceChildren();}};
}

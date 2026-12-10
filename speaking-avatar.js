import * as THREE from './vendor/three.module.min.js';
// 照片驱动的半身浮雕：只将近景影像投射到示意深度，不推断隐藏面貌。
export async function createSpeakingAvatar(){
 const texture=await new THREE.TextureLoader().loadAsync('assets/theatre/yan-denim-texture.png');texture.colorSpace=THREE.SRGBColorSpace;
 const geometry=new THREE.PlaneGeometry(.94,1.41,40,60),positions=geometry.attributes.position,uv=geometry.attributes.uv;
 const morph=new Float32Array(positions.count*3);
 for(let i=0;i<positions.count;i++){const u=uv.getX(i),t=1-uv.getY(i),x=(u-.49)/.34,y=(t-.34)/.35;
  let z=.035+.15*Math.max(0,1-x*x-y*y);z+=.075*Math.exp(-((u-.49)**2/.007+(t-.415)**2/.006));if(t>.66)z=.035+.045*Math.max(0,1-((u-.5)/.58)**2);
  positions.setZ(i,z);
  // 下唇及下颌的小幅形变仅用于表达说话节奏，并非音素级口型。
  const influence=Math.exp(-((u-.49)**2/.015+(t-.535)**2/.0018));morph[i*3+1]=-.026*influence;morph[i*3+2]=-.014*influence;
 }
 geometry.computeVertexNormals();geometry.morphAttributes.position=[new THREE.Float32BufferAttribute(morph,3)];geometry.morphTargetsRelative=true;
 const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.4,side:THREE.DoubleSide,depthWrite:true});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Yan_Jie_Photo_Relief';mesh.position.y=.83;mesh.updateMorphTargets();mesh.morphTargetDictionary={speech:0};
 const group=new THREE.Group();group.name='Yan_Jie_Denim_Speaking_Portrait';group.userData={representation:'photo-driven-relief',voice:'original interview excerpts',mouth:'audio-envelope-driven, not phoneme aligned',source:'user-supplied denim-jacket video reference'};group.add(mesh);
 const mouthGeometry=new THREE.SphereGeometry(1,20,12),mouth=new THREE.Mesh(mouthGeometry,new THREE.MeshBasicMaterial({color:'#713e3a',transparent:true,opacity:.35}));mouth.scale.set(.065,.003,.002);mouth.position.set(-.009,.823,.19);mouth.visible=false;group.add(mouth);
 let level=0;
 return {group,mesh,setSpeech(value){level+=(value-level)*.28;mesh.morphTargetInfluences[0]=level;mouth.visible=level>.13;mouth.scale.y=.003+level*.012;},async exportGLB(){const {GLTFExporter}=await import('./vendor/GLTFExporter.js');const clone=group.clone(true);clone.position.set(0,0,0);clone.rotation.set(0,0,0);clone.traverse(o=>{if(o.morphTargetInfluences)o.morphTargetInfluences[0]=0;});const clip=new THREE.AnimationClip('Speech_Demo',1.2,[new THREE.NumberKeyframeTrack(mesh.name+'.morphTargetInfluences[speech]',[0,.15,.3,.45,.6,.8,1,1.2],[0,.7,.15,.8,.2,.65,.1,0])]);return new GLTFExporter().parseAsync(clone,{binary:true,animations:[clip],onlyVisible:true});}};
}

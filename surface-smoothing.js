// Smooth shared-position shading while retaining topology, UVs and facial morphs.
export function smoothCharacterSurfaces(scene){scene.traverse(mesh=>{
 if(!mesh.isMesh||!mesh.geometry?.attributes.position)return;
 const g=mesh.geometry,p=g.attributes.position;if(p.count<2000)return;
 g.computeVertexNormals();const groups=new Map();
 for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*100000)).join(',');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);}
 for(const attr of [g.attributes.normal,...(g.morphAttributes.normal||[])]){if(!attr)continue;for(const ids of groups.values()){if(ids.length<2)continue;let x=0,y=0,z=0;for(const i of ids){x+=attr.getX(i);y+=attr.getY(i);z+=attr.getZ(i);}const d=attr===g.attributes.normal?Math.hypot(x,y,z)||1:ids.length;for(const i of ids)attr.setXYZ(i,x/d,y/d,z/d);}attr.needsUpdate=true;}
 for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){m.flatShading=false;m.roughness=Math.max(m.roughness||0,.85);m.needsUpdate=true;}
});return scene;}

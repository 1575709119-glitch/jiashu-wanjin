/* Local planar-cover recognition. JSFeat is MIT licensed; see vendor/jsfeat-LICENSE.txt. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./vendor/jsfeat-min.js'));
  else root.ExhibitVision = factory(root.jsfeat);
})(typeof self !== 'undefined' ? self : globalThis, function (j) {
  'use strict';
  const circle = [15,15,15,15,14,14,14,13,13,12,11,10,9,8,6,3];
  let pool = [];
  function angle(image, x, y) {
    const src=image.data,w=image.cols,center=y*w+x;let mx=0,my=0;
    for(let u=-15;u<=15;u++)mx+=u*src[center+u];
    for(let v=1;v<=15;v++) {let sum=0;for(let u=-circle[v];u<=circle[v];u++) {
      const a=src[center+u+v*w],b=src[center+u-v*w];sum+=a-b;mx+=u*(a+b);
    }my+=v*sum;}
    return Math.atan2(my,mx);
  }
  function extract(gray,width,height,region=null,maxPoints=800) {
    if(width<40||height<40||gray.length!==width*height)return {points:[],words:new Int32Array(0),width,height};
    const image=new j.matrix_t(width,height,j.U8_t|j.C1_t);image.data.set(gray);
    j.imgproc.gaussian_blur(image,image,5,0);
    const capacity=Math.ceil(width*height/2)+1;
    while(pool.length<capacity)pool.push(new j.keypoint_t());
    j.yape06.laplacian_threshold=18;j.yape06.min_eigen_value_threshold=12;
    const n=j.yape06.detect(image,pool,18);
    let selected=pool.slice(0,n).filter(p=>!region||(p.x>region[0]*width&&p.y>region[1]*height&&p.x<(region[0]+region[2])*width&&p.y<(region[1]+region[3])*height));
    selected.sort((a,b)=>b.score-a.score);selected=selected.slice(0,maxPoints);
    if(!selected.length)return {points:[],words:new Int32Array(0),width,height};
    for(const p of selected)p.angle=angle(image,p.x,p.y);
    const descriptor=new j.matrix_t(32,selected.length,j.U8_t|j.C1_t);
    j.orb.describe(image,selected,selected.length,descriptor);
    return {points:selected.map(p=>({x:p.x,y:p.y})),words:new Int32Array(descriptor.buffer.i32.slice(0,selected.length*8)),width,height};
  }
  function resize(gray,w,h,nw,nh) {
    const src=new j.matrix_t(w,h,j.U8_t|j.C1_t),dst=new j.matrix_t(nw,nh,j.U8_t|j.C1_t);
    src.data.set(gray);j.imgproc.resample(src,dst,nw,nh);return dst.data.slice(0,nw*nh);
  }
  function train(id,gray,w,h) {
    const points=[],words=[],region=[.15,.09,.70,.76];
    for(const scale of [1,.8,.64]) {
      const nw=Math.round(w*scale),nh=Math.round(h*scale);
      const f=extract(scale===1?gray:resize(gray,w,h,nw,nh),nw,nh,region,550);
      for(const p of f.points)points.push({x:p.x/scale,y:p.y/scale});
      words.push(...f.words);
    }
    return {id,width:w,height:h,region,points,words};
  }
  function pop(n){n-=(n>>>1)&0x55555555;n=(n&0x33333333)+((n>>>2)&0x33333333);return (((n+(n>>>4))&0x0f0f0f0f)*0x01010101)>>>24;}
  function correspondences(frame,target) {
    const unique=new Map(),a=frame.words,b=target.words;
    for(let q=0;q<frame.points.length;q++) {
      let best=257,second=257,idx=-1;
      for(let t=0;t<target.points.length;t++) {let d=0;
        for(let k=0;k<8;k++)d+=pop(a[q*8+k]^b[t*8+k]);
        if(d<best){second=best;best=d;idx=t;}else if(d<second)second=d;
      }
      if(best>56||best>=second*.78)continue;
      const p=target.points[idx],key=`${Math.round(p.x/5)}:${Math.round(p.y/5)}`;
      if(!unique.has(key)||unique.get(key).distance>best)unique.set(key,{from:p,to:frame.points[q],distance:best});
    }
    return [...unique.values()];
  }
  function project(h,x,y){const z=h[6]*x+h[7]*y+h[8];return {x:(h[0]*x+h[1]*y+h[2])/z,y:(h[3]*x+h[4]*y+h[5])/z};}
  function verify(matches,target,w,h) {
    if(matches.length<12)return null;
    const from=matches.map(m=>({...m.from})),to=matches.map(m=>({...m.to}));
    const H=new j.matrix_t(3,3,j.F32_t|j.C1_t),mask=new j.matrix_t(matches.length,1,j.U8_t|j.C1_t),kernel=new j.motion_model.homography2d();
    const ok=j.motion_estimator.ransac(new j.ransac_params_t(4,3,.5,.995),kernel,from,to,matches.length,H,mask,1000);
    if(!ok)return null;
    const inliers=matches.filter((_,i)=>mask.data[i]);
    if(inliers.length<12||inliers.length/matches.length<.42)return null;
    const xs=inliers.map(m=>m.from.x),ys=inliers.map(m=>m.from.y);
    const coverage=(Math.max(...xs)-Math.min(...xs))*(Math.max(...ys)-Math.min(...ys))/(target.width*target.height);
    if(coverage<.035)return null;
    kernel.run(inliers.map(m=>({...m.from})),inliers.map(m=>({...m.to})),H,inliers.length);
    const [rx,ry,rw,rh]=target.region;
    const corners=[[rx,ry],[rx+rw,ry],[rx+rw,ry+rh],[rx,ry+rh]].map(([x,y])=>project(H.data,x*target.width,y*target.height));
    if(corners.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<-.25*w||p.x>1.25*w||p.y<-.25*h||p.y>1.25*h))return null;
    const cross=corners.map((a,i)=>{const b=corners[(i+1)%4],c=corners[(i+2)%4];return (b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);});
    if(cross.some(c=>c<=0))return null;
    const area=Math.abs(corners.reduce((sum,a,i)=>{const b=corners[(i+1)%4];return sum+a.x*b.y-a.y*b.x;},0))/2;
    if(area<w*h*.025||area>w*h*1.1)return null;
    return {id:target.id,inliers:inliers.length,matches:matches.length,coverage,corners};
  }
  function recognize(gray,w,h,targets) {
    const frame=extract(gray,w,h);
    if(frame.points.length<12)return {id:null,reason:'few-features'};
    const ranked=targets.map(t=>verify(correspondences(frame,t),t,w,h)).filter(Boolean).sort((a,b)=>b.inliers-a.inliers);
    if(!ranked.length)return {id:null,reason:'no-match'};
    const rival=ranked.find(r=>r.id!==ranked[0].id);
    if(rival&&rival.inliers>=ranked[0].inliers*.7)return {id:null,reason:'ambiguous'};
    return ranked[0];
  }
  return {extract,train,recognize,resize};
});

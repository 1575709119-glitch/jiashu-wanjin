(function(root){
 function decode(buffer){
  const v=new DataView(buffer);if(v.byteLength<12||v.getUint32(0,true)!==0x3252574a)throw Error('识别资料格式不正确');
  const len=v.getUint32(4,true),size=v.getUint32(8,true),start=12+Math.ceil(len/4)*4;
  if(start+size!==buffer.byteLength)throw Error('识别资料下载不完整');
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,12,len)));if(meta.version!==2||!Array.isArray(meta.targets)||!meta.targets.length||meta.targets.length>100)throw Error('识别资料版本不匹配');
  return meta.targets.map(t=>{const n=t.count,at=start+t.offset;if(!Number.isInteger(n)||n<1||n>5000||at<start||at+n*40>buffer.byteLength||at%4)throw Error('识别资料结构不正确');const xy=new Float32Array(buffer,at,n*2),points=Array.from({length:n},(_,i)=>({x:xy[i*2],y:xy[i*2+1]})),words=new Int32Array(buffer,at+n*8,n*8);return {...t,points,words};});
 }
 root.ExhibitTargetData={decode};if(typeof module==='object'&&module.exports)module.exports={decode};
})(typeof self!=='undefined'?self:globalThis);

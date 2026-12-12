const fail=()=>{document.getElementById('status').textContent='人物组件未加载，请检查网络后重试。';document.getElementById('retry-model').hidden=false;document.getElementById('retry-model').onclick=()=>location.reload();};
async function start(){
 if(typeof DecompressionStream==='function')try{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);let bytes;
 try{const r=await fetch("viewer-df00748af407.js.gz",{cache:'force-cache',signal:controller.signal});if(!r.ok)throw Error('component download');bytes=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}finally{clearTimeout(timer);}
 if(crypto.subtle){const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');if(hash!=="df00748af407f6f6d9dc3aa80f9a164e6e1fa1f5c5e4da2a24625bf8352c43c8")throw Error('component checksum');}
 const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));try{await import(url);}finally{URL.revokeObjectURL(url);}return;
 }catch(e){console.warn('Compressed viewer unavailable; retrying ordinary component',e);}
 await import('./viewer-bundle.js?v=motion18');
}
start().catch(fail);

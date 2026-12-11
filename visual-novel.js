(function(){
 const pictures=new Map();
 function picture(url,retry=false){if(retry)pictures.delete(url);if(!pictures.has(url))pictures.set(url,new Promise((resolve,reject)=>{const img=new Image(),timer=setTimeout(()=>{pictures.delete(url);reject(Error('timeout'));},15000);img.onload=()=>{clearTimeout(timer);resolve(url);};img.onerror=()=>{clearTimeout(timer);pictures.delete(url);reject(Error('image'));};img.src=url;}));return pictures.get(url);}
 const backgrounds={yan:[0,0,1,1,1,1,6,4],wei:[2,2,3,7,2,5,5,0]};
 const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function stage({person,index,title,age,text,choices,feedback=false,selection='',controls=''}){
  const cell=backgrounds[person][index]??0,name=person==='yan'?'闫积娥':'魏志勇',relation=person==='yan'?'乔文浩的姥姥':'魏思晗的姥爷';
  return `<section class="vn-stage ${feedback?'vn-reflection':'vn-choice'}" data-vn-cell="${cell}" data-vn-person="${person}" aria-label="${escape(title)}互动场景"><div class="vn-backdrop" aria-hidden="true"></div><div class="vn-shade" aria-hidden="true"></div><div class="vn-image-state" role="status">正在加载场景…</div><div class="vn-scene-heading"><span>${escape(age)}</span><h2>${escape(title)}</h2><small>手绘回忆 · 场景示意</small></div><i class="vn-leaf vn-leaf-one" aria-hidden="true">🍂</i><i class="vn-leaf vn-leaf-two" aria-hidden="true">🍂</i><div class="vn-cast" aria-hidden="true"><div class="vn-sprite"></div></div><div class="vn-dialogue"><p class="vn-speaker">${name}<span>${relation} · 回忆讲述者</span></p><p class="vn-kind">${feedback?'真实经历':'情境体验'}</p>${selection?`<p class="vn-selected">你的选择：${escape(selection)}</p>`:''}<p class="vn-line">${escape(text)}</p>${choices?`<div class="vn-options">${choices}</div>`:''}${controls?`<div class="life-actions vn-next">${controls}</div>`:''}</div></section>`;
 }
 function layout(){
  document.querySelectorAll?.('.vn-stage').forEach(node=>{
   const bg=node.querySelector('.vn-backdrop');if(!bg)return;const character=node.querySelector('.vn-cast'),dialogue=node.querySelector('.vn-dialogue');if(character&&dialogue)character.style.bottom=Math.max(0,dialogue.offsetHeight-20)+'px';const w=node.clientWidth,h=330,scale=Math.max(w/768,h/512),pw=768*scale,ph=512*scale,raw=Number(node.dataset.vnCell)||0,cell=raw%4;bg.style.backgroundImage=raw>=4?"url('assets/visual-novel/more-scenes-atlas.webp')":"url('assets/visual-novel/memory-scenes-atlas.webp')";
   const state=node.querySelector('.vn-image-state'),url=raw>=4?'assets/visual-novel/more-scenes-atlas.webp':'assets/visual-novel/memory-scenes-atlas.webp';if(state&&typeof Image!=='undefined'&&!state.dataset?.started){state.dataset.started='true';const load=retry=>{state.textContent='正在加载场景…';Promise.all([picture(url,retry),picture('assets/visual-novel/narrators-atlas.webp',retry)]).then(()=>{if(node.isConnected!==false)state.textContent='';}).catch(()=>{state.textContent='场景未加载 ';const b=document.createElement('button');b.type='button';b.textContent='重试';b.onclick=()=>load(true);state.append(b);});};load(false);}
   bg.style.backgroundSize=(pw*2)+'px '+(ph*2)+'px';bg.style.backgroundPosition=(-(cell%2)*pw-(pw-w)/2)+'px '+(-Math.floor(cell/2)*ph-(ph-h)/2)+'px';
  });
 }
 window.MemoryNovel={stage,layout};window.addEventListener('resize',layout);
})();

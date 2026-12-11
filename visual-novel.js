(function(){
 const backgrounds={yan:[0,0,1,1,1,1,6,4],wei:[2,2,3,7,2,5,5,0]};
 const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function stage({person,index,title,age,text,choices,feedback=false,selection='',controls=''}){
  const cell=backgrounds[person][index]??0,name=person==='yan'?'闫积娥':'魏志勇',relation=person==='yan'?'乔文浩的姥姥':'魏思晗的姥爷';
  return `<section class="vn-stage ${feedback?'vn-reflection':'vn-choice'}" data-vn-cell="${cell}" data-vn-person="${person}" aria-label="${escape(title)}互动场景"><div class="vn-backdrop" aria-hidden="true"></div><div class="vn-shade" aria-hidden="true"></div><div class="vn-scene-heading"><span>${escape(age)}</span><h2>${escape(title)}</h2><small>手绘回忆 · 场景示意</small></div><i class="vn-leaf vn-leaf-one" aria-hidden="true">🍂</i><i class="vn-leaf vn-leaf-two" aria-hidden="true">🍂</i><div class="vn-cast" aria-hidden="true"><div class="vn-sprite"></div></div><div class="vn-dialogue"><p class="vn-speaker">${name}<span>${relation} · 回忆讲述者</span></p><p class="vn-kind">${feedback?'依据访谈整理的真实经历':'情境旁白 · 选项为补写'}</p>${selection?`<p class="vn-selected">你的选择：${escape(selection)}</p>`:''}<p class="vn-line">${feedback?'<strong>真实经历：</strong>':''}${escape(text)}</p>${choices?`<div class="vn-options">${choices}</div>`:''}${controls?`<div class="life-actions vn-next">${controls}</div>`:''}</div></section>`;
 }
 function layout(){
  document.querySelectorAll?.('.vn-stage').forEach(node=>{
   const bg=node.querySelector('.vn-backdrop');if(!bg)return;const character=node.querySelector('.vn-cast'),dialogue=node.querySelector('.vn-dialogue');if(character&&dialogue)character.style.bottom=Math.max(0,dialogue.offsetHeight-20)+'px';const w=node.clientWidth,h=node.clientHeight,scale=Math.max(w/768,h/512),pw=768*scale,ph=512*scale,raw=Number(node.dataset.vnCell)||0,cell=raw%4;bg.style.backgroundImage=raw>=4?"url('assets/visual-novel/more-scenes-atlas.png')":"url('assets/visual-novel/memory-scenes-atlas.png')";
   bg.style.backgroundSize=(pw*2)+'px '+(ph*2)+'px';bg.style.backgroundPosition=(-(cell%2)*pw-(pw-w)/2)+'px '+(-Math.floor(cell/2)*ph-(ph-h)/2)+'px';
  });
 }
 window.MemoryNovel={stage,layout};window.addEventListener('resize',layout);
})();

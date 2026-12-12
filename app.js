"use strict";
// 编号与照片来自本次56件实物归档；原始文件独立保存。
const items=window.exhibitCollection;
const sources=[
{title:"北京市政府转载《北京日报》：简体字在北京是如何推行的",url:"https://www.beijing.gov.cn/renwen/sy/whkb/201901/t20190103_1865054.html"},
{title:"上海市教委：关于汉语拼音方案的决议（1958年2月11日）",url:"https://edu.sh.gov.cn/yywz_zcfg_flfg/19580210/0015-yywz_1611.html"},
{title:"共产党员网：中华人民共和国宪法（1954年）",url:"https://news.12371.cn/2015/03/18/ARTI1426665514681575.shtml"},
{title:"上海市宝山区政府：研制专家工作组解答《通用规范汉字表》有关问题",url:"https://xxgk.shbsq.gov.cn/article.html?infoid=409663c3-7418-4538-82c5-51f0994df74f"}
];
const timeline=[
["1954","第一部宪法通过","9月20日，第一届全国人大第一次会议通过《中华人民共和国宪法》。",2],
["1956","《汉字简化方案》公布","方案中的简化字分批推行，为阅读这一时期的出版物提供了文字背景。",0],
["1958","《汉语拼音方案》获批准","2月11日，第一届全国人大第五次会议批准方案，作为帮助学习汉字、推广普通话的工具。",1],
["1964","简化字的整理","1964年5月，中国文字改革委员会编印出版《简化字总表》。",3]
];
const $=selector=>document.querySelector(selector);
$("#timeline").innerHTML=timeline.map(([year,title,text,index])=>`<article class="time-item"><h3><span>${year}</span>${title}</h3><p>${text}</p><a href="sources.html#source-${index}">查看来源说明 →</a></article>`).join("");
$("#sources").innerHTML=sources.map((s,index)=>`<li>${s.title}<br><a href="sources.html#source-${index}">站内来源说明</a> · <a href="${s.url}" target="_blank" rel="noopener noreferrer">外部原文 ↗</a></li>`).join("");
const dialog=$("#item-dialog"),video=$("#camera"),canvas=$("#scan-canvas");
const photoInput=$("#photo-input");
let activePage="home",stream=null,scanTimer=null,scanGeneration=0,returnFocus=null;
let consecutiveId=null,consecutiveCount=0,scanStartedAt=0,scanFrames=0;
function scanProgress(count,label,total=3){const p=$("#scan-progress");if(p){p.max=total||1;if(total)p.value=count;else p.removeAttribute?.("value");}const t=$("#scan-progress-label");if(t)t.textContent=label;}
function scanNotice(message){window.showVisitorNotice?.('暂未识别到展品',message);}
function deadline(promise,ms,message){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>{const e=Error(message);e.name='TimeoutError';reject(e);},ms);})]).finally(()=>clearTimeout(timer));}
function setStatus(text){$("#scan-status").textContent=text;}
function stopCamera(){
 $("#video-wrap").dataset.scanning="false";scanProgress(0,"寻找展品");scanGeneration++;clearTimeout(scanTimer);scanTimer=null;consecutiveId=null;consecutiveCount=0;
 if(stream){stream.getTracks().forEach(track=>track.stop());stream=null;}
 video.pause();video.srcObject=null;$("#video-wrap").hidden=true;
 $("#start-scan").disabled=false;$("#start-scan").textContent="开始识别";$("#start-scan").hidden=false;
 $("#stop-scan").hidden=true;photoInput.disabled=false;
}
function openItem(item){
 stopCamera();returnFocus=document.activeElement;
 $("#item-title").textContent=item.title;$("#item-number").textContent=`展品编号：${item.code}`;const info=$("#item-description");info.replaceChildren();
 const heading=document.createElement("h3");heading.textContent="物品信息";
 const lines=document.createElement("ol");lines.className="item-info-lines";
 for(const text of item.description.split(/(?<=[。！？])\s*/).filter(Boolean)){
  const line=document.createElement("li");line.textContent=text;lines.append(line);
 }
 info.append(heading,lines);
 const backgroundHeading=document.createElement('h3');backgroundHeading.textContent='时代与生活';
 const background=document.createElement('p');background.textContent=item.background;info.append(backgroundHeading,background);
 const scope=document.createElement('p');scope.className='note';scope.textContent='根据实物题名、画面及参考资料整理。相关历史背景不作为本件年代的认定依据。';info.append(scope);
 if(item.researchSources?.length){
  const references=document.createElement('details');references.className='item-references';
  const summary=document.createElement('summary');summary.textContent='查看参考资料';references.append(summary);
  const list=document.createElement('ul');
  for(const source of item.researchSources){
   const li=document.createElement('li'),link=document.createElement('a'),note=document.createElement('p');
   link.textContent=source.title;link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';
   note.textContent=source.note;li.append(link,note);list.append(li);
  }
  references.append(list);info.append(references);
 }
 const researchLink=document.createElement('a');researchLink.className='note';researchLink.textContent='查看本件资料核对说明 →';researchLink.href='item-sources.html#item-'+item.code;info.append(researchLink);
 const figure=$("#item-photo");figure.replaceChildren();
 if(item.photo){for(const photo of item.photos){
 const img=document.createElement("img");img.src=photo.src;img.alt=item.title+'：'+photo.label;img.loading="lazy";
 const caption=document.createElement("figcaption");caption.textContent=photo.label+' · '+item.photoCredit;figure.append(img,caption);
 }}
 else{const pending=document.createElement("div");pending.className="photo-pending";pending.textContent="实物照片待补充";figure.append(pending);}
 if(!dialog.open)dialog.showModal();setStatus("已打开物品档案，摄像头已关闭。关闭档案后可继续识别。");
}
function route(){
 stopCamera();if(dialog.open)dialog.close();
 const hash=location.hash.slice(1)||"home";
 const itemId=hash.startsWith("item-")?hash.slice(5):hash.startsWith("exhibit-")?hash.slice(8):null;
 const item=itemId?items.find(i=>i.id===itemId):null;
 const known=["home","about","era","game","scan","credits"];
 activePage=item?"scan":known.includes(hash)?hash:"missing";
 document.querySelectorAll("[data-page]").forEach(page=>page.hidden=page.dataset.page!==activePage);
 document.body.dataset.activePage=activePage;
 $(".home-link").hidden=activePage==="home";
 document.title=`${({home:"家书万金",about:"什么是家书万金",era:"1950—1965年代介绍",game:"走进他们的人生",scan:"扫描识物",credits:"制作人员",missing:"页面未收录"})[activePage]}${activePage==="home"?"":"｜家书万金"}`;
 window.scrollTo(0,0);$("#content").focus({preventScroll:true});
 if(item)openItem(item);
 if(activePage==="scan"&&!item){const warmGeneration=scanGeneration;setStatus("正在准备识别资料…");window.ExhibitRecognizer?.ready(({received,total})=>{if(activePage==='scan'&&!stream&&scanGeneration===warmGeneration)setStatus(total?'正在下载识别资料 '+Math.round(received/total*100)+'%':'已下载 '+Math.round(received/1024)+' KB');}).then(()=>{if(activePage==='scan'&&!stream&&scanGeneration===warmGeneration)setStatus('已就绪，点击开始识别。');}).catch(()=>{if(activePage==='scan'&&!stream&&scanGeneration===warmGeneration)setStatus('资料未加载，点击开始识别重试。');});}
}
function frameFrom(source,width,height){
 const scale=Math.min(1,640/Math.max(width,height));
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
 const context=canvas.getContext("2d",{willReadFrequently:true});
 context.drawImage(source,0,0,canvas.width,canvas.height);
 return context.getImageData(0,0,canvas.width,canvas.height);
}
function cameraError(error){
 const messages={TimeoutError:error.message,NotAllowedError:"摄像头未获许可。请在浏览器中允许访问后重试，或选择照片识别。",NotFoundError:"未找到可用摄像头。可改用照片识别，或按实物照片查找。",NotReadableError:"摄像头可能正被其他应用使用，请关闭占用后重试。",OverconstrainedError:"摄像头不支持当前设置，请使用照片识别。"};
 return messages[error.name]||"识别未能启动，请重试或选择照片识别。";
}
async function startCamera(){
 stopCamera();if(activePage!=="scan")return;
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){const message='当前环境不能开启摄像头，请使用 HTTPS 地址；也可以拍照识别。';setStatus(message);window.showVisitorNotice?.('摄像头无法开启',message);return;}
 const token=scanGeneration;let abandoned=false;
 $("#start-scan").disabled=true;$("#start-scan").textContent="正在打开镜头…";$("#stop-scan").hidden=false;
 setStatus("请允许使用摄像头。");
 try{
  // Ask the browser immediately, before downloading recognition data.
  const permission=navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:960}}}).then(next=>{if(abandoned||token!==scanGeneration||activePage!=="scan"||document.hidden){next.getTracks().forEach(t=>t.stop());return null;}return next;});
  const nextStream=await deadline(permission,25000,'未收到摄像头授权。请检查浏览器的网站权限，微信内无法弹出授权时可用系统浏览器打开，或选择照片识别。');
  if(!nextStream||token!==scanGeneration)return;
  stream=nextStream;video.srcObject=stream;$("#video-wrap").hidden=false;
  await deadline(video.play(),10000,'摄像头画面未能启动，请关闭其他占用镜头的应用后重试。');
  if(token!==scanGeneration)return;
  $("#start-scan").textContent='准备识别…';scanProgress(0,'正在加载识别资料',0);setStatus('正在加载识别资料…');
  if(!window.ExhibitRecognizer)throw Error('识别组件未载入');
  await window.ExhibitRecognizer.ready(({received,total})=>{if(token!==scanGeneration)return;const label=total?'正在下载识别资料 '+Math.min(100,Math.round(received/total*100))+'%':'已下载 '+Math.round(received/1024)+' KB';scanProgress(received,label,total);setStatus(label);});
  if(token!==scanGeneration||activePage!=="scan"||document.hidden)return;
  $("#start-scan").hidden=true;$("#video-wrap").dataset.scanning="true";scanStartedAt=Date.now();scanFrames=0;
  scanProgress(0,'寻找展品');setStatus('对准完整封面，保持稳定。');scanFrame(token);
 }catch(error){if(token!==scanGeneration)return;abandoned=true;stopCamera();if(error.name==='TimeoutError'&&/识别/.test(error.message))window.ExhibitRecognizer?.destroy();const message=/识别/.test(error.message||'')?error.message:cameraError(error);setStatus(message);window.showVisitorNotice?.(/识别/.test(message)?'识别暂未就绪':'镜头未能启动',message);}
}
async function scanFrame(token){
 if(token!==scanGeneration||!stream||activePage!=="scan")return;
 try{
  if(Date.now()-scanStartedAt>14000){stopCamera();setStatus('暂未识别，请重新扫描或选择照片。');scanNotice('请对准一本已收录的纸质展品，避开反光和遮挡。也可以选择照片或浏览下方目录。');return;}
  if(video.readyState>=2&&video.videoWidth){
   const result=await window.ExhibitRecognizer.analyze(frameFrom(video,video.videoWidth,video.videoHeight));
   if(token!==scanGeneration||!stream||activePage!=="scan")return;
   scanFrames++;const item=items.find(i=>i.id===result.id);
   if(item){
    if(consecutiveId===item.id)consecutiveCount++;else{consecutiveId=item.id;consecutiveCount=1;}
    scanProgress(consecutiveCount,`正在确认 ${consecutiveCount} / 3`);if(consecutiveCount>=3){openItem(item);return;}
    setStatus("正在确认物品，请再保持片刻。");
   }else{
    consecutiveId=null;consecutiveCount=0;scanProgress(0,"寻找展品");
    setStatus(result.reason==="ambiguous"?"画面中可能有多件物品，请一次只对准一本封面。":Date.now()-scanStartedAt>7000?"暂未认出。请靠近封面、避开反光和遮挡；也可选择照片识别。":"寻找已收录的封面，请保持清晰并稍作停留。");
   }
  }
  scanTimer=setTimeout(()=>scanFrame(token),260);
 }catch(error){if(token!==scanGeneration)return;stopCamera();setStatus("识别中断，请重试。");scanNotice("识别中断，请重新扫描或选择照片。");}
}
async function recognizePhoto(file){
 stopCamera();if(!file||activePage!=="scan")return;
 if(!file.type.startsWith("image/")){setStatus("请选择可读取的图片文件。");return;}
 if(file.size>25*1024*1024){setStatus("图片过大，请选择小于25MB的封面照片。");return;}
 const token=scanGeneration;photoInput.disabled=true;setStatus("正在本机识别这张照片，请稍候。");
 let url;
 try{
  if(!window.ExhibitRecognizer)throw Error('组件未载入');
  await window.ExhibitRecognizer.ready(({received,total})=>{if(token===scanGeneration)setStatus(total?'正在下载识别资料 '+Math.round(received/total*100)+'%':'已下载 '+Math.round(received/1024)+' KB');});if(token!==scanGeneration)return;
  const image=new Image();url=URL.createObjectURL(file);
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('图片无法读取'));image.src=url;});
  if(token!==scanGeneration||activePage!=="scan"||document.hidden)return;
  const result=await window.ExhibitRecognizer.analyze(frameFrom(image,image.naturalWidth,image.naturalHeight));
  if(token!==scanGeneration||activePage!=="scan"||document.hidden)return;
  const item=items.find(i=>i.id===result.id);
  if(item)openItem(item);else {scanNotice("这张照片未匹配到展品，请拍摄完整封面或浏览目录。");setStatus(result.reason==="ambiguous"?"照片中可能有多件物品，请只拍一本完整封面。":"这张照片暂未匹配到展品。请正对完整封面、保持清晰后重试；也可按下方实物照片查找。");}
 }catch{if(token===scanGeneration){setStatus("照片识别未完成，请重试。");scanNotice("请换一张清晰的完整封面照片后重试。");}}
 finally{if(url)URL.revokeObjectURL(url);if(token===scanGeneration)photoInput.disabled=false;}
}
$("#item-picker").innerHTML=items.map(i=>`<button class="picker-item" data-item="${i.id}"><img src="${i.thumbnail}" alt="${i.title}实物照片" loading="lazy"><span>${i.code}｜${i.title}</span></button>`).join("");
$("#item-picker").addEventListener("click",event=>{const button=event.target.closest("[data-item]");if(button){const item=items.find(i=>i.id===button.dataset.item);if(item)openItem(item);}});
$("#start-scan").addEventListener("click",startCamera);
$("#stop-scan").addEventListener("click",()=>{stopCamera();setStatus("识别已停止，摄像头已关闭。");});
photoInput.addEventListener("change",()=>{const file=photoInput.files?.[0];photoInput.value="";if(file)recognizePhoto(file);});
$("#close-item").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{if(activePage==="scan")$("#start-scan").focus();});
$("#scan-again").addEventListener("click",()=>{dialog.close();startCamera();});
window.addEventListener("hashchange",route);
window.addEventListener("pagehide",()=>{stopCamera();window.ExhibitRecognizer?.destroy();});
document.addEventListener("visibilitychange",()=>{if(document.hidden){stopCamera();if(activePage==="scan")setStatus("页面切到后台，识别已停止。返回后请点击开始识别。");}});
route();

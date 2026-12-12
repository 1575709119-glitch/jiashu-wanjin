import {createWeiSpeechMotion} from './wei-speech-motion.js';
import {createInterviewSearch,quoteExcerpt} from './interview-search.js?v=story8';
import * as T from './vendor/three.module.min.js';
import {createCPUPreview} from './cpu-preview.js';
import {createSpeakingAvatar} from './recorded-avatar.js?v=model17';
import {createWeiAvatar} from './wei-avatar.js?v=model17';
export function createStool(person){
 const group=new T.Group();group.name='Simple_Wooden_Stool';
 const wood=new T.MeshStandardMaterial({color:'#76543b',roughness:.88});
 const box=(w,h,d,x,y,z)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),wood);mesh.position.set(x,y,z);group.add(mesh);};
 const z=person==='wei'?-.055:-.035;
 box(.40,.045,.34,0,.4375,z);
 for(const x of [-.155,.155])for(const dz of [-.12,.12])box(.038,.415,.038,x,.2075,z+dz);
 for(const x of [-.155,.155])box(.026,.026,.24,x,.19,z);
 for(const dz of [-.12,.12])box(.31,.026,.026,0,.17,z+dz);
 return group;
}
export function captionAt(cues,time){return cues.find(c=>time>=c[0]&&time<c[1])?.[2]||'';}
export function matchStories(question,stories){
 const q=question.normalize('NFKC').toLowerCase().replace(/\s/g,'');
 if(!q)return [];
 return stories.map((s,index)=>({index,score:s.keywords.reduce((n,k)=>n+(q.includes(k)?k.length:0),0)})).filter(s=>s.score>0).sort((a,b)=>b.score-a.score).map(s=>s.index);
}
const $=s=>document.querySelector(s),person=new URLSearchParams(location.search).get('person')==='wei'?'wei':'yan';
const audio=$('#interview-audio'),stage=$('#stage'),host=$('#canvas-host'),subtitle=$('#subtitle');
let library,searcher,lastAnswer=null,currentPassage=null,speech=null,requestId=0,voiceLevel=0,avatar,renderer,software=false,disposed=false,lastFrame=0,slow=0,frameSamples=0,captions=true;
let yaw=0,pitch=.06,distance=2.65,pointers=new Map(),pinch=null,answerQueue=[],queueIndex=0,activeQueueKey="",nextAudioCache=null;
const syncCache=new Map();
let availableIntents=[];
function showSuggestions(current){
 const host=$('#followup-questions');if(!host)return;host.replaceChildren();
 const related={school:['subjects','supplies','fees'],food:['food-roll','tickets','clothes'],family:['father-work','care','home'],identity:['origin','family','memory'],hardship:['food','work','happy']};
 const preferred=[...(related[current]||[]),'family','school','food','fun','memory'];
 const ids=[...new Set(preferred)].filter(id=>id!==current);
 for(const id of ids){const item=availableIntents.find(i=>i.id===id);if(!item||!item.passages[person]?.length)continue;const result=searcher.search(item.question);if(result.kind!=='found')continue;const b=document.createElement('button');b.type='button';b.textContent=item.question;b.onclick=()=>{$('#question').value=item.question;$('#question-form').requestSubmit();};host.append(b);if(host.children.length===3)break;}
 host.hidden=!host.children.length;
}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.02,20),target=new T.Vector3(0,.76,0);
scene.add(new T.HemisphereLight('#fff8ed','#8e8b85',2.5));const light=new T.DirectionalLight('#fff5e8',.85);light.position.set(-2,4,4);scene.add(light);
const stool=createStool(person);scene.add(stool);
$('#person-title').textContent='坐下来，听TA讲';
document.title=$('#person-title').textContent+'｜家书万金';
document.querySelectorAll('[data-person]').forEach(a=>{if(a.dataset.person===person)a.setAttribute('aria-current','page');});
$('#question').placeholder=person==='wei'?'例如：小时候吃什么？':'例如：小时候的学校是什么样的？';
const status=text=>$('#status').textContent=text;
function resize(){if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
export function faceFocusHeight(distance,person){const t=T.MathUtils.clamp((2.65-distance)/1.95,0,1);return T.MathUtils.lerp(.76,person==='wei'?1.2:1.17,t*t*(3-2*t));}
function poseCamera(){target.y=faceFocusHeight(distance,person);camera.position.set(Math.sin(yaw)*Math.cos(pitch)*distance,target.y+Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(target);}
function reset(){yaw=0;pitch=.06;distance=2.65;poseCamera();}
function skipLongPause(){if(!speech?.silenceSkips||audio.paused||audio.seeking||!audio.duration)return;const range=speech.silenceSkips.find(([a,b])=>audio.currentTime>=a&&audio.currentTime<b);if(range)audio.currentTime=Math.min(range[1],audio.duration);}
function updateCaption(){skipLongPause();const text=captions&&!audio.paused?captionAt(speech?.cues||[],audio.currentTime):'';if(subtitle.textContent!==text)subtitle.textContent=text;subtitle.hidden=!text;}
function voiceButtons(){
 document.querySelectorAll('[data-answer-key]').forEach(b=>{const active=b.dataset.answerKey===activeQueueKey;b.textContent=active&&!audio.paused?'暂停回答':active&&currentPassage&&!audio.ended?'继续回答':'播放完整回答';});
 if($('#pause-voice'))$('#pause-voice').textContent=audio.ended&&queueIndex===answerQueue.length-1?'重听回答':audio.paused?'继续回答':'暂停回答';
}
function syncFor(passage){
 if(!syncCache.has(passage.id))syncCache.set(passage.id,fetch(passage.sync).then(r=>{if(!r.ok)throw Error();return r.json();}).catch(e=>{syncCache.delete(passage.id);throw e;}));
 return syncCache.get(passage.id);
}
function prefetchNext(){
 const next=answerQueue[queueIndex+1];if(!next)return;
 syncFor(next).catch(()=>{});
 if(nextAudioCache?.id===next.id)return;
 nextAudioCache={id:next.id,promise:fetch(next.audio,{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer();}).catch(()=>null)};
}
function playCombined(passages,{restart=true}={}){
 const playable=passages.filter(p=>p.audioUsable!==false),key=playable.map(p=>p.id).join('|');
 if(!restart&&activeQueueKey===key&&currentPassage&&!audio.ended){listen(currentPassage);return;}
 answerQueue=[...new Map(playable.map(p=>[p.id,p])).values()];queueIndex=0;activeQueueKey=key;
 if(answerQueue.length)listen(answerQueue[0],{restart:true});else status('找到了对应文字，但这段暂无可靠的独立原声，可展开原文阅读。');
}
function formatTime(n){n=Math.max(0,Math.floor(n||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
async function listen(passage,{restart=false}={}){
 if(!restart&&currentPassage?.id===passage.id){if(audio.paused)try{await audio.play();}catch{status('原声暂时无法播放，请重试。');}else audio.pause();voiceButtons();return;}
 const id=++requestId;audio.pause();speech=null;voiceLevel=0;currentPassage=passage;updateCaption();
 audio.src=passage.audio;$('#voice-controls').hidden=false;status('正在准备这一段采访原声…');
 // Start playback from the visitor's click; subtitle data loads independently.
 const playing=audio.play();
 syncFor(passage).then(data=>{if(id===requestId){speech=data;updateCaption();}}).catch(()=>{if(id===requestId)status('原声可播放，字幕数据暂未加载。');});
 try{await playing;if(id===requestId){status('');prefetchNext();}}catch{if(id===requestId)status('原声未能播放，请点击回答下方的播放按钮重试。');}voiceButtons();
}
const weiSpeechMotion=createWeiSpeechMotion();
function sourceMotion(now,talking){
 avatar?.tick(now/1000,voiceLevel,talking);
 const at=audio.currentTime/(speech?.step||.05),levels=speech?.levels||[];
 const targetLevel=talking?levels[Math.min(levels.length-1,Math.floor(at))]||0:0;voiceLevel+=(targetLevel-voiceLevel)*.45;
 const blink=Math.exp(-Math.pow(((now/1000)%4.7-3.1)/.075,2));
 const weiMouth=person==='wei'?weiSpeechMotion(now,audio.currentTime,speech,talking):null;
 avatar?.model?.traverse(o=>{if(!o.morphTargetDictionary)return;const values={Jaw_Open:voiceLevel*.75,Lip_Round:voiceLevel*(.25+.18*Math.sin(audio.currentTime*7)),Lip_Wide:voiceLevel*.15,Blink:blink,...weiMouth};for(const [name,value]of Object.entries(values)){const i=o.morphTargetDictionary[name];if(i!==undefined)o.morphTargetInfluences[i]=value;}});
}
function animate(now){
 if(disposed||document.hidden)return;
 if(now-lastFrame<1000/(software?7:30))return;
 const dt=now-lastFrame;lastFrame=now;
 if(!software&&frameSamples++<100&&dt>65)slow++;
 if(frameSamples===100&&slow>35){renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));resize();}
 const talking=!audio.paused&&!audio.ended&&!audio.seeking&&audio.readyState>=3;
 sourceMotion(now,talking);updateCaption();renderer.render(scene,camera);
}
function attachGestures(canvas){
 canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);pinch=null;});
 canvas.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===1){yaw=T.MathUtils.clamp(yaw-(e.clientX-old[0])*.007,-Math.PI*.65,Math.PI*.65);pitch=T.MathUtils.clamp(pitch+(e.clientY-old[1])*.004,-.12,.36);}
  else{const [a,b]=[...pointers.values()],span=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&span>0)distance=T.MathUtils.clamp(distance*pinch/span,.7,3.6);pinch=span;}
  poseCamera();
 });
 const release=e=>{pointers.delete(e.pointerId);pinch=null;};for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);
 canvas.addEventListener('wheel',e=>{e.preventDefault();distance=T.MathUtils.clamp(distance*Math.exp(e.deltaY*.001),.7,3.6);poseCamera();},{passive:false});
 canvas.tabIndex=0;canvas.setAttribute('aria-label','三维人物，方向键转动，加减键缩放');canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')yaw-=.1;if(e.key==='ArrowRight')yaw+=.1;if(e.key==='ArrowUp')pitch+=.06;if(e.key==='ArrowDown')pitch-=.06;if(e.key==='+'||e.key==='=')distance-=.15;if(e.key==='-')distance+=.15;yaw=T.MathUtils.clamp(yaw,-Math.PI*.65,Math.PI*.65);pitch=T.MathUtils.clamp(pitch,-.12,.36);distance=T.MathUtils.clamp(distance,.7,3.6);poseCamera();}});
}
$('#reset-view').onclick=reset;
$('#focus-face').onclick=()=>{distance=.8;yaw=0;pitch=.025;poseCamera();};
$('#toggle-captions').onclick=()=>{captions=!captions;$('#toggle-captions').textContent='字幕：'+(captions?'开':'关');$('#toggle-captions').setAttribute('aria-pressed',String(captions));updateCaption();};
for(const event of ['timeupdate','seeked','loadedmetadata','pause','play','ended'])audio.addEventListener(event,()=>{updateCaption();voiceButtons();$('#voice-time').textContent='第 '+(queueIndex+1)+' / '+answerQueue.length+' 段 · '+formatTime(audio.currentTime)+' / '+formatTime(audio.duration);});
audio.addEventListener('ended',()=>{if(!audio.ended)return;if(queueIndex+1<answerQueue.length){queueIndex++;listen(answerQueue[queueIndex],{restart:true});}else status('这次问题的原声回答已播放完。');});
audio.addEventListener('error',()=>status('这一段采访原声未能加载，仍可阅读原文；请换网络后重试播放。'));
if($('#pause-voice'))$('#pause-voice').onclick=()=>{if(answerQueue.length)playCombined(answerQueue,{restart:audio.ended&&queueIndex===answerQueue.length-1});};
function renderAnswer(question,result){
 const article=document.createElement('article');article.className='answer-entry';
 const heading=document.createElement('h2');heading.className='visitor-question';heading.textContent=question;article.append(heading);
 const note=document.createElement('p');note.className='answer-note';note.textContent=result.note||'';article.append(note);
 const card=document.createElement('section');card.className='source-answer';
 const actions=document.createElement('div');actions.className='source-actions';const button=document.createElement('button');button.type='button';button.dataset.answerKey=result.results.filter(p=>p.audioUsable!==false).map(p=>p.id).join('|');button.disabled=!button.dataset.answerKey;button.textContent='播放完整回答';button.onclick=()=>playCombined(result.results,{restart:false});actions.append(button);card.append(actions);
 const detail=document.createElement('details'),summary=document.createElement('summary');summary.textContent='查看原文与出处';detail.className='source-original';detail.open=false;detail.append(summary);
 result.results.forEach(passage=>{
  const cite=document.createElement('p');cite.className='source-cite';cite.textContent=library.name+' · 第一次访谈 · '+passage.time;detail.append(cite);
  const full=document.createElement('p');full.textContent=passage.text;detail.append(full);
  if(passage.context){const prompt=document.createElement('p');prompt.className='interviewer-context';prompt.textContent='采访者当时的问题：'+passage.context;detail.append(prompt);}
 });card.append(detail);article.append(card);
 $('#answer-history').prepend(article);while($('#answer-history').children.length>5)$('#answer-history').lastElementChild.remove();voiceButtons();
}
$('#question-form').onsubmit=e=>{
 e.preventDefault();const q=$('#question').value.trim();if(!q){$('#answer-feedback').textContent='请先写下你想了解的问题。';return;}
 if(!searcher){$('#answer-feedback').textContent='采访记录还未加载，请稍后再试。';return;}
 ++requestId;audio.pause();answerQueue=[];queueIndex=0;activeQueueKey="";
 let result;
 if(/^(还有呢|然后呢|继续|再讲一点|还有吗)[？?！!。]*$/.test(q)){
  if(!lastAnswer){$('#answer-feedback').textContent='先告诉我你想了解哪个话题，再接着追问。';return;}
  const shown=new Set(lastAnswer.shown),remaining=lastAnswer.results.filter(p=>!shown.has(p.id));
  if(!remaining.length){$('#answer-feedback').textContent='已把这个问题找到的相关原声合并播放。可以换一个问题继续了解。';return;}
  result={kind:'found',terms:lastAnswer.terms,results:remaining};lastAnswer.shown.push(...remaining.map(p=>p.id));renderAnswer(q,result);
 }else{
  result=searcher.search(q);
  if(result.kind!=='found'){if(result.kind==='missing')window.showVisitorNotice?.('这次采访里没有找到答案','这个问题在当前受访者的采访记录里没有足够依据。可以换一种问法，或试试页面上的建议问题。');showSuggestions();$('#answer-feedback').textContent=result.kind==='clarify'?'请说得具体一点，例如想了解家庭、上学或工作中的哪件事。':'没有找到足够依据，可换一个问题。';return;}
  lastAnswer={...result,shown:result.results.map(p=>p.id)};renderAnswer(q,result);showSuggestions(result.intent);
 }
 $('#answer-feedback').textContent=result.results.some(p=>p.audioUsable!==false)?'':'已找到文字依据，暂无可靠的独立原声，请展开原文阅读。';
 // Keep play() inside the submit gesture so mobile Safari can authorize sound.
 playCombined(result.results);
};
$('#retry-model').onclick=()=>{renderer?.setAnimationLoop(null);renderer?.dispose?.();if(avatar){scene.remove(avatar.group);avatar=null;}host.replaceChildren();$('#retry-model').hidden=true;init();};
async function loadLibrary(){
 $('#ask-button').disabled=true;try{const r=await fetch(`assets/interviews/${person}-01.json?v=story8`);if(!r.ok)throw Error();library=await r.json();let intents=[];try{const v=await fetch('assets/interview-intents.json?v=story8');if(v.ok)intents=await v.json();}catch{}availableIntents=intents;searcher=createInterviewSearch(library,{intents});const starters=$('#question-starters');if(starters)intents.filter(i=>['identity','origin','family','school','food','fun','work','hardship'].includes(i.id)&&i.passages[person]?.length).forEach(i=>{const b=document.createElement('button');b.type='button';b.textContent=i.question;b.onclick=()=>{$('#question').value=i.question;$('#question-form').requestSubmit();};starters.append(b);});$('#coverage-text').textContent=library.name+'：第一次访谈完整文字记录，'+library.passages.length+'段可检索原文。'+library.transcriptStatus;$('#answer-feedback').textContent='';}catch{$('#answer-feedback').textContent='采访记录未能加载，请刷新或换网络重试。';}finally{$('#ask-button').disabled=!searcher;}
}
async function init(){
 software=false;try{
  try{if(new URLSearchParams(location.search).has('compat'))throw Error('compat');renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'default'});}catch{software=true;renderer=createCPUPreview(host);}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  if(!software)host.append(renderer.domElement);resize();reset();
  avatar=await (person==='wei'?createWeiAvatar: createSpeakingAvatar)({onProgress:status,software,externalSpeech:true});scene.add(avatar.group);
  $('#mode').textContent=software?'兼容三维预览':'三维人物';status(software?'当前为简化预览，画质与动作流畅度较低；原声和字幕正常可用。':'');
  attachGestures(renderer.domElement);renderer.setAnimationLoop(animate);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();audio.pause();status('三维显示已中断，请重新加载人物。');$('#retry-model').hidden=false;});
 }catch(e){status('人物准备未完成：'+e.message);$('#retry-model').hidden=false;}
}
window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden){audio.pause();renderer?.setAnimationLoop(null);}else{lastFrame=0;renderer?.setAnimationLoop(animate);}});window.addEventListener('pagehide',()=>{disposed=true;audio.pause();renderer?.setAnimationLoop(null);});window.addEventListener('pageshow',e=>{if(e.persisted){disposed=false;lastFrame=0;renderer?.setAnimationLoop(animate);resize();}});loadLibrary();init();

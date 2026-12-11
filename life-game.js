"use strict";
// 口述事实与补写分支分开保存，不以选择改写实际人生事件。
const yanScenes = [
{title:"放学以后",age:"八岁 · 开始上学",text:"奶奶带你到定边县城市小学报了名。学校离家不远，放学路上会经过鼓楼。一天的课结束了，你决定：",choices:[
["和同学玩一会儿，再回家","你在路上多待了一会儿，才走回家。今天除了课堂上的新知识，你还记住了和同学待在一起的时光。回家以后，你把路上的见闻讲给奶奶听。"],
["直接回家，看看奶奶","你很快回到了家，问奶奶有没有什么能帮忙的。你还不会独自做饭，但可以先从身边的小事做起。"],
["回家把今天学的内容再念一遍","你拿出书，把今天学过的内容又念了一遍。有些已经记住，有些还需要明天再问老师。上学，让你每天都有一点新的收获。"]],source:"50:40 奶奶带她报名；52:01—54:03 学习内容；58:28—01:00:36 步行上学及鼓楼记忆。",memory:"奶奶领着我去报名了。"},
{title:"自己的本子",age:"小学时光",text:"老师用粉笔在黑板上写字，你用铅笔在本子上练习。同学们的本子有的白一些，有的暗一些。要是能有一个铅笔盒，你也会很高兴。你决定：",choices:[
["先把手头的本子用好，认真练字","你在本子上一笔一画地写下今天的字。纸张不算漂亮，却留下了你自己的笔迹。"],
["回家问问，什么时候能添一个铅笔盒","你把心思告诉了家里。家里还要安排其他开销，未必马上能买，但你的小愿望有了被说出来的机会。"],
["和同学说说，自己也很喜欢铅笔盒","你和同学聊起铅笔盒，越看越喜欢。今天没有多出一件新东西，却多了一件让你盼望的事情。"]],source:"52:44—53:37 铅笔、不同颜色的纸张，以及对铅笔盒的喜爱。",memory:"那谁跟前要有个铅笔盒的话，那真是太高兴了。"},
{title:"衣服上的补丁",age:"童年记忆 · 年龄待确认",text:"衣服穿久了，膝盖磨出了破洞。旧衣服上还结实的布可以剪下来补衣服。补丁也有讲究：形状要合适，针脚要匀。你决定：",choices:[
["找一块颜色接近的旧布，学着补","你试着把布往衣服上缝。针脚还不够整齐，但破洞慢慢被盖住了。一件衣服，可以靠一次次修补陪人过很久。"],
["先看大人怎么补，再试着缝几针","你看着针从布里穿进穿出，再接过来慢慢学。把衣服补得结实又好看，也是一门需要耐心的手艺。"],
["问问能不能做一件新衣服","你想穿新衣服，这个愿望很自然。家里要看眼下的条件，旧衣服也还可以接着穿。你记起了从前穿新衣服去学校时的高兴。"]],source:"19:19 新衣服受到羡慕；21:49—24:46 旧衣服反复修补、补丁形状与针脚。第一次学补衣服的年龄未确认。",memory:"反正哪里有窟窿补哪里。"},
{title:"父亲生病以后",age:"约十至十一岁",text:"父亲生病了。以前他靠皮匠手艺养家，家里的生活还算过得去。如今看病、买药需要花钱，日子慢慢变了。你仍在上学，也开始留意家里的忙碌。放学后，你决定：",choices:[
["先做完功课，再问有什么能帮忙的","你完成了功课，再去帮家里做事。书本里的事情还在继续，家里的事情也开始占据你的心思。"],
["先帮着照看弟弟妹妹，晚点做功课","家里暂时腾出了一点人手。等你坐到书本前，时间已经过去了不少。读书和家里的事情，都需要时间。"],
["找空当问母亲，家里发生了什么变化","母亲未必能把往后的日子说得明白。你渐渐意识到，父亲生病带来的变化，不会在一两天里结束。"]],source:"14:23—16:30 父亲生病与家庭经济转折；48:58—49:24 生病时她仍在读书。年龄表述有差异，保留约数。",memory:"他赚的钱都送到医院了。"},
{title:"一针一针缝出去",age:"家庭收入减少以后",text:"你和母亲从皮厂领回皮袄，晚上坐下来一针一针地缝。活计有要求：她后来记得，一寸要缝够十八到二十针，不合要求可能返工，也可能影响领钱和下次领活。夜深了，你决定：",choices:[
["慢慢缝，尽量把针脚缝够","针脚缝得细，进度也慢。你们用了很长时间，才做完手里的这一段。挣钱的过程，藏在这些很小、很密的针脚里。"],
["加快速度，想早点做完这一件","你发现有一段针脚太疏，需要拆开重来。想早点做完的心情没有错，只是这份活计很难省下功夫。"],
["告诉母亲自己累了，先歇一会儿","皮袄还没有缝完，今晚完成的量可能会少一点。休息让你缓过来一些，家里需要收入的压力却仍然在。"]],source:"17:14—18:41 母女熬夜缝皮袄；56:00 针数与返工要求。收入表述待进一步确认，不做精确金额结算。",memory:"你要一针一针那个往过缝呢。"},
{title:"开学的时候",age:"约十二岁 · 离校转折",text:"奶奶病倒在炕上，母亲要出门打短工，家里还需要人做饭。假期里父亲提出让你留下照顾奶奶。开学时你没有报名。后来老师让同学打听，居委会主任也来劝过，说可以免去学费。你决定：",choices:[
["说明白天缺少照顾奶奶的人","即使免去学费，白天仍需要有人做饭、照顾病人。别人开始更清楚，困难不只是交不起钱。"],
["问问照顾家人的问题有没有办法解决","免学费能减轻一部分负担，却不能自动补上缺少的人手。这一次，回学校的办法仍没有找到。"],
["请同学讲讲新学期学校里的事情","学校里的生活还在继续。你听同学讲完，仍要回到眼前的家务中。"]],ending:"真实经历：她最终没有返回学校。这是家庭处境下的人生转折，三个选择都不会改变这一事实。",source:"01:02:30—01:07:35 父亲提出离校、假期未报名、老师及居委会劝返、提出免学费。",memory:"那我在家里头要顶个大人呢。"},
{title:"奶奶病了以后",age:"离校后的生活",text:"奶奶以前照顾你，现在她卧病在炕上，你开始照顾她。你学着给一家人做饭，照顾奶奶的吃喝、洗涮。做饭和照顾奶奶的事情挤到了一起，你决定：",choices:[
["先处理奶奶眼下最需要的事，再准备饭","饭要晚一点才能做好。事情没有全部完成，但你先顾上了眼前最急的一件。"],
["先做一部分饭前准备，再回来照看奶奶","你开始摸索一天里的事情怎样安排，可临时出现的需要仍会打乱顺序。"],
["等母亲回来，商量哪些事可以提前准备","商量也许能让第二天少一些忙乱，却不能让照顾任务消失。你承担的是一份持续的劳动。"]],source:"34:01 奶奶病后开始学做饭；01:09:40—01:11:09 照顾奶奶的具体劳动。",memory:"我学会做饭就是我奶奶病了以后。"},
{title:"抱着孩子看电影",age:"后来 · 内蒙古的生活",text:"奶奶去世后，过了一段时间，你去了内蒙古，后来在二姨家照顾她和孩子。二姨待你好，给你做新衣服，伙食也好一些。二姨从事放电影的工作，有时在院子里露天放映。今晚，你决定：",choices:[
["安顿好手头的事，抱着孩子一起看","照顾人的事情还在继续，但看电影让这段时间轻松了些。这成了你后来记得很清楚的生活片段。"],
["看电影时，试着记住喜欢的唱段","听的次数多了，唱词渐渐留在记忆里。多年以后你还能唱出不少段落，它们是在这样的日子里一点点学会的。"],
["先留意孩子的状态，能看多少就看多少","你在空当里听了几段。未必能完整看完每一场，院子里的电影仍给日常生活带来了乐趣。"]],ending:"这段经历里，她继续照顾别人，也拥有新衣服、较好的伙食和看电影的快乐。",source:"01:12:02—01:18:08 内蒙古与照顾二姨的经历；01:17:10 衣食；01:21:36—01:23:52 露天电影与唱腔。具体影片及时间待核实。",memory:"我最轻松的活就是抱着孩子坐到电影机跟前看电影。"}
];
(function(){
 const root=document.querySelector('#life-game');if(!root)return;
 const stories={yan:{name:'闫积娥',title:'长大以前，已经在照顾别人',date:'2026年9月26日',scenes:yanScenes,closing:'她也喜欢新衣服、想上学，会被电影吸引。'},wei:weiStory};
 const facts={yan:[
 '她回忆，奶奶领着她到定边县城市小学报名。放学步行回家，路上会经过鼓楼。',
 '老师用粉笔写黑板，学生用铅笔练习。她记得不同颜色的本子，也记得拥有铅笔盒时的高兴。',
 '她回忆，旧衣服会反复修补。补丁的形状、颜色和针脚，都有讲究。',
 '父亲生病以前，家里靠他的皮匠手艺生活。生病后的医疗开支，让家庭处境发生变化；她对当时年龄的表述有差异。',
 '她和母亲从皮厂领回皮袄，晚上手工缝制，用这份收入维持生活。针脚有要求，做得不合适还要返工。',
 '她回忆，父亲提出让她留在家里照顾生病的奶奶。老师和居委会曾劝她返校，提出免学费，但家里仍然缺少照顾病人的人手。她最终没有返回学校。',
 '奶奶生病以后，她开始学做饭，并承担照顾病人、照看家人的劳动。',
 '后来她到内蒙古，在二姨家帮忙照顾孩子。她记得新衣服、较好的伙食，也记得抱着孩子在院子里看露天电影。'
 ],wei:[
 '他回忆，1960年开始在沈阳上小学。父母白天上班，母亲提前留下饭，他和妹妹中午回家吃，下午再去学校。',
 '他记得家里的“二米面”馒头：白面和玉米面卷在一起，一层黄、一层白。母亲有时会加一点糖。',
 '他回忆，小时候拿着母亲给的钱，花五分钱坐沈阳有轨电车，来回乘坐。这是他的个人记忆，票价没有作为通用标准呈现。',
 '他自述1966年因父亲调动工作，全家离开沈阳，经北京前往西安。迁居中的运输和接待由单位安排。',
 '迁居后，母亲把“洋芋”听成“洋鱼”，让他下楼看看。他发现卖的是土豆，才知道当地的叫法。',
 '他回忆，停课期间父母仍要上班。他和同伴养鸽子，观察产蛋、孵化和幼鸽长大。',
 '他回忆，与同伴用弹弓打坏仪表后，面对父亲询问先否认，后来承认参与。赔偿的具体金额和人数尚待核实。',
 '他回忆1968年复课后，实际学习经历与名义年级并不一致。后来他参了军，具体报名和离家过程仍待补充访谈。'
 ]};
 const bios={yan:'乔文浩的姥姥。1956年出生，在陕西定边长大。她的童年，有上学的快乐，也有照顾家人的重担。',wei:'魏思晗的姥爷。在沈阳铁西工人村长大，后来随家人迁居西安。他讲述童年的饭食、出行与生活变化。'};
 const shortRoutes={yan:[0,5,7],wei:[0,3,4]};
 const states={};let selected=null,story=null,answers=[],step=0,route=[],phase='picker',readIndex=0,returnPhase=null;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const button=(action,label,cls='button')=>`<button type="button" class="${cls}" data-life="${action}">${label}</button>`;
 function save(){if(selected&&['choice','feedback','summary'].includes(phase))states[selected]={answers:[...answers],step,route:[...route],phase};}
 function choosePerson(id){if(!stories[id])return false;selected=id;story=stories[id];return true;}
 function audioFor(ix){
  const voiceIds={yan:['111','117','053','037','137','181','215','259'],wei:['004','153','120','113','097','078','083','108']};
  const id=voiceIds[selected][ix],label=story.scenes[ix].title;
  return `<figure class="evidence-audio"><figcaption><strong>听本人讲述</strong> · ${esc(label)}<small>第一次访谈 · 对应原声节选</small></figcaption><audio controls preload="none" aria-label="${esc(story.name+'：'+label)}" src="assets/interviews-clean/${selected}-01-${id}.mp3"></audio></figure>`;
 }

 function evidence(ix,open=false){
  const s=story.scenes[ix],rows=typeof storyEvidence==='undefined'?[]:storyEvidence[selected]?.[ix]||[];
  const text=rows.map(r=>`<p class="evidence-time">${esc(story.name)} · ${esc(r.time)}</p><blockquote>${esc(r.text)}</blockquote>`).join('');
  return `<details class="life-source"${open?' open':''}><summary>读采访原文与出处${rows.length?' · '+rows.length+'段节选':''}</summary><p class="evidence-label">第一次访谈 · ${esc(story.date)}</p>${text||'<p>这段尚无可展示的原文节选。</p>'}<p class="note">对应记录：${esc(s.source)}</p><p class="note">保留记录中的口语；转录可能有错字，部分时间与细节仍待核实。这是个人回忆。</p></details>`;
 }
 function pauseAudio(){if(typeof document.querySelectorAll==='function')document.querySelectorAll('#life-game audio').forEach(a=>a.pause());}
 if(typeof window!=='undefined')window.addEventListener('hashchange',()=>{if(location.hash!=='#game')pauseAudio();});
 function render(focus=true){
  pauseAudio();
  if(phase==='picker'){
   root.innerHTML='<p class="lead">想先认识谁？</p><p class="note">先选一位受访者，读真实经历、听原声。动画体验可选，只需做一次选择。</p><div class="life-people">'+Object.entries(stories).map(([id,p])=>`<article class="life-person"><p class="eyebrow">受访者</p><h2>${esc(p.name)}</h2><p>${esc(bios[id])}</p><div class="life-actions">${button('read-'+id,'读真实经历与原声')}${button('person-'+id,states[id]?'继续体验':'试一段动画故事','secondary')}</div></article>`).join('')+'</div>';
  }else if(phase==='reading'){
   const s=story.scenes[readIndex],rows=typeof storyEvidence==='undefined'?[]:storyEvidence[selected]?.[readIndex]||[],quote=rows.find(r=>r.text.length>8)?.text;
   root.innerHTML=`<p class="eyebrow">真实经历 · 依据本人访谈整理</p><h2>${esc(story.name)}</h2><p class="person-bio">${esc(bios[selected])}</p><details class="life-source"><summary>认识受访者与访谈</summary><p>${esc(story.title)}</p><p>${selected==='yan'?'她是家中五个孩子里的老大，父亲是一名皮匠。她讲述的经历从定边童年延伸到后来在内蒙古的生活。':'他和妹妹在沈阳上学，父母白天都要工作。后来父亲调动工作，全家迁居西安。'}</p><p>本页依据${esc(story.date)}第一次访谈整理。部分经历延伸至1965年以后；尚待确认的年份、年龄与细节在各段出处中保留说明。</p></details><details class="memory-topic-list"><summary>换一段记忆 · 共${story.scenes.length}个主题</summary><div class="memory-topics">${story.scenes.map((s,i)=>`<button type="button" class="secondary" data-life="topic-${i}" aria-pressed="${readIndex===i}">${esc(s.title)}</button>`).join('')}</div></details><article class="memory-reading"><p class="eyebrow">${esc(s.age)}</p><h3>${esc(s.title)}</h3><p class="life-story">${esc(facts[selected][readIndex])}</p>${quote?'<blockquote class="memory-pullquote">'+esc(quote.length>100?quote.slice(0,100)+'〔节选〕':quote)+'</blockquote>':''}${audioFor(readIndex)}${evidence(readIndex)}</article><div class="life-actions">${button('read-next',readIndex===story.scenes.length-1?'回到第一段':'下一段真实经历','secondary')}${returnPhase?button('back-experience','返回刚才的体验','secondary'):button('person-'+selected,'试一段动画故事','secondary')}</div>`;
  }else if(phase==='intro'){
   root.innerHTML=`<p class="eyebrow">一个片段 · 做一次选择即可结束</p><h2>${esc(story.name)}</h2><p>${esc(bios[selected])}</p><p>在回忆场景中做一个选择，再看看${selected==='yan'?'她':'他'}真实经历了什么。</p><p class="life-notice"><strong>选项与反馈是补写情境。</strong>你的选择不会改变受访者真实的人生，也没有对错评分。</p><div class="life-actions">${button('start','开始单幕体验')}${button('read-'+selected,'直接看真实经历','secondary')}</div><details class="extra-experience"><summary>想了解更多？</summary><p>还想继续，可以选择三幕或完整八幕。</p>${button('short','体验三个片段','secondary')}${button('full','体验完整八幕','secondary')}</details>`;
  }else if(phase==='summary'){
   root.innerHTML=`<p class="eyebrow">这次体验到这里就好</p><h2>你走过的${route.length}个片段</h2><p>下面保存的是你在<strong>补写情境</strong>中的选择。</p><ol class="life-review">${route.map((ix,i)=>`<li><h3>${esc(story.scenes[ix].title)}</h3><p>你的选择：${esc(story.scenes[ix].choices[answers[i]][0])}</p><p><strong>真实经历：</strong>${esc(facts[selected][ix])}</p></li>`).join('')}</ol><div class="life-actions">${button('read-'+selected,'继续看真实经历')}${button('download','保存这次回顾','secondary')}${button('restart','再体验一次','secondary')}<a class="secondary" href="#home">返回主页</a></div>`;
  }else{
   const ix=route[step],s=story.scenes[ix],chosen=answers[step];
   const controls=phase==='feedback'?button('next',step===route.length-1?'结束这次体验':'下一个片段')+button('rechoose','重新选择','secondary'):'';
   const choices=phase==='choice'?s.choices.map((c,i)=>button('choose-'+i,`<span class="life-letter">${'ABC'[i]}</span><span>${esc(c[0])}</span>`,'life-choice')).join(''):'';
   const visual=window.MemoryNovel?window.MemoryNovel.stage({person:selected,index:ix,title:s.title,age:s.age,text:phase==='choice'?s.text:facts[selected][ix],choices,feedback:phase==='feedback',selection:phase==='feedback'?s.choices[chosen][0]:'',controls}):`<h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>${choices}${controls}`;
   root.innerHTML=`<div class="life-progress"><span>第 ${step+1} 个片段 / 共 ${route.length} 个</span><span>${phase==='feedback'?'回到真实经历':'走进回忆'}</span></div><progress max="${route.length}" value="${phase==='feedback'?step+1:step}" aria-label="已完成片段数"></progress>${visual}${phase==='feedback'?`<details><summary>看看这个选择的情境反馈（补写）</summary><p>${esc(s.choices[chosen][1])}</p></details>`:''}<div class="vn-review-actions">${button('peek-'+ix,'看看真实经历','secondary')}</div><details class="vn-evidence"><summary>听原声 · 查看采访依据</summary>${audioFor(ix)}${evidence(ix)}</details><p class="note">插画为场景示意。选项与情境反馈为补写，不改变真实人生。可随时离开。</p>`;

  }
  if(phase!=='picker')root.innerHTML+='<div class="life-actions">'+button('people','选择其他人物','secondary')+'</div>';
  if(typeof document.querySelectorAll==='function')document.querySelectorAll('#life-game audio').forEach(a=>{
   a.addEventListener('play',()=>{document.querySelectorAll('#life-game audio').forEach(other=>{if(other!==a)other.pause();});root.querySelector?.('.vn-stage')?.classList.add('vn-speaking');});
   for(const event of ['pause','ended'])a.addEventListener(event,()=>root.querySelector?.('.vn-stage')?.classList.remove('vn-speaking'));
   a.addEventListener('error',()=>{const p=document.createElement('p');p.className='note';p.textContent='原声暂未加载，仍可阅读采访原文。';a.replaceWith(p);},{once:true});
  });
  if(window.MemoryNovel)window.MemoryNovel.layout();
  if(focus){root.focus({preventScroll:true});root.scrollIntoView({block:'start',behavior:'auto'});}
 }
 root.addEventListener('click',e=>{
  const action=e.target.closest('[data-life]')?.dataset.life;if(!action)return;
  if(action==='people'){save();phase='picker';returnPhase=null;}
  else if(action.startsWith('read-')&&action!=='read-next'){save();if(!choosePerson(action.slice(5)))return;phase='reading';readIndex=0;returnPhase=null;}
  else if(action==='read-next'&&phase==='reading'){readIndex=(readIndex+1)%story.scenes.length;}
  else if(action.startsWith('topic-')&&phase==='reading'){const ix=Number(action.slice(6));if(!Number.isInteger(ix)||ix<0||ix>=story.scenes.length)return;readIndex=ix;}
  else if(action.startsWith('peek-')&&['choice','feedback'].includes(phase)){save();returnPhase=phase;readIndex=route[step];phase='reading';}
  else if(action==='back-experience'&&phase==='reading'&&returnPhase){phase=returnPhase;returnPhase=null;}
  else if(action.startsWith('person-')){save();if(!choosePerson(action.slice(7)))return;returnPhase=null;const old=states[selected];if(old){answers=[...old.answers];step=old.step;route=[...old.route];phase=old.phase;}else phase='intro';}
  else if(['start','short','full','restart'].includes(action)){route=action==='full'?story.scenes.map((_,i)=>i):action==='restart'?route:action==='short'?[...shortRoutes[selected]]:[shortRoutes[selected][0]];answers=[];step=0;phase='choice';}
  else if(action.startsWith('choose-')&&phase==='choice'){const n=Number(action.slice(7));if(!Number.isInteger(n)||n<0||n>2)return;answers[step]=n;phase='feedback';}
  else if(action==='rechoose'&&phase==='feedback')phase='choice';
  else if(action==='next'&&phase==='feedback'){if(step===route.length-1)phase='summary';else{step++;phase='choice';}}
  else if(action==='download'&&phase==='summary'){
   const lines=['家书万金 · 人物片段回顾',story.name+' · '+story.date+'第一次访谈','选项为补写情境，真实经历另列。',...route.flatMap((ix,i)=>[story.scenes[ix].title,'我的选择：'+story.scenes[ix].choices[answers[i]][0],'真实经历：'+facts[selected][ix],'采访依据：'+story.scenes[ix].source,''])];
   try{const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\n')],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='家书万金-'+story.name+'-片段回顾.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
   catch{const p=document.createElement('p');p.className='note';p.setAttribute('role','status');p.textContent='暂时无法保存文件，可截图保留回顾。';root.append(p);}return;
  }
  else return;
  save();render();
 });
 render(false);
})();

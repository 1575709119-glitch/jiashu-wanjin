// Search only the selected person's interview. Answers remain verbatim extracts.
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'word'}):null;
const aliases=[[/爹妈|爸妈/g,'父母'],[/生病|得病|疾病|病/g,'疾病'],[/我爸|爸爸|老爹|爹爹/g,'父亲'],[/我妈|妈妈/g,'母亲'],[/家里有几个孩子|几个孩子|姊妹/g,'兄弟姐妹'],[/住在|住的|住处|住哪里|住哪儿/g,'居住'],[/好玩|玩耍|玩儿|玩的|玩/g,'玩耍'],[/最喜欢/g,'喜欢'],[/爸爸|老爹|爹爹/g,'父亲'],[/妈妈|母亲|阿妈/g,'母亲'],[/兄弟姐妹|弟弟妹妹|兄妹|姐妹|姐弟/g,'兄弟姐妹'],[/内蒙古|内蒙/g,'内蒙古'],[/皮匠|学徒|职业|干什么工作|做什么工作|做什么活|干什么活/g,'工作'],[/学校环境|教室|校舍|上学的地方/g,'学校'],[/伙食|食物|吃饭|饮食/g,'粮食'],[/儿时|小时候/g,'童年'],[/春节|过春节|过年/g,'过年'],[/生于|哪年出生/g,'出生'],[/结婚|婚姻/g,'结婚'],[/衣裳|穿着/g,'衣服'],[/搬家|迁居/g,'搬家'],[/读书|上学/g,'上学']];
const stop=new Set('都 要 交 花费 多少钱 过得 苦不苦 辛苦 艰苦 你 您 我 他 她 它 他们 她们 我们 你们 姥姥 姥爷 奶奶 爷爷 受访者 闫积娥 魏志勇 的 了 呢 吗 啊 呀 吧 是 在 有 没有 不 怎么 什么 怎样 怎么样 如何 为何 为什么 哪些 哪个 哪一 多少 几个 几岁 时候 什么时候 当时 那个 这个 那时候 那时 现在 曾经 以前 后来 到底 可以 能不能 能 不能 讲 讲讲 讲述 说 说说 告诉 想 知道 了解 关于 有关 一下 一点 一些 事情 故事 经历 采访 原声 记录 请 请问 帮我 给我 和 与 及 又 还 曾 在哪 哪里 从 到 去 做 用 认为 感觉 觉得 印象 是不是 是否 最 最深刻 比较 特别 记得 怎样的 什么样 什么样的'.split(' '));
export function normalizeInterviewText(text){let s=String(text||'').normalize('NFKC').toLowerCase();for(const [re,to]of aliases)s=s.replace(re,to);return s;}
export function interviewTerms(text){
 const s=normalizeInterviewText(text),words=segmenter?[...segmenter.segment(s)].filter(v=>v.isWordLike).map(v=>v.segment):(s.match(/[\u4e00-\u9fff]{2}|[a-z0-9]+/g)||[]);
 const phrases=['父亲','母亲','兄弟姐妹','内蒙古','居住','玩耍','童年','疾病'];
 return [...new Set([...words.filter(w=>!phrases.some(p=>p.includes(w))),...phrases.filter(p=>s.includes(p))].filter(w=>!stop.has(w)&&w.length>=2))];
}
export function createInterviewSearch(library,{intents=[]}={}){
 if(!Array.isArray(intents))intents=[];
 const passages=library.passages,docs=passages.map(p=>({p,text:normalizeInterviewText(p.text),context:normalizeInterviewText(p.context||''),terms:new Set(interviewTerms(p.text))}));
 const all=normalizeInterviewText(passages.map(p=>p.text+' '+p.context).join('\n'));
 function search(question){
  if(/^(你好|您好|hello|hi|可以问什么)[！!？?。\s]*$/i.test(question.trim()))return {kind:'clarify',results:[]};
  const who=library.name==='魏志勇'?'wei':'yan';
  const intent=intents.find(i=>new RegExp(i.pattern,'i').test(question));
  if(intent){
   const rawTerms=interviewTerms(question),known=normalizeInterviewText(all+' '+intent.question+' '+intent.pattern);
   const unsafe=rawTerms.filter(t=>!known.includes(t)&&!['年纪','介绍','自己','出生','年龄','名字','一日三餐','生活','平常','平时','原因','后来','几几年','哪些','过日子'].includes(t));
   if(!unsafe.length&&!/最喜欢|最爱/.test(question)){
    if(who==='yan'&&intent.id==='move'&&/西安|三线/.test(question))return {kind:'missing',results:[]};
    const ids=intent.passages[who]||[],selected=ids.map(id=>passages.find(p=>p.id===id)).filter(Boolean);
    if(!selected.length)return {kind:'missing',results:[],terms:rawTerms};
    return {kind:'found',terms:rawTerms,results:selected,intent:intent.id,note:intent.note||''};
   }
  }
  let terms=interviewTerms(question);if(terms.length>1)terms=terms.filter(t=>t!=='童年');if(!terms.length)return {kind:'clarify',results:[]};
  // An unrecorded specific subject must not be answered using a broad word such as “吃”.
  const unknown=terms.filter(t=>!all.includes(t));
  if(unknown.length)return {kind:'missing',results:[],terms};
  const weights=new Map(terms.map(t=>[t,1+Math.log1p(docs.length/(1+docs.filter(d=>d.text.includes(t)).length))]));
  const scored=docs.map(d=>{
   let score=0,covered=0,directCount=0;
   for(const t of terms){const direct=d.text.includes(t),context=d.context.includes(t);if(direct)directCount++;if(direct||context){covered++;score+=(weights.get(t)||1)*(direct?(context?1.5:1): .4);}}
   if(covered/terms.length<.75)return null;
   if(terms.some(t=>['父亲','母亲','兄弟姐妹','内蒙古','沈阳','出生','结婚'].includes(t)&&!d.text.includes(t)&&!d.context.includes(t)))return null;
   if(!directCount)return null;
   if(/几个|多少|排行|老几/.test(question)&&/兄弟姐妹|孩子|家里/.test(normalizeInterviewText(question))){if(!/[一二三四五六七八九十0-9]+[个人]|老大|老二/.test(d.p.text))return null;score+=3;}
   if(/住|家.*哪/.test(question)&&/定边|沈阳|西安|大街|工人村|住的是/.test(d.p.text))score+=2;
   if(/为什么|为何|原因/.test(question)&&/因为|所以|为了|原因/.test(d.p.text))score+=1;
   score/=1+Math.log1p(d.p.text.length/180)*.25;return {passage:d.p,score,coverage:covered/terms.length};
  }).filter(Boolean).sort((a,b)=>b.score-a.score);
  if(!scored.length)return {kind:'missing',results:[],terms};
  return {kind:'found',terms,results:scored.filter(s=>s.score>=scored[0].score*.65).map(s=>s.passage)};
 }
 return {search};
}
export function quoteExcerpt(passage,terms,max=260){
 const sentences=passage.text.match(/[^。！？!?]+[。！？!?]?/g)||[passage.text];let start=0;
 let best=0;for(let i=0;i<sentences.length;i++){const score=terms.filter(t=>normalizeInterviewText(sentences[i]).includes(t)).length;if(score>best){best=score;start=Math.max(0,i-1);}}
 let text='';for(let i=start;i<sentences.length;i++){if(text&&text.length+sentences[i].length>max)break;text+=sentences[i];if(text.length>=max)break;}
 if(text.length>max)text=text.slice(0,max)+'…';return (start?'…':'')+text+(passage.text.endsWith(text)||text.endsWith('…')?'':'…');
}

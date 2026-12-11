(()=>{
 let notice=null,returnFocus=null;
 window.showVisitorNotice=(title,message,options={})=>{
  if(!notice){notice=document.createElement('dialog');notice.id='visitor-notice';notice.setAttribute('aria-labelledby','visitor-notice-title');document.body.append(notice);notice.addEventListener('close',()=>returnFocus?.focus?.());}
  returnFocus=document.activeElement;notice.replaceChildren();
  const h=document.createElement('h2');h.id='visitor-notice-title';h.textContent=title;const p=document.createElement('p');p.textContent=message;const b=document.createElement('button');b.type='button';b.textContent=options.label||'知道了';b.onclick=()=>{notice.close();options.onConfirm?.();};notice.append(h,p,b);
  if(!notice.open)notice.showModal();
 };

 let header=document.querySelector('header');if(!header){header=document.createElement('header');document.body.prepend(header);}
 let back=header&&[...header.querySelectorAll('a')].find(a=>/返回/.test(a.textContent));
 if(header&&!back){back=document.createElement('a');back.href='index.html#home';back.textContent='返回主页';header.prepend(back);}
 if(back){back.classList.add('site-back');back.textContent=back.textContent.replace(/[←→↗↖⇧↑↓]/g,'').trim();}
 document.querySelectorAll('main a').forEach(a=>{if(/^[←\s]*返回/.test(a.textContent))a.hidden=true;});
 const isIndex=location.pathname.endsWith('/')||location.pathname.endsWith('index.html');
 function nav(){if(back&&isIndex)back.hidden=!location.hash||location.hash==='#home';}
 nav();window.addEventListener('hashchange',nav);
 const top=document.createElement('button');top.id='back-to-top';top.type='button';top.textContent='回到顶部';top.hidden=true;top.setAttribute('aria-label','回到页面顶部');document.body.append(top);
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 top.addEventListener('click',()=>{window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});});
 function scroll(){top.hidden=window.scrollY<Math.max(250,window.innerHeight*.55);}window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('hashchange',scroll);scroll();
 const feedback=document.createElement('div');feedback.id='ui-feedback';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');document.body.append(feedback);let timer;
 document.addEventListener('click',e=>{const b=e.target.closest('[data-life]');if(!b)return;const action=b.dataset.life;let text='';if(action.startsWith('choose-'))text='已选择，看看真实经历';else if(action==='next')text='已切换到下一个片段';else if(action.startsWith('read-')||action.startsWith('topic-')||action.startsWith('peek-'))text='已打开真实经历与采访依据';if(text){feedback.textContent=text;clearTimeout(timer);timer=setTimeout(()=>feedback.textContent='',1700);}},true);
})();
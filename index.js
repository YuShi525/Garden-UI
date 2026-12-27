(()=>{
const $=s=>document.querySelector(s), b=document.body,demo=b.hasAttribute('data-garden-demo')
if($('#gd-bar')||!$('#send_form'))return
const icons=['M3 6h5m4 0h9M3 12h12m4 0h2M3 18h3m4 0h11M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0','M10 14l4-4m-6 1-3 3a4 4 0 0 0 6 6l3-3m2-4 3-3a4 4 0 0 0-6-6l-3 3','M2 8V5h11v3M7.5 5v14m-3 0h6M15 11h7m-7 4h7m-7 4h7','M2 4q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1zM12 5v15','M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 20q0-7 8-7t8 7z','M2 4h20v16H2zM2 17l7-7 6 6 3-3 4 4M18 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0','M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10','M9 5H2v16h20V5h-7M10 2h4v5h-4zM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 18q4-6 8 0','M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 20q0-6 7-6t7 6zM16 5a3 3 0 1 1 0 6m1 3q6 0 6 6h-5']
const names='参数 接口 格式 世界书 用户 背景 扩展 人设 角色'.split(' '),refs=['#leftNavDrawerIcon','#API-status-top','.drawer-icon.fa-font','#WIDrawerIcon','.drawer-icon.fa-user-cog','.drawer-icon.fa-panorama','.drawer-icon.fa-cubes','.drawer-icon.fa-face-smile','#rightNavDrawerIcon']
const svg=p=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="'+p+'"/></svg>'
b.insertAdjacentHTML('beforeend',`<div id="gd-paper"></div><header id="gd-bar"><button id="gd-home" title="切换原生界面 · Alt+G">⚘　THE GARDEN OF ALL THINGS</button><span></span><small></small><button id="gd-toggle" aria-label="设置" aria-expanded="false">☰</button></header><aside id="gd-panel" inert aria-label="花园设置"></aside><button id="gd-return">⚘ 返回花园</button>`)
const panel=$('#gd-panel'),toggle=$('#gd-toggle'),input=$('#send_textarea')
let page=-1,active=true
if(!demo)$('#sheld')?.insertAdjacentHTML('afterbegin','<div id="gd-title" hidden></div>')
function clock(){
 const t=new Date()
 $('#gd-bar span').textContent=t.toLocaleDateString('fr-FR',{day:'2-digit',month:'long',year:'numeric'})+'　·　'+t.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})
 const c=window.SillyTavern?.getContext?.()
 if(!demo&&$('#gd-title')){const t=$('#gd-title');t.hidden=!c?.name2;t.textContent=c?.name2||''}
 $('#gd-bar small').textContent=demo?'☂　Aubervilliers　7°C':c?.name2||'SillyTavern'
}
clock();setInterval(clock,2500)
function close(){detach();panel.inert=true;toggle.textContent='☰';toggle.setAttribute('aria-expanded','false')}
function mode(v){active=v;close();b.classList.toggle('gd-on',v);b.classList.toggle('gd-native',!v)}
const end=$('#mes_stop'),right=$('#rightSendForm'),sendBtn=$('#send_but')
if(end&&right&&sendBtn){
 function sync(){
 const idle=getComputedStyle(end).display==='none'
 right.classList.toggle('gd-idle',idle)
 right.classList.toggle('gd-busy',!idle&&getComputedStyle(sendBtn).display==='none')
 }
 const observer=new MutationObserver(sync)
 for(const el of [end,sendBtn])observer.observe(el,{attributes:true,attributeFilter:['class','style']})
 sync()
}
$('#gd-home').onclick=()=>demo?show(-1):mode(false)
$('#gd-return').onclick=()=>mode(true)
for(const event of ["mousedown","touchstart"])for(const node of [panel,toggle])node.addEventListener(event,e=>e.stopPropagation())
const titles=['PARAMETERS','API CONNECTIONS','FORMATTING','WORLD INFO','USER SETTINGS','BACKGROUNDS','EXTENSIONS','PERSONAS','CHARACTERS']
const ids=['left-nav-panel','rm_api_block','AdvancedFormatting','WorldInfo','user-settings-block','Backgrounds','rm_extensions_block','PersonaManagement','right-nav-panel']
let current=null
function detach(){
 if(!current)return
 const {el,icon,observer,owned}=current
 current=null
 observer.disconnect()
 el.classList.remove('gd-sheet')
 b.classList.remove('gd-detail')
 if(owned&&el.classList.contains('openDrawer')&&!el.classList.contains('pinnedOpen'))icon.click()
}
function wallpaper(on){
 b.classList.toggle('gd-wall',on)
 try{localStorage.setItem('garden-ui:wallpaper',on?'1':'0')}catch{}
}
try{b.classList.toggle('gd-wall',localStorage.getItem('garden-ui:wallpaper')==='1')}catch{}
function native(i){
 const icon=$(refs[i]),el=document.getElementById(ids[i])||icon?.closest('.drawer')?.querySelector('.drawer-content')
 if(!icon||!el||!$('#top-settings-holder')?.contains(el)){
   panel.lastElementChild.innerHTML=''
   row('返回设置','‹',()=>show(-1))
   row('此版本请使用原生界面','›',()=>{mode(false);icon?.click()})
   return
 }
 detach()
 page=i
 panel.innerHTML='<section><div class="gd-cap"><button aria-label="返回设置">‹</button>'+titles[i]+'</div><div class="gd-band">'+(i===1?'API 配置':names[i])+'</div></section>'
 panel.querySelector('button').onclick=()=>show(i===1?1:-1)
 if(i===5){
  const btn=document.createElement('button')
  const refresh=()=>{btn.textContent=b.classList.contains('gd-wall')?'恢复花园底图':'显示酒馆背景'}
  btn.onclick=()=>{wallpaper(!b.classList.contains('gd-wall'));refresh()}
  refresh();panel.querySelector('.gd-band').append(btn)
 }
 b.classList.add('gd-detail')
 el.classList.add('gd-sheet')
 const owned=!el.classList.contains('openDrawer')
 const observer=new MutationObserver(()=>{
   if(current?.el===el&&!el.classList.contains('openDrawer'))close()
 })
 current={el,icon,observer,owned}
 if(owned)icon.click()
 observer.observe(el,{attributes:true,attributeFilter:['class']})
 panel.scrollTop=0
}
document.addEventListener('click',e=>{
 if(current?.el.id==="Backgrounds"&&e.target.closest(".bg_example")&&!e.target.closest(".bg_button,.menu_button")){wallpaper(true);const btn=panel.querySelector(".gd-band button");if(btn)btn.textContent="恢复花园底图"}
})
mode(true)
const samples=[['均衡','创意','精确'],[],['默认','小说','对话'],['当前世界书','无'],['跟随系统','简体中文'],['花园','素纸'],['已启用','已停用'],['洛宁','访客'],['旁白','索朗日']]
const api=[['连接配置','',['默认配置','写作配置']],['API 类型','#main_api',['聊天补全','文本补全']],['来源','#chat_completion_source',['OpenAI','自定义']],['API 密钥','',['••••••••']],['模型','#model_openai_select',['gpt-4o','gpt-4o-mini']]]
let status='演示模式'
function row(label,value,fn){
 const r=document.createElement('button');r.className='gd-row'
 const val=document.createElement('span');val.textContent=value;r.append(label,val);panel.lastElementChild.append(r)
 if(fn)r.onclick=fn;else r.disabled=true
 return r
}
function show(i){
 detach()
 page=i;panel.inert=false;toggle.textContent='×';toggle.setAttribute('aria-expanded','true')
 panel.innerHTML=`<section><div class="gd-cap">${i<0?'SETTINGS':'<button aria-label="返回">‹</button>'+(i===1?'API CONNECTIONS':'GARDEN')}</div><div class="gd-band">${i<0?'设置':i===1?'API 配置':names[i]}</div></section>`
 if(i<0){
 names.forEach((n,k)=>{const r=row(n,'›',()=>demo||k===1?show(k):native(k));r.insertAdjacentHTML('afterbegin',svg(icons[k]))})
 if(!demo)row('原生界面','Alt + G',()=>mode(false))
 }else{
 panel.querySelector('button').onclick=()=>show(-1)
 if(i===1){
 api.forEach(([label,id,choices],k)=>{
 const src=id?$(id):null, open=$('#main_api')?.value==='openai'
 const available=demo||src&&(k===1||k===2&&open||k===4&&open&&$('#chat_completion_source')?.value==='openai')
 if(!available){row(label,k===3?'原生密钥管理 ›':'原生配置 ›',()=>native(1));return}
 const r=row(label,'',()=>{});r.lastChild.remove()
 const s=document.createElement('select');s.setAttribute('aria-label',label)
 if(demo)choices.forEach(x=>s.add(new Option(x,x)))
 else {for(const o of src.options)if(!o.disabled)s.add(new Option(o.text,o.value));s.value=src.value}
 if(k===3)s.disabled=true
 s.onchange=()=>{if(demo){choices.unshift(...choices.splice(s.selectedIndex,1));status='演示模式'}else{src.value=s.value;src.dispatchEvent(new Event('change',{bubbles:true}))}setTimeout(()=>{if(!panel.inert&&page===1&&!current)show(1)},250)}
 r.replaceWith(Object.assign(document.createElement('label'),{className:'gd-row'}));panel.lastChild.lastChild.append(label,s)
 })
 row('连接状态',demo?status:window.SillyTavern?.getContext?.()?.onlineStatus||'查看原生状态',demo?null:()=>native(1))
 if(demo){for(const label of ['保存配置','测试连接','连接'])row(label,'›',()=>{status='模拟 · '+label+'完成';show(1)})}
 else row('密钥、连接与测试','更多选项 ›',()=>native(1))
 }else{const a=samples[i];row(['生成预设','','回复格式','世界书','语言','背景','扩展','人设','角色'][i],a[0]+' ›',()=>{a.push(a.shift());if(i===5)b.classList.toggle('gd-plain');show(i)});row('预览模式','安装后打开酒馆原生面板')}
 }
 panel.scrollTop=0
}
toggle.onclick=()=>panel.inert?show(-1):close()
document.addEventListener('keydown',e=>{
 if(e.altKey&&e.code==='KeyG'&&!demo)mode(!active)
 if(e.key==='Escape'&&!panel.inert&&!$('dialog[open],.select2-container--open')&&!e.defaultPrevented){if(page>=0)show(-1);else close()}
})
document.addEventListener('pointerdown',e=>{if(!panel.inert&&!panel.contains(e.target)&&!toggle.contains(e.target)&&!current?.el.contains(e.target)&&!e.target.closest('dialog,.popup,.select2-container,.ui-widget,#toast-container,#world_popup,#character_popup,.popper,.tippy-box,#movingDivs,.menu_button'))close()})
if(demo){
 const chat=$('#chat'),stop=$('#mes_stop'),send=$('#send_but')
 let timer
 function finish(){clearInterval(timer);timer=null;stop.style.display='none';send.style.display='flex'}
 stop.onclick=finish
 function message(who,msg){
 const m=document.createElement('div');m.className='mes';const n=document.createElement('strong'),p=document.createElement('div');n.textContent=who;p.className='mes_text';p.textContent=msg;m.append(n,p);chat.append(m);chat.scrollTop=chat.scrollHeight;return p
 }
 send.onclick=()=>{
 if(timer||!input.value.trim())return
 message('洛宁',input.value);input.value='';send.style.display='none';stop.style.display='flex'
 const p=message('旁白',''),line='门外静了一会儿。雨点落在遮阳篷上，索朗日放轻了声音。\n「我把干毛巾放在门口了。」'
 let k=0;timer=setInterval(()=>{p.textContent=line.slice(0,++k);chat.scrollTop=chat.scrollHeight;if(k===line.length)finish()},68)
 }
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send.click()}}
 $('#options_button').onclick=()=>show(-1)
 $('#extensionsMenuButton').onclick=()=>{input.value+='我走到门边，轻轻转动把手。';input.focus()}
 finish();show(1)
}
// Garden frontispiece. Keep ST's original welcome entries as the source of truth.
function gardenEntrance(){
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const veil=document.createElement('div')
 veil.className='gd-bloom'
 veil.setAttribute('aria-hidden','true')
 veil.innerHTML='<div class="gd-rays"></div><div class="gd-seal"><em>G</em></div><div class="gd-bookname">花 园<small>THE GARDEN OF ALL THINGS</small></div>'
 for(let i=0;i<40;i++){
   const ray=document.createElement('i')
   ray.style.cssText='--angle:'+i*137.508+'deg;--delay:-'+(i*97%1400)+'ms;--length:'+(4+i%8)+'vmax'
   veil.firstChild.append(ray)
 }
 const splash=$('#loader.splash-screen')||$('.splash-screen:has(.splash-logo)')
 if(splash){
   splash.append(veil)
   const watcher=new MutationObserver(()=>{if(!splash.isConnected){
     watcher.disconnect()
     if(!motion.matches&&active){
       b.append(veil)
       veil.classList.add('gd-leave')
       setTimeout(()=>veil.remove(),520)
     }else veil.remove()
   }})
   watcher.observe(b,{childList:true,subtree:true})
   setTimeout(()=>{watcher.disconnect();veil.remove()},12000)
 }else if(!motion.matches){
   b.append(veil)
   veil.classList.add('gd-fast')
   setTimeout(()=>veil.remove(),1100)
 }
}
function gardenLibrary(){
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const chat=$('#chat')
 if(!chat)return
 const home=document.createElement('main')
 home.id='gd-library'
 home.setAttribute('aria-label','花园书房')
 home.hidden=true
 home.innerHTML=`
 <section class="gd-shelf"><header><small>RÉCENTS</small><h2>最近阅读</h2></header><div class="gd-list"></div><button data-act="original">全部记录与管理　↗</button></section>
 <section class="gd-feature"><div class="gd-portrait"><div class="gd-halo"></div><div class="gd-plane"><div class="gd-art"></div></div><div class="gd-dust"></div></div>
 <h1></h1><div class="gd-go"><button data-act="resume">继续阅读</button><button data-act="cards">角色库</button><button data-act="temp">临时聊天</button></div></section>
 <section class="gd-shelf gd-archive"><header><small>ARCHIVES</small><h2>存档</h2></header><div class="gd-saves"></div><div class="gd-excerpt"><small></small><p></p></div></section>`
 b.append(home)
 const q=s=>home.querySelector(s)
 const portrait=q('.gd-portrait'),plane=q('.gd-plane'),art=q('.gd-art')
 const get=(e,s)=>e.querySelector(s)?.textContent.trim()||''
 const title=e=>get(e,'.characterName')||e.dataset.avatar?.replace(/\.png$/i,'')||'未命名'
 const list=q('.gd-list'),saves=q('.gd-saves')
 let root,selected,timer,swap=0,chosen='',original=false
 const dots=q('.gd-dust')
 for(let i=0;i<20;i++){
   const d=document.createElement('i')
   d.style.cssText='left:'+((i*37)%98)+'%;top:'+((i*61)%98)+'%;animation-delay:-'+(i*.71)+'s'
   dots.append(d)
 }
 function draw(item){
   const ticket=++swap
   clearTimeout(timer)
   art.replaceChildren()
   art.dataset.letter=item?Array.from(title(item))[0]:'G'
   if(!item)return
   const preview=item.querySelector('.avatar img')?.src
   function picture(url){
     const img=new Image()
     img.decoding='async';img.alt=''
     img.onload=()=>{
       if(ticket!==swap||home.hidden||(!img.dataset.full&&art.querySelector('[data-full]')))return
       art.replaceChildren(img)
     }
     if(url!==preview)img.dataset.full='1'
     img.src=url
   }
   if(preview)picture(preview)
   const avatar=item.dataset.avatar
   if(avatar&&avatar!=='none'&&!item.classList.contains('group')){
     timer=setTimeout(()=>picture('/characters/'+encodeURIComponent(avatar)),220)
   }
 }
 function entry(parent,name,detail,action){
   const button=document.createElement('button')
   const text=document.createElement('span'),note=document.createElement('small')
   text.textContent=name;text.title=name;note.textContent=detail
   button.append(text,note);button.onclick=action;parent.append(button)
   return button
 }
 function highlight(parent,button){
   for(const el of parent.children)el.setAttribute('aria-pressed',String(el===button))
 }
 function pick(item,btn){
   selected=item;highlight(saves,btn)
   const count=get(item,'.counterBlock small')
   q('.gd-excerpt small').textContent=[get(item,'.chatDate'),count&&count+' 条消息',get(item,'.fileSize')].filter(Boolean).join(' · ')
   q('.gd-excerpt p').textContent=get(item,'.chatMessage').slice(0,220)
 }
 function fill(){
   const groups=new Map()
   for(const el of root.querySelectorAll('.recentChat')){
     const key=el.classList.contains('group')?'g:'+el.dataset.group:'c:'+(el.dataset.avatar||title(el))
     if(!groups.has(key))groups.set(key,[])
     groups.get(key).push(el)
   }
   list.replaceChildren();saves.replaceChildren();selected=null
   q('[data-act=temp]').hidden=!root.querySelector('.openTemporaryChat')
   q('[data-act=resume]').hidden=!groups.size
   q('.gd-excerpt small').textContent='';q('.gd-excerpt p').textContent=''
   if(!groups.size){
     q('h1').textContent='从角色库开始';draw(null)
     list.textContent='暂无最近阅读';return
   }
   let first
   groups.forEach((items,key)=>{
     const lead=items[0]
     const choose=()=>{
       chosen=key;highlight(list,button)
       q('h1').textContent=title(lead);draw(lead);saves.replaceChildren()
       for(const item of items){
         const link=entry(saves,item.dataset.file||title(item),get(item,'.chatDate'),()=>pick(item,link))
         if(item===lead)pick(item,link)
       }
       saves.scrollTop=0
     }
     const button=entry(list,title(lead),[get(lead,'.chatDate'),items.length+' 份记录'].filter(Boolean).join(' · '),choose)
     if(!first||key===chosen)first=choose
   })
   first()
 }
 function syncHome(){
   const next=chat.querySelector(':scope > .welcomePanel')
   if(next!==root){root=next;original=false}
   home.hidden=!root||original||!active
   b.classList.toggle('gd-reading-room',!home.hidden)
   if(home.hidden){clearTimeout(timer);swap++;art.replaceChildren();return}
   fill()
 }
 const watch=new MutationObserver(()=>{if((chat.querySelector(':scope > .welcomePanel')||null)!==(root||null))syncHome()})
 watch.observe(chat,{childList:true})
 new MutationObserver(()=>{if(b.classList.contains('gd-on')!==active)return
   if(root&&home.hidden===active&&!original)syncHome()
 }).observe(b,{attributes:true,attributeFilter:['class']})
 home.onclick=e=>{
   const key=e.target.closest('[data-act]')?.dataset.act
   if(key==='cards'){show(-1);native(8)}
   if(key==='resume'&&selected?.isConnected)selected.click()
   if(key==='temp')root?.querySelector('.openTemporaryChat')?.click()
   if(key==='original'){original=true;syncHome()}
 }
 const back=document.createElement('button')
 back.id='gd-back-library';back.textContent='返回花园书房'
 back.onclick=()=>{original=false;syncHome()}
 $('#sheld').prepend(back)
 let frame=0,x=0,y=0
 function move(a,b){
   if(motion.matches||home.hidden)return
   x=Math.max(-1,Math.min(1,a));y=Math.max(-1,Math.min(1,b))
   if(!frame)frame=requestAnimationFrame(()=>{
     frame=0
     plane.style.transform='translate3d('+x*22+'px,'+y*14+'px,0) rotateY('+x*12+'deg) rotateX('+(-y*8)+'deg)'
     dots.style.transform='translate('+x*36+'px,'+y*25+'px)'
   })
 }
 home.onpointermove=e=>{
   const touch=e.pointerType!=='mouse'
   if(touch&&!portrait.contains(e.target))return
   const r=(touch?portrait:home).getBoundingClientRect()
   move((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1)
 }
 home.onpointerleave=home.onpointercancel=()=>move(0,0)
 portrait.onpointerdown=e=>{if(e.pointerType!=='mouse')portrait.setPointerCapture(e.pointerId)}
 portrait.onpointerup=e=>{if(e.pointerType!=='mouse')move(0,0)}
 syncHome()
}
if(!demo){gardenEntrance();gardenLibrary()}
})()

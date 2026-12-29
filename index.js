(()=>{
const $=s=>document.querySelector(s), b=document.body,demo=b.hasAttribute('data-garden-demo')
if($('#gd-bar')||!$('#send_form'))return
let gardenVariant='day'
const basePrefs={loadingRing:true,pageHead:true,chatTitle:true,midFace:true,midName:true,roleSize:0,personaSize:0,bookTitle:'SILLY TAVERN',tabIcon:'classic',plainActions:true,softFields:true,menuIcons:false,wideHeader:false,widePages:false,wall:false,width:0,size:0,spacing:0,ink:"#31231e",quote:"#823d45",glass:false,blur:12,wash:68,paper:64,nightcn:'#efd59f',nighten:'#c8af80',quality:'fine',cn:'#782337',en:'#782337',first:true,offscreen:true,rotate:true,release:false,scripts:false}
const settingsEvent='gd-pref-change',limits={roleSize:[10,36],personaSize:[10,36],width:[40,100],size:[12,32],spacing:[120,300],blur:[0,24],wash:[0,100],paper:[0,100]}
const profiles={}
const gardenNames={day:'花园·昼',night:'花园·夜',linen:'花园·素',blanc:'花园·白'}
const composerKey='garden-ui:mobile-composer'
let paired=false
try{paired=localStorage.getItem(composerKey)==='paired'}catch{}
for(const variant of Object.keys(gardenNames)){
 const defaults={...basePrefs}
 if(variant==='night')Object.assign(defaults,{ink:'#f4e7cc',quote:'#efd59f',cn:defaults.nightcn,en:defaults.nighten})
 if(variant==='linen')Object.assign(defaults,{ink:'#252420',quote:'#745e40',cn:'#201f1b',en:'#595347'})
 if(variant==='blanc')Object.assign(defaults,{ink:'#191919',quote:'#555555',cn:'#191919',en:'#191919'})
 const prefs={...defaults}
 const key='garden-ui:preferences:v8:'+variant
 try{
   const old=JSON.parse(localStorage.getItem('garden-ui:preferences'))||{}
   const saved=JSON.parse(localStorage.getItem(key))||(['linen','blanc'].includes(variant)?{}:{...old,wall:localStorage.getItem('garden-ui:wallpaper')==='1',...(variant==='night'?{cn:old.nightcn,en:old.nighten}:{})})
   for(const k of Object.keys(defaults)){
     const v=saved[k]
     if(k==='tabIcon'){
       if(['classic','st','ss'].includes(v))prefs[k]=v
       else if(saved.stIcon===false)prefs[k]='ss'
       continue
     }
     if(k==='bookTitle'){
       if(typeof v==='string'&&v.trim()&&v.trim()!=='THE GARDEN OF ALL THINGS')prefs[k]=v.trim().slice(0,60)
     }else if(limits[k]){
       if(Number.isInteger(v)&&v>=limits[k][0]&&v<=limits[k][1])prefs[k]=v
     }else if(typeof defaults[k]==='boolean'?typeof v==='boolean':k==='quality'?['fine','balanced','light'].includes(v):typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))prefs[k]=v
   }
 }catch{}
 profiles[variant]={prefs,defaults,key}
}
let {prefs,defaults}=profiles.day
function typeset(){
 b.classList.toggle('gd-role-size',!!prefs.roleSize)
 b.classList.toggle('gd-persona-size',!!prefs.personaSize)
 const book=$('#gd-home')
 if(book&&book.textContent!==prefs.bookTitle)book.textContent=prefs.bookTitle
 // Keep touch widths literal. On desktops taper the side margins below 1500px.
 const width=b.classList.contains('gd-on')&&prefs.width
 b.classList.toggle('gd-manual-width',!!width)
 if(width){
   b.style.setProperty('--gd-manual-width',width+'vw')
   b.style.setProperty('--gd-margin-ratio',String((100-width)/100))
 }else{
   b.style.removeProperty('--gd-manual-width')
   b.style.removeProperty('--gd-margin-ratio')
 }
 for(const [key,unit] of [['size','px'],['roleSize','px'],['personaSize','px'],['spacing','']]){
   const prop='--gd-text-'+key
   if(!prefs[key]||!b.classList.contains('gd-on'))b.style.removeProperty(prop)
   else b.style.setProperty(prop,(key==='spacing'?prefs[key]/100:prefs[key])+unit)
 }
}
function chapterText(id,timer,count){
 const parts=[]
 if(/^\d+$/.test(id))parts.push('第 '+id.padStart(3,'0')+' 楼')
 const secs=parseFloat(timer)
 if(Number.isFinite(secs)&&secs>=0){
   const m=Math.floor(secs/60),s=+(secs%60).toFixed(1)
   parts.push((m?m+' 分 ':'')+s+' 秒')
 }
 if(/^\d+$/.test(count))parts.push(Number(count).toLocaleString('en-US')+' Token')
 return parts.join('  ·  ')
}
// Measure only the native chat portrait. Never resize the image or inspect message HTML.
const faceSizes=window.ResizeObserver&&new ResizeObserver(entries=>{
 for(const entry of entries){
   const face=entry.target,row=face.closest("#chat > .mes")
   if(!row?.hasAttribute('data-gd-head')||!row.isConnected)continue
   const height=Math.ceil(entry.borderBoxSize?.[0]?.blockSize??face.offsetHeight)
   if(height)row.style.setProperty('--gd-face-height',height+'px')
 }
})
let chapterKey='',chapterWatch
function chapters(){
 const on=prefs.pageHead&&b.classList.contains('gd-on'),chat=$('#chat')
 const key=String(on)+':'+prefs.midFace
 b.classList.toggle('gd-no-title',!prefs.chatTitle)
 b.classList.toggle('gd-mid-face',prefs.midFace)
 b.classList.toggle('gd-mid-name',prefs.midName)
 if(!chat||chapterKey===key)return
 chapterKey=key
 chapterWatch?.disconnect()
 faceSizes?.disconnect()
 if(!on){
   chat.querySelectorAll(':scope > .mes[data-gd-head]').forEach(n=>{
     n.style.removeProperty('--gd-face-height');n.removeAttribute('data-gd-head');n.querySelector(':scope > .gd-floret')?.remove()
   })
   return
 }
 function draw(row){
   if(row?.parentElement!==chat||!row.matches('.mes'))return
   const wrap=row.querySelector(':scope > .mesAvatarWrapper')
   if(!wrap)return
   const face=wrap.querySelector(':scope > .avatar > img')||wrap.querySelector(':scope > .avatar')
   if(face&&prefs.midFace)faceSizes?.observe(face)
   const read=s=>wrap.querySelector(s)?.textContent.trim()||''
   const label=chapterText(row.getAttribute('mesid')||read('.mesIDDisplay').replace('#',''),read('.mes_timer'),read('.tokenCounterDisplay').replace(/t$/i,''))
   let flower=row.querySelector(':scope > .gd-floret')
   if(!flower){
     flower=document.createElement('button')
     flower.type='button';flower.className='gd-floret'
     flower.setAttribute('aria-expanded','false')
     row.dataset.gdHead=''
     row.append(flower)
   }
   const info=label||'暂无记录'
   if(flower.dataset.info!==info){
     flower.dataset.info=info
     flower.setAttribute('aria-label','消息详情，'+info)
   }
 }
 chapterWatch=new MutationObserver(records=>{
   if(actionTray&&!actionTray.isConnected)dismissTray()
   const rows=new Set()
   for(const r of records){
     if(r.target===chat){
       for(const n of r.removedNodes){
         const face=n.querySelector?.(':scope > .mesAvatarWrapper > .avatar > img')||n.querySelector?.(':scope > .mesAvatarWrapper > .avatar')
         if(face)faceSizes?.unobserve(face)
       }
       for(const n of r.addedNodes)if(n.nodeType===1)rows.add(n)}
     else if(r.type==='attributes'||r.target.classList?.contains('mes'))rows.add(r.target)
     else if(r.target.matches?.('.mesIDDisplay,.mes_timer,.tokenCounterDisplay'))rows.add(r.target.parentElement?.parentElement)
   }
   rows.forEach(draw)
 })
 Array.from(chat.children).forEach(draw)
 chapterWatch.observe(chat,{childList:true,subtree:true,attributes:true,attributeFilter:['mesid']})
}
// Keep the actual ST actions in place, including their native delegated handlers.
let actionTray
function dismissTray(){
 const tray=actionTray
 if(!tray)return
 actionTray=null
 if(tray.matches(':popover-open'))tray.hidePopover()
 tray.classList.remove('gd-action-tray')
 tray.removeAttribute('popover')
 for(const k of ['--gd-x','--gd-y','--gd-tray-width'])tray.style.removeProperty(k)
}
function messageTools(event){
 if(!b.classList.contains('gd-on'))return
 const flower=event.target.closest('#chat > .mes > .gd-floret')
 if(flower){
   flower.setAttribute('aria-expanded',String(flower.getAttribute('aria-expanded')!=='true'))
   return
 }
 const hint=event.target.closest('#chat > .mes > .mes_block > .ch_name > .mes_buttons > .extraMesButtonsHint')
 if(!hint){
   if(actionTray?.contains(event.target)){
     const clicked=actionTray
     setTimeout(()=>{if(actionTray===clicked)dismissTray()},0)
   }
   return
 }
 const tray=hint.parentElement.querySelector(':scope > .extraMesButtons')
 if(!tray?.showPopover||b.classList.contains('expandMessageActions')||tray.classList.contains('visible'))return
 if(tray.matches(':popover-open')){event.stopPropagation();dismissTray();return}
 if(tray.hasAttribute('popover'))return
 const box=hint.getBoundingClientRect()
 tray.setAttribute('popover','manual')
 tray.classList.add('gd-action-tray')
 actionTray=tray
 try{
   tray.style.setProperty('--gd-tray-width',Math.min(innerWidth-20,480,hint.closest('.mes').clientWidth-12)+'px')
   tray.showPopover()
   const x=Math.max(8,Math.min(innerWidth-tray.offsetWidth-8,box.right-tray.offsetWidth+36))
   const y=box.bottom+8+tray.offsetHeight<innerHeight?box.bottom+8:Math.max(8,box.top-8-tray.offsetHeight)
   tray.style.setProperty('--gd-x',x+'px')
   tray.style.setProperty('--gd-y',y+'px')
   event.stopPropagation()
 }catch{dismissTray()}
}
$('#chat')?.addEventListener('click',messageTools)
document.addEventListener('pointerdown',e=>{
 if(actionTray&&!actionTray.contains(e.target)&&!actionTray.parentElement?.querySelector('.extraMesButtonsHint')?.contains(e.target))dismissTray()
},true)
document.addEventListener('keydown',e=>{if(actionTray&&e.key==='Escape'){dismissTray();e.stopPropagation()}},true)
$('#chat')?.addEventListener('scroll',dismissTray,{passive:true})
window.addEventListener('resize',dismissTray)
// Local visual overrides. Never import CSS, native settings or extension switches.
const paintFields={
 bar:['顶栏底色','paper'],left:['左侧 · 书名','en'],middle:['中间 · 日期和时间','en'],right:['右侧 · 角色名','en'],menu:['菜单图标','wine'],
 back:['页面底色','back'],shelf:['书房侧栏','paper'],panel:['设置面板','paper'],popup:['弹窗与菜单','paper'],
 type:['界面文字','ink'],muted:['次要文字','muted'],accent:['强调色与操作','wine'],line:['分隔线','edge'],control:['控件底色','control'],hover:['悬停与选中','hover'],
 dock:['手机底栏颜色','#ffffff'],chat:['阅读区底色','back'],send:['输入框底色','paper'],input:['输入文字','ink'],icons:['输入栏按钮','wine'],divider:['消息分隔花与线','wine'],
 role:['角色名字颜色','wine'],persona:['人设名字颜色','wine'],userWave:['书房 · 人设波形','#b66978'],botWave:['书房 · 角色波形','#c6995d']
}
const sharedLook=['ink','quote','cn','en','roleSize','personaSize','width','size','spacing','wideHeader','widePages','midFace','midName','pageHead','chatTitle','bookTitle','glass','blur','wash','paper','plainActions','softFields','menuIcons']
const hexColor=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)
const skinKey=k=>'garden-ui:look:v1:'+k
function validHeader(v){return typeof v==='string'&&v.length<=400000&&/^data:image\/(webp|jpeg);base64,[a-z0-9+/]+=*$/i.test(v)}
const homeWeights=new Map([[400,'常规'],[500,'中等'],[600,'半粗（默认）'],[700,'粗体']])
const barSizes={leftSize:'左侧书名',middleSize:'中间日期与时间',rightSize:'右侧名称'}
const duskDefaults={duskBase:'#211e22',duskPaper:68,duskWash:68,duskBlur:0,duskInk:'#f4eee7',duskQuote:'#86bbd9'}
const duskLabels={duskBase:'夜读底色',duskPaper:'正文底色浓度',duskWash:'两侧遮罩',duskBlur:'背景模糊',duskInk:'夜读正文',duskQuote:'引语与斜体'}
function cleanLook(data){
 const out={}
 for(const k of Object.keys(paintFields))if(hexColor(data?.[k]))out[k]=data[k]
 for(const k of Object.keys(barSizes))if(Number.isInteger(data?.[k])&&data[k]>=10&&data[k]<=28)out[k]=data[k]
 for(const key of ['pill','dockOn'])if(data?.[key]===true)out[key]=true
 if(data?.dusk===true)out.dusk=true
 for(const [key,def] of Object.entries(duskDefaults)){
   const v=data?.[key]
   if(typeof def==='string'?hexColor(v):Number.isInteger(v)&&v>=0&&v<=(key==='duskBlur'?24:100))out[key]=v
 }
 if(homeWeights.has(data?.homeWeight))out.homeWeight=data.homeWeight
 if(Number.isInteger(data?.fade)&&data.fade>=0&&data.fade<=100)out.fade=data.fade
 if(['modern','book'].includes(data?.font))out.font=data.font
 if(['pink','green','white','pearl','mist','slate','blueFlower','blueStone','clear','custom'].includes(data?.art))out.art=data.art
 if(typeof data?.image==='string'&&data.image.length<=400000&&/^data:image\/(webp|jpeg);base64,[a-z0-9+/]+=*$/i.test(data.image))out.image=data.image
 if(Array.isArray(data?.images)&&data.images.length<=6&&data.images.every(validHeader))out.images=data.images.slice()
 if(out.image){out.images=[out.image];delete out.image}
 if(Number.isInteger(data?.slot)&&data.slot>=0&&data.slot<out.images?.length)out.slot=data.slot
 if(out.art==='custom'&&!out.images?.length)delete out.art
 return out
}
for(const [k,p] of Object.entries(profiles)){
 p.look={}
 try{p.look=cleanLook(JSON.parse(localStorage.getItem(skinKey(k))))}catch{}
}
function paintLook(look){
 b.classList.toggle('gd-pill',!!look.pill)
 b.classList.toggle('gd-dock',!!look.dockOn)
 const used=[]
 for(const k of Object.keys(paintFields)){
   const prop='--gd-paint-'+k
   if(look[k]){used.push(k);b.style.setProperty(prop,look[k])}
   else b.style.removeProperty(prop)
 }
 b.dataset.gdPaint=used.concat(Object.keys(barSizes).filter(k=>look[k])).join(' ')
 b.dataset.gdTitleTone=prefs.cn===defaults.cn?'auto':'custom'
 b.classList.toggle('gd-modern',look.font?look.font==='modern':gardenVariant==='blanc')
 for(const key of Object.keys(barSizes)){
   if(look[key])b.style.setProperty('--gd-'+key,look[key]+'px')
   else b.style.removeProperty('--gd-'+key)
 }
 if(look.homeWeight)b.style.setProperty('--gd-home-weight',String(look.homeWeight))
 else b.style.removeProperty('--gd-home-weight')
 const fade=look.fade||0
 const preset={day:'pink',night:'green',linen:'white',blanc:'pearl'}
 b.dataset.gdTexture=fade===100?'clear':look.art||(fade?preset[gardenVariant]:gardenVariant==='blanc'?'pearl':'auto')
 if(fade&&fade<100&&look.art!=='clear'){
   b.style.setProperty('--gd-art-alpha',String((100-fade)/100))
   b.style.setProperty('--gd-fade',fade+'%')
 }else{
   b.style.removeProperty('--gd-art-alpha')
   b.style.removeProperty('--gd-fade')
 }
 if(look.art==='custom')b.style.setProperty('--gd-local-image','url("'+look.images[look.slot||0]+'")')
 else b.style.removeProperty('--gd-local-image')
}
function readTypography(data){
 const result={}
 for(const k of sharedLook){
   const v=data?.[k]
   if(v===undefined)continue
   const valid=limits[k]?Number.isInteger(v)&&(v===defaults[k]||v>=limits[k][0]&&v<=limits[k][1]):
     k==='bookTitle'?typeof v==='string'&&v.trim()&&v.length<=60:
     typeof defaults[k]==='boolean'?typeof v==='boolean':hexColor(v)
   if(!valid)throw Error('方案中的排版数值无效')
   result[k]=v
 }
 return result
}
async function headerImage(file){
 if(!/^image\/(jpeg|webp|png)$/i.test(file.type)||file.size>8*1024*1024)throw Error('请选择 8 MB 以内的 JPG、PNG 或 WebP')
 const img=new Image(),url=URL.createObjectURL(file)
 try{
   img.src=url;await img.decode()
   if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>24000000)throw Error('图片过大，请先裁剪')
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
   const scale=Math.min(1,1440/img.naturalWidth,900/img.naturalHeight)
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
   ctx.drawImage(img,0,0,canvas.width,canvas.height)
   for(const q of [.88,.7,.48]){
     let value=canvas.toDataURL('image/webp',q)
     if(!value.startsWith('data:image/webp;'))value=canvas.toDataURL('image/jpeg',q)
     if(value.length<=400000)return value
   }
   throw Error('图片细节过多，请裁剪后重试')
 }finally{URL.revokeObjectURL(url)}
}
function paintReading(look){
 const on=gardenVariant==='blanc'&&look.dusk===true
 b.classList.toggle('gd-dusk',on)
 b.classList.toggle('gd-glass',on||prefs.glass)
 for(const [key,def] of Object.entries(duskDefaults)){
   const prop='--gd-'+key
   if(!on){b.style.removeProperty(prop);continue}
   let value=look[key]??def
   if(key==='duskBase')value=value.slice(1).match(/../g).map(x=>parseInt(x,16)).join(',')
   else if(typeof def==='number')value+=key==='duskBlur'?'px':'%'
   b.style.setProperty(prop,value)
 }
}
function palette(){
 paintLook(profiles[gardenVariant||'day'].look)
 chapters()
 b.style.setProperty('--gd-cn',prefs.cn);b.style.setProperty('--gd-en',prefs.en)
 typeset()
 for(const k of ['ink','quote'])b.style.setProperty('--gd-'+k+'-text',prefs[k])
 b.classList.toggle('gd-full-cap',prefs.wideHeader)
 b.classList.toggle('gd-wide-pages',prefs.widePages)
 b.classList.toggle('gd-plain-actions',prefs.plainActions)
 b.classList.toggle('gd-soft-fields',prefs.softFields)
 b.classList.toggle('gd-paired',paired)
 b.classList.toggle('gd-menu-icons',prefs.menuIcons)
 b.classList.toggle('gd-wall',prefs.wall)
 b.dataset.gdQuality=prefs.quality
 paintReading(profiles[gardenVariant||'day'].look)
 for(const key of ['blur','wash','paper'])b.style.setProperty('--gd-read-'+key,prefs[key]+(key==='blur'?'px':'%'))
}
palette()
function commitPref(k,v){
 prefs[k]=v;palette()
 if(k==='tabIcon')gardenTabIcon(active)
 if(k==='loadingRing'&&gardenVariant){
   const c=window.SillyTavern?.getContext?.()
   if(c?.powerUserSettings){
     installGardenSplash(c,gardenVariant)
     c.saveSettingsDebounced?.()
   }
 }
 try{localStorage.setItem(profiles[gardenVariant||'day'].key,JSON.stringify(prefs))}catch{}
 if(['quality','first','offscreen','rotate','release','scripts'].includes(k))b.dispatchEvent(new CustomEvent(settingsEvent,{detail:k}))
}
function preferences(sectionToOpen=''){
 detach();page=9
 panel.innerHTML='<section><div class="gd-cap"><button aria-label="返回设置">‹</button>PERFORMANCE</div><div class="gd-band">性能管理</div></section>'
 panel.querySelector('button').onclick=()=>show(-1)
 const host=panel.firstChild
 const variant=gardenVariant||'day',profile=profiles[variant],look=profile.look
 const notify=(msg,error=false)=>{
   if(window.toastr)window.toastr[error?'error':'info'](msg,undefined,{escapeHtml:true})
   else window.alert(msg)
 }
 function saveLook(){
   try{localStorage.setItem(skinKey(variant),JSON.stringify(look));return true}
   catch{notify('浏览器空间不足，当前外观未保存。请先导出方案。',true);return false}
 }
 function lookSection(title){
   const h=document.createElement('div');h.className='gd-band';h.textContent=title;host.append(h)
 }
 const styleNow=getComputedStyle(b),baseValues=new Map()
 function fallback(key){
   if(key==='en')return prefs.en
   if(key==='wine'&&look.accent)return look.accent
   if(!baseValues.has(key))baseValues.set(key,styleNow.getPropertyValue(key==='wine'?'--wine':'--gd-'+key).trim())
   const raw=baseValues.get(key)
   return hexColor(raw)?raw:({ink:'#392b25',back:'#fff3ec',paper:'#f4eade',muted:'#755f51',edge:'#bf9d84',wine:'#782337'})[key]||key
 }
 function colorCode(swatch,name,reset){
   const code=document.createElement('input')
   code.type='text';code.spellcheck=false;code.autocomplete='off';code.autocapitalize='off'
   code.setAttribute('aria-label',name+' 色值')
   code.value=swatch.value
   code.onchange=()=>{
     const raw=code.value.trim().replace(/^#/,'')
     if(!code.value.trim()&&reset){reset();return}
     const value='#'+(/^[a-f0-9]{3}$/i.test(raw)?raw.replace(/./g,c=>c+c):raw)
     if(!hexColor(value)){
       notify('请输入三位或六位十六进制色值，例如 #fff 或 #82705A',true)
       if(reset)reset(false)
       else code.value=swatch.value
       return
     }
     swatch.value=value.toLowerCase()
     swatch.oninput();swatch.onchange()
   }
   code.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();code.blur()}}
   return code
 }
 function colors(keys){
   for(const k of keys.split(' ')){
     const [name,base]=paintFields[k],line=document.createElement('div'),swatch=document.createElement('input'),reset=document.createElement('button')
     line.className='gd-row gd-pref gd-color-row'
     swatch.type='color';swatch.setAttribute('aria-label',name)
     const hex=colorCode(swatch,name,(clear=true)=>clear?update(''):refresh())
     if(k==='dock')line.classList.add('gd-mobile-composer')
     reset.type='button';reset.textContent='↺';reset.setAttribute('aria-label','恢复'+name)
     function refresh(){
       swatch.value=look[k]||fallback(base);hex.value=look[k]||'';hex.placeholder='跟随'
       reset.disabled=!look[k]
     }
     function update(v){
       if(v)look[k]=v;else delete look[k]
       paintLook(look);saveLook();refresh()
     }
     swatch.oninput=()=>{hex.value=swatch.value;b.style.setProperty('--gd-paint-'+k,swatch.value);b.dataset.gdPaint=Array.from(new Set([...Object.keys(look),k])).join(' ')}
     swatch.onchange=()=>update(swatch.value)
     reset.onclick=()=>update('');refresh();line.append(name,hex,swatch,reset);host.append(line)
   }
 }
 function pickFile(accept,run){
   const file=document.createElement('input');file.type='file';file.accept=accept
   file.onchange=async()=>{
     if(!file.files[0])return
     try{await run(file.files[0])}catch(err){notify(err.message||'无法读取文件',true)}
   }
   file.click()
 }
 function stillHere(){return host.isConnected&&profile===profiles[gardenVariant]&&page===9}
 function lookSlider(key,label){
   const fade=key==='fade',field=document.createElement('label'),slider=document.createElement('input'),out=document.createElement('output')
   field.className='gd-slider';slider.type='range'
   // Leftmost font step restores the original responsive rules.
   slider.min=fade?0:9;slider.max=fade?100:28;slider.value=look[key]??slider.min
   slider.setAttribute('aria-label',label)
   function display(){
     out.textContent=fade?slider.value+'%':slider.value==='9'?'自动':slider.value+' px'
     slider.setAttribute('aria-valuetext',out.textContent)
   }
   slider.oninput=()=>{
     if(slider.value===slider.min)delete look[key]
     else look[key]=Number(slider.value)
     display();paintLook(look)
   }
   slider.onchange=()=>{slider.oninput();saveLook()}
   display();field.append(label,out,slider);host.append(field)
 }
 function artwork(){
   lookSection('标题底图')
   const line=document.createElement('label'),select=document.createElement('select'),preview=document.createElement('div')
   line.className='gd-row gd-pref';select.setAttribute('aria-label','标题底图')
   function sync(){
     select.replaceChildren()
     for(const [v,label] of [['auto','跟随主题'],['pink','粉色石纹'],['green','绿色石纹'],['white','暖白'],['pearl','珍珠灰'],['mist','雾蓝织纹'],['slate','暮蓝炭纹'],['blueFlower','雾蓝花饰石纹'],['blueStone','雾蓝素石纹'],['clear','透明']])select.add(new Option(label,v))
     look.images?.forEach((_,i)=>select.add(new Option('我的图片 '+(i+1),String(i))))
     select.value=look.art==='custom'?String(look.slot||0):look.art||'auto'
   }
   sync();line.append('底图样式',select);host.append(line)
   preview.className='gd-art-sample';preview.textContent='标题预览';host.append(preview)
   lookSlider('fade','底图透明度')
   function editArt(fn){
     const prior={...look}
     fn()
     if(!saveLook()){
       for(const k of Object.keys(look))delete look[k]
       Object.assign(look,prior)
     }
     sync();paintLook(look)
   }
   select.onchange=()=>editArt(()=>{
     if(select.value==='auto')delete look.art
     else if(/^\d+$/.test(select.value)){look.slot=Number(select.value);look.art='custom'}
     else look.art=select.value
   })
   row('添加本地图片','添加',()=>pickFile('image/png,image/webp,image/jpeg',async file=>{
     if(look.images?.length>=6)throw Error('每个主题最多保留六张图片，请先移除一张')
     const image=await headerImage(file)
     if(!stillHere())return
     editArt(()=>{look.images=[...(look.images||[]),image];look.slot=look.images.length-1;look.art='custom'})
   }))
   row('移除当前图片','移除',()=>{
     if(look.art!=='custom')return notify('请先选择一张本地图片')
     if(confirm('移除当前选中的本地图片？'))editArt(()=>{
       look.images=look.images.filter((_,i)=>i!==(look.slot||0))
       delete look.slot
       if(!look.images.length){delete look.images;delete look.art}
     })
   })
   const note=document.createElement('p');note.className='gd-note';note.textContent='每个主题可逐张添加最多六张图片，实际数量取决于浏览器空间。导出方案会包含所有图片。';host.append(note)
 }
 function schemes(){
   lookSection('外观方案')
   const snapshot=()=>({format:'garden-look-1',look:{...look},text:Object.fromEntries(sharedLook.map(k=>[k,prefs[k]]))})
   function replace(next,text){
     const prior=snapshot()
     const assign=(p,t)=>{for(const k of Object.keys(look))delete look[k];Object.assign(look,p);Object.assign(prefs,t)}
     assign(next,text)
     try{
       localStorage.setItem(profile.key,JSON.stringify(prefs))
       localStorage.setItem(skinKey(variant),JSON.stringify(look))
     }catch{
       assign(prior.look,prior.text)
       try{localStorage.setItem(profile.key,JSON.stringify(prefs))}catch{}
       throw Error('无法保存方案，请检查浏览器存储空间')
     }
     palette();preferences('外观方案')
   }
   row('导出当前外观','保存',()=>{
     const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:'application/json'}))
     link.href=url;link.download=gardenNames[variant]+'-外观.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
   })
   row('导入外观方案','选择文件',()=>pickFile('.json,application/json',async file=>{
     if(file.size>2600000)throw Error('方案文件过大')
     let doc
     try{doc=JSON.parse(await file.text())}catch{throw Error('无法读取外观方案，请选择有效的 JSON 文件')}
     if(doc?.format!=='garden-look-1'||!doc.look||!doc.text)throw Error('请选择花园 UI 导出的外观方案')
     const next=cleanLook(doc.look),text=readTypography(doc.text)
     if(!Object.keys(text).length||Object.keys(doc.look).some(k=>!(k==='image'&&validHeader(doc.look.image))&&!Object.hasOwn(next,k)))throw Error('方案颜色或底图格式无效')
     for(let i=0;i<(next.images?.length||0);i++){
       const [type,bytes]=next.images[i].split(',')
       next.images[i]=await headerImage(new Blob([Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))],{type:type.slice(5,-7)}))
     }
     if(stillHere()&&confirm('将覆盖「'+gardenNames[variant]+'」当前外观。已导出要保留的方案吗？'))replace(next,text)
   }))
   row('恢复当前主题外观','恢复',()=>{
     if(confirm('恢复「'+gardenNames[variant]+'」的颜色、底图和排版？自定义图片将移除。')){
       try{replace({},Object.fromEntries(sharedLook.map(k=>[k,defaults[k]])))}catch(err){notify(err.message,true)}
     }
   })
   const hint=document.createElement('p');hint.className='gd-note';hint.textContent='当前主题自动保存。可导出多份方案，也可切换到另一主题后导入。仅替换外观与排版，保留性能、手机输入栏布局和酒馆数据。';host.append(hint)
 }
 function option(k,name,type='checkbox',note=''){
   const lang=k

   const label=document.createElement(type==='color'?'div':'label'),input=document.createElement(type==='select'?'select':'input')
   label.className='gd-row gd-pref';input.dataset.pref=k;input.setAttribute('aria-label',name)
   if(type==='select'){
     for(const [key,text] of (k==='tabIcon'?[['classic','经典 ST'],['st','旧版 ST'],['ss','交叠 SS']]:[['fine','精致'],['balanced','均衡'],['light','轻盈']]))input.add(new Option(text,key))
   }else input.type=type
   if(type==='checkbox')input.checked=prefs[k];else input.value=prefs[k]
   input.onchange=()=>commitPref(k,type==='checkbox'?input.checked:input.value)
   if(type==='color'){
     label.className+=' gd-color-row'
     const hex=colorCode(input,name)
     input.oninput=()=>{
       hex.value=input.value
       b.style.setProperty('--gd-'+lang+(['ink','quote'].includes(lang)?'-text':''),input.value)
     }
     label.append(name,hex,input)
   }else label.append(name,input)
   host.append(label)
   if(note){const hint=document.createElement('p');hint.textContent=note;hint.className='gd-note';host.append(hint)}
   return input
 }
 function readingStyle(){
   if(variant!=='blanc'){lightReading(host);return}
   const mode=document.createElement('select'),line=document.createElement('label')
   const light=document.createElement('div'),dark=document.createElement('div')
   line.className='gd-row gd-pref'
   mode.setAttribute('aria-label','阅读配色')
   mode.add(new Option('默认白','white'));mode.add(new Option('暮蓝夜读','dusk'))
   line.append('阅读配色',mode)
   light.className=dark.className='gd-reading-options'
   host.append(line,light,dark)
   lightReading(light)
   const sample=document.createElement('div')
   sample.className='gd-dusk-sample'
   sample.innerHTML='暮色落在窗台上。<q>今晚读到哪里了？</q>'
   dark.append(sample)
   const inputs=new Map()
   function refresh(){
     light.hidden=!!look.dusk;dark.hidden=!look.dusk
     mode.value=look.dusk?'dusk':'white'
     for(const [key,update] of inputs)update(look[key]??duskDefaults[key])
     paintReading(look)
   }
   const snapshot=()=>Object.fromEntries(['dusk',...Object.keys(duskDefaults)].map(k=>[k,look[k]]))
   let saved=snapshot()
   function persist(){
     if(saveLook())saved=snapshot()
     else for(const [k,v] of Object.entries(saved)){
       if(v===undefined)delete look[k]
       else look[k]=v
     }
     refresh()
   }
   mode.onchange=()=>{if(mode.value==='dusk')look.dusk=true;else delete look.dusk;persist()}
   for(const [key,name] of Object.entries(duskLabels)){
     const color=typeof duskDefaults[key]==='string',unit=key==='duskBlur'?' px':'%'
     const field=document.createElement(color?'div':'label'),input=document.createElement('input')
     const out=color?colorCode(input,name):document.createElement('output')
     field.className=color?'gd-row gd-pref gd-color-row':'gd-slider'
     input.type=color?'color':'range';input.setAttribute('aria-label',name)
     if(!color){input.min=0;input.max=key==='duskBlur'?24:100}
     field.append(name,out,input);dark.append(field)
     function display(v){
       if(color){out.value=v;return}
       out.textContent=v+unit
       input.setAttribute('aria-valuetext',out.textContent)
     }
     inputs.set(key,v=>{input.value=String(v);display(v)})
     input.oninput=()=>{
       look[key]=color?input.value:Number(input.value)
       display(look[key]);paintReading(look)
     }
     input.onchange=()=>{input.oninput();persist()}
   }
   const reset=document.createElement('button')
   reset.type='button';reset.className='gd-row';reset.textContent='恢复暮蓝夜读默认值　↺'
   reset.onclick=()=>{for(const key of inputs.keys())delete look[key];persist()}
   dark.append(reset);refresh()
 }
 function lightReading(container){
   const block=document.createElement('div')
   block.className='gd-reading-options'
   const label=document.createElement('label'),choice=document.createElement('select')
   label.className='gd-row';choice.setAttribute('aria-label','正文样式')
   choice.add(new Option('原版','original'));choice.add(new Option('雾面','glass'))
   choice.value=prefs.glass?'glass':'original'
   label.append('正文样式',choice);container.append(label,block)
   choice.onchange=()=>{commitPref('glass',choice.value==='glass');block.hidden=!prefs.glass}
   block.hidden=!prefs.glass
   block.innerHTML='<p class="gd-note">使用酒馆背景。中央只模糊底图，两侧保持清晰。遮罩越高，背景越淡。手机竖屏时两侧较窄。</p>'
   const controls=[]
   for(const [key,name,max,unit] of [['blur','正文背景模糊',24,' px'],['wash','两侧遮罩',100,'%'],['paper','正文底色浓度',100,'%']]){
     const field=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
     field.className='gd-slider';input.type='range';input.min='0';input.max=max
     input.value=prefs[key];input.dataset.pref=key;input.setAttribute('aria-label',name)
     const preview=()=>{
       out.textContent=input.value+unit
       input.setAttribute('aria-valuetext',out.textContent)
       b.style.setProperty('--gd-read-'+key,input.value+(unit==='%'?'%':'px'))
     }
     preview();input.oninput=preview
     input.onchange=()=>{preview();commitPref(key,Number(input.value))}
     field.append(name,out,input);block.append(field);controls.push(input)
   }
   const reset=document.createElement('button')
   reset.className='gd-row';reset.textContent='恢复雾面默认值　↺'
   reset.onclick=()=>{for(const input of controls){input.value=defaults[input.dataset.pref];input.onchange()}}
   block.append(reset)
 }
 panel.querySelector('.gd-cap').lastChild.textContent='PERSONALIZATION'
 panel.querySelector('.gd-band').textContent='个性化'
 host.insertAdjacentHTML('beforeend','<p class="gd-note">正在编辑 · '+themeLabel(gardenNames[gardenVariant]||gardenNames.day)+'</p>')
 const fontLine=document.createElement('label'),fontSelect=document.createElement('select')
 fontLine.className='gd-row gd-pref';fontSelect.setAttribute('aria-label','界面字体')
 for(const [v,label] of [['auto','跟随主题'],['book','经典衬线'],['modern','现代无衬线']])fontSelect.add(new Option(label,v))
 fontSelect.value=look.font||'auto'
 fontSelect.onchange=()=>{if(fontSelect.value==='auto')delete look.font;else look.font=fontSelect.value;paintLook(look);saveLook()}
 fontLine.append('界面字体',fontSelect);host.append(fontLine)
 const weightLine=document.createElement('label'),weightSelect=document.createElement('select')
 weightLine.className='gd-row gd-pref';weightSelect.setAttribute('aria-label','主页按钮字重')
 for(const [value,label] of homeWeights)weightSelect.add(new Option(label,String(value)))
 weightSelect.value=String(look.homeWeight??600)
 weightSelect.onchange=()=>{
   const prior=look.homeWeight,value=Number(weightSelect.value)
   if(value===600)delete look.homeWeight
   else look.homeWeight=value
   if(!saveLook()){
     if(prior===undefined)delete look.homeWeight
     else look.homeWeight=prior
     weightSelect.value=String(prior??600)
   }
   paintLook(look)
 }
 weightLine.append('主页按钮字重',weightSelect);host.append(weightLine)
 option('wideHeader','设置页通栏纹理','checkbox','开启后，设置首页的中英文标题共用一张底图，顶部保留窄边。')
 option('widePages','子页通栏纹理','checkbox','同步应用到十个设置子页，独立于设置首页。')
 option('plainActions','简约文字操作栏','checkbox','操作按钮与加号去掉底框，关闭后恢复原样。')
 option('softFields','轻色搜索与下拉框','checkbox','淡底细线标记可选区域，关闭后恢复原样。')
 option('tabIcon','浏览器标签页图标','select')
 function composerChoice(key,name,phoneOnly=false){
   const line=document.createElement('label'),control=document.createElement(phoneOnly?'input':'select')
   line.className='gd-row gd-pref'+(phoneOnly?' gd-mobile-composer':'')
   control.setAttribute('aria-label',name)
   if(phoneOnly)control.type='checkbox'
   else{
     control.add(new Option('经典','classic'))
     control.add(new Option('细边圆角','pill'))
   }
   function sync(){
     if(phoneOnly)control.checked=!!look[key]
     else control.value=look[key]?'pill':'classic'
   }
   control.onchange=()=>{
     const prior=look[key]
     if(phoneOnly?control.checked:control.value==='pill')look[key]=true
     else delete look[key]
     if(!saveLook()){if(prior)look[key]=prior;else delete look[key]}
     sync();paintLook(look)
   }
   sync();line.append(name,control);host.append(line)
 }
 composerChoice('pill','输入框样式')
 composerChoice('dockOn','手机底栏纯色背景',true)
 colors('dock')
 const mobile=option('mobileComposer','手机输入栏','select')
 mobile.closest('label').classList.add('gd-mobile-composer')
 mobile.replaceChildren(new Option('上下排列','stacked'),new Option('左右并排','paired'))
 mobile.value=paired?'paired':'stacked'
 mobile.onchange=()=>{
   paired=mobile.value==='paired'
   b.classList.toggle('gd-paired',paired)
   try{localStorage.setItem(composerKey,mobile.value)}catch{}
 }
 option('loadingRing','启动加载圆环','checkbox','下次加载时生效。使用花园默认启动样式时显示，跟随当前主题保存。')
 option('menuIcons','输入栏菜单图标','checkbox','显示聊天菜单和魔法棒菜单中的图标。')
 host.insertAdjacentHTML('beforeend','<div class="gd-band">正文排版</div>')
 const desktop=matchMedia('(pointer:fine)').matches
 const autoValues=()=>({width:Math.round((desktop?Math.min(810/innerWidth,.94):innerWidth<=680 ? .96:innerWidth<=1260?Math.min(760/innerWidth,.88):Math.min(810/innerWidth,.54))*100),size:innerWidth<=680?16:17,roleSize:18,personaSize:18,spacing:198})
 const automatic=autoValues()
 for(const [key,name,unit] of [['width','正文宽度','%'],['size','正文字号',' px'],['roleSize','角色名字字号',' px'],['personaSize','人设名字字号',' px'],['spacing','行间距',' 倍']]){
   const field=document.createElement('label'),slider=document.createElement('input'),out=document.createElement('output')
   field.className='gd-slider';slider.type='range';slider.dataset.pref=key
   slider.min=limits[key][0];slider.max=limits[key][1];slider.value=prefs[key]||automatic[key]
   const responsive=desktop&&key==='width'
   if(responsive)slider.min=39
   slider.setAttribute('aria-label',name)
   function display(){
     const raw=Number(slider.value)
     if(responsive)out.textContent=prefs.width?'宽屏基准 '+raw+'%':'自动'
     else out.textContent=(prefs[key]?'':'自动 · ')+(key==='spacing'?(raw/100).toFixed(2):raw)+unit
     slider.setAttribute('aria-valuetext',out.textContent)
   }
   const value=()=>responsive&&slider.value==='39'?0:Number(slider.value)
   if(responsive&&!prefs.width)slider.value=39
   slider.oninput=()=>{prefs[key]=value();typeset();display()}
   slider.onchange=()=>{commitPref(key,value());display()}
   display();field.append(name,out,slider);host.append(field)
   if(responsive)host.insertAdjacentHTML('beforeend','<p class="gd-note">滑到最左恢复自动宽度。手动设置以宽屏为基准，缩小窗口时会自动收窄两侧留白。</p>')
 }
 colors('role persona')
 option('ink','普通文字','color');option('quote','引号文字','color')
 row('恢复正文默认值','↺',()=>{
   const pos=panel.scrollTop
   delete look.role;delete look.persona;saveLook()
   for(const k of ['width','size','roleSize','personaSize','spacing','ink','quote'])commitPref(k,defaults[k])
   preferences();panel.querySelectorAll('.gd-section-link')[1]?.click();panel.scrollTop=pos
 })
 host.insertAdjacentHTML('beforeend','<div class="gd-band">消息页眉</div>')
 option('chatTitle','聊天顶部角色标题')
 option('pageHead','消息排版','checkbox','点击分隔线的小花查看楼层、生成耗时和本条 Token 数，再点收起。仅显示已记录的数据。')
 option('midFace','头像居中','checkbox','关闭后头像靠左。')
 option('midName','人名居中','checkbox','关闭后人名靠左。')
 host.insertAdjacentHTML('beforeend','<div class="gd-band">阅读背景</div>')
 readingStyle()
 host.insertAdjacentHTML('beforeend','<div class="gd-band">标题颜色</div>')
 const title=option('bookTitle','左上角书名','text','最多 60 个字符，清空后恢复默认书名。')
 title.maxLength=60;title.placeholder=defaults.bookTitle
 title.onchange=()=>{title.value=title.value.trim()||defaults.bookTitle;commitPref('bookTitle',title.value)}
 title.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();title.blur()}}
 const cn=option('cn','中文标题','color'),en=option('en','英文标题','color')
 row('恢复标题原色','↺',()=>{for(const input of [cn,en]){const k=input.dataset.pref;input.value=defaults[k];input.oninput();input.onchange()}})
 lookSection('顶栏配色');colors('bar left middle right menu')
 lookSection('顶栏字号')
 for(const [key,label] of Object.entries(barSizes))lookSlider(key,label)
 host.insertAdjacentHTML('beforeend','<p class="gd-note">滑到最左恢复自动字号。窄屏会按原布局隐藏日期或右侧名称。</p>')
 lookSection('界面配色');colors('back panel popup type muted accent line control hover')
 lookSection('书房与聊天配色');colors('shelf userWave botWave chat divider send input icons')
 artwork();schemes()
 host.insertAdjacentHTML('beforeend','<div class="gd-band">性能管理</div>')
 option('quality','画面模式','select','精致保留细腻花瓣和高清封面。均衡降低帧率。轻盈停用花瓣、视差和角色预读。')
 option('first','进聊天优先显示末屏')
 option('offscreen','减少屏幕外正文绘制','checkbox','仅处理普通文字。若翻页出现跳动，可关闭这两项。')
 option('rotate','旋转屏幕后恢复位置')
 option('release','回收闲置大卡','checkbox','仅回收本次见过摘要的非当前大卡。依赖完整卡片的扩展建议保持关闭。')
 const script=option('scripts','缓存大型脚本序列化','checkbox',typeof JSON.rawJSON==='function'?'仅用于酒馆助手的大型脚本。与其他保存扩展冲突时请关闭。':'当前浏览器不支持 JSON.rawJSON。')
 if(typeof JSON.rawJSON!=='function'||typeof WeakRef!=='function'){script.disabled=true;script.checked=false}
 if(classic){panel.scrollTop=0;return}
 // Personalization uses the same chapter rows, keeping its existing inputs.
 const groups=new Map()
 let section='界面与控件'
 for(const node of Array.from(host.children).slice(2)){
   if(node.classList.contains('gd-band')){section=node.textContent;node.remove();continue}
   if(!groups.has(section))groups.set(section,[])
   groups.get(section).push(node)
 }
 const back=host.querySelector('button')
 const nav=document.createElement('nav');nav.className='gd-chapters'
 host.children[1].after(nav)
 function openSection(active){
   nav.replaceChildren()
   for(const [name,items] of groups){
     for(const node of items)node.classList.toggle('gd-omit',active!==name)
     if(active&&name!==active)continue
     const btn=document.createElement('button')
     btn.type='button';btn.className='gd-section-link';btn.textContent=name
     btn.setAttribute('aria-expanded',String(!!active))
     btn.onclick=()=>openSection(active?'':name);nav.append(btn)
   }
   back.onclick=active?()=>openSection(''):()=>show(-1)
   back.setAttribute('aria-label',active?'返回分类':'返回设置')
   panel.scrollTop=0
 }
 openSection(groups.has(sectionToOpen)?sectionToOpen:'')
}
const icons=['M3 6h5m4 0h9M3 12h12m4 0h2M3 18h3m4 0h11M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0','M10 14l4-4m-6 1-3 3a4 4 0 0 0 6 6l3-3m2-4 3-3a4 4 0 0 0-6-6l-3 3','M2 8V5h11v3M7.5 5v14m-3 0h6M15 11h7m-7 4h7m-7 4h7','M2 4q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1zM12 5v15','M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 20q0-7 8-7t8 7z','M2 4h20v16H2zM2 17l7-7 6 6 3-3 4 4M18 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0','M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10','M9 5H2v16h20V5h-7M10 2h4v5h-4zM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 18q4-6 8 0','M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 20q0-6 7-6t7 6zM16 5a3 3 0 1 1 0 6m1 3q6 0 6 6h-5']
const names='参数 接口 格式 世界书 用户 背景 扩展 人设 角色'.split(' '),refs=['#leftNavDrawerIcon','#API-status-top','.drawer-icon.fa-font','#WIDrawerIcon','.drawer-icon.fa-user-cog','.drawer-icon.fa-panorama','.drawer-icon.fa-cubes','.drawer-icon.fa-face-smile','#rightNavDrawerIcon']
const svg=p=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="'+p+'"/></svg>'
b.insertAdjacentHTML('beforeend',`<div id="gd-paper"></div><header id="gd-bar"><div id="gd-home">SILLY TAVERN</div><span></span><small></small><button id="gd-toggle" aria-label="设置" aria-expanded="false">☰</button></header><aside id="gd-panel" inert aria-label="设置"></aside><button id="gd-return">返回</button>`)
const panel=$('#gd-panel'),toggle=$('#gd-toggle'),input=$('#send_textarea')
let page=-1,active=true
if(!demo)$('#sheld')?.insertAdjacentHTML('afterbegin','<div id="gd-title" hidden></div>')
function clock(){
 if(document.hidden||!active)return
 const t=new Date()
 $('#gd-bar span').textContent=t.toLocaleDateString('fr-FR',{day:'2-digit',month:'long',year:'numeric'})+'　·　'+t.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})
 const c=window.SillyTavern?.getContext?.()
 if(!demo&&$('#gd-title')){const t=$('#gd-title');t.hidden=!c?.name2;t.textContent=c?.name2||''}
 $('#gd-bar small').textContent=demo?'☂　Aubervilliers　7°C':c?.name2||'SillyTavern'
}
clock();setInterval(clock,2500)
function close(){detach();panel.inert=true;toggle.textContent='☰';toggle.setAttribute('aria-expanded','false')}
let viewportRestore
function fitGarden(on){
 if(!on){
   viewportRestore?.();viewportRestore=null
   return
 }
 if(viewportRestore||demo)return
 const phone=matchMedia('(pointer:coarse) and (max-width:1000px)')
 const root=document.documentElement
 let undo
 function syncViewport(){
   if(!phone.matches){
     undo?.();undo=null
     return
   }
   if(undo)return
   const meta=$('meta[name="viewport"]')||document.createElement('meta')
   const created=!meta.isConnected,prior=meta.getAttribute('content')
   // Keep host flags such as viewport-fit and interactive-widget.
   const flags=(prior||'').split(/[,;]/).map(v=>v.trim()).filter(v=>v&&!/^(?:width|initial-scale|minimum-scale|maximum-scale|user-scalable)\s*=/i.test(v))
   const next=['width=device-width','initial-scale=1','minimum-scale=1','maximum-scale=1','user-scalable=no',...flags].join(', ')
   meta.name='viewport';meta.content=next
   if(created)document.head.append(meta)
   root.classList.add('gd-phone-view')
   root.scrollLeft=0;b.scrollLeft=0
   undo=()=>{
     root.classList.remove('gd-phone-view')
     if(meta.content!==next)return
     if(created)meta.remove()
     else if(prior===null)meta.removeAttribute('content')
     else meta.content=prior
   }
 }
 phone.addEventListener('change',syncViewport)
 syncViewport()
 viewportRestore=()=>{phone.removeEventListener('change',syncViewport);undo?.()}
}
let restoreGardenIcon,restoreGardenPrompt
function gardenTabIcon(enabled){
 if(!enabled){restoreGardenIcon?.();restoreGardenIcon=null;return}
 const url=new URL(prefs.tabIcon==='classic'?'./tab-classic.svg?v=210':prefs.tabIcon==='st'?'./tab-st.svg?v=200':'./garden-ss.svg?v=188',import.meta.url).href
 if(restoreGardenIcon?.url===url)return
 restoreGardenIcon?.()
 const old=document.querySelector('link[rel~="icon"]')
 const link=old||document.createElement('link')
 const before=['href','type','sizes'].map(k=>[k,link.getAttribute(k)])
 if(!old)link.rel='icon'
 link.type='image/svg+xml';link.sizes='any';link.href=url
 if(!old)document.head.append(link)
 restoreGardenIcon=()=>{
   if(link.href!==url)return
   if(!old){link.remove();return}
   for(const [k,v] of before)if(v===null)link.removeAttribute(k);else link.setAttribute(k,v)
 }
 restoreGardenIcon.url=url
}
function gardenPrompt(enabled){
 if(!enabled){restoreGardenPrompt?.();restoreGardenPrompt=null;return}
 if(!input||restoreGardenPrompt)return
 const cue='输入消息…'
 const sync=()=>{
   const ready=input.getAttribute('connected_text')
   if(ready&&input.placeholder===ready&&ready!==cue)input.placeholder=cue
 }
 const watch=new MutationObserver(sync)
 watch.observe(input,{attributes:true,attributeFilter:['placeholder','connected_text']})
 sync()
 restoreGardenPrompt=()=>{
   watch.disconnect()
   if(input.placeholder===cue)input.placeholder=input.getAttribute('connected_text')||''
 }
}
function mode(v){if(v&&!gardenVariant)return
 dismissTray();dismissPicker?.();active=v;fitGarden(v);close();b.classList.toggle('gd-on',v);gardenTabIcon(v);gardenPrompt(v);chapters();typeset();b.classList.toggle('gd-native',!v&&!!gardenVariant);b.dispatchEvent(new CustomEvent(settingsEvent,{detail:'active'}))}
const end=$('#mes_stop'),right=$('#rightSendForm')
if(end&&right){
 const sync=()=>right.classList.toggle('gd-busy',getComputedStyle(end).display!=='none')
 new MutationObserver(sync).observe(end,{attributes:true,attributeFilter:['class','style','hidden']})
 b.addEventListener(settingsEvent,sync)
 sync()
}
$('#gd-return').onclick=()=>mode(true)
for(const event of ["mousedown","touchstart"])for(const node of [panel,toggle])node.addEventListener(event,e=>e.stopPropagation())
const titles=['PARAMETERS','API CONNECTIONS','FORMATTING','WORLD INFO','USER SETTINGS','BACKGROUNDS','EXTENSIONS','PERSONAS','CHARACTERS']
const ids=['left-nav-panel','rm_api_block','AdvancedFormatting','WorldInfo','user-settings-block','Backgrounds','rm_extensions_block','PersonaManagement','right-nav-panel']
let current=null
// A short-lived picker for plain selects. Leave Select2 and multiple selects intact.
let dismissPicker
function themeLabel(name){
 return Object.values(gardenNames).includes(name)?name.slice(3):name
}
function gardenPicker(select,anchor=select,models=false){
 dismissPicker?.()
 const box=document.createElement('div'),search=document.createElement('input'),list=document.createElement('div')
 box.className='gd-picker';search.type='search';search.placeholder='搜索…';search.setAttribute('aria-label','搜索选项')
 list.setAttribute('role','listbox');list.id='gd-choices';search.setAttribute('aria-controls',list.id)
 const dialog=anchor.closest('dialog[open]')
 const host=dialog||b
 box.append(search,list);host.append(box)
 // Keep the picker in the modal focus scope and above its scrolling content.
 if(dialog&&box.showPopover){
   box.popover='manual'
   box.showPopover()
 }
 const ac=new AbortController(),signal=ac.signal
 const options=()=>Array.from(select.options).filter(o=>!o.hidden&&!o.parentElement.hidden&&o.style.display!=='none'&&(!models||o.value))
 let choices=options()
 if(models){
   anchor.setAttribute('aria-expanded','true')
   const observer=new MutationObserver(()=>{
     if(!anchor.getClientRects().length||select.disabled)return end()
     choices=options();draw();place()
   })
   observer.observe(select,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','hidden','label','value']})
   signal.addEventListener('abort',()=>{observer.disconnect();anchor.setAttribute('aria-expanded','false')},{once:true})
 }
 let rows=[],cursor=-1
 function end(focus=false){
   ac.abort();box.remove();dismissPicker=null
   if(focus&&anchor.isConnected)anchor.focus({preventScroll:true})
 }
 dismissPicker=end
 function move(n,scroll=true){
   rows[cursor]?.classList.remove('gd-hit');cursor=n
   const row=rows[n];if(!row)return
   row.classList.add('gd-hit');search.setAttribute('aria-activedescendant',row.id)
   if(scroll)row.scrollIntoView({block:'nearest'})
 }
 function draw(){
   const value=search.value.trim().toLocaleLowerCase()
   list.replaceChildren();rows=[];cursor=-1
   const frag=document.createDocumentFragment()
   for(const o of choices){
     const label=select.id==='themes'?themeLabel(o.label||o.text||o.value):(o.label||o.text||'未选择'),group=o.closest('optgroup')
     if(value&&!(label+' '+(group?.label||'')).toLocaleLowerCase().includes(value))continue
     const row=document.createElement('button')
     row.type='button';row.tabIndex=-1;row.id='gd-choice-'+o.index;row.setAttribute('role','option')
     row.setAttribute('aria-selected',String(o.selected));row.textContent=label
     if(group)row.title=group.label
     row.disabled=o.disabled||!!group?.disabled
     if(!row.disabled){
       const n=rows.push(row)-1
       row.onpointermove=e=>{if(e.pointerType==='mouse'&&cursor!==n)move(n,false)}
       row.onclick=()=>{
         if(!select.contains(o)||select.disabled)return end()
         const changed=models||!o.selected
         end(true)
         if(changed){o.selected=true;for(const t of ['input','change'])select.dispatchEvent(new Event(t,{bubbles:true}))}
       }
     }
     frag.append(row)
   }
   if(!frag.childNodes.length)frag.append(models&&!choices.length?'暂无可用模型。请先连接 API，或在模型名称中手动填写。':'没有匹配项')
   list.append(frag);move(Math.max(0,rows.findIndex(r=>r.getAttribute('aria-selected')==='true')))
 }
 function place(){
   if(!anchor.isConnected||!anchor.getClientRects().length){end();return}
   const r=anchor.getBoundingClientRect(),v=window.visualViewport
   const top=v?.offsetTop||0,bottom=top+(v?.height||innerHeight),above=r.top-top,below=bottom-r.bottom
   const w=Math.min(Math.max(r.width,270),innerWidth-22)
   box.style.width=w+'px';box.style.left=Math.max(10,Math.min(r.left,innerWidth-w-10))+'px'
   const up=below<225&&above>below
   box.style.maxHeight=Math.max(120,Math.min(380,(up?above:below)-16))+'px'
   box.style.top=Math.max(top+5,Math.min(up?r.top-box.offsetHeight-4:r.bottom+4,bottom-box.offsetHeight-5))+'px'
 }
 place();draw();place();move(cursor)
 search.oninput=()=>{draw();place()}
 box.onkeydown=e=>{
   if(e.isComposing)return
   if(e.key==='Tab'){end();return}
   if(!['ArrowDown','ArrowUp','Enter','Escape'].includes(e.key))return
   e.stopPropagation();e.preventDefault()
   if(e.key==='Escape')end(true)
   else if(e.key==='Enter')rows[cursor]?.click()
   else if(rows.length)move((cursor+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length)
 }
 document.addEventListener('pointerdown',e=>{if(!box.contains(e.target))end()},{capture:true,signal})
 if(dialog)dialog.addEventListener('close',()=>end(),{signal})
 document.addEventListener('scroll',e=>{
   if(!box.contains(e.target)&&e.target.contains?.(anchor))end()
 },{capture:true,signal})
 window.addEventListener('resize',place,{signal});window.visualViewport?.addEventListener('resize',place,{signal})
 if(box.isConnected&&matchMedia('(pointer:fine)').matches)search.focus({preventScroll:true})
}
for(const kind of ['mousedown','click','keydown'])document.addEventListener(kind,e=>{
 const s=e.target.closest?.('select')
 if(!active||!s||e.defaultPrevented||s.multiple||s.size>1||s.matches(':disabled,.select2-hidden-accessible,[data-select2-id],.selectized')||!s.options.length)return
 if(s.closest('#chat,.select2-container,.choices,.ts-wrapper,[contenteditable=true],.cropper-container'))return
 if(!current?.el.contains(s)&&!s.closest('#gd-panel,dialog.popup[open],#select_chat_popup,#dialogue_popup,#character_popup,#completion_prompt_manager_popup,#floatingPrompt,#cfgConfig,#logprobsViewer,.popper-modal,#options,#extensionsMenu'))return
 if(kind==='keydown'&&(e.isComposing||!['Enter',' ','ArrowDown','ArrowUp'].includes(e.key)))return
 if(kind!=='keydown'&&e.button!==0)return
 e.preventDefault()
 if(kind!=='mousedown'){
   if(kind==='keydown')e.stopPropagation()
   gardenPicker(s)
 }
},true)

// Both views use the same portrait layers and particle painter.
function portraitLayers(){
 return '<div class="gd-portrait"><div class="gd-halo"></div><div class="gd-plane"><div class="gd-art"></div></div><div class="gd-dust"></div></div>'
}
function tiltPortrait(plane,dust,x,y){
 plane.style.transform='translate3d('+x*16+'px,'+y*11+'px,0) rotateY('+x*10+'deg) rotateX('+(-y*7)+'deg)'
 dust.style.transform='translate('+x*26+'px,'+y*18+'px)'
}
function galleryEffects(dust,low){
 let worker,local,quality
 function stop(){
   worker?.terminate();worker=null
   local?.onmessage({data:{run:false}});local=null
   dust.replaceChildren();quality=null
 }
 function start(fallback=false){
   if(quality===prefs.quality)return
   stop();quality=prefs.quality
   const fine=quality==='fine'
   const canvas=document.createElement('canvas')
   canvas.width=low?300:480;canvas.height=low?400:640
   dust.append(canvas)
   const config={kind:'init',rate:fine?(low?22:30):(low?12:18),count:fine?(low?22:36):(low?12:20),run:true}
   if(!fallback&&window.Worker&&canvas.transferControlToOffscreen){
     const retry=()=>{if(worker){stop();start(true)}}
     try{
       const url=URL.createObjectURL(new Blob(['(',gardenPainter.toString(),')()'],{type:'text/javascript'}))
       try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
       const owner=worker
       worker.onerror=()=>{if(worker===owner)retry()}
       const off=canvas.transferControlToOffscreen()
       worker.postMessage({...config,canvas:off},[off])
       return
     }catch{stop();return start(true)}
   }
   local={}
   gardenPainter(local)
   local.onmessage({data:{...config,canvas,rate:12,count:12}}).catch(stop)
 }
 return {start,stop}
}

function gardenCharacters(el,wide,size,signal){
 const list=el.querySelector('#rm_characters_block'),cards=el.querySelector('#rm_print_characters_block')
 if(!list||!cards)return ()=>{}
 const back=document.createElement('button')
 back.type='button';back.textContent='返回列表'
 back.onclick=()=>el.querySelector('#rm_button_characters')?.click()
 const tools=document.createElement('button')
 tools.type='button';tools.className='gd-gallery-tools'
 function toolsFirst(active){
   el.classList.toggle('gd-tools-first',active)
   tools.textContent=active?'卡片置顶':'管理与筛选'
   tools.setAttribute('aria-pressed',String(active))
   el.scrollTop=0
 }
 tools.onclick=()=>toolsFirst(!el.classList.contains('gd-tools-first'))
 panel.querySelector('.gd-band').append(back,tools)
 const stage=document.createElement('aside')
 stage.id='gd-gallery';stage.setAttribute('aria-hidden','true')
 stage.innerHTML=portraitLayers()+'<strong></strong><small></small>'
 b.append(stage)
 const plane=stage.querySelector('.gd-plane'),dust=stage.querySelector('.gd-dust')
 const image=stage.querySelector('.gd-art'),title=stage.querySelector('strong')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 // Keep native card images intact. Only decode visible covers, sharing the
 // selected cover with the portrait. Retire pixel buffers when out of view.
 const meta=stage.querySelector('small')
 const visible=new Set(),jobs=new Map()
 const mobile=matchMedia('(pointer:coarse), (max-width:900px)')
 let selected,frame=0,timer,shown=false,scheduled=0
 const particles=galleryEffects(dust,mobile.matches||navigator.deviceMemory<=4)
 const context=()=>window.SillyTavern?.getContext?.()
 const character=card=>{
   const id=card?.dataset.chid||card?.getAttribute('chid')
   return id?context()?.characters?.[id]:null
 }
 const retire=card=>{
   const job=jobs.get(card)
   if(!job)return
   job.abort.abort()
   if(job.canvas){job.canvas.remove();job.canvas.width=0}
   jobs.delete(card)
 }
 let revision=0,fadeTimer,thumbTimer
 function paint(card){
   if(card!==selected)return
   clearTimeout(thumbTimer)
   const token=++revision
   const canvas=jobs.get(card)?.canvas
   let next
   if(canvas){
     next=document.createElement('canvas')
     next.width=canvas.width;next.height=canvas.height
     next.getContext('2d').drawImage(canvas,0,0)
   }else{
     const thumb=card?.querySelector('.avatar img')
     if(thumb){next=thumb.cloneNode(false);next.loading='eager'}
   }
   function reveal(){
     if(token!==revision||!shown||selected!==card)return
     clearTimeout(fadeTimer)
     const previous=image.lastElementChild
     if(motion.matches||prefs.quality==='light'){
       image.replaceChildren(...(next?[next]:[]));return
     }
     // Retain the outgoing cover until the next image has decoded.
     while(image.childElementCount>1)image.firstElementChild.remove()
     if(previous){
       previous.style.setProperty('--gd-leaving',getComputedStyle(previous).opacity)
       previous.classList.add('gd-outgoing')
     }
     if(next)image.append(next)
     fadeTimer=setTimeout(()=>previous?.remove(),450)
   }
   const ready=()=>{
     if(token!==revision)return
     if(image.lastElementChild&&!motion.matches&&prefs.quality!=='light')thumbTimer=setTimeout(reveal,135)
     else reveal()
   }
   if(next?.decode)next.decode().then(ready,()=>{next=null;ready()})
   else reveal()
 }
 function effects(){
   const run=shown&&!!selected&&!document.hidden&&!motion.matches&&prefs.quality!=='light'
   stage.classList.toggle('gd-still',!run)
   if(run)particles.start()
   else{particles.stop();plane.style.transform=dust.style.transform=''}
 }
 async function load(card,job){
   const {signal}=job.abort
   try{
     const response=await fetch('/characters/'+encodeURIComponent(job.avatar),{signal,priority:card===selected?'high':'low',cache:'force-cache'})
     const blob=await gardenRead(response,(mobile.matches?10:16)*1048576)
     if(!blob||blob.size<24||signal.aborted)return
     const header=new DataView(await blob.slice(0,24).arrayBuffer())
     let width=mobile.matches?480:720
     if(header.getUint32(0)===0x89504e47){
       const w=header.getUint32(16),h=header.getUint32(20)
       if(!w||!h||h>w*5||w>h*5||w*h>(mobile.matches?14:26)*1e6)return
       width=Math.min(w,width)
     }
     if(signal.aborted)return
     const bitmap=await createImageBitmap(blob,{resizeWidth:width,resizeQuality:'high'})
     try{
       if(signal.aborted||bitmap.height>width*5||!cards.contains(card))return
       const canvas=document.createElement('canvas')
       canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.className='gd-cover-hq'
       canvas.setAttribute('aria-hidden','true')
       canvas.getContext('2d').drawImage(bitmap,0,0)
       card.querySelector('.avatar')?.append(canvas)
       job.canvas=canvas;paint(card)
     }finally{bitmap.close()}
   }catch{/* Native thumbnail remains available. */}
   finally{job.pending=false;if(!signal.aborted)queue()}
 }
 function pump(){
   scheduled=0
   if(!shown||document.hidden||navigator.connection?.saveData)return
   const limit=mobile.matches||prefs.quality==='light'?1:2
   const keep=new Set([selected,...visible].filter(card=>card&&cards.contains(card)&&character(card)?.avatar).slice(0,mobile.matches?10:20))
   for(const card of jobs.keys())if(!keep.has(card)||character(card)?.avatar!==jobs.get(card).avatar)retire(card)
   let running=Array.from(jobs.values()).filter(j=>j.pending).length
   for(const card of keep){
     if(running>=limit)break
     const avatar=character(card)?.avatar
     if(jobs.has(card)||!avatar||avatar==='none'||(prefs.quality==='light'&&card!==selected))continue
     const job={abort:new AbortController(),avatar,pending:true}
     jobs.set(card,job);running++;load(card,job)
   }
 }
 function queue(){if(!scheduled&&shown)scheduled=requestAnimationFrame(pump)}
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(changes=>{
   if(!shown)return
   for(const x of changes){
     if(x.isIntersecting&&cards.contains(x.target))visible.add(x.target)
     else visible.delete(x.target)
   }
   queue()
 },{root:el}):null
 function release(){
   revision++;clearTimeout(thumbTimer);clearTimeout(fadeTimer);particles.stop()
   clearTimeout(timer);cancelAnimationFrame(scheduled);scheduled=0
   io?.disconnect();visible.clear()
   for(const card of jobs.keys())retire(card)
   image.replaceChildren();title.textContent=meta.textContent='';selected=null
 }
 function display(card){
   if(!shown||!card||selected===card||!cards.contains(card))return
   selected=card
   const c=character(card)
   title.textContent=c?.name||card.querySelector('.ch_name')?.textContent?.trim()||''
   const hours=(Date.now()-Number(c?.date_last_chat))/3600000
   meta.textContent=c?.date_last_chat&&hours>=0?(hours<1?'最近一小时内':hours<24?Math.floor(hours)+' 小时前':Math.floor(hours/24)+' 天前')+'阅读':''
   if(!motion.matches&&prefs.quality!=='light'){
     for(const node of [title,meta]){
       node.getAnimations?.().forEach(a=>a.cancel())
       node.animate?.([{opacity:.2,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:330,easing:'ease-out'})
     }
   }
   effects();paint(card);queue()
 }
 function sync(){
   const next=!list.hidden&&getComputedStyle(list).display!=='none'
   if(next!==shown){
     shown=next;size(false);toolsFirst(false)
     b.classList.toggle('gd-gallery-open',shown)
     release()
   }
   wide.hidden=back.hidden=shown
   if(!shown)return
   const items=Array.from(cards.querySelectorAll('.character_select,.group_select'))
   for(const item of visible)if(!cards.contains(item))visible.delete(item)
   io?.disconnect()
   for(const item of items)io?.observe(item)
   if(!selected||!cards.contains(selected)||!selected.getClientRects().length){
     const id=context()?.characterId
     const item=items.find(x=>id!=null&&x.dataset.chid===String(id)&&x.getClientRects().length)||items.find(x=>x.getClientRects().length)
     if(item)display(item)
     else release()
   }
   queue()
 }
 const mo=new MutationObserver(sync)
 mo.observe(list,{attributes:true,attributeFilter:['style','class','hidden']})
 mo.observe(cards,{childList:true})
 document.addEventListener('visibilitychange',()=>{effects();queue()},{signal})
 motion.addEventListener?.('change',effects,{signal})
 b.addEventListener(settingsEvent,e=>{if(e.detail==='quality')effects()},{signal})
 cards.addEventListener('pointerleave',()=>clearTimeout(timer),{signal})
 for(const event of ['pointerover','focusin','pointerdown'])cards.addEventListener(event,e=>{
   clearTimeout(timer)
   const card=e.target.closest('.character_select,.group_select')
   if(event==='pointerover'&&e.pointerType==='mouse')timer=setTimeout(()=>display(card),110)
   else display(card)
 },{signal})
 document.addEventListener('pointermove',e=>{
   if(!shown||motion.matches||frame||prefs.quality==='light')return
   frame=requestAnimationFrame(()=>{
     frame=0
     const x=e.clientX/innerWidth*2-1,y=e.clientY/innerHeight*2-1
     tiltPortrait(plane,dust,x,y)
   })
 },{signal,passive:true})
 sync()
 const initial=requestAnimationFrame(sync)
 return ()=>{shown=false;release();cancelAnimationFrame(initial);cancelAnimationFrame(frame);mo.disconnect();stage.remove();back.remove();tools.remove();el.classList.remove('gd-tools-first');b.classList.remove('gd-gallery-open')}
}

// The native tree stays mounted. Hide only branches outside the current section,
// so the host still owns change handlers, validation, sorting and API state.
function gardenSections(i,el,wide,size,signal){
 const nav=document.createElement('nav')
 nav.className='gd-chapters';nav.setAttribute('aria-label',names[i]+'分类')
 const back=panel.querySelector('.gd-cap button'),rootBack=back.onclick
 const wall=i===5?panel.querySelector('.gd-band button'):null
 const q=s=>el.querySelector(s),all=s=>Array.from(el.querySelectorAll(s))
 const groups=new Map(),hidden=new Set(),heads=new Map()
 let selected='',lastScroll=0,queued=0,editEnd,enabled=true
 const add=(name,...nodes)=>{
   const real=nodes.filter(Boolean)
   if(!real.length)return
   if(!groups.has(name))groups.set(name,new Set())
   for(const node of real)groups.get(name).add(node)
 }
 const children=node=>Array.from(node?.children||[]).filter(x=>!x.matches('script,style,template,hr,.gd-chapters'))
 function collect(){
   groups.clear();heads.clear()
   const top=children(el)
   if(i===0){
     const presets=q('#respective-presets-block')
     for(const select of all('#respective-presets-block select[data-preset-manager-for],#settings_preset_openai,#settings_preset,#settings_preset_novel,#settings_preset_textgenerationwebui')){
       add('',select,select.nextElementSibling?.matches('.select2-container')&&select.nextElementSibling)
     }
     if(!groups.has(''))add('',presets)
     add('预设管理',presets)
     add('上下文与回复',q('#common-gen-settings-block'))
     const ranges=q('#range_block_openai')
     let advanced=false
     for(const block of children(ranges)){
       const prompt=block.matches('.inline-drawer')
       add(prompt?'快捷提示词':advanced?'采样与生成':'上下文与回复',block)
       if(block.querySelector('#stream_toggle'))advanced=true
     }
     const api=q('#main_api')||$('#main_api')
     if(api&&api.value&&api.value!=='openai'){
       groups.delete('快捷提示词');groups.delete('采样与生成')
       add('采样与生成',q('#respective-ranges-and-temps'),q('#advanced-ai-config-block'))
     }else{
       const oa=children(q('#openai_settings'))
       for(const block of oa)add(block.querySelector('#completion_prompt_manager')?'提示词':block.querySelector('#logit_bias_openai')?'词元偏置':'生成行为',block)
       if(!groups.has('提示词'))add('提示词',q('#completion_prompt_manager'))
     }
     add('操作说明',...top.filter(x=>!x.matches('.scrollableInner,.drag-grabber,#lm_button_panel_pin_div')))
   }else if(i===1){
     const main=q('#main-API-selector-block')?.parentElement
     if(!main)add('连接配置',...top)
     else{
       const profiles=top.filter(x=>x!==main&&x.querySelector('#connection_profiles'))
       add('连接配置',...profiles)
       for(const x of children(main)){
         if(x.id==='main-API-selector-block')add('接口类型与来源',x)
         else if(x.id==='openai_api'&&q('#main_api')?.value==='openai'){
           for(const node of children(x)){
             if(node.matches('h4,#chat_completion_source')||node.previousElementSibling?.id==='chat_completion_source'&&node.matches('.select2-container'))add('接口类型与来源',node)
             else if(node.matches('.inline-drawer,#ReverseProxyWarningMessage'))add('反向代理',node)
             else if(node.matches('#model_sorting_form,#prompt_post_processing_form'))add('排序与后处理',node)
             else add('模型与连接',node)
           }
         }
         else if(x.matches('#openai_api,#kobold_horde,#kobold_api,#novel_api,#textgenerationwebui_api'))add('模型与连接',x)
         else add('连接配置',x)
       }
       add('连接与密钥管理',...top.filter(x=>x!==main&&!profiles.includes(x)&&x.id!=='title_api'))
     }
   }else if(i===2){
     const wrap=q('#ContextSettings')?.parentElement
     add('模板管理',...top.filter(x=>x!==wrap))
     for(const x of children(wrap)){
       if(x.id==='ContextSettings')add('上下文模板',x)
       else if(x.id==='InstructSettingsColumn'){
         for(const y of children(x))add(y.id==='InstructSequencesColumn'?'指令序列':'指令模板',y)
       }else if(x.id==='SystemPromptColumn'){
         children(x).forEach((y,k)=>add(['系统提示词','系统提示词','停止字符串','分词器','推理设置','其他格式'][k]||'其他格式',y))
       }else add('其他格式',x)
     }
   }else if(i===4){
     add('账户与语言',...top.filter(x=>x.id!=='user-settings-block-content'))
     const parts={CharacterHandlingToggles:'角色处理',MiscellaneousToggles:'其他设置',ChatMessageHandlingToggles:'聊天与消息',AutoCompleteToggle:'自动补全',STscriptToggles:'脚本设置'}
     for(const x of children(q('#user-settings-block-content'))){
       if(x.id==='UI-Theme-Block'){
         for(const y of children(x)){
           if(y.getAttribute('name')!=='themeElements'){add('界面主题',y);continue}
           for(const z of children(y))add(({AvatarAndChatDisplay:'头像与显示',FontBlurChatWidthBlock:'字号与布局',themeToggles:'界面行为'})[z.getAttribute('name')]||'主题颜色',z)
         }
       }else{
         for(const y of children(x)){
           for(const z of y.id==='power-user-option-checkboxes'?children(y):[y])add(parts[z.getAttribute('name')]||'其他设置',z)
         }
       }
     }
   }else if(i===5){
     add('显示与管理',q('.bg-header-row-1'),q('#form_bg_upload'))
     add('背景图库',q('.bg-header-row-2'),q('#bg_tabs'),q('#bg-scroll-top'))
     for(const x of top)if(!x.matches('#bg-header-fixed,#bg_tabs,#bg-scroll-top,#form_bg_upload'))add('显示与管理',x)
   }else if(i===6){
     const wrap=q('.extensions_block')
     for(const [k,x] of children(wrap).entries()){
       if(x.matches('#extensions_settings,#extensions_settings2')){
         for(const item of children(x)){
           if(!item.childElementCount&&!item.textContent.trim())continue
           const head=item.querySelector('.inline-drawer-header,.inline-drawer-toggle,h3,h4')
           const label=((head?.querySelector('span[data-i18n]')||head?.querySelector('b,strong,[data-i18n]:not(i):not(a)'))?.textContent?.trim()||head?.textContent.trim()||item.getAttribute('aria-label')||item.id.replace(/_container$/,'')||'其他扩展').replace(/\s+/g,' ').slice(0,65)
           add(label,item)
           if(head)heads.set(item,head)
         }
       }else add(k===0?'扩展管理':'旧版 Extras API',x)
     }
     for(const x of top)if(x!==wrap)add('扩展管理',x)
   }else if(i===7){
     const left=q('.persona_management_left_column'),right=q('.persona_management_current_persona')
     add('',q('#user_avatar_block'))
     add('选择与创建',left)
     add('当前人设',q('#persona_controls'))
     for(const [k,x] of children(right).entries()){
       if(k===0||x.id==='persona_controls')continue
       add(k<6?'人设描述':'关联与锁定',x)
     }
     add('全局设置',q('.persona_management_global_settings'))
     const area=q('#persona-management-block')
     add('导入与备份',...children(area?.parentElement).filter(x=>x!==area))
   }else if(i===8){
     add('',q('#avatar_div_div'),q('#rm_button_selected_ch'))
     add('角色管理',q('#avatar-and-name-block'),q('#rm_PinAndTabs'),q('#CharListButtonAndHotSwaps'))
     add('创作者注释',q('#spoiler_free_desc'),q('#creators_note_desc_hidden'))
     add('角色描述',q('#descriptionWrapper'))
     add('开场白',q('#firstMessageWrapper'))
     for(const x of children(q('#form_create')))if(!x.matches('#avatar-and-name-block,#spoiler_free_desc,#creators_note_desc_hidden,#descriptionWrapper,#firstMessageWrapper,#hidden-divs'))add('角色管理',x)
   }
 }
 function clear(){
   for(const x of hidden)x.classList.remove('gd-omit')
   hidden.clear()
 }
 function prune(root,targets){
   for(const x of root.children){
     if(x===nav||x.classList.contains('gd-user-tools')||(i===8&&x.matches('#rm_characters_block,#rm_group_chats_block,#rm_character_import'))||x.matches('script,style,template')||targets.has(x))continue
     if(Array.from(targets).some(t=>x.contains(t)))prune(x,targets)
     else{x.classList.add('gd-omit');hidden.add(x)}
   }
 }
 function go(name){
   if(!selected)lastScroll=el.scrollTop
   editEnd?.();dismissPicker?.()
   if(b.classList.contains('gd-center'))size(false)
   selected=name;render()
   el.scrollTop=name?0:lastScroll
   if(name&&i===6){
     for(const item of groups.get(name)||[]){
       const h=heads.get(item),toggle=h?.matches('.inline-drawer-toggle')?h:h?.querySelector('.inline-drawer-toggle')
       const content=h?.closest('.inline-drawer')?.querySelector('.inline-drawer-content')
       if(toggle&&content&&getComputedStyle(content).display==='none')toggle.click()
     }
   }
 }
 function render(){
   clear();collect()
   enabled=i!==8||(!b.classList.contains('gd-gallery-open')&&!!q('#rm_ch_create_block')&&getComputedStyle(q('#rm_ch_create_block')).display!=='none')
   if(!enabled||!groups.has(selected))selected=''
   
   el.classList.toggle('gd-catalog',enabled)
   el.classList.toggle('gd-at-index',enabled&&!selected)
   el.classList.toggle('gd-prompts',i===0&&selected==='提示词')
   nav.replaceChildren();nav.hidden=!enabled
   if(i===0)wide.hidden=selected!=='提示词'
   if(wall)wall.hidden=selected!=='显示与管理'
   back.onclick=selected?()=>go(''):rootBack
   back.setAttribute('aria-label',selected?'返回分类':'返回设置')
   if(!enabled)return
   const targets=groups.get(selected)||new Set()
   prune(el,targets)
   for(const name of selected?[selected]:groups.keys()){
     if(!name)continue
     const btn=document.createElement('button')
     btn.type='button';btn.className='gd-section-link';btn.textContent=name
     btn.setAttribute('aria-expanded',String(!!selected))
     btn.onclick=()=>go(selected?'':name)
     nav.append(btn)
   }
   if(selected)el.prepend(nav)
   else el.append(nav)
   if(i===0&&selected==='上下文与回复')for(const field of all('#openai_max_tokens,#n_openai'))modelField(field)
   if(i===1&&selected)for(const field of all('#custom_model_id,#custom_model_textgenerationwebui,#generic_model_textgenerationwebui,#azure_deployment_name'))modelField(field)
 }
 const editors=new Map()
 function modelField(field){
   if(editors.has(field)){editors.get(field).sync();return}
   const box=document.createElement('div')
   box.className='gd-field-edit'
   const summary=document.createElement('button'),value=document.createElement('span')
   summary.type='button';summary.className='gd-section-link';summary.append(({azure_deployment_name:'部署名称',openai_max_tokens:'最大回复长度',n_openai:'每次生成候选数'})[field.id]||'模型名称',value)
   const sync=()=>{value.textContent=field.value||'点击输入';summary.disabled=field.disabled||field.readOnly}
   box.sync=sync;sync();box.append(summary)
   field.before(box);field.classList.add('gd-source-field')
   editors.set(field,box)
   for(const t of ['input','change'])field.addEventListener(t,sync,{signal})
   summary.onclick=()=>{
     if(box.childElementCount>1){editEnd?.();return}
     editEnd?.();sync()
     if(summary.disabled)return
     const draft=document.createElement('input'),save=document.createElement('button'),cancel=document.createElement('button')
     if(field.type==='number'){
       draft.type='number';draft.required=true
       for(const attr of ['min','max','step'])if(field.hasAttribute(attr))draft.setAttribute(attr,field.getAttribute(attr))
     }
     draft.value=field.value;draft.placeholder=field.placeholder;draft.autocomplete='off'
     draft.setAttribute('aria-label',summary.firstChild.textContent)
     if(field.hasAttribute('list'))draft.setAttribute('list',field.getAttribute('list'))
     save.type=cancel.type='button';save.textContent='保存';cancel.textContent='取消'
     const end=()=>{draft.remove();save.remove();cancel.remove();editEnd=null;sync()}
     editEnd=end;cancel.onclick=end
     save.onclick=()=>{
       if(!draft.reportValidity())return
       const next=draft.value;end()
       if(field.disabled||field.readOnly||next===field.value)return
       field.value=next
       for(const t of ['input','change'])field.dispatchEvent(new Event(t,{bubbles:true}))
       sync()
     }
     draft.onkeydown=e=>{
       if(e.isComposing)return
       if(['Enter','Escape'].includes(e.key)){e.preventDefault();e.stopPropagation();if(e.key==='Enter')save.click();else end()}
     }
     box.append(draft,save,cancel);draft.focus()
   }
 }
 el.append(nav)
 const request=()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;render()})}
 const observer=new MutationObserver(request)
 if(i===6)for(const x of all('.extensions_block,#extensions_settings,#extensions_settings2,#extensions_settings>div,#extensions_settings2>div'))observer.observe(x,{childList:true})
 if(i===8)for(const x of all('#rm_ch_create_block,#rm_characters_block'))observer.observe(x,{attributes:true,attributeFilter:['style','hidden']})
 if(i===1){
   const region=q('#main-API-selector-block')?.parentElement
   if(region)observer.observe(region,{childList:true})
   const late=new MutationObserver(changes=>{
     if(changes.some(c=>[...c.addedNodes,...c.removedNodes].some(x=>x!==nav&&x.nodeType===1)))request()
   })
   late.observe(el,{childList:true});signal.addEventListener('abort',()=>late.disconnect(),{once:true})
   q('#main_api')?.addEventListener('change',request,{signal})
   el.addEventListener('change',()=>requestAnimationFrame(()=>{for(const [x,node] of editors)node.querySelector('span').textContent=x.value||'点击输入'}),{signal})
 }
 render()
 if(i===8)request()
 return ()=>{
   observer.disconnect();cancelAnimationFrame(queued);clear();editEnd?.()
   for(const [field,node] of editors){node.remove();field.classList.remove('gd-source-field')}
   nav.remove();el.classList.remove('gd-catalog','gd-at-index','gd-prompts');back.onclick=rootBack
 }
}

// Layout is a device preference, independent of the active colour profile.
const layoutKey='garden-ui:settings-layout'
let classic=false
try{classic=localStorage.getItem(layoutKey)==='classic'}catch{}
function userToolbar(el,signal){
 const bar=document.createElement('div')
 bar.className='gd-user-tools'
 const menu=el.querySelector('#themes')
 if(menu){
   const theme=document.createElement('button'),value=document.createElement('span')
   theme.type='button';theme.className='gd-section-link'
   theme.setAttribute('aria-haspopup','listbox')
   theme.append('UI 主题',value)
   const sync=()=>{value.textContent=themeLabel(menu.selectedOptions[0]?.label||menu.value||'选择主题')}
   sync()
   theme.onclick=()=>gardenPicker(menu,theme)
   menu.addEventListener('change',sync,{signal})
   const mo=new MutationObserver(sync)
   mo.observe(menu,{childList:true})
   signal.addEventListener('abort',()=>mo.disconnect(),{once:true})
   bar.append(theme)
 }
 const swap=document.createElement('button'),hint=document.createElement('span')
 swap.type='button';swap.className='gd-section-link'
 swap.append(classic?'旧版布局':'新版布局',hint)
 hint.textContent=classic?'切换到新版':'切换到旧版'
 swap.onclick=()=>{
   if(current?.el!==el)return
   classic=!classic
   try{localStorage.setItem(layoutKey,classic?'classic':'chapters')}catch{}
   // Rebind the layout in place. Do not click the native drawer or change themes.
   const view=current
   view.dispose()
   view.dispose=gardenEditor(4,el,view.icon)
   el.scrollTop=0
   el.querySelector('.gd-user-tools button:last-child')?.focus({preventScroll:true})
 }
 bar.append(swap);el.prepend(bar)
 return ()=>bar.remove()
}

// SillyTavern sends a drawer click before selecting the linked book.
// Route that click through Garden, leaving the source button's native
// binding dialog, long press and embedded-book import untouched.
function linkWorldDrawer(i,el){
 const icon=$(refs[3]),world=document.getElementById(ids[3])
 if(!icon||!world||!$('#top-settings-holder')?.contains(world))return ()=>{}
 function route(event){
   if(!active||panel.inert||current?.el!==el||page!==i)return
   event.preventDefault()
   event.stopPropagation()
   const chapter=el.querySelector('.gd-chapters button[aria-expanded=true]')?.textContent
   const offset=el.scrollTop
   native(3)
   if(current?.el!==world)return
   const back=panel.querySelector('.gd-cap button')
   back.setAttribute('aria-label','返回'+names[i])
   back.onclick=()=>{
     native(i)
     if(current?.el!==el)return
     if(chapter)Array.from(el.querySelectorAll('.gd-chapters button')).find(x=>x.textContent===chapter)?.click()
     el.scrollTop=offset
   }
 }
 // Use a direct listener before the native parent drawer toggle.
 const jq=window.jQuery?.(icon)
 if(jq){
   jq.on('click.gardenLinkedBook',route)
   return ()=>jq.off('click.gardenLinkedBook',route)
 }
 icon.addEventListener('click',route)
 return ()=>icon.removeEventListener('click',route)
}

// Keep ST's select as the source of truth, including late provider responses.
function gardenModelButtons(el,signal){
 for(const select of el.querySelectorAll('select#model_custom_select,select#generic_model_select')){
   if(select.multiple)continue
   const trigger=document.createElement('button')
   trigger.type='button';trigger.className='gd-section-link gd-model-trigger'
   trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false')
   const sync=()=>{
     const choice=select.selectedOptions[0]
     trigger.disabled=select.disabled
     trigger.textContent=choice?.value?(choice.label||choice.value):'选择模型'
     trigger.setAttribute('aria-label','可用模型 · '+trigger.textContent)
   }
   trigger.onclick=()=>{sync();if(!select.disabled)gardenPicker(select,trigger,true)}
   select.before(trigger);sync()
   const observer=new MutationObserver(sync)
   observer.observe(select,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','selected','label','value']})
   select.addEventListener('change',sync,{signal})
   const jq=window.jQuery?.(select)
   jq?.on('change.gardenModel',sync)
   signal.addEventListener('abort',()=>{observer.disconnect();jq?.off('change.gardenModel',sync);trigger.remove()},{once:true})
 }
}
function gardenEditor(i,el,icon){
 const ac=new AbortController(),signal=ac.signal
 const pin=!el.classList.contains('pinnedOpen'),pinIcon=!icon.classList.contains('drawerPinnedOpen')
 if(pin)el.classList.add('pinnedOpen')
 if(pinIcon)icon.classList.add('drawerPinnedOpen')
 const wide=document.createElement('button')
 wide.className='gd-expand';wide.type='button';if(classic?i!==1&&i!==2:i===0||i===3)panel.querySelector('.gd-cap').append(wide)
 function size(on){
   dismissPicker?.();b.classList.toggle('gd-center',on)
   wide.setAttribute('aria-pressed',String(on));wide.innerHTML=svg(on?'M4 4H20V20H4ZM14 4V20M7 12H11M9 10L11 12L9 14':'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14')
   wide.title=on?'返回侧栏':'展开到屏幕中央'
   wide.setAttribute('aria-label',wide.title)
   window.jQuery?.(el).find('select.select2-hidden-accessible').each(function(){
     const instance=window.jQuery(this).data('select2')
     if(instance?.isOpen?.())instance.close()
   })
 }
 size(false);wide.onclick=()=>size(!b.classList.contains('gd-center'))
 const cleanup=[]
 if(i===7||i===8)cleanup.push(linkWorldDrawer(i,el))
 if(i===8)cleanup.push(gardenCharacters(el,wide,size,signal))
 el.classList.toggle('gd-classic',classic)
 cleanup.push(()=>{wide.remove();el.classList.remove('gd-classic')})
 if(i!==3&&!classic)cleanup.push(gardenSections(i,el,wide,size,signal))
 if(i===1)gardenModelButtons(el,signal)
 if(i===4)cleanup.push(userToolbar(el,signal))
 if(i===0&&classic){
   const stream=el.querySelector('#stream_toggle')?.closest('.range-block')
   const common=el.querySelector('#common-gen-settings-block')
   for(const anchor of [stream,common]){
     if(!anchor)continue
     const btn=document.createElement('button')
     btn.type='button';btn.className='gd-more'+(anchor===common?' gd-other':'')
     btn.textContent='高级生成参数';btn.setAttribute('aria-expanded','false')
     btn.onclick=()=>{
       const open=el.classList.toggle('gd-tuning')
       el.querySelectorAll('.gd-more').forEach(x=>x.setAttribute('aria-expanded',String(open)))
       if(open&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
         for(const node of [stream?.nextElementSibling?.nextElementSibling,el.querySelector('#openai_settings>div')])
           node?.animate([{opacity:.3,transform:'translateY(-4px)'},{opacity:1,transform:'none'}],{duration:155})
     }
     anchor.after(btn);cleanup.push(()=>btn.remove())
   }
   const ranges=el.querySelector('#range_block_openai')
   function sync(){
     el.classList.toggle('gd-chat-api',!!stream&&!!ranges&&getComputedStyle(ranges).display!=='none')
   }
   sync()
   if(ranges){const mo=new MutationObserver(sync);mo.observe(ranges,{attributes:true,attributeFilter:['style','class']});cleanup.push(()=>mo.disconnect())}
 }

 if(i===3){
   const list=el.querySelector('#world_popup_entries_list')
   if(list){
     const nav=document.createElement('nav');nav.className='gd-index';nav.setAttribute('aria-label','世界书条目')
     list.before(nav)
     const labels={constant:'✦ 常驻',normal:'◇ 关键词',vectorized:'⌬ 向量'}
     const previous=new Map()
     function decorate(){
       for(const opt of previous.keys())if(!list.contains(opt)){opt.textContent=previous.get(opt);previous.delete(opt)}
       for(const opt of list.querySelectorAll('select[name=entryStateSelector] option')){
         if(!labels[opt.value]||previous.has(opt))continue
         previous.set(opt,opt.textContent);opt.textContent=labels[opt.value]
       }
     }
     const fold=document.createElement('button')
     fold.type='button';fold.className='gd-fold';fold.textContent='收起条目'
     function collapse(){
       const old=selected
       selected=null
       fold.remove()
       const toggle=toggleFor(old)
       if(toggle?.classList.contains('up'))toggle.click()
       old?.classList.remove('gd-selected')
       const key=nav.children[entries.indexOf(old)]
       key?.setAttribute('aria-current','false')
       key?.setAttribute('aria-expanded','false')
       if(key){key.focus({preventScroll:true});key.scrollIntoView({block:'nearest'})}
     }
     fold.onclick=collapse
     let selected,entries=[],pending=0
     const title=x=>x.querySelector('[name=comment]')?.value?.trim()||'未命名条目'
     const toggleFor=x=>x?.querySelector('.world_entry_thin_controls .inline-drawer-toggle')
     function pick(x){
       if(!x?.isConnected||!entries.includes(x))return
       const prev=selected
       selected=x
       if(prev&&prev!==x&&prev.isConnected&&toggleFor(prev)?.classList.contains('up'))toggleFor(prev).click()
       entries.forEach((a,n)=>{
         a.classList.toggle('gd-selected',a===x)
         for(const attr of ['aria-current','aria-expanded'])nav.children[n]?.setAttribute(attr,String(a===x))
       })
       const t=toggleFor(x)
       if(t?.classList.contains('down')){
         const outlet=x.querySelector('.inline-drawer-outlet')
         if(outlet)outlet.style.display='none'
         t.click()
       }
       x.querySelector('.world_entry_form')?.prepend(fold)
       list.scrollTop=0
     }
     const stateWatch=new MutationObserver(records=>{
       for(const {target} of records){
         const button=nav.children[entries.indexOf(target)]
         button?.classList.toggle('gd-wi-off',target.classList.contains('disabledWIEntry'))
       }
     })
     function rebuild(){
       stateWatch.disconnect()
       pending=0
       entries=Array.from(list.querySelectorAll('.world_entry'))
       decorate();fold.remove();nav.replaceChildren()
       if(!entries.length||el.querySelector('#world_info_sort_order option:checked')?.dataset.rule==='custom'){
         selected=undefined;for(const x of entries)x.classList.remove('gd-selected')
         return
       }
       for(const item of entries){
         const key=document.createElement('button')
         key.classList.toggle('gd-wi-off',item.classList.contains('disabledWIEntry'))
         stateWatch.observe(item,{attributes:true,attributeFilter:['class']})
         key.type='button';key.setAttribute('aria-expanded','false');key.textContent=title(item);key.onclick=()=>{
           if(selected===item)return collapse()
           pick(item)
           const top=list.getBoundingClientRect().top-el.getBoundingClientRect().top
           if(top<0||top>el.clientHeight*.52)el.scrollTop+=top-10
         };nav.append(key)
       }
       if(selected!==null)pick(entries.includes(selected)?selected:entries.find(x=>toggleFor(x)?.classList.contains('up'))||entries[0])
     }
     function queue(){if(!pending)pending=requestAnimationFrame(rebuild)}
     const mo=new MutationObserver(queue);mo.observe(list,{childList:true})
     el.querySelector('#world_info_sort_order')?.addEventListener('change',queue,{signal})
     list.addEventListener('input',e=>{
       if(e.target.name!=='comment')return
       const x=e.target.closest('.world_entry'),key=nav.children[entries.indexOf(x)]
       if(key)key.textContent=title(x)
     },{signal})
     queue()
     cleanup.push(()=>{mo.disconnect();stateWatch.disconnect();cancelAnimationFrame(pending);nav.remove();fold.remove();for(const [opt,label] of previous)opt.textContent=label;for(const x of entries)x.classList.remove('gd-selected')})
   }
 }
 return ()=>{
   dismissPicker?.();ac.abort();for(const fn of cleanup)fn()
   if(pin)el.classList.remove('pinnedOpen')
   if(pinIcon)icon.classList.remove('drawerPinnedOpen')
   b.classList.remove('gd-center');el.classList.remove('gd-tuning','gd-chat-api')
 }
}

function detach(){
 if(!current)return
 const {el,icon,observer,owned,dispose}=current
 current=null
 observer.disconnect()
 dispose()
 el.classList.remove('gd-sheet')
 b.classList.remove('gd-detail')
 if(owned&&el.classList.contains('openDrawer')&&!el.classList.contains('pinnedOpen'))icon.click()
}
function wallpaper(on){commitPref('wall',on)}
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
 panel.querySelector('button').onclick=()=>show(-1)
 if(i===5){
  const btn=document.createElement('button')
  const refresh=()=>{btn.textContent=b.classList.contains('gd-wall')?'恢复默认底图':'显示酒馆背景'}
  btn.onclick=()=>{wallpaper(!b.classList.contains('gd-wall'));refresh()}
  refresh();panel.querySelector('.gd-band').append(btn)
 }
 b.classList.add('gd-detail')
 el.classList.add('gd-sheet')
 const owned=!el.classList.contains('openDrawer')
 const observer=new MutationObserver(()=>{
   if(current?.el===el&&!el.classList.contains('openDrawer'))close()
 })
 current={el,icon,observer,owned,dispose:gardenEditor(i,el,icon)}
 if(owned)icon.click()
 observer.observe(el,{attributes:true,attributeFilter:['class']})
 panel.scrollTop=0
}
document.addEventListener('click',e=>{
 if(current?.el.id==="Backgrounds"&&e.target.closest(".bg_example")&&!e.target.closest(".bg_button,.menu_button")){wallpaper(true);const btn=panel.querySelector(".gd-band button");if(btn)btn.textContent="恢复默认底图"}
})
if(demo||!window.SillyTavern?.getContext?.()?.powerUserSettings||!$('#themes'))mode(true)
else active=false
const samples=[['均衡','创意','精确'],[],['默认','小说','对话'],['当前世界书','无'],['跟随系统','简体中文'],['默认','素纸'],['已启用','已停用'],['洛宁','访客'],['旁白','索朗日']]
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
 panel.innerHTML=`<section><div class="gd-cap">${i<0?'SETTINGS':'<button aria-label="返回">‹</button>'+(i===1?'API CONNECTIONS':'SETTINGS')}</div><div class="gd-band">${i<0?'设置':i===1?'API 配置':names[i]}</div></section>`
 if(i<0){
 names.forEach((n,k)=>{const r=row(n,'›',()=>demo?show(k):native(k));r.insertAdjacentHTML('afterbegin',svg(icons[k]))})
 panel.firstChild.classList.add('gd-root-menu')
 const personalize=row('个性化','›',preferences)
 personalize.classList.add('gd-personalize')
 personalize.insertAdjacentHTML('afterbegin',svg('M12 3C6 3 2 7 2 12s4 9 9 9c2 0 3-1 2-3s0-3 2-3h3c3 0 4-2 4-4 0-5-5-8-10-8ZM7 11h.4M10 7.5h.4M15 7.5h.4M18 11h.4'))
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
 if(gardenVariant&&e.altKey&&e.code==='KeyG'&&!demo)mode(!active)
 if(e.key==='Escape'&&!dismissPicker&&!$('#completion_prompt_manager_popup')?.getClientRects().length&&!panel.inert&&!$('dialog[open],.select2-container--open')&&!e.defaultPrevented){if(page>=0)panel.querySelector('.gd-cap button')?.click();else close()}
})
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
// ST loads custom CSS before extensions. Paint only the native startup overlay;
// its own opacity transition and cleanup remain in charge of the handoff.
function gardenSplashCSS(variant,ring=profiles[variant].prefs.loadingRing){
 return `/* garden-ui:${variant} */
/* ST wordmark startup v2 - begin */
html body > #preloader{
 position:fixed!important;inset:0!important;width:100vw;height:100vh;height:100dvh;
 background:#e9e6df!important;color:#191815!important;
 backdrop-filter:none!important;-webkit-backdrop-filter:none!important;
 opacity:1;transition:opacity .18s ease-out
}
html body > #preloader::before,html body > #preloader::after{
 position:absolute;left:50%;top:50%;pointer-events:none
}
html body > #preloader::before{
 content:"SILLY TAVERN";white-space:nowrap;
 font:700 clamp(18px,5.4vw,32px)/1.25 Georgia,"Times New Roman","Noto Serif",serif;
 letter-spacing:.135em;padding-left:.135em;text-shadow:none;
 transform:translate(-50%,-50%)
}
html body > #preloader::after{
 content:"";width:clamp(68px,23vw,124px);height:1px;margin-top:clamp(23px,6vw,32px);
 background:linear-gradient(90deg,transparent,#88745a,transparent);
 transform:translateX(-50%);transform-origin:left center
}
@keyframes stWordmarkPulse{
 from{transform:translateX(-32%) scaleX(.64);opacity:.42}
 to{transform:translateX(-50%) scaleX(1);opacity:1}
}
@media(prefers-reduced-motion:no-preference){
 html body > #preloader::after{animation:stWordmarkPulse 1.25s ease-in-out infinite alternate}
}
/* Keep the original loader alive so ST can dismiss it on its own schedule. */
#preloader ~ dialog.popup:has(#loader.splash-screen)::backdrop{
 background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important
}
#preloader ~ dialog.popup #loader.splash-screen{
 background:transparent!important;filter:none!important;transition-property:opacity!important
}
#preloader ~ dialog.popup #loader.splash-screen::before,
#preloader ~ dialog.popup #loader.splash-screen::after{content:none!important}
#preloader ~ dialog.popup #loader.splash-screen > :is(.splash-logo,#load-spinner,.splash-message){
 clip-path:inset(50%)!important;opacity:0!important
}
body > #preloader:has(~ dialog.popup #loader.splash-screen:is([style*="opacity: 0;"],[style$="opacity: 0"])){opacity:0}
@media(prefers-reduced-motion:reduce){
 html body > #preloader{transition:none}
}
/* ST wordmark startup v2 - end */`+(ring?`
/* Garden loading ring. Keep the wordmark and its fine rule. */
@media(prefers-reduced-motion:no-preference){
 html body > #preloader{
   background:#e9e6df linear-gradient(90deg,transparent,#88745a,transparent) center calc(50% + clamp(23px,6vw,32px)) / clamp(68px,23vw,124px) 1px no-repeat!important
 }
 html body > #preloader::after{
   box-sizing:border-box;width:18px;height:18px;margin-top:clamp(42px,10vw,54px);
   border:1.5px solid #88745a40;border-top-color:#705f4a;border-radius:50%;
   background:none;transform-origin:center;animation:gdBootSpin .95s linear infinite
 }
}
@keyframes gdBootSpin{
 from{transform:translateX(-50%) rotate(0)}
 to{transform:translateX(-50%) rotate(360deg)}
}`:'')
}
// Only migrate unmodified generated CSS. Never replace hand-edited blocks.
function managedSplash(text,variant){
 if(!text||text==='/* garden-ui:'+variant+' */'||text===gardenSplashCSS(variant,true)||text===gardenSplashCSS(variant,false))return true
 if(['linen','blanc'].includes(variant)||!text.includes('/* gd-splash-v1 */'))return false
 let sum=0
 for(const ch of text)sum=(Math.imul(31,sum)+ch.charCodeAt(0))|0
 return variant==='day'?text.length===3841&&sum===-965524237:text.length===3843&&sum===-582949530
}
function installGardenSplash(c,variant){
 const pu=c.powerUserSettings,css=gardenSplashCSS(variant),prior=pu.custom_css||''
 // Upgrade only our own presets. Preserve hand-edited CSS and the native off switch.
 if(prior.trim()!==css&&managedSplash(prior.trim(),variant)){
   pu.custom_css=css
   for(const style of [$('#custom-style'),$('#gd-boot-style')]){
     if(style&&style.textContent.trim()===prior.trim())style.textContent=css
   }
   const editor=$('#customCSS')
   if(editor&&(editor.value||'').trim()===prior.trim())editor.value=css
 }
 if(pu.custom_css_enabled===false||!$('#loader.splash-screen'))return
 if($('#custom-style')?.textContent.includes('/* ST wordmark startup v2 - begin */')||$('#gd-boot-style'))return
 // First refresh after upgrading: the native style was already read from disk.
 const fallback=document.createElement('style')
 fallback.id='gd-boot-style';fallback.textContent=css
 document.head.append(fallback)
 $('#loader.splash-screen')?.closest('dialog')?.addEventListener('close',()=>fallback.remove(),{once:true})
}
// Only compact summaries cross the worker boundary. No chat bodies in persistent storage.
function gardenDigest(data){
 const rows=JSON.parse(new TextDecoder().decode(data))
 if(!Array.isArray(rows))return null
 const lines=rows.filter(r=>typeof r?.mes==='string')
 const reply=[...lines].reverse().find(r=>!r.is_system&&!r.is_user)
 const user=lines.slice(0,reply?lines.indexOf(reply):lines.length).reverse().find(r=>r.is_user)
 const bars=[]
 const step=Math.max(1,Math.ceil(lines.length/84))
 for(let i=0;i<lines.length;i+=step){
   let peak=lines[i]
   for(let j=i+1;j<Math.min(i+step,lines.length);j++)if(lines[j].mes.length>peak.mes.length)peak=lines[j]
   bars.push((peak.is_user?-1:1)*Math.min(1e6,peak.mes.length))
 }
 return {bars,count:lines.length,start:rows[0]?.create_date||lines[0]?.send_date,last:lines.at(-1)?.send_date,
   text:reply?.mes.slice(0,800),you:user?.mes.slice(0,180),name:user?.name?.slice?.(0,32)}
}
function gardenPainter(scope=self){
 let pen,timer,points=[],rate=24
 function frame(){
   const {width:w,height:h}=pen.canvas
   pen.clearRect(0,0,w,h)
   const t=performance.now()/1000
   for(const p of points){
     const a=(t*p.speed+p.phase)%1
     const x=w*(p.side+p.depth*Math.sin(t*.54+p.phase*20))
     const y=h*(.94-.86*a)
     pen.save();pen.translate(x,y);pen.rotate(p.phase*8+t*.28)
     pen.globalAlpha=.65*Math.sin(Math.PI*a);pen.fillStyle=p.color
     pen.beginPath();pen.ellipse(0,0,p.r,p.r*2.3,0,0,Math.PI*2);pen.fill();pen.restore()
   }
   timer=setTimeout(frame,1000/rate)
 }
 scope.onmessage=async({data:d})=>{
   if(d.kind==='ping'){scope.postMessage({pong:true});return}
   if(d.kind==='photo'){
     try{
       const bitmap=await createImageBitmap(d.blob,{resizeWidth:d.width,resizeQuality:'medium'})
       scope.postMessage({photo:d.id,bitmap},[bitmap])
     }catch{scope.postMessage({photo:d.id})}
     return
   }
   if(d.kind==='summary'){
     try{scope.postMessage({id:d.id,result:gardenDigest(d.body)})}catch{scope.postMessage({id:d.id,result:null})}
     return
   }
   if(d.kind==='init'){
     pen=d.canvas.getContext('2d')
     if(!pen)throw Error('Canvas unavailable')
     rate=d.rate
     points=Array.from({length:d.count},(_,i)=>({side:i%2?.8:.2,depth:.05+Math.random()*.13,
       r:1+Math.random()*2.6,color:i%3?'#bc9761':'#b46169',phase:Math.random(),speed:.08+Math.random()*.09}))
   }
   clearTimeout(timer)
   if(d.run&&pen)frame()
 }
}
async function gardenRead(response,max,keep=max){
 if(!response.ok||Number(response.headers.get('content-length'))>max){await response.body?.cancel();return}
 const reader=response.body?.getReader()
 if(!reader)return
 const pieces=[];let size=0,retained=0
 for(;;){
   const {value,done}=await reader.read()
   if(done)break
   size+=value.byteLength
   if(size>max){await reader.cancel();return}
   pieces.push(value);retained+=value.byteLength
   while(retained>keep){
     const excess=retained-keep
     if(pieces[0].byteLength>excess){pieces[0]=pieces[0].subarray(excess);retained=keep}
     else retained-=pieces.shift().byteLength
   }
 }
 return new Blob(pieces)
}
// ST returns a JSON array, not a paginated endpoint. Walk back through a bounded
// suffix, skipping escaped quotes and nested objects. Only decode whole rows.
async function gardenTail(blob,signal){
 const bytes=new Uint8Array(await blob.slice(-2097152).arrayBuffer())
 const rows=[],decode=new TextDecoder()
 let end=0,depth=0,quoted=false
 for(let i=bytes.length-1;i>=0&&rows.length<48;i--){
   if((i&65535)===0){
     if(signal.aborted)return
     await new Promise(resolve=>setTimeout(resolve,0))
   }
   const c=bytes[i]
   if(c===34){
     let j=i-1
     while(j>=0&&bytes[j]===92)j--
     if((i-j)%2===1)quoted=!quoted
     continue
   }
   if(quoted)continue
   if(c===125){if(depth++===0)end=i+1}
   else if(c===123&&--depth===0){
     if(signal.aborted)return
     const row=JSON.parse(decode.decode(bytes.subarray(i,end)))
     if(typeof row?.mes==='string')rows.push({length:(row.is_user?-1:1)*row.mes.length,send_date:row.send_date})
   }
 }
 if(!rows.length||signal.aborted)return
 rows.reverse()
 return {bars:rows.map(r=>r.length),count:rows.length,tail:true,last:rows.at(-1).send_date}
}
function gardenLibrary(){
 const chat=$('#chat')
 if(!chat)return
 const ctx=()=>window.SillyTavern?.getContext?.()||{}
 const low=/Android|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4
 const save=()=>navigator.connection?.saveData||/^(slow-)?2g$/.test(navigator.connection?.effectiveType)
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const home=document.createElement('main')
 home.id='gd-library';home.hidden=true;home.setAttribute('aria-label','最近记录')
 home.innerHTML=`
 <section id="gd-recent" class="gd-shelf"><header><small>RÉCENTS</small><h2>最近阅读 <span class="gd-total"></span><button data-act="batch">多选</button></h2></header>
 <div class="gd-list"></div><footer><button data-act="original">全部记录与管理　↗</button><button data-act="all" hidden>全选</button><button data-act="review" hidden>查看所选</button></footer></section>
 <section class="gd-feature">${portraitLayers()}
 <h1></h1><small class="gd-sub"></small><div class="gd-go"><button data-act="resume">继续阅读</button><button data-act="cards">角色库</button><button data-act="shelves" aria-expanded="false" aria-controls="gd-recent gd-archive">更多</button></div></section>
 <section id="gd-archive" class="gd-shelf gd-archive"><header><small>ARCHIVES</small><h2>存档 <button data-act="switch" hidden>切换存档</button></h2></header>
 <div class="gd-saves" hidden></div>
 <div class="gd-summary"><dl><dt>楼层</dt><dd></dd><dt>上次</dt><dd></dd><dt>开始</dt><dd></dd><dt>存档</dt><dd></dd></dl>
 <div class="gd-wave" role="img" aria-label="各楼消息长度，玫瑰色为你的发言，金色为角色发言"></div>
 <div class="gd-excerpt"><small></small><p></p><strong></strong><p></p></div></div>
 <footer><button data-act="pin">置顶</button><button data-act="rename">重命名</button><button data-act="delete">删除</button></footer></section>`
 b.append(home)
 const q=s=>home.querySelector(s),act=k=>q('[data-act="'+k+'"]')
 const art=q('.gd-art'),plane=q('.gd-plane'),portrait=q('.gd-portrait'),dust=q('.gd-dust')
 const list=q('.gd-list'),saves=q('.gd-saves'),meta=q('dl').querySelectorAll('dd'),excerpt=q('.gd-excerpt').children
 const get=(e,s)=>e.querySelector(s)?.textContent.trim()||''
 const trim=s=>String(s||'').slice(0,800).replace(/<[^>]*>|\[The (?:message|chat) is empty\]/gi,'').replace(/\s+/g,' ').trim()
 const nativeActions={pin:'.pinChat',rename:'.renameChat',delete:'.deleteChat'}
 // Keep only numeric lengths, never message content, for large open chats.
 const recentLengths=new Map()
 const summaryKey=(group,avatar,file)=>JSON.stringify([group?'group':avatar,file])
 function snapshotLengths(){
   const c=ctx(),file=c.getCurrentChatId?.()||c.chatId,avatar=c.characters?.[c.characterId]?.avatar
   if(!active||!file||(!c.groupId&&!avatar)||!Array.isArray(c.chat))return
   const key=summaryKey(c.groupId,avatar,file),rows=c.chat.slice(-48)
   const bars=rows.filter(r=>typeof r?.mes==='string').map(r=>(r.is_user?-1:1)*r.mes.length)
   recentLengths.delete(key)
   if(bars.length)recentLengths.set(key,{bars,count:bars.length,tail:true})
   if(recentLengths.size>40)recentLengths.delete(recentLengths.keys().next().value)
 }
 const events=ctx().eventTypes||{}
 for(const event of ['CHAT_CHANGED','MESSAGE_RECEIVED','MESSAGE_SENT','MESSAGE_EDITED','MESSAGE_DELETED','MESSAGE_SWIPED','GENERATION_ENDED']){
   if(events[event])ctx().eventSource?.on?.(events[event],snapshotLengths)
 }
 snapshotLengths()
 const cache=new Map(),warmed=new Set(),checks=new Set(),expanded=new Set()
 let photoId=0,root,original=false,selected,items=[],batch=false,review=false,request,warmTimer,previewTimer,photoTimer,flight,worker,serial=0,painting=false,cover='',imageRequest,frame=0,unavailable=false
 const visible=()=>!home.hidden&&!document.hidden&&panel.inert&&active&&!document.querySelector('dialog[open]')
 let monitor,waiting=false,retries=0
 function failed(){
   stopWorker()
   if(++retries>1){unavailable=true;return}
   setTimeout(()=>{if(visible())paint()},600)
 }
 function watch(){
   clearInterval(monitor);waiting=false
   monitor=setInterval(()=>{
     if(!visible()||!painting)return
     if(waiting){failed();return}
     waiting=true;worker?.postMessage({kind:'ping'})
   },5000)
 }
 function stopWorker(){
   clearInterval(monitor);waiting=false
   worker?.terminate();worker=null;painting=false;dust.replaceChildren()
 }
 function paint(){
   if(!visible()||motion.matches||prefs.quality==='light'){
     clearInterval(monitor)
     if(painting)worker?.postMessage({run:false})
     painting=false;return
   }
   if(painting||unavailable||!root?.querySelector('.recentChat')||!window.Worker||!HTMLCanvasElement.prototype.transferControlToOffscreen)return
   try{
     if(!worker){
       const url=URL.createObjectURL(new Blob([gardenDigest.toString(),'\n(',gardenPainter.toString(),')()'],{type:'text/javascript'}))
       try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
       worker.onerror=failed
       worker.onmessage=({data})=>{
         if(data.pong){waiting=false;return}
         if(data.photo!==undefined){putPhoto(data.photo,data.bitmap);return}
         if(data.id===serial&&selected&&visible()){if(data.result)apply(selected,data.result);else wave(null,'暂无法读取消息长度')}
       }
       const canvas=document.createElement('canvas')
       canvas.width=low?300:480;canvas.height=low?400:640
       const off=canvas.transferControlToOffscreen()
       dust.replaceChildren(canvas)
       const fine=prefs.quality==='fine'
       worker.postMessage({kind:'init',canvas:off,rate:fine?(low?22:30):(low?12:18),count:fine?(low?22:36):(low?12:20),run:true},[off])
     }else worker.postMessage({run:true})
     painting=true;watch()
   }catch{unavailable=true;stopWorker()}
 }
 const momentOf=v=>{
   if(!v)return null
   const m=String(v).match(/(20\d\d)[年./-](\d{1,2})[月./-](\d{1,2})(?:日)?(?:[ @T_-]+)(\d{1,2})(?:[时:.\-]|h\s*)(\d{2})/)
   if(m&&!/T.*(Z|[+-]\d\d:?\d\d)$/.test(v)&&!/[AP]M/i.test(v))return new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5])
   if(typeof v==='number'||/^\d{13}$/.test(v))return new Date(+v)
   try{const f=window.SillyTavern?.libs?.moment
     if(f){const t=f(v,['LL LT','LLL','LLLL',f.ISO_8601],f.locale(),true);if(t.isValid())return t.toDate()}
   }catch{}
   if(!/\d{4}/.test(v))return null
   const time=Date.parse(v);return Number.isFinite(time)?new Date(time):null
 }
 function ago(date,fallback){
   if(!date)return fallback||'—'
   const min=Math.floor((Date.now()-date)/60000)
   if(min<1)return '刚刚'
   return min<60?min+' 分钟前':min<1440?Math.floor(min/60)+' 小时前':min<43200?Math.floor(min/1440)+' 天前':date.toLocaleDateString('zh-CN')
 }
 function shortDate(date){
   return date?date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'—'
 }
 function read(el){
   const {avatar,group,file}=el.dataset,groupChat=el.classList.contains('group')||!!group
   const name=get(el,'.characterName')||avatar?.replace(/\.png$/i,'')||'未命名'
   const key=JSON.stringify([avatar,group,file]),count=parseInt(get(el,'.counterBlock small'),10)
   const size=get(el,'.fileSize').match(/([\d.]+)\s*([KMG]?)i?B/i)
   const bytes=size?+size[1]*1024**['','K','M','G'].indexOf(size[2].toUpperCase()):Infinity
   const date=el.querySelector('.chatDate')?.title
   return {el,key,avatar,groupChat,file,name,bytes,pinned:!!el.querySelector('.recentChatPinned,.pinChat.active'),
     stamp:key+date+count+bytes,card:groupChat?'g'+group:'a'+(avatar||name),when:ago(momentOf(date),get(el,'.chatDate')),
     floor:Number.isFinite(count)?Math.max(0,count-1):null,preview:trim(get(el,'.chatMessage:not(.empty_chat_preview)'))}
 }
 function putPhoto(id,bitmap){
   if(!bitmap)return
   try{
     if(id!==photoId||imageRequest?.signal.aborted||!visible())return
     const canvas=document.createElement('canvas')
     canvas.width=bitmap.width;canvas.height=Math.min(canvas.width*2,bitmap.height)
     const context=canvas.getContext('2d')
     if(!context)return
     context.drawImage(bitmap,0,0)
     // Keep the preview fully visible while the sharper layer fades over it.
     const preview=art.querySelector('img')
     art.append(canvas)
     if(preview&&!motion.matches&&canvas.animate){
       const fade=canvas.animate([{opacity:0},{opacity:1}],{duration:280,easing:'ease-out'})
       fade.onfinish=()=>preview.remove()
     }else preview?.remove()
   }finally{bitmap.close()}
 }
 function draw(item){
   if(cover===item.card&&art.firstChild)return
   cover=item.card;clearTimeout(photoTimer);imageRequest?.abort();art.replaceChildren()
   const id=++photoId
   art.dataset.letter=Array.from(item.name)[0]||'G'
   const preview=item.el.querySelector('.avatar img')?.src
   if(preview){const img=new Image();img.alt='';img.decoding='async';img.onerror=()=>img.remove();img.src=preview;art.append(img)}
   if(!item.avatar||item.groupChat||save()||item.avatar==='none')return
   const control=imageRequest=new AbortController()
   photoTimer=setTimeout(async()=>{
     if(!visible()||control.signal.aborted)return
     try{
       const response=await fetch('/characters/'+encodeURIComponent(item.avatar),{signal:control.signal,priority:'low',cache:'force-cache'})
       const blob=await gardenRead(response,(low?6:12)*1048576)
       if(!blob||control.signal.aborted)return
       const width=prefs.quality==='light'?240:prefs.quality==='balanced'?(low?340:480):(low?460:680)
       // Bound decoded PNG pixels as well as transfer size, even when metadata compresses well.
       if(blob.size>=24){
         const png=new DataView(await blob.slice(0,24).arrayBuffer())
         if(png.getUint32(0)===0x89504e47){
           const w=png.getUint32(16),h=png.getUint32(20)
           if(!w||!h||w*h>(low?10:24)*1e6||h>w*5||w>h*5)return
         }
       }
       if(control.signal.aborted||!visible())return
       if(worker)worker.postMessage({kind:'photo',id,blob,width})
       else putPhoto(id,await createImageBitmap(blob,{resizeWidth:width,resizeQuality:'medium'}))
     }catch{}
   },low?380:225)
 }
 function cancelReads(){
   serial++;clearTimeout(warmTimer);clearTimeout(previewTimer);request?.abort()
 }
 function warm(item){
   if(prefs.quality==='light'||item.groupChat||!item.avatar||save()||warmed.size>=(low?1:2)||warmed.has(item.avatar))return
   warmTimer=setTimeout(()=>{
     if(!visible()||selected!==item||flight||save()||warmed.size>=(low?1:2)||warmed.has(item.avatar))return
     const c=ctx(),idx=c.characters?.findIndex(v=>v?.avatar===item.avatar)
     if(idx==null||idx<0||!c.characters[idx].shallow||typeof c.unshallowCharacter!=='function')return
     warmed.add(item.avatar)
     const pending=Promise.resolve().then(()=>c.unshallowCharacter(idx)).catch(()=>{}).finally(()=>{flight=null})
     flight={avatar:item.avatar,pending}
   },low?1650:1200)
 }
 const compactHome=matchMedia('(pointer:coarse) and (max-width:1000px)')
 compactHome.addEventListener('change',()=>shelves(false))
 shelves(false)
 function summary(item){
   if(!home.classList.contains('gd-open-shelves'))return
   const id=serial
   if(cache.has(item.stamp)){apply(item,cache.get(item.stamp));return}
   if(!item.file||(!item.avatar&&!item.groupChat))return wave(null,'暂无存档详情')
   const tailOnly=(!worker&&item.bytes>245760)||item.bytes>(low?1:3)*1048576
   const key=summaryKey(item.groupChat,item.avatar,item.file)
   const remembered=recentLengths.get(key)
   if((tailOnly||save())&&remembered)return apply(item,remembered)
   if(save())return wave(null,'省流模式 · 已略过消息长度')
   if(!Number.isFinite(item.bytes)||item.bytes>4*1048576)return wave(null,'打开聊天后可查看最近消息长度')
   const unavailable=()=>{if(id===serial&&item===selected)wave(null,'暂无法读取消息长度')}
   previewTimer=setTimeout(async()=>{
     if(!visible()||id!==serial)return
     if(!ctx().getRequestHeaders)return unavailable()
     const signal=(request=new AbortController()).signal
     try{
       const body=item.groupChat?{id:item.file}:{avatar_url:item.avatar,file_name:item.file,ch_name:item.name}
       const res=await fetch(item.groupChat?'/api/chats/group/get':'/api/chats/get',{body:JSON.stringify(body),method:'POST',headers:ctx().getRequestHeaders(),signal,priority:'low'})
       const blob=await gardenRead(res,4718592,tailOnly?2097152:4718592)
       if(!blob||id!==serial)return unavailable()
       if(tailOnly||blob.size>(worker?(low?1.25:3.5)*1048576:262144)){
         const info=await gardenTail(blob,signal)
         if(!visible()||id!==serial||signal.aborted)return
         if(info)apply(item,info);else unavailable()
         return
       }
       const buf=await blob.arrayBuffer()
       if(!visible()||id!==serial)return
       if(worker)worker.postMessage({kind:'summary',id,body:buf},[buf])
       else if(buf.byteLength<=262144){const info=gardenDigest(buf);if(info)apply(item,info);else unavailable()}
       else unavailable()
     }catch{unavailable()}
   },tailOnly?950:low?680:420)
 }
 function wave(bars,note='',count=bars?.length,tail=false){
   const el=q('.gd-wave');el.replaceChildren()
   const label=note
   el.hidden=!bars?.length&&!label
   el.classList.toggle('gd-wave-note',!!label)
   el.title=label||(tail?'最近 '+count+' 条 · ':'')+'消息长度 · 玫瑰色为你，金色为角色，柱越高文字越长'+(count>bars?.length?'（分段取最长消息）':'')
   el.setAttribute('aria-label',el.title)
   if(label){el.textContent=label;return}
   if(!bars?.length)return
   const high=Math.max(1,...bars.map(Math.abs))
   const frag=document.createDocumentFragment()
   for(const v of bars){
     const bar=document.createElement('i')
     bar.title=(v<0?'你':'角色')+' · '+Math.abs(v).toLocaleString('zh-CN')+' 字符'
     bar.style.height=(5+88*Math.sqrt(Math.abs(v)/high))+'%'
     if(v<0)bar.className='gd-you'
     frag.append(bar)
   }
   el.append(frag)
 }
 function apply(item,info){
   if(item!==selected||!root?.isConnected)return
   if(info){
     cache.set(item.stamp,info)
     if(cache.size>10)cache.delete(cache.keys().next().value)
   }
   const when=ago(momentOf(info?.last),item.when)
   if(info?.last)item.button.children[1].textContent=[when,item.preview.slice(0,90)].filter(Boolean).join(' · ')
   const start=momentOf(info?.start)||momentOf(item.file?.replace(item.name,'').trim())
   meta[0].textContent=item.floor==null?'—':item.floor+' 楼'
   meta[1].textContent=when;meta[2].textContent=shortDate(start)
   meta[3].textContent=item.file||'—';meta[3].title=item.file||''
   q('.gd-sub').textContent=[item.floor==null?'':'第 '+item.floor+' 楼',when].filter(Boolean).join('　·　')
   wave(info?.bars,info&&!info.bars?.length?'暂无消息':'',info?.count,info?.tail)
   excerpt[0].textContent=info?.you?info.name||'我':''
   excerpt[1].textContent=trim(info?.you).slice(0,96)
   excerpt[2].textContent=item.name
   excerpt[3].textContent=(trim(info?.text)||item.preview||'（无文字内容）').slice(0,340)
   q('.gd-summary').scrollTop=0
 }
 function pick(item,force=false){
   if(!item||item.button.hidden||(!force&&selected===item))return
   const keepPicker=!force&&!saves.hidden&&selected?.card===item.card
   cancelReads();selected=item
   for(const row of items){
     if(row.button.matches('[aria-pressed=true]')&&row!==item)row.button.setAttribute('aria-pressed','false')
   }
   item.button.setAttribute('aria-pressed','true')
   q('h1').textContent=item.name
   act('pin').textContent=item.pinned?'取消置顶':'置顶'
   for(const [k,s] of Object.entries(nativeActions))act(k).disabled=!item.el.querySelector(s)
   const group=items.filter(x=>x.card===item.card)
   act('switch').hidden=group.length<2||batch
   if(keepPicker){
     group.forEach((r,i)=>saves.children[i]?.setAttribute('aria-pressed',String(r===item)))
   }else{
     saves.hidden=true;saves.replaceChildren()
     act('switch').textContent=group.length+' 份存档 ▾'
     for(const row of group){
       const btn=document.createElement('button')
       btn.textContent=row.file;btn.setAttribute('aria-pressed',String(row===item))
       const choose=()=>{
         if(row.child&&!batch){expanded.add(row.card);batchUI()}
         pick(row)
       }
       btn.onclick=()=>{choose();saves.hidden=true}
       saves.append(btn)
     }
   }
   apply(item);if(visible()){draw(item);summary(item);warm(item)}
 }
 function batchUI(){
   home.classList.toggle('gd-batch',batch)
   act('switch').hidden=batch||items.filter(x=>x.card===selected?.card).length<2
   if(batch)saves.hidden=true
   act('batch').textContent=batch?'完成':'多选'
   act('original').hidden=batch;act('all').hidden=act('review').hidden=!batch
   act('all').textContent=checks.size===items.length?'取消全选':'全选'
   act('review').textContent=review?'显示全部':'查看所选 ('+checks.size+')'
   act('review').disabled=!checks.size&&!review
   for(const item of items){
     item.button.hidden=batch?review&&!checks.has(item.key):item.child&&!expanded.has(item.card)
     if(item.fold){
       item.fold.hidden=batch
       item.fold.setAttribute('aria-expanded',String(expanded.has(item.card)))
       item.fold.textContent=item.count+(expanded.has(item.card)?' ▴':' ▾')
     }
     item.button.classList.toggle('gd-marked',checks.has(item.key))
   }
   if(selected?.button.hidden)pick(items.find(r=>r.card===selected.card&&!r.button.hidden)||items.find(r=>!r.button.hidden))
 }
 function fill(){
   const last=selected?.key
   const groups=new Map()
   for(const row of Array.from(root.querySelectorAll('.recentChat'),read)){
     const key=row.pinned?'p'+row.key:row.card
     if(!groups.has(key))groups.set(key,[])
     const group=groups.get(key)
     row.child=!!group.length
     group.push(row);group[0].count=group.length
   }
   items=Array.from(groups.values()).flat()
   list.replaceChildren();saves.replaceChildren();batch=review=false;checks.clear()
   q('.gd-total').textContent=items.length+' 个存档'
   act('resume').hidden=act('batch').hidden=!items.length
   q('.gd-archive').hidden=!items.length
   if(!items.length){selected=null;cover='';q('h1').textContent='从角色库开始';q('.gd-sub').textContent='';art.replaceChildren();art.dataset.letter='G';list.textContent='暂无最近阅读';return}
   for(const item of items){
     const btn=item.button=document.createElement('button')
     btn.innerHTML='<span></span><small></small><em></em>'
     btn.children[0].textContent=item.child?(item.file||item.name):(item.pinned?'✧  ':'')+item.name
     if(item.child){
       btn.className='gd-child'
       btn.hidden=!expanded.has(item.card)
     }
     btn.children[1].textContent=[item.when,item.preview.slice(0,90)].filter(Boolean).join(' · ')
     btn.children[2].textContent=item.floor==null?'':item.floor+' 楼'
     btn.title=item.file||item.name
     btn.onclick=()=>{
       if(batch&&!review){if(checks.has(item.key))checks.delete(item.key);else checks.add(item.key);batchUI()}
       pick(item)
     }

     if(item.count>1){
       const wrap=document.createElement('div'),fold=item.fold=document.createElement('button')
       wrap.className='gd-group'
       fold.className='gd-fold'
       fold.setAttribute('aria-label',item.name+'的 '+item.count+' 个存档')
       fold.onclick=()=>{
         if(expanded.has(item.card))expanded.delete(item.card);else expanded.add(item.card)
         batchUI()
       }
       wrap.append(btn,fold);list.append(wrap)
     }else list.append(btn)
   }
   pick(items.find(r=>r.key===last&&!r.button.hidden)||items[0],true);batchUI()
 }
 function shelves(open){
   home.classList.toggle('gd-open-shelves',open)
   act('shelves').textContent=open?'收起':compactHome.matches?'展开':'更多'
   act('shelves').setAttribute('aria-expanded',String(open))
   home.scrollTop=0
   if(open&&selected&&visible())summary(selected)
   else if(!open){serial++;clearTimeout(previewTimer);request?.abort()}
 }
 function syncHome(){
   const next=chat.querySelector(':scope > .welcomePanel')
   if(next!==root){root=next;original=false;cache.clear()}
   home.hidden=!root||original||!active
   b.classList.toggle('gd-reading-room',!home.hidden)
   cancelReads();imageRequest?.abort();clearTimeout(photoTimer);cover=''
   if(home.hidden){
     shelves(false)
     modals.disconnect();stopWorker();art.replaceChildren();cover=''
     if(!root){expanded.clear();items=[];list.replaceChildren();saves.replaceChildren();selected=null;cache.clear();checks.clear();wave();for(const el of excerpt)el.textContent=''}
     return
   }
   modals.observe(b,{childList:true,attributes:true,attributeFilter:['open'],subtree:true})
   home.classList.toggle('gd-paused',!visible())
   paint();fill()
 }
 new MutationObserver(()=>{if(chat.querySelector(':scope > .welcomePanel')!==root)syncHome()}).observe(chat,{childList:true})
 new MutationObserver(()=>{if(root&&!original&&home.hidden===active)syncHome()}).observe(b,{attributes:true,attributeFilter:['class']})
 function pause(){
   if(home.hidden)return
   home.classList.toggle('gd-paused',!visible())
   paint()
   if(!visible()){cancelReads();imageRequest?.abort();clearTimeout(photoTimer)}
   else if(selected){cancelReads();if(!art.querySelector('canvas'))cover='';draw(selected);summary(selected);warm(selected)}
 }
 b.addEventListener(settingsEvent,e=>{
   if(e.detail!=='quality')return
   stopWorker();cover='';art.replaceChildren()
   plane.style.transform=dust.style.transform=''
   pause()
 })
 document.addEventListener('visibilitychange',pause)
 motion.addEventListener?.('change',pause)
 new MutationObserver(pause).observe(panel,{attributes:true,attributeFilter:['inert']})
 const modals=new MutationObserver(()=>{if(!home.hidden&&home.classList.contains('gd-paused')===visible())pause()})
 home.onclick=async e=>{
   const key=e.target.closest('[data-act]')?.dataset.act
   if(!key)return
   const item=selected
   if(key==='shelves'){shelves(!home.classList.contains('gd-open-shelves'));return}
   if(key==='cards'){show(-1);native(8)}
   if(key==='resume'&&item){
     cancelReads()
     if(act('resume').disabled)return
     if(flight&&flight.avatar===item.avatar){
       act('resume').disabled=true
       await Promise.race([flight.pending,new Promise(done=>setTimeout(done,300))])
       act('resume').disabled=false
     }
     if(selected===item&&item.el.isConnected&&!home.hidden&&panel.inert)item.el.click()
   }
   if(key==='original'){original=true;syncHome()}
   if(key==='switch'){saves.hidden=!saves.hidden}
   if(key==='batch'){batch=!batch;review=false;checks.clear();batchUI()}
   if(key==='all'){review=false;if(checks.size===items.length)checks.clear();else items.forEach(it=>checks.add(it.key));batchUI()}
   if(key==='review'){review=!review;batchUI()}
   if(nativeActions[key]&&item?.el.isConnected)item.el.querySelector(nativeActions[key])?.click()
 }
 const back=document.createElement('button')
 back.id='gd-back-library';back.textContent='返回'
 back.onclick=()=>{original=false;syncHome()}
 $('#sheld').prepend(back)
 let x=0,y=0
 function move(a,b){
   if(prefs.quality==='light'||motion.matches||!visible())return
   x=Math.max(-1,Math.min(1,a));y=Math.max(-1,Math.min(1,b))
   if(!frame)frame=requestAnimationFrame(()=>{
     frame=0
     tiltPortrait(plane,dust,x,y)
   })
 }
 home.onpointermove=e=>{
   if(e.target.closest('button'))return
   const touch=e.pointerType!=='mouse'
   if(touch&&!portrait.contains(e.target))return
   const r=(touch?portrait:home).getBoundingClientRect()
   move((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1)
 }
 home.onpointerleave=home.onpointercancel=()=>move(0,0)
 portrait.onpointerdown=e=>{if(e.pointerType!=='mouse')portrait.setPointerCapture(e.pointerId)}
 portrait.onpointerup=e=>{if(e.pointerType!=='mouse')move(0,0)}
 function step(dir){
   const rows=items.filter(r=>!r.button.hidden)
   const next=rows[rows.indexOf(selected)+dir]
   if(next){pick(next);next.button.scrollIntoView({block:'nearest',behavior:'instant'})}
 }
 let finger
 list.addEventListener('touchstart',e=>{finger=e.touches[0]},{passive:true})
 list.addEventListener('touchend',e=>{
   const end=e.changedTouches[0]
   if(!finger||!end||batch)return
   const dx=end.clientX-finger.clientX,dy=end.clientY-finger.clientY
   if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy))step(dx<0?1:-1)
   finger=null
 },{passive:true})
 document.addEventListener('keydown',e=>{
   if(!visible()||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable=true]'))return
   if(home.classList.contains('gd-open-shelves')&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();step(e.key==='ArrowDown'?1:-1)}
   if(e.key==='Enter'&&e.target===b&&selected)act('resume').click()
 })
 syncHome()
}
// Only optimize static prose. No wrappers, substitutions or iframe access.
function gardenPerformance(){
 const chat=$('#chat')
 if(!chat)return
 const ctx=()=>window.SillyTavern?.getContext?.()||{}
 const idle=fn=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:1200}):setTimeout(fn,100)
 let resize,scroll,anchor,settle,release,firstEnd,epoch=0,width=innerWidth
 const messages=()=>Array.from(chat.querySelectorAll(':scope > .mes'))
 const plain='.mes_text',safe=':not(p,br,em,strong,b,i,u,s,q,blockquote,hr,ol,li,ul,del,small)'
 function clear(){
   for(const t of chat.querySelectorAll('.gd-prose'))t.classList.remove('gd-prose')
 }
 function render(first=false){
   const ticket=++epoch
   clearTimeout(firstEnd)
   if(first&&!prefs.first){
     clear()
     if(prefs.offscreen)setTimeout(()=>{if(ticket===epoch)render()},900)
     return
   }
   if(!active||!CSS.supports('content-visibility:auto')||chat.dataset.ttChatSurface==='bounded'||!(prefs.offscreen||first&&prefs.first)){clear();return}
   const rows=messages()
   if(rows.length<9){clear();return}
   const work=rows.slice(0,-3)
   for(const el of rows.slice(-3))el.querySelector(plain)?.classList.remove('gd-prose')
   let i=0
   function slice(){
     if(ticket!==epoch||!active)return
     const end=performance.now()+4
     while(i<work.length){
       const el=work[i++],t=el.querySelector(plain)
       if(t)t.classList.toggle('gd-prose',!el.matches('.last_mes,.system,.editing')&&!el.querySelector('iframe,video,canvas,details,textarea,[contenteditable=true]')&&!t.querySelector(safe))
       if(performance.now()>end){idle(slice);break}
     }
   }
   slice()
   if(first&&!prefs.offscreen)firstEnd=setTimeout(()=>{epoch++;clear()},900)
 }
 function remember(){
   if(!active||!prefs.rotate||!chat.clientHeight)return
   const top=chat.getBoundingClientRect().top+6
   const bounds=chat.getBoundingClientRect()
   const el=document.elementsFromPoint(bounds.left+bounds.width/2,top).find(m=>m.matches('#chat > .mes'))||messages().find(m=>m.getBoundingClientRect().bottom>top)
   if(!el)return
   const rect=el.getBoundingClientRect()
   anchor={el,part:(top-rect.top)/Math.max(1,rect.height),end:chat.scrollHeight-chat.clientHeight-chat.scrollTop<32}
 }
 chat.addEventListener('scroll',()=>{if(!active||!prefs.rotate)return;clearTimeout(scroll);scroll=setTimeout(remember,220)},{passive:true})
 function interrupt(){clearTimeout(resize)}
 chat.addEventListener('pointerdown',interrupt,{passive:true})
 chat.addEventListener('wheel',interrupt,{passive:true})
 window.addEventListener('resize',()=>{
   if(width===innerWidth)return
   width=innerWidth;interrupt()
   const a=anchor
   if(!active||!prefs.rotate||!a)return
   resize=setTimeout(()=>{
     if(!active||!a.el.isConnected||!chat.clientHeight||!prefs.rotate)return
     const rect=a.el.getBoundingClientRect()
     chat.scrollTop=a.end?chat.scrollHeight:chat.scrollTop+rect.top+a.part*rect.height-chat.getBoundingClientRect().top-6
   },190)
 })
 const summaries=new Map()
 function track(){
   const c=ctx()
   if(!prefs.release||!active){summaries.clear();return}
   if(typeof c.unshallowCharacter!=='function'||!Array.isArray(c.characters))return
   const known=new Set()
   for(const x of c.characters)if(x?.avatar){
     known.add(x.avatar)
     if(x.shallow)summaries.set(x.avatar,x)
   }
   for(const key of summaries.keys())if(!known.has(key))summaries.delete(key)
   clearTimeout(release)
   release=setTimeout(()=>{
     const now=ctx()
     if(!active||!prefs.release||now.groupId||!now.characters?.[now.characterId]||document.hidden||b.dataset.generating==='true'||!panel.inert||$('dialog[open]')||!now.characters?.some(x=>x?.shallow))return
     for(const [i,x] of now.characters.entries()){
       if(!x||x.shallow||String(i)===String(now.characterId)||!(x.json_data?.length>2000000))continue
       const prev=summaries.get(x.avatar)
       if(!prev?.shallow||prev.avatar!==x.avatar||prev.name!==x.name||prev.create_date!==x.create_date||prev.date_added!==x.date_added)continue
       if(/<iframe|<!doctype html|<script|<html[ >]/i.test(x.json_data))continue
       if(Object.isFrozen(now.characters))return
       const brief={...prev}
       for(const key of Object.keys(brief))if(key!=='shallow'&&key in x&&typeof x[key]!=='object')brief[key]=x[key]
       now.characters[i]=brief;summaries.delete(x.avatar)
     }
   },9000)
 }
 const hooks=new Set()
 function scripts(){
   if(typeof JSON.rawJSON!=='function'||typeof WeakRef!=='function')return
   for(const ref of hooks){
     const obj=ref.deref()
     if(!obj){hooks.delete(ref);continue}
     if(!active||!prefs.scripts){
       if(obj.toJSON===ref.fn&&Object.getOwnPropertyDescriptor(obj,'toJSON')?.configurable)delete obj.toJSON
       hooks.delete(ref)
     }
   }
   if(!active||!prefs.scripts)return
   const seen=new WeakSet()
   function visit(o){
     if(!o||typeof o!=='object'||seen.has(o))return
     seen.add(o)
     if(Array.isArray(o)){o.forEach(visit);return}
     if(Object.getPrototypeOf(o)!==Object.prototype)return
     visit(o.scripts);visit(o.value)
     if(typeof o.content!=='string'||o.content.length<60000||'toJSON' in o||!Object.isExtensible(o)||!Object.prototype.propertyIsEnumerable.call(o,'content'))return
     const ref=new WeakRef(o)
     ref.fn=makeSerializer()
     if(Reflect.defineProperty(o,'toJSON',{value:ref.fn,configurable:true}))hooks.add(ref)
   }
   const c=ctx()
   visit(c.extensionSettings?.tavern_helper?.scripts);visit(c.chatCompletionSettings?.extensions?.tavern_helper?.scripts)
 }
 function makeSerializer(){
   let last,encoded
   return function(){
     const copy={...this}
     if(prefs.scripts&&active&&typeof copy.content==='string'&&copy.content.length>=60000){
       if(copy.content!==last){encoded=JSON.rawJSON(JSON.stringify(copy.content));last=copy.content}
       copy.content=encoded
     }
     return copy
   }
 }
 function refresh(){if(!active){anchor=null;interrupt();clearTimeout(scroll);clearTimeout(settle)}render();track();scripts()}
 b.addEventListener(settingsEvent,refresh)
 const c=ctx(),events=c.eventTypes||{}
 function listen(name,fn){if(events[name])c.eventSource?.on?.(events[name],fn)}
 listen('CHAT_CHANGED',()=>{anchor=null;interrupt();render(true);track();setTimeout(remember,300)})
 for(const key of ['SETTINGS_UPDATED','OAI_PRESET_CHANGED_AFTER','PRESET_CHANGED'])listen(key,scripts)
 new MutationObserver(changes=>{
   if(!active||!changes.some(x=>x.addedNodes.length||x.removedNodes.length))return
   if(anchor&&!anchor.el.isConnected)anchor=null
   clearTimeout(settle)
   settle=setTimeout(()=>{if(prefs.offscreen)idle(()=>render())},560)
 }).observe(chat,{childList:true})
 render(true);idle(()=>{track();scripts();remember()})
}

// Keep the native palette in sync without importing a snapshot of unrelated settings.
// Only the ten colour fields are owned here. All other ST settings stay as chosen.
const gardenSwatches=[
 ['main_text_color','main-text','Body','57,43,37','244,231,204'],
 ['italics_text_color','italics','Em','117,95,81','198,187,164'],
 ['underline_text_color','underline','Underline','128,67,69','222,188,132'],
 ['quote_text_color','quote','Quote','130,61,69','239,213,159'],
 ['blur_tint_color','blur-tint','BlurTint','244,234,222','28,41,29'],
 ['chat_tint_color','chat-tint','ChatTint','247,237,226','24,36,26',.88],
 ['user_mes_blur_tint_color','user-mes-blur-tint','UserMesBlurTint','231,211,197','50,68,46',.48],
 ['bot_mes_blur_tint_color','bot-mes-blur-tint','BotMesBlurTint','255,248,239','19,32,22',.46],
 ['shadow_color','shadow','Shadow','0,0,0','0,0,0',0],
 ['border_color','border','Border','149,107,82','189,163,118',.34]
]
const linenColors={
 main_text_color:'32,31,27',italics_text_color:'98,92,81',underline_text_color:'111,92,63',
 quote_text_color:'116,94,64',blur_tint_color:'233,230,223',chat_tint_color:'245,243,237',
 user_mes_blur_tint_color:'222,217,207',bot_mes_blur_tint_color:'249,248,244',
 shadow_color:'0,0,0',border_color:'143,125,94'
}
const blancColors={
 main_text_color:'25,25,25',italics_text_color:'102,102,102',underline_text_color:'40,40,40',
 quote_text_color:'85,85,85',blur_tint_color:'255,255,255',chat_tint_color:'255,255,255',
 user_mes_blur_tint_color:'244,244,244',bot_mes_blur_tint_color:'255,255,255',
 shadow_color:'0,0,0',border_color:'168,168,168'
}
function nativeColors(variant){
 return Object.fromEntries(gardenSwatches.map(([key,,,day,night,alpha=1])=>
   [key,'rgba('+(variant==='blanc'?blancColors[key]:variant==='linen'?linenColors[key]:variant==='night'?night:day)+','+alpha+')']))
}
function syncNativeColors(c,variant,initial){
 const pu=c.powerUserSettings,marker=pu.custom_css?.trim()
 // Do not overwrite custom CSS or presets edited outside Garden.
 if(!managedSplash(marker,variant))return
 const settings=c.extensionSettings
 if(initial&&settings?.gardenUiPaletteVersion===1)return
 const colors=nativeColors(variant),root=document.documentElement.style
 let changed=false
 for(const [key,picker,token] of gardenSwatches){
   if(!(key in pu))continue
   const value=colors[key]
   if(pu[key]!==value){pu[key]=value;changed=true}
   root.setProperty('--SmartTheme'+token+'Color',value)
   const input=document.getElementById(picker+'-color-picker')
   if(input&&input.getAttribute('color')!==value)input.setAttribute('color',value)
 }
 const channels=colors.main_text_color.slice(5,-1).split(',')
 channels.forEach((v,i)=>root.setProperty('--SmartThemeCheckboxBgColor'+'RGBA'[i],v))
 $('meta[name="theme-color"]')?.setAttribute('content',colors.blur_tint_color)
 if(settings&&settings.gardenUiPaletteVersion!==1){settings.gardenUiPaletteVersion=1;changed=true}
 return changed
}
// Use the native importer so the current tab and the server both know the presets.
function gardenThemes(){
 const c=window.SillyTavern?.getContext?.(),pu=c?.powerUserSettings,menu=$('#themes')
 if(!pu||!menu)return
 const names=gardenNames
 const isOurs=v=>Object.keys(names).find(k=>names[k]===v)
 let selected=pu.theme||menu.value||names[pu.custom_css?.match(/\/\* garden-ui:(day|night|linen|blanc) \*\//)?.[1]],installing='',started=false
 function apply(name,initial=false){
   selected=name
   const next=isOurs(name)
   if(!next){
     gardenVariant=null
     if(active||b.classList.contains('gd-native'))mode(false)
     b.classList.remove('gd-native','gd-night','gd-linen','gd-blanc','gd-modern')
     $('#gd-boot-style')?.remove()
     return
   }
   const changed=prefs!==profiles[next].prefs
   gardenVariant=next
   // Let ST's own theme change handler finish before updating legacy marker-only presets.
   queueMicrotask(()=>{
     if(gardenVariant!==next||pu.theme!==name||installing)return
     const paletteChanged=syncNativeColors(c,next,initial)
     const previousCSS=pu.custom_css
     installGardenSplash(c,next)
     if(paletteChanged||previousCSS!==pu.custom_css)c.saveSettingsDebounced?.()
   })
   ;({prefs,defaults}=profiles[next])
   b.classList.toggle('gd-night',next==='night')
   b.classList.toggle('gd-blanc',next==='blanc')
   b.classList.toggle('gd-linen',next==='linen')
   palette()
   if(!active){mode(true);clock()}else gardenTabIcon(true)
   const currentTheme=current?.el.querySelector('.gd-user-tools span')
   if(currentTheme)currentTheme.textContent=themeLabel(menu.selectedOptions[0]?.label||name)
   if(changed)b.dispatchEvent(new CustomEvent(settingsEvent,{detail:'quality'}))
   if(page===9&&!panel.inert&&!current)preferences()
 }
 function change(){
   if(menu.value===installing)return
   apply(menu.value)
 }
 menu.addEventListener('change',change)
 window.jQuery?.(menu).on('change.gardenThemes',e=>{if(!e.originalEvent)change()})
 function sync(){
   if(!installing&&pu.theme&&pu.theme!==selected)apply(pu.theme)
 }
 apply(selected,true)
 const has=name=>Array.from(menu.options).some(o=>o.value===name)
 async function add(key){
   const name=names[key],input=$('#ui_preset_import_file')
   if(has(name))return
   const theme={name,...nativeColors(key),custom_css:gardenSplashCSS(key)}
   const json=JSON.stringify(theme)
   if(input&&typeof DataTransfer==='function'){
     const dt=new DataTransfer()
     dt.items.add(new File([json],name+'.json',{type:'application/json'}))
     installing=name
     try{
       input.files=dt.files
       input.dispatchEvent(new Event('change',{bubbles:true}))
       for(let i=0;i<100&&!has(name)&&input.files.length;i++)await new Promise(r=>setTimeout(r,100))
       if(!has(name))throw Error('导入未完成，请刷新后重试')
     }finally{
       if(pu.theme===name){pu.theme=selected||'';c.saveSettingsDebounced?.()}
       if(menu.value===name&&has(selected))menu.value=selected
       installing=''
     }
   }
   // Native import snapshots all current UI options. Persist just the palette and marker.
   const response=await fetch('/api/themes/save',{method:'POST',headers:c.getRequestHeaders(),body:json})
   if(!response.ok)throw Error('主题无法保存')
   if(!has(name))window.toastr?.info('请刷新酒馆载入 '+themeLabel(name))
 }
 async function ensure(){
   if(started||!menu.options.length)return
   started=true;sync()
   for(const key of Object.keys(names)){
     try{await add(key)}catch(err){console.warn('[花园UI]',err);window.toastr?.warning(themeLabel(names[key])+' 导入失败，请刷新重试');break}
   }
 }
 if(c.eventTypes?.SETTINGS_UPDATED)c.eventSource?.on(c.eventTypes.SETTINGS_UPDATED,sync)
 if(c.eventTypes?.APP_READY)c.eventSource?.on(c.eventTypes.APP_READY,()=>{void ensure()})
 if(menu.options.length)setTimeout(ensure,450)
 else{
   const observer=new MutationObserver(()=>{if(menu.options.length){observer.disconnect();setTimeout(ensure,450)}})
   observer.observe(menu,{childList:true})
 }
}
// Keep native drawer callbacks and stop/reverse behavior. Never change global fx speed.
// Decorate only recognised native dialogs. Preserve the original subtree and form lifecycle.
const gardenFolios=[
 ['.scenario_override','CHAT','情景设定'],
 ['[data-i18n="Chat Lorebook"],[data-i18n="Persona Lorebook for"]','LOREBOOK','关联世界书'],
 ['#token_counter_textarea','TOKENS','词元统计'],
 ['.attachmentsList,.dataBankAttachments','ARCHIVE','资料库'],
 ['#qr--modalEditor','QUICK REPLIES','快速回复'],
 ['#regex_editor_template,.regex_editor','REGEX','正则脚本'],
 ['[data-i18n="Creating a Connection Profile"],[data-i18n="Included settings:"],[data-i18n="Omitted Settings:"]','PROFILES','连接配置'],
 ['.secretKeyManager','KEYS','密钥管理'],
 ['#additional_parameters_source','PARAMETERS','附加参数'],
 ['#export_connection_data_yes','EXPORT','导出连接'],
 ['.chatBackupsList','BACKUPS','聊天备份'],
 ['.swipe_picker_block','REPLIES','候选回复'],
 ['.extensions_info','EXTENSIONS','扩展管理'],
 ['.userAccount,.userChangeNameButton','ACCOUNT','账户管理'],
 ['.dataMaidDialog','STORAGE','存储管理'],
 ['.tag_view_item','TAGS','标签管理'],
 ['#debug_table','DIAGNOSTICS','诊断'],
 ['#del_chat_checkbox,#del_char_checkbox','DELETE','删除确认'],
 ['[data-i18n="Import Characters"]','IMPORT','导入角色'],
 ['[data-i18n="chat_rename_1"]','RENAME','重命名'],
 ['[data-i18n^="Enter the Git URL"]','INSTALL','安装扩展'],
 ['[data-i18n^="Are you sure you want to duplicate"]','DUPLICATE','复制确认'],
 ['[data-i18n^="Are you sure you want to connect"]','CONNECTION','连接确认']
]
function gardenDrawers(){
 const ctx=window.SillyTavern?.getContext?.()
 if(ctx?.eventTypes?.POPUP_OPENED)ctx.eventSource?.on?.(ctx.eventTypes.POPUP_OPENED,popup=>{
   if(!active)return
   const {dlg,content}=popup||{}
   const body=dlg?.querySelector?.('.popup-body')
   if(!body||!content?.querySelector||content.querySelector('iframe,object,embed,.img_enlarged_container,.cropper-container'))return
   const entry=gardenFolios.find(([selector])=>content.querySelector(selector))
   if(!entry)return
   dlg.dataset.gdKicker=entry[1]
   body.dataset.gdCaption=entry[2]
   dlg.classList.add('gd-folio')
 })
 // Skip the app's automatic first expansion only. User clicks still bubble.
 if(typeof window.jQuery==='function')window.jQuery('#ANBlockToggle,#CFGBlockToggle')?.on?.('click.gdFolio',e=>{
   if(active&&e.isTrigger&&!e.originalEvent)e.stopPropagation()
 })
 window.jQuery?.Animation?.prefilter?.(function(el,props,opts){
   if(props.height!=='toggle'||!active||!el.matches?.(':is(.gd-sheet,#floatingPrompt,#cfgConfig,#character_popup) .inline-drawer-content'))return
   this.duration=opts.duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:150
 },true)
}
// Dummy personas are copies of the stock image with arbitrary names. Compare
// only local, already loaded thumbnails in the persona picker, never chat images.
function gardenAvatars(){
 const list=$('#user_avatar_block')
 if(!list)return
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=16
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 if(!ctx)return
 function sample(img){
   ctx.clearRect(0,0,16,16)
   ctx.drawImage(img,0,0,16,16)
   return ctx.getImageData(0,0,16,16).data
 }
 let reference,loading=false
 function check(img){
   if(!(img instanceof HTMLImageElement))return
   img.classList.remove('gd-stock')
   if(!active||!img.complete||!img.naturalWidth||!img.src.startsWith(location.origin+'/thumbnail?type=persona&'))return
   if(!reference){
     if(!loading){
       loading=true
       const stock=new Image()
       stock.onload=()=>{reference=sample(stock);scan()}
       stock.src='img/user-default.png'
     }
     return
   }
   const data=sample(img)
   let diff=0
   for(let i=0;i<data.length;i++)diff+=Math.abs(data[i]-reference[i])
   if(diff/data.length<6)img.classList.add('gd-stock')
 }
 function scan(){if(active)list.querySelectorAll('.avatar img').forEach(check)}
 list.addEventListener('load',e=>check(e.target),true)
 b.addEventListener(settingsEvent,e=>{if(e.detail==='active')scan()})
 scan()
}
if(!demo){
 gardenDrawers()
 gardenThemes()
 const yieldUI=()=>window.scheduler?.yield?.()||new Promise(resolve=>setTimeout(resolve,0))
 const c=window.SillyTavern?.getContext?.(),event=c?.eventTypes?.APP_INITIALIZED
 const dialog=$('#loader.splash-screen')?.closest('dialog')
 let started=false
 function finishStartup(){
   if(started)return
   started=true
   dialog?.removeEventListener('close',finishStartup)
   // Do not return a promise to ST's event emitter or delay native dismissal.
   void (async()=>{await yieldUI();gardenLibrary();await yieldUI();gardenPerformance();await yieldUI();gardenAvatars()})()
 }
 if(dialog&&event&&c.eventSource?.once){
   c.eventSource.once(event,finishStartup)
   dialog.addEventListener('close',finishStartup,{once:true})
 }else finishStartup()
}
})()

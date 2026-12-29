import { Sim } from './sim.js'
import { Dock } from './scene.js'
import { anchors, type Vec } from './data.js'
import { floor, pen } from './floor.js'
import { paint } from './scope.js'

const byId=(id:string)=>document.getElementById(id)!
const button=(id:string)=>byId(id) as HTMLButtonElement
const canvas=byId('arena') as HTMLCanvasElement
const manual=new URLSearchParams(location.search).get('test')==='1'
const screen=byId('board')
const s=new Sim()
const keys=new Set<string>()
const touchKeys=new Map<number,string>()
let pointer:Vec|undefined
let shotQueued:Vec|undefined
let accumulator=0
let clock=0
let background=0

const glyphs=[
    '<path d="M12 2 2 20h20ZM12 8v5m0 3v.1"/>',
    '<path d="M12 2 22 12 12 22 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    '<path d="M3 7 12 2l9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10"/>'
]
byId('signals').innerHTML=anchors.map((a,j)=>`<div class="signal" style="--band:${a.color}"><svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${glyphs[j]}</svg><span>${a.tag}</span><b>${a.name}</b><output id="wave${j}">0 / 2</output></div>`).join('')
byId('shield').innerHTML='<i></i>'.repeat(3)
byId('rounds').innerHTML='<i></i>'.repeat(12)
const fx=pen('scope')
const base=pen('floor')
const text=(id:string,v:string)=>{if(byId(id).textContent!==v)byId(id).textContent=v}
const goal=()=>{
    if(s.phase==='won')return ['双环采样完成','两次撤离成功。重置后可尝试更短的通关路线。']
    if(s.phase==='lost')return ['任务中断',s.hp===0?'红色敌弹耗尽护盾。用掩体挡住来袭弹道。':'本关超时。集齐三色后立即向南撤离。']
    if(s.unlocked)return ['前往撤离区','驶入下方亮绿色圆环，注意避开来袭的红色敌弹。']
    if(s.stage===2)return ['穿过封锁线','每座命中三次。北侧新增掩体，横移绕行，再停下射击。']
    return ['采集三种波段','停下开火，每座信标命中两次。采齐后驶入下方撤离区。']
}

let view:Dock
function sync() {
    const active=s.phase==='playing'||s.phase==='paused'
    const paused=s.phase==='paused'
    const phaseNames={ready:'待出发',playing:s.demo?'演示中':'采样中',paused:'已暂停',won:'任务完成',lost:'未完成'}
    if(background!==s.stage){floor(base,s.stage);background=s.stage}
    view.sync(s,clock)
    paint(fx,s,clock)
    const hints=goal()
    text('goal',hints[0])
    text('help',hints[1])
    text('sector','0'+s.stage)
    text('mission','0'+s.stage)
    text('sceneName',s.stage===1?'近星环':'远星环')
    text('phaseText',phaseNames[s.phase])
    text('frame',String(s.frame).padStart(4,'0'))
    text('remaining','00:'+String(Math.ceil((1800-s.tick)/60)).padStart(2,'0'))
    byId('remaining').parentElement!.classList.toggle('urgent',s.tick>=1440)
    text('ammo',String(s.ammo).padStart(2,'0'))
    text('reload',s.reload?'装填':'弹药')
    text('bands',s.bands.length+' / 3')
    byId('shield').setAttribute('aria-label','剩余护盾 '+s.hp)
    Array.from(byId('shield').children).forEach((e,i)=>e.classList.toggle('on',i<s.hp))
    Array.from(byId('rounds').children).forEach((e,i)=>{
        e.classList.toggle('on',i<s.ammo)
        e.classList.toggle('loading',s.reload>0&&i<12-s.reload/5)
    })
    s.targets.forEach((t,i)=>text('wave'+i,t.hp?`${s.stage+1-t.hp} / ${s.stage+1}`:'已采集'))
    button('pause').disabled=!active
    button('pause').querySelector('span')!.textContent=paused?'继续':'暂停'
    button('start').disabled=false
    button('start').firstChild!.nodeValue=active?(paused?'继续任务 ':'重新开始 '):s.phase==='ready'?'开始任务 ':'再来一次 '
    button('demo').disabled=active&&s.demo
    byId('notice').hidden=s.phase==='ready'||s.phase==='playing'
    if(!byId('notice').hidden){
        text('big',paused?'任务已暂停':s.phase==='won'?'采样成功':'撤离失败')
        text('detail',paused?'按 P 或点击继续':s.phase==='won'?`两关用时 ${(s.frame/60).toFixed(2)} 秒 · ${s.frame} 帧`:s.reason==='timeout'?'时间耗尽':'护盾耗尽')
    }
    if(s.phase==='playing'&&s.moving&&(keys.has('Space')||touchKeys.size>1||pointer)){
        text('tip','请松开方向键，停稳后才能射击。')
    }else text('tip','按住鼠标或轻触信标定向射击。红色为敌弹，可借掩体躲避。')
    screen.dataset.stage=String(s.stage)
    screen.dataset.frame=String(s.frame)
    screen.dataset.phase=s.phase
}
function clearInput(){
    keys.clear()
    touchKeys.clear()
    pointer=shotQueued=undefined
}
function control(action:'start'|'pause'|'demo'|'reset') {
    clearInput()
    accumulator=0
    if(action==='reset'){s.reset();clock=0}
    else if(action==='pause'||(action==='start'&&s.phase==='paused'))s.pause()
    else {s.start(action==='demo');clock=0}
    sync()
    view.app.renderNextFrame=true
}
function tick(n:number) {
    if(s.phase!=='playing')return
    const input=new Set([...keys,...touchKeys.values()])
    for(let i=0;i<n&&s.phase==='playing';i++){
        s.step(input,pointer??shotQueued)
        shotQueued=undefined
        clock=s.frame/60
    }
    sync()
}
function bind(){
    for(const id of ['start','pause','reset','demo'] as const) button(id).onclick=()=>control(id)
    const controls=['KeyW','KeyS','KeyA','KeyD','KeyI','KeyJ','KeyK','KeyL','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight']
    window.addEventListener('keydown',event=>{
        if(event.altKey||event.ctrlKey||event.metaKey)return
        const k=event.code
        if(controls.includes(k)){
            if(k==='Space'&&s.phase!=='playing'&&event.target instanceof HTMLButtonElement)return
            event.preventDefault()
            keys.add(k)
        }else if(['KeyR','KeyP','Enter'].includes(k)){
            if(k==='Enter'&&event.target instanceof HTMLButtonElement&&s.phase!=='ready')return
            event.preventDefault()
            if(!event.repeat)control(k==='KeyR'?'reset':k==='KeyP'?'pause':'start')
        }
    })
    window.addEventListener('keyup',e=>keys.delete(e.code))
    window.addEventListener('blur',clearInput)
    for(const node of document.querySelectorAll<HTMLButtonElement>('[data-key]')){
        node.onpointerdown=e=>{
            e.preventDefault()
            node.setPointerCapture(e.pointerId)
            touchKeys.set(e.pointerId,node.dataset.key!)
        }
        node.onpointerup=node.onpointercancel=node.onlostpointercapture=e=>touchKeys.delete(e.pointerId)
    }
    const aim=(e:PointerEvent)=>{
        const box=canvas.getBoundingClientRect()
        return {x:960*(e.clientX-box.left)/box.width,y:540*(e.clientY-box.top)/box.height}
    }
    canvas.onpointerdown=e=>{
        if(e.button!==0||s.phase!=='playing')return
        canvas.setPointerCapture(e.pointerId)
        pointer=shotQueued=aim(e)
    }
    canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))pointer=aim(e)}
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{pointer=undefined}
}
try{
    view=new Dock(canvas)
    bind()
    const api={snapshot:()=>s.snapshot(),...(manual?{advance:(n:number)=>{
        if(!Number.isInteger(n)||n<1||n>3600)throw new RangeError('expected 1..3600 frames')
        tick(n)
        view.app.renderNextFrame=true
        return s.snapshot()
    }}:{})}
    Object.defineProperty(window,'orbit',{value:Object.freeze(api)})
    sync()
    view.app.on('update',(delta:number)=>{
        if(manual)return
        if(s.phase==='playing'){
            accumulator+=Math.min(.2,delta)*60
            const n=Math.floor(accumulator)
            if(n>0){tick(n);accumulator-=n}
        }else if(s.phase==='ready'){
            clock+=delta
            view.sync(s,clock)
            paint(fx,s,clock)
        }
    })
    view.app.start()
}catch(error){
    byId('notice').hidden=false
    text('big','渲染器未启动')
    text('detail','此游戏需要启用 WebGL 2。')
    console.error(error)
}

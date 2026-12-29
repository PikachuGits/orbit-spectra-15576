import { Dock } from './scene.js'
import { clamp, origin, anchors } from './data.js'
import { pen, floor, label, arc } from './floor.js'

// The scene reads this object but never owns a game rule.
// Add shot, damage and extraction state here or in a separate simulation.
const model={
    ...origin,stage:1,facing:0,moving:false,
    targets:anchors.map(()=>({hp:2})),unlocked:false,
    bolts:[],hostile:[],invincible:0
}
const el=(id:string)=>document.getElementById(id)!
const held=new Set<string>()
const touches=new Map<number,string>()
const pressed=(code:string)=>held.has(code)||[...touches.values()].includes(code)
function step(){
    const dx=+(pressed('KeyD')||pressed('ArrowRight')) - +(pressed('KeyA')||pressed('ArrowLeft'))
    const dy=+(pressed('KeyS')||pressed('ArrowDown')) - +(pressed('KeyW')||pressed('ArrowUp'))
    const n=Math.hypot(dx,dy)
    model.moving=n!==0
    if(n){
        model.facing=Math.atan2(dy,dx)
        model.x=clamp(model.x+dx*4/n,36,924)
        model.y=clamp(model.y+dy*4/n,36,504)
    }
    // Implement obstacle collision, projectiles and objective checks here.
}
function clear(){
    held.clear()
    touches.clear()
}
function reset(){
    clear()
    Object.assign(model,origin,{facing:0,moving:false})
}
window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(e.code==='KeyR'){reset();return}
    if(e.code.startsWith('Arrow')||['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
        e.preventDefault()
        held.add(e.code)
    }
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',clear)
for(const n of document.querySelectorAll<HTMLButtonElement>('[data-key]')){
    n.onpointerdown=e=>{
        e.preventDefault()
        n.setPointerCapture(e.pointerId)
        touches.set(e.pointerId,n.dataset.key!)
    }
    n.onpointerup=n.onlostpointercapture=n.onpointercancel=e=>touches.delete(e.pointerId)
}
el('reset').onclick=reset

try{
    const dock=new Dock(el('arena') as HTMLCanvasElement)
    const base=pen('floor')
    const scope=pen('scope')
    floor(base,model.stage)
    let elapsed=0
    let accumulator=0
    function paint(){
        dock.sync(model,elapsed)
        scope.clearRect(0,0,960,540)
        for(const {x,y,tag,color} of anchors)label(scope,x+62,y-32,tag,color,18)
        label(scope,480,470,'EXIT','#a4bdca',14)
        arc(scope,model.x,model.y,32,'#bdef79',1.2)
        el('posX').textContent=String(Math.round(model.x))
        el('posY').textContent=String(Math.round(model.y))
    }
    paint()
    dock.app.on('update',(dt:number)=>{
        elapsed+=dt
        accumulator+=Math.min(dt,.2)*60
        while(accumulator>=1){
            step()
            accumulator--
        }
        paint()
    })
    dock.app.start()
    el('board').dataset.phase='ready'
}catch(error){
    el('notice').hidden=false
    el('big').textContent='需要 WebGL 2'
    el('detail').textContent='请检查浏览器硬件加速设置。'
    console.error(error)
}

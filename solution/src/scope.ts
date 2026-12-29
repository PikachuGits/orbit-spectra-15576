import {arc,haze,label,line,tau} from './floor.js'
import { anchors, gate } from './data.js'
import { type Sim } from './sim.js'

export function paint(c:CanvasRenderingContext2D,s:Sim,time:number){
    const lime='#c8ff71'
    c.clearRect(0,0,960,540)
    for(const [index,target] of s.targets.entries()){
        const {x,y,hp}=target
        const {tag,color}=anchors[index]
        const t=time*.9+index
        if(!hp){
            line(c,color,4,x-9,y,x-2,y+8,x+10,y-7)
            arc(c,x,y,24,color,1.2)
        }else{
            arc(c,x,y,37,color,2.8,t,t+1.72)
            haze(c,x,y-6,23,color+'70')
        }
        // Show remaining impacts below each signal and use distinct numbers.
        label(c,x+62,y-32,tag,color,18)
        const count=s.stage+1
        const w=45/count
        for(let j=0;j<count;j++){
            const left=x-22.5+j*w
            line(c,j<hp?color:'#466172',4,left+2,y+45,left+w-2,y+45)
        }
    }
    if(s.unlocked) {
        arc(c,gate.x,gate.y,37+Math.sin(time*6)*5,lime,2)
        for(let j=0;j<2;j++){
            const y=gate.y-6+j*10
            line(c,lime,4,468,y-4,480,y+4,492,y-4)
        }
        const a=Math.atan2(gate.y-s.y,gate.x-s.x)
        if(s.phase==='playing'){
            c.save()
            c.translate(s.x,s.y)
            c.rotate(a)
            line(c,lime,3,39,-6,45,0,39,6)
            c.restore()
        }
    }else{
        arc(c,480,465,7,'#94acc2',2.5,Math.PI,tau)
        c.fillStyle='#94acc2'
        c.fillRect(469,465,22,15)
        c.fillStyle='#193448'
        c.fillRect(478,469,4,7)
    }
    label(c,480,514,s.unlocked?'撤 离':'撤离锁定',s.unlocked?lime:'#99b7cd',13)
    for(const shot of s.bolts){
        line(c,'#ccff7d88',4,shot.x,shot.y,shot.x-shot.dx*1.72,shot.y-shot.dy*1.72)
        haze(c,shot.x,shot.y,24,'#b6ff5cc1')
    }
    for(const shot of s.hostile){
        line(c,'#fd554e99',4,shot.x,shot.y,shot.x-shot.dx*3.5,shot.y-shot.dy*3.5)
        haze(c,shot.x,shot.y,31,'#ff4032cb')
        arc(c,shot.x,shot.y,8,'#ffcc9c',2)
    }
    for(const e of s.echoes){
        const r=e.age/24
        const color={hit:'#ffffff',crack:lime,blocked:'#ffe299',fire:lime,damage:'#ff6b6b'}[e.kind]
        c.globalAlpha=(1-r)**2
        if(e.kind==='fire')arc(c,e.x,e.y,23+r*32,color,2)
        else{
            arc(c,e.x,e.y,12+r*45,color,2)
            for(let i=0;i<10;i++){
                const a=tau*i/10
                const d=r*(i%2?82:46)+12
                line(c,color,2,e.x+d*Math.cos(a),e.y+d*Math.sin(a),e.x+(d+9)*Math.cos(a),e.y+(d+9)*Math.sin(a))
            }
        }
    }
    c.globalAlpha=1
    const shade=s.invincible?'#ff896f':lime
    for(let i=0;i<3;i++)arc(c,s.x,s.y,32,shade+'ca',1.5,i*tau/3+time*.5,i*tau/3+time*.5+1.2)
    if(s.reload)arc(c,s.x,s.y,37,'#ffac67',3,-Math.PI/2,-Math.PI/2+tau*(1-s.reload/60))
    if(s.phase==='ready')label(c,s.x,s.y+48,'P 1',shade,15)
    if(s.pulse<40&&s.phase==='playing')label(c,480,405,'来袭', '#ff8f82',15)
}

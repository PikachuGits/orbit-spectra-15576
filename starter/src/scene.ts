import * as pc from 'playcanvas'
import { walls, anchors, gate, type Vec } from './data.js'

const theta=13*Math.PI/180
const toZ=(y:number)=>270+(y-270)/Math.cos(theta)
type Primitive='box'|'sphere'|'cylinder'|'cone'
interface State extends Vec {
    stage:number, facing:number, targets:{hp:number}[], unlocked:boolean,
    bolts:Vec[],hostile:Vec[],invincible:number,moving:boolean
}

// Orthographic camera tilted by 13°. Convert logical y to floor z only once.
export class Dock {
    readonly app:pc.Application
    private ship:pc.Entity
    private gateRing:pc.Entity
    private gateLight:pc.Entity
    private curtain:pc.Entity
    private engines:pc.Entity[]=[]
    private cores:pc.Entity[]=[]
    private missiles:pc.Entity[][]=[[],[]]
    private materials=new Map<string,pc.StandardMaterial>()
    private node(name:string,parent?:pc.Entity) {
        const n=new pc.Entity(name)
        ;(parent??this.app.root).addChild(n)
        return n
    }
    private material(color:string,light=0) {
        const key=color+':'+light
        if(this.materials.has(key))return this.materials.get(key)!
        const m=new pc.StandardMaterial()
        m.diffuse=new pc.Color().fromString(color)
        m.emissive=m.diffuse.clone()
        m.emissiveIntensity=light
        m.useLighting=light<1
        if(light>=1){m.diffuse=new pc.Color(0,0,0)}
        m.specular=new pc.Color(.16,.23,.32)
        m.gloss=0.52
        m.update()
        this.materials.set(key,m)
        return m
    }
    private primitive(parent:pc.Entity,type:Primitive,color:string,x:number,y:number,z:number,w:number,h:number,d:number,light=0) {
        const n=this.node(type,parent)
        n.addComponent('render',{type,castShadows:false,receiveShadows:false})
        n.render!.material=this.material(color,light)
        n.setLocalScale(w,h,d)
        n.setLocalPosition(x,y,z)
        return n
    }
    private ring(parent:pc.Entity,radius:number,tube:number,height:number,color:string,glow=0) {
        const ring=this.node('Ring',parent)
        const geometry=new pc.TorusGeometry({tubeRadius:tube,ringRadius:radius,segments:48,sides:8})
        const mesh=pc.Mesh.fromGeometry(this.app.graphicsDevice,geometry)
        ring.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,this.material(color,glow))]})
        ring.setLocalPosition(0,height,0)
        return ring
    }
    private shipModel() {
        const n=this.node('Warden')
        const p=this.primitive.bind(this,n)
        p('box','#334355',-1,6,0,32,9,16)
        p('box','#f3f8ff',2,10,0,27,5,10,0.3)
        p('box','#84b847',17,7,0,12,5,5,.3)
        p('box','#deff9e',23,7,0,4,5,6,1)
        p('sphere','#304b68',-1,14,0,16,7,9,.25)
        p('box','#b0ff7d',0,17,0,8,1,3,1)
        for(const dir of [-1,1]){
            p('box','#526c80',-8,7,dir*10,28,7,9).setLocalEulerAngles(0,dir*32,0)
            p('box','#d7e9ee',-8,10,dir*10,26,3,7,.25).setLocalEulerAngles(0,dir*32,0)
            p('box','#bfff67',-7,12.1,dir*10,4,1,7,1).setLocalEulerAngles(0,dir*32,0)
            p('box','#22344a',-15,8,dir*16,14,8,6)
            p('box','#c2ff73',-20,8,dir*16,3,6,7,1)
            this.engines.push(p('cone','#97f76e',-25,8,dir*16,5,10,4,1))
            this.engines.at(-1)!.setLocalEulerAngles(0,0,90)
        }
        return n
    }
    private panel(index:number) {
        const {x,y,w,h}=walls[index]
        const node=this.node('Armor '+index)
        node.setLocalPosition(x+w/2,0,toZ(y+h/2))
        const p=this.primitive.bind(this,node)
        p('box','#111d31',0,6,0,w,12,h,.2)
        p('box','#2b475f',0,12,0,w-6,7,h-4,.18)
        for(const side of [-1,1]){
            p('box','#516478',side*(w/2-6),11,0,12,20,h,.16)
            p('box','#88a7c1',side*(w/2-6),21,0,7,1,h-7,.15)
            p('box','#25394d',side*(w/4-3),17,0,w/2-14,3,h-9,.22)
            p('box','#718da1',side*(w/4-3),19,0,w/2-19,1,2,.22)
        }
        p('box',index===4?'#ffab62':'#89ddec',0,18.2,h/2-2,w-32,1.8,1.5,.85)
        return node
    }
    constructor(canvas:HTMLCanvasElement){
        const app=this.app=new pc.Application(canvas,{graphicsDeviceOptions:{alpha:true,antialias:true,powerPreference:'high-performance'}})
        app.setCanvasResolution(pc.RESOLUTION_FIXED,1440,810)
        const camera=this.node('Orthographic')
        camera.addComponent('camera',{projection:pc.PROJECTION_ORTHOGRAPHIC,orthoHeight:270,nearClip:1,farClip:2000,clearColor:new pc.Color(0,0,0,0)})
        camera.setPosition(480,900,270+900*Math.tan(theta))
        camera.setEulerAngles(-77,0,0)
        app.scene.ambientLight=new pc.Color(.58,.66,.82)
        const sun=this.node('Solar light')
        sun.addComponent('light',{type:'directional',color:new pc.Color(1,.97,.92),intensity:1.45})
        sun.setEulerAngles(47,-34,0)
        this.ship=this.shipModel()
        this.curtain=walls.map((_,i)=>this.panel(i)).at(-1)!
        for(const t of anchors){
            const n=this.node('Signal '+t.tag)
            n.setPosition(t.x,0,toZ(t.y))
            this.primitive(n,'cylinder','#19273b',0,4,0,68,8,68,.13)
            this.ring(n,32,1.1,8,'#557087',.33)
            this.ring(n,24,3,7,'#34485b',.25)
            const core=this.node('Signal core',n)
            this.ring(core,23,1.7,11,t.color,1)
            this.primitive(core,'box',t.color,0,17,0,22,19,22,.3).setLocalEulerAngles(38,45,-20)
            this.primitive(core,'box','#ffffff',0,24,0,12,15,12,.55).setLocalEulerAngles(38,45,-20)
            this.cores.push(core)
        }
        const exit=this.node('Jump gate')
        exit.setPosition(gate.x,0,toZ(gate.y))
        this.primitive(exit,'cylinder','#102333',0,2,0,62,4,62,.2)
        this.gateRing=this.ring(exit,32,2.3,5,'#b9fd69',1)
        this.gateLight=this.ring(exit,32,1.5,5,'#628099',.45)
    }
    sync(s:State,time:number){
        this.ship.setPosition(s.x,1,toZ(s.y)+1.8)
        this.ship.setEulerAngles(0,-s.facing*180/Math.PI,0)
        this.ship.enabled=!(s.invincible>0&&Math.floor(s.invincible/3)%2)
        this.engines.forEach((n,i)=>n.setLocalScale(5,(s.moving?18:8)+Math.sin(time*20+i)*3,4))
        this.curtain.enabled=s.stage===2
        this.gateRing.enabled=s.unlocked
        this.gateLight.enabled=!s.unlocked
        for(let i=0;i<3;i++){
            this.cores[i].enabled=s.targets[i].hp>0
            this.cores[i].setLocalEulerAngles(0,time*67+120*i,0)
        }
        for(let i=0;i<2;i++){
            const list=i?s.hostile:s.bolts
            const entities=this.missiles[i]
            for(let j=0;j<list.length;j++){
                if(!entities[j])entities.push(this.primitive(this.app.root as pc.Entity,'sphere',i?'#ff464f':'#dfff73',0,0,0,i?14:9,9,i?14:9,1))
                entities[j].enabled=true
                entities[j].setPosition(list[j].x,7,toZ(list[j].y)+1.6)
            }
            for(let j=list.length;j<entities.length;j++)entities[j].enabled=false
        }
    }
}

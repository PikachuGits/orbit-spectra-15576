import { anchors, walls, dist, origin, clamp, gate, type Vec, type Wall } from './data.js'
import { routeFrame } from './routes.js'

type Phase = 'ready'|'playing'|'paused'|'won'|'lost'
interface Bolt extends Vec {dx:number, dy:number}
interface Target extends Vec {id:number,hp:number}
interface Echo extends Vec {kind:'hit'|'blocked'|'crack'|'fire'|'damage',age:number}
export const distinct = (ids: number[]) => new Set(ids).size >= 3
const through = (p:Vec,w:Wall,r=0) => p.x>w.x-r && p.x<w.x+w.w+r && p.y>w.y-r && p.y<w.y+w.h+r
function shoot(p: Vec, target:Vec, velocity:number): Bolt {
    const n = dist(p,target) || 1
    return {x:p.x,y:p.y,dx:(target.x-p.x)/n*velocity,dy:(target.y-p.y)/n*velocity}
}

export class Sim {
    phase:Phase = 'ready'
    readonly seed:number
    state:number
    frame=0
    tick=0
    stage=1
    hp=3
    ammo=12
    cooldown=0
    reload=0
    invincible=0
    shots=0
    hits=0
    blocked=0
    x=origin.x
    y=origin.y
    facing=0
    moving=false
    demo=false
    reason:''|'hull'|'timeout'=''
    bands:number[]=[]
    targets:Target[]=[]
    bolts:Bolt[]=[]
    hostile:Bolt[]=[]
    echoes:Echo[]=[]
    captures:number[]=[]
    constructor(seed=15576) {
        if (!Number.isInteger(seed)||seed<1||seed>0xffffffff) throw new RangeError('seed must be an unsigned nonzero 32-bit integer')
        this.seed=seed
        this.state=seed
        this.setScene(1)
    }
    private setScene(stage:number) {
        this.stage=stage
        this.tick=this.shots=this.blocked=this.hits=this.cooldown=this.reload=this.invincible=0
        this.hp=3
        this.ammo=12
        this.x=origin.x
        this.y=origin.y
        this.facing=0
        this.moving=false
        this.bands=[]
        this.bolts=[]
        this.hostile=[]
        this.echoes=[]
        this.targets=anchors.map(({x,y,id})=>({x,y,id,hp:this.stage+1}))
    }
    get obstacles(){ return this.stage===1 ? walls.slice(0,4) : walls }
    get unlocked(){ return distinct(this.bands) }
    get pulse(){ return this.tick<240 ? 240-this.tick : (this.stage===1?120:90) - ((this.tick-240)%(this.stage===1?120:90)) }
    reset(){ Object.assign(this,new Sim(this.seed)) }
    start(demo=false){ this.reset();this.phase='playing';this.demo=demo }
    pause(){
        if(this.phase==='playing') this.phase='paused'
        else if(this.phase==='paused') this.phase='playing'
    }
    private random(){
        this.state=(Math.imul(1664525,this.state)+1013904223)>>>0
        return this.state/4294967296
    }
    private echo(p:Vec,kind:Echo['kind']) {
        this.echoes.push({x:p.x,y:p.y,kind,age:0})
    }
    private travel(dx:number,dy:number) {
        const n=Math.hypot(dx,dy)||1
        this.moving=!!(dx||dy)
        if(!this.moving) return
        this.facing=Math.atan2(dy,dx)
        for(const axis of ['x','y'] as const){
            const step=axis==='x'?dx:dy
            if(!step)continue
            this[axis]=clamp(this[axis]+4*step/n,36,axis==='x'?924:504)
            for(const wall of this.obstacles) {
                if(through(this,wall,12)) this[axis]=wall[axis]+(step>0?-12:(axis==='x'?wall.w:wall.h)+12)
            }
        }
    }
    // Auto aim uses the same flight corridor as a normal projectile.
    private visible(target:Target){
        const b=shoot(this,target,16)
        for(let f=0; f<72; f++) {
            if(dist(b,target)<=22)return true
            b.x+=b.dx
            b.y+=b.dy
            if(this.obstacles.some(w=>through(b,w,0.001)))return false
        }
        return false
    }
    private weapon(keys:ReadonlySet<string>,pointer?:Vec) {
        if(this.reload>0&&--this.reload===0)this.ammo=12
        if(this.cooldown>0)this.cooldown--
        if((keys.has('ShiftLeft')||keys.has('ShiftRight'))&&!this.reload&&this.ammo<12)this.reload=60
        if(this.moving)return
        const x=+keys.has('KeyL')-+keys.has('KeyJ')
        const y=+keys.has('KeyK')-+keys.has('KeyI')
        let aim:Vec|undefined
        if(x||y)aim={x:this.x+x,y:this.y+y}
        else if(pointer && Number.isFinite(pointer.x) && Number.isFinite(pointer.y))aim=pointer
        else if(keys.has('Space'))aim=this.targets.filter(t=>t.hp>0&&this.visible(t)).sort((a,b)=>dist(this,a)-dist(this,b))[0]
        if(!aim||dist(aim,this)<0.001)return
        this.facing=Math.atan2(aim.y-this.y,aim.x-this.x)
        if(this.reload||this.cooldown||!this.ammo)return
        this.bolts.push(shoot(this,aim,16))
        this.shots++
        this.cooldown=12
        if(--this.ammo===0)this.reload=60
        this.echo(this,'fire')
    }
    private advanceBolt(b:Bolt,enemy:boolean){
        b.x+=b.dx
        b.y+=b.dy
        if(b.x<16||b.x>944||b.y<16||b.y>524) return false
        if(this.obstacles.some(w=>through(b,w,0.001))){
            if(!enemy)this.blocked++
            this.echo(b,'blocked')
            return false
        }
        if(enemy){
            if(dist(b,this)>14)return true
            if(!this.invincible){
                this.hp--
                this.invincible=45
                this.echo(this,'damage')
            }
            return false
        }
        for(const t of this.targets){
            if(t.hp<=0||dist(t,b)>22)continue
            t.hp--
            this.hits++
            if(!t.hp)this.bands.push(t.id)
            this.echo(t,t.hp?'hit':'crack')
            return false
        }
        return true
    }
    private fireSentries() {
        if(this.tick<240||(this.tick-240)%(this.stage===1?120:90)!==0)return
        const offset=54+Math.floor(this.random()*54)
        const start=this.random()<0.5?-1:1
        for(let i=0;i<this.stage;i++){
            const p={x:480+offset*(i===0?start:-start),y:494}
            this.hostile.push(shoot(p,this,4))
            this.echo(p,'damage')
        }
    }
    step(input:ReadonlySet<string>=new Set<string>(),pointer?:Vec) {
        if(this.phase!=='playing')return
        const keys=this.demo?new Set(routeFrame(this.frame)):input
        this.frame++
        this.tick++
        if(this.invincible>0)this.invincible--
        this.echoes=this.echoes.filter(e=>++e.age<=24)
        const axis=(a:string,b:string)=>+(keys.has(a)||keys.has(b))
        this.travel(axis('KeyD','ArrowRight')-axis('KeyA','ArrowLeft'),axis('KeyS','ArrowDown')-axis('KeyW','ArrowUp'))
        this.weapon(keys,this.demo?undefined:pointer)
        this.fireSentries()
        this.bolts=this.bolts.filter(b=>this.advanceBolt(b,false))
        this.hostile=this.hostile.filter(b=>this.advanceBolt(b,true))
        if(this.hp===0){this.phase='lost';this.reason='hull'}
        else if(this.unlocked&&dist(this,gate)<=32){
            this.captures.push(this.tick)
            if(this.stage===1)this.setScene(2)
            else this.phase='won'
        }
        else if(this.tick>=1800){this.phase='lost';this.reason='timeout'}
    }
    snapshot() {
        const {phase,seed,stage,frame,tick,x,y,hp,ammo,cooldown,reload,shots,hits,blocked,reason,demo}=this
        return {phase,seed,stage,frame,tick,x,y,hp,ammo,cooldown,reload,shots,hits,blocked,
            targets:this.targets.map(t=>({...t})),bands:this.bands.slice(),bolts:this.bolts.length,
            hostile:this.hostile.length,reason,demo,captures:this.captures.slice()}
    }
}

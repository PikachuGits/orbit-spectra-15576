import { anchors, gate, walls } from './data.js'
type Pen=CanvasRenderingContext2D
export const tau=Math.PI*2
export const pen=(id:string)=>{
    const el=document.getElementById(id) as HTMLCanvasElement
    el.width=1920
    el.height=1080
    const ctx=el.getContext('2d')!
    ctx.scale(2,2)
    ctx.lineJoin='round'
    ctx.lineCap='round'
    return ctx
}
export function line(c:Pen,color:string,width:number,...p:number[]){
    c.beginPath()
    c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke()
}
export function arc(c:Pen,x:number,y:number,r:number,color:string,w=1,a=0,b=tau){
    c.beginPath()
    c.arc(x,y,r,a,b)
    c.lineWidth=w
    c.strokeStyle=color
    c.stroke()
}
export function haze(c:Pen,x:number,y:number,r:number,color:string){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=g
    c.fillRect(x-r,y-r,2*r,2*r)
}
export function label(c:Pen,x:number,y:number,text:string,color:string,size=12){
    c.fillStyle=color
    c.font='bold '+size+'px ui-monospace, Menlo, monospace'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(text,x,y)
}
// All markings are drawn from the same logical coordinates as the colliders.
export function floor(c:Pen,stage:number) {
    const steel='#88b7e0'
    const glow=stage===1?'#5ce3eb':'#ffb45e'
    const bg=c.createLinearGradient(0,0,850,540)
    bg.addColorStop(0,'#0e1d30')
    bg.addColorStop(.5,'#091421')
    bg.addColorStop(1,stage===1?'#131831':'#2b192e')
    c.fillStyle=bg
    c.fillRect(0,0,960,540)
    haze(c,480,270,374,'#26556e55')
    haze(c,480,320,232,'#08644832')
    haze(c,720,-40,352,'#4969ab37')
    haze(c,0,560,320,'#7060af23')
    let stamp=13
    const noise=()=>((stamp=Math.imul(stamp,1664525)+1013904223>>>0)/4294967296)
    for(let i=0;i<850;i++){
        const x=960*noise(),y=540*noise(),w=1.4*noise()
        c.fillStyle='rgba(202,240,255,'+noise()*.5+')'
        c.fillRect(x,y,w,w)
        if(i%79===0) {
            haze(c,x,y,14,'#91c5ff47')
            line(c,'#b1d7ff80',.7,x,y-3,x,y+3)
            line(c,'#b1d7ff80',.7,x-3,y,x+3,y)
        }
    }
    for(let x=0;x<960;x+=30)line(c,steel+'13',.8,x,0,x,540)
    for(let y=0;y<540;y+=30)line(c,steel+'13',.8,0,y,960,y)
    for(let x=30;x<960;x+=90)for(let y=45;y<540;y+=90){
        line(c,steel+'42',.9,x-2,y,x+2,y)
        line(c,steel+'42',.9,x,y-2,x,y+2)
    }
    // Four mirrored cable trunks, an armored perimeter and docking gantries.
    for(const h of [-1,1])for(const v of [-1,1]){
        c.save()
        c.translate(h===1?0:960,v===1?0:540)
        c.scale(h,v)
        for(let i=0;i<3;i++){
            const d=i*5
            line(c,steel+'16',1.5,16,70+d,135-d,70+d,202-d,137+d,270,137+d)
            line(c,steel+'1c',1.2,120+d,240,120+d,182,56+d,118,56+d,87)
            line(c,steel+'21',1.2,285,20+d,345-d,20+d,390-d,65+d,460,65+d)
        }
        line(c,'#15293e',18,10,270,10,52,52,10,480,10)
        line(c,'#3e526a',2,19,270,19,55,55,19,480,19)
        line(c,glow+'bd',2,24,96,24,56,56,24,100,24)
        line(c,glow+'60',2,92,25,142,25)
        line(c,'#75849866',1,30,212,30,136,50,116)
        line(c,'#465d76',5,9,226,9,102)
        line(c,'#132437',10,9,187,9,164)
        line(c,glow,2,10,133,10,113)
        for(let i=0;i<8;i++)line(c,steel+'4b',3,164+i*8,7,161+i*8,13)
        line(c,'#243a52',8,295,13,407,13,424,4)
        for(let i=0;i<4;i++)line(c,'#5c7b91',4,326+i*13,12,330+i*13,12)
        line(c,'#54769345',1,10,270,210,270,240,240,326,240,365,279)
        for(let i=0;i<9;i++)line(c,steel+'63',1,80+i*14,266,80+i*14,262)
        c.restore()
    }
    // Navigation dial. Angular spacing is intentionally regular for aiming.
    for(const [i,r] of [69,74,90,119,140,151,157,181,246,337].entries()){
        if(i%2)c.setLineDash([3,6])
        arc(c,480,270,r,steel+(i<7?'37':'1b'),i===3?1.6:1)
        c.setLineDash([])
    }
    for(let i=0;i<12;i++){
        const a=tau*i/12
        arc(c,480,270,146,steel+'29',6,a+.03,a+tau/12-.03)
        arc(c,480,270,149,steel+'5f',1,a+.03,a+tau/12-.03)
        arc(c,480,270,76,i%3===1?'#a2eec693':steel+'55',2,a+.08,a+.21)
        for(let j=0;j<9;j++){
            const q=a+j*tau/108
            const r=j===0?171:j===3||j===6?166:163
            line(c,steel+'74',1,480+159*Math.cos(q),270+159*Math.sin(q),480+r*Math.cos(q),270+r*Math.sin(q))
        }
    }
    for(const {x,y,color} of anchors){
        haze(c,x,y,105,color+'56')
        arc(c,x,y,47,color+'44')
        arc(c,x,y,55,color+'2c')
        for(let j=0;j<4;j++)arc(c,x,y,40,color,1.8,tau*j/4+.2,tau*j/4+.65)
        c.setLineDash([3,5])
        arc(c,x,y,51,color+'6c')
        c.setLineDash([])
    }
    haze(c,gate.x,gate.y,70,'#779eb84c')
    arc(c,gate.x,gate.y,41,steel+'7d')
    for(const {x,y,w,h} of walls.slice(0,stage===1?4:5)) {
        c.fillStyle='#0207139d'
        c.fillRect(x-3,y+2,w+6,h+6)
        line(c,steel+'84',1.3,x-6,y+8,x-6,y-8,x+12,y-8)
        line(c,steel+'84',1.3,x+w+6,y+h-5,x+w+6,y+h+9,x+w-12,y+h+9)
    }
    label(c,111,51,'S E C T O R   0'+stage,steel+'c1',12)
    for(const x of [402,558]){
        for(let j=0;j<4;j++)line(c,'#ff6c5e77',3,x-11+j*8,493,x-14+j*8,501)
        line(c,'#ff917c79',1,x-20,488,x+19,488)
    }
}

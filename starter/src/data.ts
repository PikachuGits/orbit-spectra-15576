export interface Vec { x: number, y: number }
export interface Wall extends Vec { w: number, h:number }
export const walls: Wall[] = [
    {x:232,y:148,w:120,h:32}, {x:608,y:148,w:120,h:32},
    {x:232,y:360,w:120,h:32}, {x:608,y:360,w:120,h:32},
    {x:425,y:163,w:110,h:22}
]
export const anchors = [
    {id:1,x:820,y:270,tag:'01',name:'赤曜',color:'#ff8a58'},
    {id:2,x:480,y:76, tag:'02',name:'青弧',color:'#50eada'},
    {id:3,x:140,y:270,tag:'03',name:'紫电',color:'#be9aff'}
]
export const gate = {x:480,y:470}
export const origin = {x:480,y:270}
export const dist = (a:Vec,b:Vec) => Math.hypot(a.x-b.x,a.y-b.y)
export const clamp = (n:number,min:number,max:number) => Math.min(max,Math.max(min,n))

// Run from the package root after building solution/. No browser or test runner is needed.
import { Sim } from './solution/dist/sim.js'
import assert from 'node:assert/strict'
const stages=[]
const hold=(s,key,n)=>{
 const keys=new Set(key?[key==='Space'?'Space':'Key'+key]:[])
 for(let j=0;j<n;j++)s.step(keys)
}
const route=[
 ['gate-closed','S',42,[42,1,480,438,0,0]],
 ['return','W',42,[84,1,480,270,0,0]],
 ['first-room','Space',101,[185,1,480,270,3,0]],
 ['transfer','S',42,[227,2,480,270,0,0]],
 ['side-bands','Space',100,[327,2,480,270,2,0]],
 ['barrier-shot','I',1,[328,2,480,270,2,0]],
 ['barrier-block','',15,[343,2,480,270,2,1]],
 ['detour','D',24,[367,2,576,270,2,1]],
 ['over-wall','W',48,[415,2,576,78,2,1]],
 ['third-band','Space',100,[515,2,576,78,3,1]],
 ['safe-row','S',48,[563,2,576,270,3,1]],
 ['gate-lane','A',24,[587,2,480,270,3,1]],
 ['evacuate','S',42,[629,2,480,438,3,1]]
]
const s=new Sim(15576)
s.start()
for(const [name,key,frames,expected] of route){
 hold(s,key,frames)
 const got=[s.frame,s.stage,s.x,s.y,s.bands.length,s.blocked]
 assert.deepEqual(got,expected,name)
 assert.equal(s.phase,name==='evacuate'?'won':'playing',name)
 stages.push({name,key,frames,expected,got,phase:s.phase})
}
assert.deepEqual(s.captures,[227,402])
assert.deepEqual(s.bands,[1,3,2])
assert.deepEqual([s.shots,s.hits,s.blocked,s.hp,s.ammo],[12,9,1,2,12])
const repeat=[]
for(const seed of [1,130,15576,78131,4294967295]){
 const first=new Sim(seed),second=new Sim(seed)
 first.start(true);second.start(true)
 hold(first,'',434);hold(second,'',600)
 assert.equal(first.phase,'won')
 assert.deepEqual(first.captures,[130,304])
 assert.deepEqual(first.snapshot(),second.snapshot())
 repeat.push({seed,phase:first.phase,frame:first.frame,captures:first.captures})
}
console.log(JSON.stringify({stages,final:s.snapshot(),repeat},null,2))

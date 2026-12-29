import test from 'node:test'
import assert from 'node:assert/strict'
import {Sim,distinct} from '../dist/sim.js'
import {winRoute} from '../dist/routes.js'

// Expectations are literal frame counts, geometric distances or arithmetic,
// not calls to collision helpers from the production simulation.
function advance(s,n,...keys) {
    const held=new Set(keys)
    for(let i=0;i<n;i++)s.step(held)
    return s.snapshot()
}
function begin() {const s=new Sim();s.start();return s}
const sectorTwo=()=>{
    const s=begin()
    for(const {keys,frames} of winRoute.slice(0,7))advance(s,frames,...keys)
    return s
}

test('R1 · ready cannot consume input, a new flight has full resources',()=>{
    const s=new Sim()
    const before=s.snapshot()
    assert.deepEqual(advance(s,90,'Space','KeyA'),before)
    assert.equal(s.phase,'ready')
    s.start()
    assert.deepEqual([s.phase,s.stage,s.frame,s.x,s.y,s.hp,s.ammo,s.bands.length],
        ['playing',1,0,480,270,3,12,0])
})
test('R2 · normalized motion, world limits and pause isolation',()=>{
    const s=begin()
    advance(s,1,'KeyW','KeyD')
    assert.ok(Math.abs(Math.hypot(s.x-480,s.y-270)-4)<1e-8)
    s.start()
    const left=advance(s,112,'ArrowLeft')
    assert.equal(left.x,36)
    s.pause()
    const paused=s.snapshot()
    assert.equal(paused.phase,'paused')
    assert.deepEqual(advance(s,80,'KeyD','Space'),paused)
    s.pause()
    assert.equal(advance(s,1,'KeyD').x,40)
})
test('R2/R4 · player cannot walk through cover and projectile hits it',()=>{
    const s=begin()
    advance(s,40,'KeyA')
    advance(s,50,'KeyW')
    assert.deepEqual([s.x,s.y],[320,192])
    const result=advance(s,1,'KeyI')
    assert.deepEqual([result.blocked,result.hits,result.bolts],[1,0,0])
})
test('R3 · only fire when stationary, first shot on tick 1 then 13',()=>{
    const s=begin()
    advance(s,24,'KeyW','KeyL')
    assert.equal(s.shots,0)
    s.start()
    assert.equal(advance(s,1,'KeyL').ammo,11)
    assert.equal(advance(s,11,'KeyL').shots,1)
    assert.equal(advance(s,1,'KeyL').shots,2)
})
test('R3 · magazine floor, 60-tick refill and manual reload',()=>{
    const s=begin()
    advance(s,133,'KeyK')
    assert.deepEqual([s.shots,s.ammo,s.reload],[12,0,60])
    assert.equal(advance(s,59,'KeyK').shots,12)
    advance(s,1,'KeyK')
    assert.deepEqual([s.shots,s.ammo,s.reload],[13,11,0])
    assert.equal(advance(s,1,'ShiftLeft').reload,60)
    assert.equal(advance(s,60).ammo,12)
})
test('R4 · center shot to the east starts 340 units away and hits at tick 20',()=>{
    const s=begin()
    advance(s,13,'KeyL')
    assert.equal(advance(s,6).hits,0)
    assert.equal(advance(s,1).hits,1)
    assert.deepEqual(advance(s,11).bands,[])
    assert.deepEqual(advance(s,1).bands,[1])
    advance(s,40,'KeyL')
    assert.equal(s.hits,2)
    assert.deepEqual(s.bands,[1])
})
test('R4 · stage two north blocker absorbs the sixth projectile step',()=>{
    const s=sectorTwo()
    advance(s,1,'KeyI')
    assert.equal(advance(s,4).blocked,0)
    assert.equal(advance(s,1).blocked,1)
    assert.equal(advance(s,15).hits,0)
})
test('R5 · duplicate frequencies cannot unlock the gate',()=>{
    assert.equal(distinct([1,2,1,3]),true)
    assert.equal(distinct([1,2,1]),false)
    assert.equal(distinct([]),false)
    const s=begin()
    advance(s,50,'KeyS')
    assert.deepEqual([s.stage,s.y,s.captures.length],[1,470,0])
})
test('R5 · automatic fire cycles clear signals and stops at the obstruction',()=>{
    const s=begin()
    advance(s,110,'Space')
    assert.deepEqual(s.bands.toSorted(),[1,2,3])
    const q=sectorTwo()
    advance(q,120,'Space')
    assert.deepEqual(q.bands.toSorted(),[1,3])
    assert.equal(q.blocked,0)
})
test('R6 · edge of exit circle, new map resets resources and sector clock',()=>{
    const s=begin()
    for(const {keys,frames} of winRoute.slice(0,6))advance(s,frames,...keys)
    assert.equal(advance(s,41,'KeyS').y,434)
    assert.equal(s.stage,1)
    advance(s,1,'KeyS')
    assert.deepEqual([s.stage,s.tick,s.frame,s.x,s.y,s.ammo,s.hp,s.shots,s.bands.length],[2,0,130,480,270,12,3,0,0])
})
test('R6/R8 · automatic demo and independent input replay end identically',()=>{
    const s=begin()
    for(const {keys,frames} of winRoute)advance(s,frames,...keys)
    const won=s.snapshot()
    assert.deepEqual([won.phase,won.frame,won.tick,won.ammo,won.hits,won.hp,won.bands,won.captures],
        ['won',434,304,3,9,3,[1,3,2],[130,304]])
    assert.deepEqual(advance(s,90,'KeyL'),won)
    s.start(true)
    assert.deepEqual(advance(s,510,'KeyA'),{...won,demo:true})
})
test('R7 · seed 15576 idle damage and loss, frozen outcome, clean reset',()=>{
    const s=begin()
    assert.equal(advance(s,239).hostile,0)
    assert.equal(advance(s,1).hostile,1)
    assert.equal(advance(s,54).hp,3)
    assert.equal(advance(s,1).hp,2)
    assert.equal(advance(s,122).hp,1)
    const loss=advance(s,118)
    assert.deepEqual([loss.phase,loss.reason,loss.frame,loss.hp],['lost','hull',535,0])
    assert.deepEqual(advance(s,10,'Space'),loss)
    s.reset()
    assert.deepEqual(s.snapshot(),new Sim().snapshot())
    s.start()
    assert.deepEqual(advance(s,1800),loss)
})
test('R7 · cover stops incoming fire, incomplete sector times out on tick 1800',()=>{
    const s=begin()
    advance(s,70,'KeyA')
    assert.equal(advance(s,1729).phase,'playing')
    advance(s,1)
    assert.deepEqual([s.reason,s.tick,s.hp],['timeout',1800,3])
})
test('R8 · invalid seed, invalid aim, unrecognized and mutually opposed keys',()=>{
    for(const seed of [0,2.5,NaN,-1,2**32,'3'])assert.throws(()=>new Sim(seed),RangeError)
    const s=begin()
    s.step(new Set(['KeyA','KeyD','KeyT']),{x:NaN,y:Infinity})
    assert.deepEqual([s.shots,s.x,s.y],[0,480,270])
    const copy=s.snapshot()
    copy.targets[0].hp=0
    copy.bands.push(1)
    assert.equal(s.targets[0].hp,2)
    assert.deepEqual(s.bands,[])
})

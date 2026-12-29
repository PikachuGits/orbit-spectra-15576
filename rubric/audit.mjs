import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { plans, pairs, viewports } from './plan.mjs'

export const sha = data => createHash('sha256').update(data).digest('hex')
const digest = value => sha(JSON.stringify(value))
export const planDigest = digest({plans,pairs,viewports})

export function checkRow(spec,row) {
  const [id,req,input,expected,photo] = spec
  for(const [field,value] of Object.entries({id,req,input,expected}))
    assert.deepEqual(row[field],value, id+' · changed '+field)
  const a = row.actual
  for (const [key,val] of Object.entries(expected)) {
    assert.deepEqual(a[key],val, id+' · '+key+' expected '+JSON.stringify(val)+' got '+JSON.stringify(a[key]))
  }
  for (const field of ['stage','tick','frame','hp','ammo','shots','hits','blocked','cooldown','reload','bolts','hostile'])
    assert(Number.isInteger(a[field]) && a[field]>=0, id+' · '+field)
  assert.equal(a.seed,15576,id)
  assert(a.ammo<=12 && a.hp<=3 && a.hits+a.blocked<=a.shots,id)
  assert(a.x>=36 && a.x<=924 && a.y>=36 && a.y<=504,id)
  assert.equal(row.frame,a.frame,id)
  const captions={ready:'待出发',playing:a.demo?'演示中':'采样中',paused:'已暂停',won:'任务完成',lost:'未完成'}
  const banners={ready:'',playing:'',paused:'任务已暂停',won:'采样成功',lost:'撤离失败'}
  assert.deepEqual(row.panel,{
    frame:a.frame, ammo:a.ammo, stage:a.stage, bands:a.bands.length,
    hp:a.hp, magazine:a.ammo, caption:captions[a.phase], banner:banners[a.phase],
    waves:a.cores.map(n=>n?(a.stage+1-n)+' / '+(a.stage+1):'已采集'),
    time:'00:'+String(Math.ceil((1800-a.tick)/60)).padStart(2,'0')
  },id+' · visible values')
  assert.deepEqual(row.hud,{phase:a.phase,stage:String(a.stage),frame:String(a.frame)},id+' · stale HUD')
  assert.deepEqual(a.targets.map(t=>[t.id,t.x,t.y]),[[1,820,270],[2,480,76],[3,140,270]],id)
  assert.deepEqual(a.cores,a.targets.map(t=>t.hp),id)
  assert(a.cores.every(v=>Number.isInteger(v) && v>=0 && v<=a.stage+1),id)
  assert.equal(a.hits,3*(a.stage+1)-a.cores.reduce((s,n)=>s+n,0),id)
  assert.deepEqual([...a.bands].sort(),a.targets.filter(t=>t.hp===0).map(t=>t.id),id)
  if (input.reject) {
    assert.deepEqual(row.rejections,input.reject.map(()=> 'RangeError'),id)
    assert.equal(row.identicalAfterReject,true,id)
  }
  if (!photo) assert.equal(row.photo,undefined,id)
}

export function checkSeries(sections) {
  const book = new Map()
  assert.equal(sections.length,viewports.length)
  for (const [index,v] of viewports.entries()) {
    const s=sections[index]
    assert.deepEqual(s.viewport,v)
    assert.equal(s.layout.width,v.width)
    assert.equal(s.layout.height,v.height)
    assert.equal(s.layout.webgl2,true,'WebGL2 context unavailable')
    assert.equal(s.layout.overflow,0,'viewport overflow')
    assert(s.layout.canvas[0]>=200 && s.layout.canvas[1]>=100)
    assert.equal(s.rows.length,plans[v.name].length,v.name+' · incomplete run')
    assert.deepEqual(s.external,[],v.name+' · external asset requests')
    for(const [i,spec] of plans[v.name].entries()) {
      const row=s.rows[i]
      checkRow(spec,row)
      if(spec[4])assert.equal(row.photo?.file,v.name+'-'+spec[4]+'.png')
      assert(!book.has(row.id),row.id)
      book.set(row.id,row.actual)
    }
  }
  for(const [a,b] of pairs) {
    assert(book.has(a)&&book.has(b))
    assert.deepEqual(book.get(a),book.get(b),a+' / '+b+' · snapshot mismatch')
  }
  const fingerprints = Object.fromEntries(['F03','F07','H04','W23','T23','M09'].map(id=>[id,digest(book.get(id))]))
  const requirements=[...new Set(sections.flatMap(s=>s.rows.map(r=>r.req)))].sort()
  assert.deepEqual(requirements,['R1','R2','R3','R4','R5','R6','R7','R8'])
  return {observations:book.size, pairs:pairs.length, requirements, fingerprints}
}

export async function inspectPng(dir,file,v) {
  const buf=await readFile(join(dir,file))
  assert.equal(buf.subarray(0,8).toString('hex'),'89504e470d0a1a0a',file)
  assert.equal(buf.readUInt32BE(16),v.width,file+' · width')
  assert.equal(buf.readUInt32BE(20),v.height,file+' · height')
  assert(buf.length>8000,file+' · truncated or blank')
  return {file,bytes:buf.length,sha256:sha(buf)}
}

export async function audit(dir) {
  const r=JSON.parse(await readFile(join(dir,'session.json'),'utf8'))
  assert.equal(r.schema,1)
  assert.equal(r.planSHA256,planDigest,'test plan changed')
  assert.deepEqual(r.errors,[])
  assert.equal(r.status,'pass')
  const summary=checkSeries(r.sections)
  assert.deepEqual(r.summary,summary)
  const shots = new Set()
  for(const s of r.sections)for(const row of s.rows)if(row.photo){
    const info=await inspectPng(dir,row.photo.file,s.viewport)
    assert.deepEqual(info,row.photo,row.photo.file)
    assert(!shots.has(info.sha256),row.photo.file+' · duplicated screenshot')
    shots.add(info.sha256)
  }
  // Negative controls are in memory. Each must fail for its intended reason.
  for(const [id,field,value] of [['A04','shots',2],['W15','blocked',0],['H04','reason','hull']]){
    const copy=structuredClone(r.sections)
    const entry=copy[0].rows.find(row=>row.id===id)
    entry.actual[field]=value
    assert.throws(()=>checkSeries(copy),new RegExp(id+' · '+field+' expected'))
  }
  return {runner:r.runner,observations:summary.observations,pairs:summary.pairs,images:shots.size,detectedControls:3}
}


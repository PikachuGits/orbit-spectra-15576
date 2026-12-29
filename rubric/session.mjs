// Shared observations for the live browser run and the independent buyer rerun.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { plans, viewports } from './plan.mjs'
import { planDigest, checkRow, checkSeries, inspectPng, audit } from './audit.mjs'

async function command(page,input,beforeClick,cdp) {
  if (input.click) {
    await beforeClick(page)
    await page.click(input.click)
  } else if (input.press) {
    await page.keyboard.press(input.press)
  } else if (input.reject) {
    return page.evaluate(values=>{
      const before=JSON.stringify(window.orbit.snapshot())
      const rejections=values.map(n=>{
        try {window.orbit.advance(n==='NaN'?Number.NaN:n);return 'accepted'}
        catch (e) {return e.name}
      })
      return {rejections,identicalAfterReject:before===JSON.stringify(window.orbit.snapshot())}
    },input.reject)
  } else if(input.touch) {
    await beforeClick(page)
    const point=await page.evaluate(key=>{
      const button=document.querySelector('[data-key="'+key+'"]')
      const rect=button.getBoundingClientRect()
      const x=rect.x+rect.width/2,y=rect.y+rect.height/2
      if (!rect.width || !rect.height || !button.contains(document.elementFromPoint(x,y))) {
        throw Error('Control unavailable '+key)
      }
      return {x,y,id:1}
    },input.touch)
    await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    try {await page.evaluate(n=>{window.orbit.advance(n)},input.frames)}
    finally {await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  } else if (input.frames) {
    const held=[]
    try {
      for (const k of input.hold) {await page.keyboard.down(k);held.push(k)}
      await page.evaluate(n=>{window.orbit.advance(n)},input.frames)
    } finally {
      for(const k of held.reverse()) await page.keyboard.up(k)
    }
  }
  return {}
}
async function state(page) {
  return page.evaluate(()=>{
    const a=window.orbit.snapshot()
    const {phase,stage,frame}=document.querySelector('#board').dataset
    const read=key=>document.querySelector('#'+key).textContent.trim()
    const panel={frame:Number(read('frame')),ammo:Number(read('ammo')),stage:Number(read('sector')),bands:Number(read('bands').split('/')[0].trim())}
    Object.assign(panel,{
      hp:document.querySelectorAll('#shield .on').length,
      magazine:document.querySelectorAll('#rounds .on').length,
      waves:[0,1,2].map(i=>read('wave'+i)),
      caption:read('phaseText'),
      banner:document.querySelector('#notice').hidden?'':read('big'),
      time:read('remaining')
    })
    return {frame:a.frame,actual:{...a,cores:a.targets.map(t=>t.hp)},hud:{phase,stage,frame},panel}
  })
}
const layout = () => {
  const canvas=document.querySelector('#arena'), b=canvas.getBoundingClientRect()
  const gl=canvas.getContext('webgl2')
  return {width:innerWidth,height:innerHeight,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),
    canvas:[Math.round(b.width),Math.round(b.height)],webgl2:!!gl&&!gl.isContextLost()}
}
export async function runSession({url,dir,runner,visit,beforeClick=async()=>{},errors=[]}) {
  await mkdir(dir,{recursive:true})
  const report={schema:1,runner,planSHA256:planDigest,started:new Date().toISOString(),status:'running',sections:[],errors}
  const save=()=>writeFile(join(dir,'session.json'),JSON.stringify(report,null,2)+'\n')
  let current='loading'
  try {
    for(const v of viewports) {
      await visit(v,async (page,cdp)=>{
        current=v.name+' · startup'
        await page.goto(url+'?test=1')
        await page.waitForFunction(()=>typeof window.orbit?.advance==='function' &&
          document.querySelector('#board')?.dataset.phase==='ready',undefined,{timeout:40000})
        await page.evaluate(async()=>{await document.fonts.ready})
        const series={viewport:v,layout:await page.evaluate(layout),rows:[],external:[]}
        report.sections.push(series)
        for(const spec of plans[v.name]) {
          const [id,req,input,expected,label]=spec
          current=v.name+' · '+id
          const info=await command(page,input,beforeClick,cdp)
          const row={id,req,input,expected,...info,...await state(page)}
          series.rows.push(row)
          checkRow(spec,row)
          if (label) {
            // Allow the WebGL frame and the matching DOM overlay to be presented.
            await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
            const file=v.name+'-'+label+'.png'
            await page.screenshot({path:join(dir,file)})
            row.photo=await inspectPng(dir,file,v)
            console.log(id, row.frame, row.hud.phase, file)
          }
          if(errors.length)throw Error(errors[0])
        }
        series.external=await page.evaluate(()=>performance.getEntriesByType('resource')
          .map(e=>new URL(e.name)).filter(u=>/^https?:$/.test(u.protocol)&&u.origin!==location.origin).map(u=>u.origin))
      })
      await save()
    }
    current='cross-check'
    if(errors.length)throw Error(errors[0])
    report.summary=checkSeries(report.sections)
    report.status='pass'
    report.finished=new Date().toISOString()
    await save()
    console.log('Verified',await audit(dir))
    return report
  } catch (e) {
    report.status='fail'
    report.failure={step:current,reason:String(e.message).slice(0,500)}
    await save()
    console.error(current,report.failure.reason)
    throw e
  }
}


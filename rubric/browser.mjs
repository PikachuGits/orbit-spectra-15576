// Buyer-side test entry. Run npm test from solution/ after installing dependencies.
import { createRequire } from 'node:module'
import { mkdtemp } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { host } from './server.mjs'
import { runSession } from './session.mjs'
const {chromium} = createRequire(new URL('../solution/package.json',import.meta.url))('playwright')
const base = fileURLToPath(new URL('../solution/',import.meta.url))
const dir = await mkdtemp(join(base,'report-'))
console.log('Report',dir)
const server=await host()
let browser
try {
  browser=await chromium.launch({headless:true})
  const errors=[]
  async function visit(v,fn) {
    const context=await browser.newContext({
      viewport:{width:v.width,height:v.height}, deviceScaleFactor:1,
      isMobile:v.name==='narrow',hasTouch:v.name==='narrow',serviceWorkers:'block'
    })
    try {
      await context.route('**/*',async route=>{
        const u=new URL(route.request().url())
        if (/^https?:$/.test(u.protocol)&&u.origin!==new URL(server.url).origin) {
          errors.push('Unbundled asset '+u.origin)
          await route.abort()
        } else await route.continue()
      })
      const p=await context.newPage()
      p.setDefaultTimeout(15000)
      p.on('pageerror',error=>errors.push(error.message))
      p.on('response',response=>{if(response.status()>=400)errors.push('HTTP '+response.status()+' '+response.url())})
      const cdp = await context.newCDPSession(p)
      await fn(p,(method,params)=>cdp.send(method,params))
    } finally {await context.close()}
  }
  await runSession({url:server.url,dir,runner:'Playwright / Chromium '+browser.version(),visit,errors})
} finally {
  try {await browser?.close()} finally {await server.close()}
}


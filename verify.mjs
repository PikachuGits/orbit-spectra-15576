import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { audit } from './rubric/audit.mjs'

const [mode,local,...extra]=process.argv.slice(2)
if(mode!=='--records-only'||extra.length)throw Error('node verify.mjs --records-only [report-directory]')
const dir = local ? resolve(local) : fileURLToPath(new URL('./evidence/',import.meta.url))
const result=await audit(dir)
if(!local) {
  const rules=await readFile(join(dir,'rules.tap'),'utf8')
  const n=Number(rules.match(/^# tests (\d+)$/m)?.[1])
  assert(n>0 && Number(rules.match(/^# pass (\d+)$/m)?.[1])===n,'incomplete rules')
  for(const key of ['fail','cancelled','skipped','todo']) assert(rules.includes('# '+key+' 0\n'),key)
  result.rules=n
}
console.log('Recorded evidence verified',JSON.stringify(result))


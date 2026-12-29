// Loopback-only test server. No project files outside the built game are exposed.
import { readFile, readdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../solution/dist/', import.meta.url))
const types = {'.html': 'text/html', '.js':'text/javascript', '.mjs':'text/javascript',
  '.css':'text/css', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png',
  '.woff2':'font/woff2', '.webp':'image/webp'}
export async function host() {
  const files = new Map()
  async function add(dir, prefix) {
    for (const d of await readdir(dir,{withFileTypes:true})) {
      const file = join(dir,d.name), route = prefix + d.name
      if (d.isDirectory()) await add(file, route + '/')
      if (d.isFile() && types[extname(d.name)]) files.set(route, await readFile(file))
    }
  }
  await add(root,'/')
  if (!files.has('/index.html')) throw Error('Build solution first')
  const server = createServer((req,res)=>{
    const route = req.url.split('?')[0]
    const file = route === '/' ? '/index.html' : route
    if (req.headers.host !== server.address().address + ':' + server.address().port ||
        req.headers['sec-fetch-site'] === 'cross-site' || !['GET','HEAD'].includes(req.method)) {
      res.writeHead(403).end()
    } else if (file === '/favicon.ico') res.writeHead(204).end()
    else if (!files.has(file)) res.writeHead(404).end()
    else res.writeHead(200, {
      'cache-control':'no-store', 'x-content-type-options':'nosniff',
      'content-type':types[extname(file)], 'content-length':files.get(file).length
    }).end(req.method === 'HEAD' ? undefined : files.get(file))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url = 'http://127.0.0.1:'+server.address().port+'/'
  return {url, close:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections()})}
}

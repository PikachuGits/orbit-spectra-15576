import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {extname} from 'node:path'
const portIndex=process.argv.indexOf('--port')
const port=Number(portIndex>=0?process.argv[portIndex+1]:process.env.PORT||4195)
if(!Number.isInteger(port)||port<0||port>65535) throw Error('Invalid port')
const mime={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.txt':'text/plain'}
const server=createServer((req,res)=>{
 try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname
  if(pathname==='/favicon.ico'){res.writeHead(204);res.end();return}
  const f=pathname==='/'?'index.html':pathname.slice(1)
  if(!/^[\w.-]+\.(?:js|html|css|mjs|txt)$/.test(f)) throw Error()
  const data=readFileSync('dist/'+f)
  res.writeHead(200,{'Content-Type':mime[extname(f)]+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  res.end(data)
 }catch{res.writeHead(404);res.end()}
})
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))

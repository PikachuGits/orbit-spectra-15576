import {copyFileSync} from 'node:fs'
for(const file of ['index.html','deck.css']) copyFileSync('src/'+file,'dist/'+file)
copyFileSync('node_modules/playcanvas/build/playcanvas.min.mjs','dist/playcanvas.min.mjs')
copyFileSync('node_modules/playcanvas/LICENSE','dist/PLAYCANVAS-LICENSE.txt')

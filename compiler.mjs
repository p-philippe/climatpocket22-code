/** Génère une édition autonome sans dépendances. Lancer avec node compiler.mjs. */
import {readFileSync, writeFileSync} from 'node:fs'
import {extname} from 'node:path'
const root=new URL('jeu/',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8')
function data(file){
  const media={'.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf'}[extname(file)]
  return 'data:'+media+';base64,'+readFileSync(new URL(file,root)).toString('base64')
}
const css=read('style.css').replace(/url\((assets\/[^)]+)\)/g,(_,name)=>'url('+data(name)+')')
const scripts=[]
let html=read('index.html')
  .replace(/ *<script defer src="frequentation.js"><\/script>\n/,'') // pas de compteur de visites dans le fichier autonome
  .replace(/<link rel="preload".*?>/,'')
  .replace(/ *<link rel="apple-touch-icon".*?>\n/,'')
  .replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>')
  .replaceAll('assets/goutte.svg',data('assets/goutte.svg'))
  .replace(/<script defer src="(.+?)"><\/script>/g,(_,src)=>{scripts.push(read(src).replace("'licence.html'","'https://climatpocket22.vercel.app/licence.html'"));return ''})
  .replace('</body>',()=>scripts.map(s=>'<script>\n'+s+'\n</script>').join('\n')+'\n</body>')
const licenses=['LilitaOne','Nunito'].map(font=>read('assets/'+font+'-OFL.txt')).join('\n')
html=html.replace('</head>',()=>'<!--\nClimat Pocket. Licensed under the EUPL-1.2. https://github.com/p-philippe/climatpocket22-code\n\n'+licenses+'\n-->\n</head>')
writeFileSync(new URL('Climat-Pocket.html',import.meta.url),html)

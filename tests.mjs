// Exécuter avec node tests.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const defs = readFileSync(new URL('jeu/model.js',import.meta.url), 'utf8')
const model=runInNewContext(defs+';({effect, planted, growth, shoreShield, episodes, missions, sites, simulate, newGame, validate, projection, starsFor, secondChance, availableBuilds, upgrade})')
const moves=seq=>seq.map(b=>b && ({project:b[0],site:b[1]}))
const paths=[
  [[0,1],[4,7],[2,3],[5,5],[0,4],[3,2]],
  [[6,8],[2,1],[2,3],[5,5],[1,0],[4,7]],
  [[2,0],[1,6],[0,4],[3,2],[0,7],[5,5]],
  [[0,4],[4,7],[5,5],[5,2],[1,6],[2,1]],
  [[5,5],[2,1],[1,6],[2,3],[1,0],[4,7]]
]
const snapshot=state=>JSON.stringify([state.current,state.money])
for(const [i,path] of paths.entries()){
  const state=model.newGame(false,i)
  const none={...state,history:Array(6).fill(null)}
  assert.equal(model.simulate(none).won,false)
  for(const build of moves(path)){
    const before=snapshot(model.simulate(state))
    const preview=model.projection(state,build)
    const worstCase=model.projection(state,build,5)
    assert.equal(snapshot(model.simulate({...state,history:[...state.history,build].concat(Array(5-state.history.length).fill(null))})),snapshot(worstCase))
    state.plan=build
    assert(model.validate(state))
    state.plan=null
    assert.equal(snapshot(model.simulate(state)),before)
    state.history.push(build)
    assert(model.validate(state))
    assert.equal(snapshot(model.simulate(state)),snapshot(preview))
  }
  const result=model.simulate(state)
  assert(result.won)
  assert.equal(model.starsFor(result.current),3)
  assert.equal(model.secondChance(state),null)
  console.log('Scénario',i,'validé',result.current)
}
assert.equal(paths.length,model.missions.length)
assert(model.episodes.every(e=>e.fact&&e.story))
const legacy={order:[0,1,2,3,4,5],history:moves([[2,3],[2,1],[5,5]]),plan:{project:5,site:4}}
assert(model.validate(legacy))
assert.equal(model.projection(legacy).money,20)
assert(!model.validate({...legacy,plan:{project:2,site:3}}))
assert(!model.validate({...legacy,history:[...legacy.history,legacy.plan],plan:{project:0,site:2}}))
const failed={...legacy,history:[...legacy.history,legacy.plan,null,null],plan:null}
assert.equal(model.simulate(failed).won,false)
const alternate=model.secondChance(failed)
assert(alternate.won)
failed.history[alternate.turn]=alternate.build
assert(model.validate(failed))
assert(model.simulate(failed).won)
assert.equal(Math.max(...model.simulate(failed).current),alternate.high)
assert.equal(model.starsFor([0,40,50]),1)
assert.equal(model.starsFor([43,29,45]),2)
assert.equal(model.starsFor([45,35,51]),0)
console.log('Ancienne sauvegarde, budget, conseil après défaite et seuils validés')
// Trees only cool the town when they are planted near the houses.
const trees=model.sites.map((site,i)=>site.choices.includes(0)&&{built:!!site.built,cooling:model.effect({project:0,site:i})[2]}).filter(Boolean)
const near=trees.filter(t=>t.built).map(t=>t.cooling), far=trees.filter(t=>!t.built).map(t=>t.cooling)
assert(near.length&&far.length)
assert(Math.min(...near)>=5*Math.max(...far))
console.log('Effet des arbres selon le lieu validé')
// A hedge gives half its effect at once and the rest at the end of the next turn.
const hedge={project:1,site:0}
assert.equal([...model.planted(hedge)].join(),'6,3,1')
const grown=model.simulate({...model.newGame(),history:[hedge,null]}).results
assert.equal([...grown[0].grown].join(),'0,0,0')
assert.equal([...grown[1].grown].join(),[...model.growth(hedge)].join())
assert.equal(model.growth({project:2,site:1}).join(),'0,0,0')
// Only the estuary wetland holds back the sea.
const sea=build=>model.simulate({...model.newGame(false,4),history:[build,null]}).results[1].blocked[0]
assert.equal(sea({project:2,site:1}),model.shoreShield)
assert.equal(sea({project:2,site:3}),0)
console.log('Pousse des plantations et submersion marine validées')
// Upkeep holds back rain for a while, can be repeated, and never replaces building.
const river={project:6,site:8}, drains={project:7,site:9}
const avoided=(mission,...history)=>model.simulate({...model.newGame(false,mission),history}).results.map(r=>r.cared[0]).join()
assert.equal(avoided(0,river,null,null,null),'16,0,0,4')
assert.equal(avoided(0,river,null,null,river),'16,0,0,16')
assert.equal(avoided(0,drains,null,null,null),'20,0,0,0')
assert.equal(avoided(0,null,null,drains,null),'0,0,0,10')
assert.equal(avoided(1,null,null,null,null,null,drains),'0,0,0,0,0,0')
assert.equal(avoided(4,null,river),'0,0')
assert.equal(avoided(0,null,river),'0,0')
const upkeep={...model.newGame(),history:[river,river,drains],plan:drains}
assert(model.validate(upkeep))
assert.equal(model.simulate(upkeep).money,100+30-40)
assert(model.availableBuilds(model.simulate(upkeep).installed).some(b=>b.site===8))
assert(!model.validate({...upkeep,plan:{project:6,site:3}}))
for(const i of model.missions.keys()) for(const job of [river,drains])
  assert(!model.simulate({...model.newGame(false,i),history:Array(6).fill(job)}).won)
// A game saved with the former single upkeep card stays valid.
const formerSave=()=>({...model.newGame(),history:[{project:6,site:9},river],plan:{project:6,site:9}})
assert(!model.validate(formerSave()))
assert(model.validate(model.upgrade(formerSave())))
assert.equal(model.upgrade(null),null)
console.log('Entretien validé')

// Relais des avis, avec un faux stockage.
const {receive, preflight, review} = await import('./relais/avis.js')
const site='https://climatpocket22.vercel.app'
const files=new Map()
let save=async(name,text)=>{files.set(name,text)}
const send=(body,{origin=site,ip='1',host='climatpocket22.vercel.app'}={})=>receive(new Request('https://relais.test/api/avis',{method:'POST',
  headers:{...(origin&&{origin}),host,'x-forwarded-for':ip},body:typeof body==='string'?body:JSON.stringify(body)}),(...a)=>save(...a)).then(r=>r.status)
const good={note:5,avis:'  Super jeu  ',site:''}
const realError=console.error
console.error=()=>{}
process.env.VERCEL_ENV='production'
assert.equal(await send(good,{origin:'https://ailleurs.test'}),403)
assert.equal(await send(good,{origin:null}),403)
assert.equal(await send({...good,site:'robot'},{origin:'null'}),204)
for(const bad of ['{','null',{note:6,avis:''},{note:'5',avis:''},{note:1.5,avis:''},{note:3},{note:3,avis:'x'.repeat(1001)}])
  assert.equal(await send(bad),400)
assert.equal(await send('x'.repeat(8001)),413)
assert.equal(await send({...good,site:'robot'}),204)
assert.equal(files.size,0)
assert.equal(await send(good,{origin:'https://climatpocket22.vercel.app'}),204)
const [[name,text]]=files
const stored=JSON.parse(text)
assert.match(name,/^avis\/\d{4}-\d\d-\d\dT[\d-]+Z-[0-9a-f]{8}\.json$/)
assert.deepEqual([stored.note,stored.avis,Object.keys(stored).join()],[5,'Super jeu','id,recu,note,avis'])
for(let i=0;i<39;i++) assert.equal(await send(good),204)
assert.equal(await send(good),429)
const ask=(query,headers={})=>review(new Request('https://relais.test/api/avis'+query,{headers}),async(prefix,wanted)=>
  [...files.keys()].filter(n=>n.startsWith(prefix)&&wanted(n)).map(n=>JSON.parse(files.get(n))))
assert.equal((await ask('')).status,404)
process.env.VERCEL_URL='climat-pocket-essai.vercel.app'
assert.equal((await ask('',{host:'climatpocket22.vercel.app'})).status,404)
assert.equal((await ask('',{host:process.env.VERCEL_URL})).status,200)
delete process.env.VERCEL_URL
process.env.VERCEL_ENV='preview'
assert.equal(await send(good,{ip:'2'}),204)
assert.equal((await (await ask('')).json()).avis.length,40)
assert.equal((await (await ask('?dossier=essais')).json()).avis.length,1)
assert.equal((await (await ask('?depuis=2999')).json()).avis.length,0)
save=async()=>{throw new Error('panne')}
assert.equal(await send(good,{ip:'3'}),502)
const allowed=preflight(new Request('https://relais.test/',{method:'OPTIONS',headers:{origin:site,host:'climatpocket22.vercel.app'}}))
assert.equal(allowed.headers.get('access-control-allow-origin'),site)
console.error=realError
console.log('Relais des avis validé')

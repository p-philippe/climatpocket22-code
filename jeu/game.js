'use strict'
const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const map = $('#map'), scene = $('#scene'), dialog = $('#dialog')
const clamp = (n,low,high) => Math.min(high,Math.max(low,n))
const key = 'climatpocket-1'
function read(name) {
  try { return JSON.parse(localStorage.getItem(key + name)) } catch { return null }
}
function write(name, data) {
  try { localStorage.setItem(key + name, JSON.stringify(data)) } catch { /* game remains playable in private mode */ }
}
let game = upgrade(read('game'))
const firstVisit = !game && !read('intro')
if (!validate(game)) game = newGame()
game.mission ??= 0
let data = simulate(game)
let selected = null, busy = false, toastTimer
const savedRecords = read('records')
// Only wins count. Older versions also stored the score of lost games, without any star.
const records = missions.map((_,i)=>{
  const stars=clamp(Number(savedRecords?.[i]?.stars)||0,0,3)
  return {stars, score:stars?clamp(Number(savedRecords[i].score)||0,0,100):0}
})
function saveResult() {
  if(!data.won) return
  const record=records[game.mission]
  record.score=Math.max(record.score,data.score)
  record.stars=Math.max(record.stars,starsFor(data.current))
  write('records',records)
}
let prefs = read('options') || {audio:true, motion:!matchMedia('(prefers-reduced-motion: reduce)').matches}
let context
function playSound(type='tap') {
  if (!prefs.audio) return
  try {
    context ||= new (window.AudioContext||window.webkitAudioContext)()
    if(context.state==='suspended') context.resume()
    const time=context.currentTime, wave=context.createOscillator(), gain=context.createGain()
    const [start,end,duration] = {
      tap:[510,310,.08], build:[290,790,.2], next:[390,630,.13], undo:[430,170,.15], win:[580,1170,.34]
    }[type]
    wave.frequency.setValueAtTime(start,time)
    wave.frequency.exponentialRampToValueAtTime(end,time+duration)
    gain.gain.setValueAtTime(.0001,time)
    gain.gain.exponentialRampToValueAtTime(.082,time+.007)
    gain.gain.exponentialRampToValueAtTime(.0001,time+duration)
    wave.connect(gain).connect(context.destination)
    wave.start(time)
    wave.stop(time+duration+.01)
  } catch { /* sound is optional */ }
}
function syncPrefs(){
  const b=$('#audio')
  b.innerHTML=icon(prefs.audio?'sound':'muted')
  b.title=prefs.audio?'Couper le son':'Activer le son'
  b.setAttribute('aria-label',b.title)
  document.body.classList.toggle('still',!prefs.motion)
  write('options',prefs)
}
function notify(text) {
  clearTimeout(toastTimer)
  $('#notice').textContent=text
  $('#notice').hidden=false
  toastTimer=setTimeout(()=>$('#notice').hidden=true,2900)
}
const action=(id,label,cls='primary',more='')=>`<button class="${cls}" data-action="${id}" ${more}>${label}</button>`
const closeBtn=action('close',icon('close'),'round','aria-label="Fermer"')
const signed=n=>n>0?'+'+n:n<0?'−'+(-n):'0'
const changes=nums=>`<span class="effects">${nums.map((n,i)=>n?`<span class="r${i}" title="${risks[i]}"><span class="sr">${risks[i]}</span>${riskIcon(i)}${signed(n)}</span>`:'').join('')}</span>`
const relief=nums=>changes(nums.map(n=>-n))
const factHTML=e=>`<p class="fact"><b>Et en Bretagne ?</b> ${e.fact}</p>`
const fullSize='effet complet à la fin du prochain tour'
const occupied = i => data.installed.find(b=>b.site===i) || (game.plan?.site===i?game.plan:undefined)
// Rise avoided this turn by an upkeep job, on top of what is already in place.
const careGain = build => projection(game,null).current.map((v,i)=>v-projection(game,build).current[i])
const targets = p => sites.map((s,i)=>s.choices.includes(p)&&!occupied(i)?i:null).filter(i=>i!==null)
const goal='À la fin du 6ᵉ tour, chaque risque doit être à <strong>50 % ou moins</strong>.'
// Where the gauges stand against the goal, and how long is left.
function goalNote(values,left){
  const over=risks.flatMap((name,i)=>values[i]>limit?[name+' : '+pointsText(values[i]-limit)+' de trop']:[])
  const time=left?`Il reste ${left} tour${left>1?'s':''} ${over.length?'pour revenir à 50 % ou moins':'à tenir'}.`:''
  return `<p class="note objective${over.length?' over':''}">${icon('target')}<span>${over.length?over.join(', ')+'.':'Les trois risques sont à 50 % ou moins.'} ${time}</span></p>`
}
const advice=[
  'Pour freiner le ruissellement, restaure une zone humide ou plante des haies en travers des pentes.',
  'Pour mieux traverser les périodes sèches, installe une cuve à la ferme ou protège les cultures avec une haie.',
  'Pour rafraîchir le bourg, plante des arbres sur la place ou végétalise les toits du hameau.'
]
const seaAdvice='Pour laisser de la place à la mer, restaure la zone humide de l’estuaire.'
// The relay (folder relais/) stores opinions privately. No name or address is asked for.
const feedbackService=(location.hostname.endsWith('.vercel.app')?'':'https://climatpocket22.vercel.app')+'/api/avis'
const feedbackNotes=['Raté','Bof','Moyen','Bien','Génial']
const opinion={note:0,avis:''}
const missionLabel=()=>game.mission?'Défi · <b>'+missions[game.mission].name+'</b>':'<b>'+missions[0].name+'</b>'
function render(popped=false) {
  data=simulate(game)
  write('game',game)
  $('#turn').textContent=data.round
  $('#budget').textContent=data.money
  $('.status').setAttribute('aria-label',`Calendrier météo, tour ${data.round} sur 6, budget de ${data.money} pièces`)
  $('#mission-tag').innerHTML=icon(missions[game.mission].icon)+'<span>'+missionLabel()+'</span>'
  const ahead=data.finished?data.current:projection(game).current
  $('.risks').setAttribute('aria-label','But : chaque risque à 50 % ou moins à la fin du 6ᵉ tour. '+risks.map((n,i)=>n+' '+data.current[i]+' %'+(data.finished?'':', '+ahead[i]+' % prévus à la fin du tour')).join('. '))
  $('#meters').innerHTML=risks.map((name,i)=>`<span class="meter r${i}">${riskIcon(i)}<span>${name}</span><b>${data.current[i]} %</b><span class="track"><span class="ahead" style="width:${ahead[i]}%"></span><span style="width:${data.current[i]}%"></span></span>${data.finished?'':`<small class="${ahead[i]>limit?'over':'under'}">Fin<span> du tour</span> : <strong>${ahead[i]} %</strong></small>`}</span>`).join('')
  $('#meteo').innerHTML=`${weatherIcon(data.event)}<span><small>${data.finished?'Dernier tour':'Météo du tour'} ${icon('right')}</small><strong>${data.event.name}</strong>${changes(data.event.change)}</span>`
  // The turn can always be ended; the button only stands out once something is built.
  const idle=!data.finished&&!game.plan
  $('#advance').className=idle?'secondary':'primary'
  $('#advance').innerHTML=(data.finished?'Voir le bilan':idle?'Passer le tour':'Fin du tour')+' '+icon('next')
  renderCards()
  renderMap(popped)
}
// Upkeep that holds nothing back this turn: say whether it will still help at the next one.
function idleCare(){
  if(data.round===turns) return 'Cet entretien ne sert à rien pour ce dernier tour'
  const next=build=>projection(game,build,data.round).current[0]
  const gain=next(null)-next(game.plan)
  return 'Sans effet ce tour-ci'+(gain?`, mais ${pointsText(gain)} de moins au prochain`:' ni au prochain')
}
// One line that always says what to do now, and why it matters for the goal.
function guide(){
  const step=(title,why,more='')=>`<span><b>${title}</b><small>${why}</small></span>${more}`
  if(data.finished) return step('Partie terminée','Découvre ton résultat')
  const without=projection(game,null).current
  if(game.plan){
    const after=projection(game).current
    const gains=without.map((v,i)=>v-after[i]), i=gains.indexOf(Math.max(...gains))
    return step('3. Termine le tour',gains[i]?`${risks[i]} : ${after[i]} % au lieu de ${without[i]} %`:isCare(game.plan)?idleCare():'Ton choix protégera les prochains tours',
      action('undo',icon('back')+' Annuler','undo'))
  }
  if(selected!==null) return step(projects[selected].care?'2. Touche le lieu jaune':'2. Choisis un lieu jaune',projects[selected].care?'Freine la pluie, à refaire régulièrement':projects[selected].slow?'Baisse immédiate, puis la plante grandit':'Le chiffre indique la baisse du risque',
    action('cancel',icon('close'),'','aria-label="Annuler la sélection"'))
  if(!availableBuilds(data.installed).some(b=>costs(b)<=data.money))
    return step('Budget insuffisant',data.round<turns?`Passe le tour pour recevoir ${grant} pièces`:'Passe le tour pour voir ton résultat')
  const peak=Math.max(...without)
  return step('1. Choisis un aménagement',peak>limit?`À freiner : ${risks[without.indexOf(peak)]}, ${peak} % à la fin du tour`:'Tout reste sous 50 % : prends de l’avance')
}
// The risks a project mostly reduces, strongest first.
const mainRisks=({effect:effects,care})=>care?[0]:[0,1,2].filter(i=>effects[i]>=6).sort((a,b)=>effects[b]-effects[a])
function renderCards() {
  const planned=game.plan
  $$('.tile').forEach((el,i)=>{
    const possible=targets(i).length>0
    const paid=planned?.project===i
    el.classList.toggle('selected',selected===i)
    el.classList.toggle('paid',paid)
    el.setAttribute('aria-pressed',selected===i||paid)
    el.setAttribute('aria-disabled',!paid&&(data.finished||!!planned||!possible||data.money<projects[i].price))
  })
  $('#choice').innerHTML=guide()
}
function renderMap(popped=false) {
  $('#markers').innerHTML=sites.map((site,i)=>{
    const build=occupied(i)
    const pos=`left:${site.x}%;top:${site.y}%`
    if (build) {
      const current=build===game.plan
      const info=projects[build.project].name+' · '+site.name
      return `<button class="building ${current&&popped?'new':''}" data-action="inspect" data-site="${i}" aria-label="${info}" style="${pos}">${art(build.project)}<span class="installed">${icon('check')}</span><span class="tip">${info}</span></button>`
    }
    if (data.finished || game.plan || (selected!==null&&!site.choices.includes(selected))) return ''
    const bonus=site.choices[0]===selected&&!site.against
    const drop=selected===null?null:(site.against?careGain:planted)({site:i,project:selected})
    const best=drop&&drop.indexOf(Math.max(...drop))
    const label=site.name+(drop?' · '+risks[best]+' '+signed(-drop[best]):'')+(bonus?' · Meilleur choix ici':'')
    return `<button style="${pos}" class="marker ${bonus?'recommended':selected!==null?'suitable':''}" data-action="site" data-site="${i}" aria-label="${label}"><span class="pinbody">${icon('plus')}</span>${bonus?icon('star','star-bonus'):''}${drop?`<span class="drop r${best}">${riskIcon(best)}${signed(-drop[best])}</span>`:''}<span class="tip">${label}</span></button>`
  }).join('')
}
function selectProject(i){
  if(data.finished) return finalReport()
  if(game.plan) return inspect(game.plan.site)
  if(selected===i) return deselect()
  if(projects[i].price>data.money) return notify('Budget insuffisant. Il manque '+(projects[i].price-data.money)+' pièces.')
  const list=targets(i)
  if(!list.length) return notify('Aucun terrain disponible pour cet aménagement.')
  selected=i
  renderCards()
  renderMap()
  const ideal=list.filter(s=>sites[s].choices[0]===i)
  const focus=ideal.length?ideal:list
  if(!focus.some(visible)) centerOn(focus.sort((a,b)=>distance(a)-distance(b))[0])
  $('#announcement').textContent=projects[i].name+' sélectionné. Choisis un repère jaune.'
}
function deselect(){
  selected=null
  renderCards()
  renderMap()
}
function place(site,project){
  const build={site,project}
  if(game.plan||data.finished||!targets(project).includes(site)||costs(build)>data.money) return
  selected=null
  game.plan=build
  closeModal()
  playSound('build')
  render(true)
  if(!visible(site)) centerOn(site)
  $('#announcement').textContent='Aménagement installé. Tu peux terminer le tour ou annuler.'
}
function undo() {
  if(!game.plan)return
  game.plan=null
  closeModal()
  playSound('undo')
  render()
}

// The scene uses world coordinates so map locations remain anchored while dragging or zooming.
let width,height,worldW,worldH,panX=0,panY=0,scale=1,baseY=0,originY=0
let mobile=false,compact=false
const points=new Map()
let drag=false,lastDrag=0
function measure() {
  width=map.clientWidth
  height=map.clientHeight
  mobile=matchMedia('(max-width: 760px) and (orientation:portrait)').matches
  compact=matchMedia('(max-height: 580px) and (orientation:landscape)').matches
  const dock=$('footer').getBoundingClientRect().top
  const panel=$('.risks').getBoundingClientRect()
  const tag=$('#mission-tag')
  tag.style.top=mobile?panel.bottom-3+'px':''
  let pin=clamp(Math.min(width*.035,height*.059),39,57)
  if (mobile) pin=height<725?37:42
  if (compact) pin=35
  if (mobile) {
    // Fit all the markers between the gauges and the selection strip.
    const first = tag.getBoundingClientRect().bottom+pin*1.3
    const last = dock-(height<611?58:80)
    worldH=Math.max(250,(last-first)/.419)
    originY=Math.round(first-.264*worldH)
    worldW=Math.max(width,worldH*1.49)
  } else {
    originY=0
    worldW=Math.max(width,height*1.32)
    worldH=width/height<1.17 ? height*1.08 : Math.max(height, Math.min(height*1.08,worldW/1.53))
  }
  baseY=mobile?originY:Math.min(0,dock-23-.683*worldH)
  if(compact) baseY=Math.min(0,dock-4-.683*worldH)
  scene.style.setProperty('--pin',pin+'px')
  if(!worldW||!height)return
  resetView()
}
function setView() {
  const w=worldW*scale,h=worldH*scale
  const d=$('footer').getBoundingClientRect().top
  const bottom=mobile?Math.min(height,d+125):height
  const top=mobile?originY:0
  panX=clamp(panX,Math.min(0,width-w),0)
  panY=clamp(panY,Math.min(top,bottom-h),top)
  scene.style.width=w+'px'
  scene.style.height=h+'px'
  scene.style.transform=`translate3d(${panX}px,${panY}px,0)`
  scene.style.setProperty('--size',clamp(w*.073,55,225)+'px')
  $('[data-action="in"]').disabled=scale>2.49
  $('[data-action="out"]').disabled=scale<=1.001
  $('.west').hidden=panX>=-4
  $('.east').hidden=panX+ w<=width+4
}
function resetView(){
  scale=1
  panY=baseY
  panX=(width-worldW)/2
  if(mobile && worldW>width) {
    // Keep the town centre and the path at the forest edge in view.
    panX=Math.min(panX,width-33-.655*worldW)
  }
  setView()
}
function zoom(factor,x=width*.5,y=height*.48){
  const newScale=clamp(scale*factor,1,2.5)
  panX=x-(x-panX)*newScale/scale
  panY=y-(y-panY)*newScale/scale
  scale=newScale
  setView()
}
function distance(i){return Math.abs(width*.5-panX-sites[i].x*.01*worldW*scale)}
function visible(i){
  const x=panX+sites[i].x*.01*worldW*scale
  const y=panY+sites[i].y*.01*worldH*scale
  const panel=$('.risks').getBoundingClientRect()
  return x>38&&x<width-38&&y>95&&y<$('footer').getBoundingClientRect().top-50&&(x>panel.right+25||y>panel.bottom+48)
}
function centerOn(i){
  panX=width*.5-sites[i].x*.01*worldW*scale
  panY=height*.49-sites[i].y*.01*worldH*scale
  setView()
}
map.addEventListener('pointerdown',e=>{
  if(e.button!==0||busy)return
  if(!points.size) drag=false
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
})
function separation(){
  const [a,b]=[...points.values()]
  return Math.hypot(a.x-b.x,a.y-b.y)
}
map.addEventListener('pointermove',e=>{
  const p=points.get(e.pointerId)
  if(!p||busy)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(!drag&&Math.hypot(dx,dy)<6)return
  if(!drag)map.classList.add('dragging')
  drag=true
  if(!map.hasPointerCapture(e.pointerId))map.setPointerCapture(e.pointerId)
  const previous=points.size===2?separation():0
  p.x=e.clientX
  p.y=e.clientY
  if(previous>0){
    const [a,b]=[...points.values()]
    zoom(separation()/previous,(a.x+b.x)/2,(a.y+b.y)/2)
  } else {
    panX+=dx
    panY+=dy
    setView()
  }
})
function release(e){
  if(!points.delete(e.pointerId))return
  if(drag)lastDrag=performance.now()
  if(!points.size) map.classList.remove('dragging')
}
window.addEventListener('pointerup',release)
window.addEventListener('pointercancel',release)
map.addEventListener('wheel',e=>{
  if(busy||dialog.open)return
  e.preventDefault()
  zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)
},{passive:false})
map.addEventListener('focusin',e=>{
  if(e.target.matches('button:focus-visible')&&!visible(+e.target.dataset.site)) centerOn(+e.target.dataset.site)
})
window.addEventListener('resize',measure)

// The keyboard focus starts on the main action when it is in view, otherwise on the close button.
function modal(title,content,kind='normal',focus='.sheet>.primary,.row>.primary'){
  $('#notice').hidden=true
  dialog.dataset.kind=kind
  dialog.innerHTML=`<section class="sheet">${closeBtn}<h2 id="modal-title">${title}</h2>${content}</section>`
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  const main=dialog.querySelector(focus)
  const inView=main&&main.getBoundingClientRect().bottom<=dialog.getBoundingClientRect().bottom
  ;(inView?main:dialog.querySelector('.round')).focus({preventScroll:true})
}
function closeModal(){if(dialog.open)dialog.close()}
function chooseSite(i){
  if(occupied(i)||game.plan||data.finished) return
  if(selected!==null)return preview(i,selected)
  const site=sites[i]
  modal(site.name,`
    <p class="note">${icon('star')}${site.detail}</p>
    <div class="projectlist">${site.choices.map((p,j)=>{
      const pr=projects[p]
      return action('preview',`${art(p)}<span><b>${pr.name} ${!j?icon('star'):''}</b>${relief(planted({site:i,project:p}))}${pr.slow?'<small>puis grandit</small>':''}</span>${price(pr.price)}`,'option',`data-site="${i}" data-project="${p}" ${pr.price>data.money?'disabled':''}`)
    }).join('')}</div>
    <div class="row"><small>${site.choices.every(p=>projects[p].price>data.money)?'Budget insuffisant ici':'Baisse en points de risque'}</small><span class="available">${price(data.money)} disponibles</span></div>`)
}
function comparison(baseline,forecast){
  return `<div class="comparison">
    <div class="compare-head"><b>Fin du tour ${data.round}</b><span>Sans</span><strong>Avec</strong></div>
    ${risks.map((name,i)=>`<div class="compare-line r${i}">
      <span>${riskIcon(i)}${name}</span><b>${baseline.current[i]} %</b><strong class="${forecast.current[i]>limit?'over':'under'}">${forecast.current[i]} %</strong>
    </div>`).join('')}</div>`
}
function preview(i,p){
  const site=sites[i],pr=projects[p],build={site:i,project:p}
  const care=isCare(build)
  const recommended=site.choices[0]===p&&!care
  if(!site.choices.includes(p))return
  const reduction=care?careGain(build):planted(build)
  const future=projection(game,build)
  const noProject=projection(game,null)
  const options=availableBuilds(future.installed)
  const minimum=Math.min(...options.map(costs))
  const short=!future.finished && future.money<minimum
  modal(pr.title||pr.name,`
    <div class="row project-info">${art(p)}<div><h3>${icon('pin')}${site.name}</h3>${relief(reduction)}
    ${recommended?`<small class="note">${icon('star')}Bonus local de 4 points inclus</small>`:''}</div></div>
    <p>${recommended||care?site.detail:describe(i,p)}</p>
    ${care?`<p class="inset">${site.lasting}</p>${reduction[0]?'':'<p class="warning">Pas de pluie concernée ce tour-ci : cet entretien ne sert à rien pour l’instant.</p>'}`:`<div class="lasting"><span>Protège ensuite à chaque épisode</span>${relief(shields(reduction))}
      ${pr.slow?`<small>${data.round<turns?'Encore jeune : '+fullSize+'.':'Trop tard pour grandir avant la fin de la partie.'}</small>`:''}</div>`}
    <div class="projection">
      <h3>${weatherIcon(data.event)}${data.event.name}</h3>
      ${comparison(noProject,future)}
    </div>
    <div class="funds-next ${short?'warning':''}"><span>${future.finished?'Budget restant':'Budget au prochain tour'}</span>${price(future.money)}
      ${short?`<small>Tu devras passer le tour suivant. L’aménagement le moins cher coûte ${minimum} pièces.</small>`:''}
    </div>
    ${goalNote(future.current,turns-data.round)}
    <div class="row">${selected===null?action('back-site','Retour','secondary',`data-site="${i}"`):action('close',care?'Retour':'Autre lieu','secondary')}${action('place',(care?'Entretenir ':'Installer ')+price(pr.price),'primary',`data-site="${i}" data-project="${p}"`)}</div>`,'preview')
}
const describe=(i,p)=>!sites[i].built&&projects[p].ruralDescription||projects[p].description
function inspect(i){
  const b=occupied(i)
  if(!b)return
  const pr=projects[b.project],current=b===game.plan
  if(isCare(b)) return modal(pr.title,`
    <div class="row">${art(b.project)}<div><h3>${sites[i].name}</h3><small>Entretien de ce tour</small></div></div>
    <p>${sites[i].detail}</p>
    <p class="inset">${sites[i].lasting}</p>
    ${action('undo',icon('back')+'Annuler et récupérer '+price(pr.price),'secondary')}`)
  const young=pr.slow&&(current||game.history.indexOf(b)===game.history.length-1)&&!data.finished
  const now=young?planted(b):effect(b)
  modal(pr.name,`
    <div class="row">${art(b.project)}<div><h3>${sites[i].name}</h3><small>${current?'Aménagement de ce tour':'Installation au tour '+(game.history.indexOf(b)+1)}</small></div></div>
    <p>${describe(i,b.project)}</p>
    <div><h3>Réduction des risques</h3>${relief(now)}</div>
    <div><h3>Protection à chaque épisode</h3>${relief(shields(now))}</div>
    ${young?`<small>Encore jeune : ${game.history.length<turns-1||!current?fullSize:'la partie se termine avant qu’il grandisse'}.</small>`:''}
    ${current?action('undo',icon('back')+'Annuler et récupérer '+price(pr.price),'secondary'):action('close','Retour à la carte')}`)
}
function table(before,after,final=false){
  return `<div class="table">${risks.map((name,i)=>{
    const difference=after[i]-before[i]
    return `<div class="resultline r${i}${final&&after[i]>limit?' failed':''}">${riskIcon(i)}${name}<span>${before[i]} % →</span><b>${after[i]} %</b>${final?'':`<small class="delta">${signed(difference)}</small>`}</div>`
  }).join('')}</div>`
}
function rules(){
  const section=(title,content)=>`<details><summary>${title}</summary>${content}</details>`
  const best=p=>sites.filter(s=>s.choices[0]===p).map(s=>s.name[0].toLowerCase()+s.name.slice(1)).join(', ')
  modal('Règle du jeu',`
    <p class="inset"><b>But du jeu.</b> ${goal}</p>
    <h3>À chaque tour</h3>
    <div class="tips">
      <div class="tiprow">${icon('calendar')}<p><b>1. Regarde la météo.</b> Les six épisodes sont connus d’avance. Le calendrier montre leur effet sur les trois risques.</p></div>
      <div class="tiprow">${art(0)}<p><b>2. Installe un aménagement.</b> Un seul par tour, et un seul par lieu. Tu peux aussi entretenir la rivière ou les égouts. Tu peux l’annuler tant que le tour n’est pas terminé, ou ne rien construire pour économiser.</p></div>
      <div class="tiprow">${icon('next')}<p><b>3. Termine le tour.</b> La météo fait bouger les jauges, puis tu reçois ${grant} pièces. Tu commences la partie avec ${funds} pièces.</p></div>
    </div>
    <h3>Bien choisir</h3>
    <div class="tips">
      <div class="tiprow">${icon('star')}<p><b>Cherche les étoiles.</b> Un aménagement adapté au lieu réduit un risque de 4 points de plus.</p></div>
      <div class="tiprow">${art(1)}<p><b>Agis tôt.</b> Un aménagement protège aussi aux épisodes suivants. Arbres et haies ont besoin d’un tour pour grandir.</p></div>
    </div>
    <h3>Gagner des étoiles</h3>
    <p>À la fin de la partie, seule ta jauge la plus haute compte pour les étoiles.</p>
    <div class="star-rules">${starLimits.map((max,i)=>`<div>${starsHTML(i+1)}<b>${max} % ou moins</b></div>`).join('')}</div>
    <p>Quand tu gagnes, tu reçois aussi un score de résilience : 100 moins la moyenne de tes trois jauges. Avec 48 %, 40 % et 32 %, la moyenne est 40 et ton score est 60.</p>
    ${section('Les six aménagements',`<div class="rule-list">${projects.map((p,i)=>p.care?'':`<div>${art(i)}<p><b>${p.name}</b> ${price(p.price)}${relief(p.effect)}<small>Lieu idéal : ${best(i)}${p.slow?'. Grandit en un tour':''}${p.rural?'. Loin des maisons, rafraîchit très peu':''}.</small></p></div>`).join('')}</div>`)}
    ${section('L’entretien',`<div class="rule-list">${projects.map((p,i)=>!p.care?'':`<div>${art(i)}<p><b>${p.name}</b> ${price(p.price)}<small>${sites.find(s=>s.choices[0]===i).detail} ${sites.find(s=>s.choices[0]===i).lasting}</small></p></div>`).join('')}</div><p>L’entretien compte comme le choix du tour. Tu peux le refaire autant de fois que tu veux. Il n’a pas d’effet sur la submersion marine.</p>`)}
    ${section('Les épisodes météo',`<div class="rule-list">${episodes.map(e=>`<div>${weatherIcon(e)}<p><b>${e.name}</b>${changes(e.change)}</p></div>`).join('')}</div>`)}
    ${section('Le calcul des risques',`<p>Tout s’additionne à chaque tour : ta jauge de départ, moins l’effet de ton choix, plus la météo.</p><p>Tes aménagements affaiblissent aussi la météo, à chaque tour. C’est leur protection. Avec une protection de 3, une canicule de 20 points n’en ajoute que 17.</p><p>Les jauges vont de 0 à 100. Une baisse de 10 points fait passer une jauge de 45 % à 35 %.</p><p>Chaque tranche complète de 5 points retirés par un aménagement donne aussi 1 point de protection, à chaque épisode et dès sa pose. Ces protections s’additionnent.</p><p>Arbres et haies commencent avec la moitié de leur effet. Le reste s’ajoute à la fin du tour suivant.</p><p>Face à une submersion marine, seule la zone humide de l’estuaire protège : elle retire ${shoreShield} points à la montée.</p>`)}
    ${section('Les défis et la carte',`<p>La coupe ouvre quatre défis et la partie classique. Chaque défi a sa propre météo. Changer de défi remplace la partie en cours.</p><p>Glisse la carte pour l’explorer. Utilise les boutons + et −, la molette ou deux doigts pour zoomer.</p>`)}
    <small>Jeu pédagogique : les nombres sont simplifiés. Repères « Et en Bretagne ? » : projections de <a href="${factSource}" target="_blank" rel="noopener">Météo-France</a>.</small>
    ${action('about','Mentions et licence','secondary')}
    ${action('close','À moi de jouer !')}`)
}
// Shown once, on the very first visit.
const introSteps=[
  ()=>['Protège ton territoire',`
    <div class="intro-risks">${risks.map((name,i)=>`<span class="r${i}">${riskIcon(i)}<b>${name}</b></span>`).join('')}</div>
    <p>Ce coin de Bretagne doit faire face à ces trois risques.</p>
    <p class="inset">${goal}</p>`],
  ()=>['Un aménagement par tour',`
    <div class="tips">
      <div class="tiprow">${icon('calendar')}<p><b>Regarde la météo.</b> Les six épisodes sont connus d’avance.</p></div>
      <div class="tiprow">${icon('coin')}<p><b>Installe un aménagement.</b> Tu pars avec ${funds} pièces et tu en reçois ${grant} à chaque nouveau tour.</p></div>
      <div class="tiprow">${icon('next')}<p><b>Termine le tour.</b> La météo s’applique alors aux trois risques.</p></div>
    </div>`],
  ()=>['Le bon choix au bon endroit',`
    <div class="tips">
      <div class="tiprow">${icon('star')}<p><b>Suis les étoiles.</b> Elles signalent l’aménagement le mieux adapté au lieu.</p></div>
      <div class="tiprow">${art(0)}<p><b>Le lieu compte.</b> Des arbres rafraîchissent les maisons s’ils sont plantés tout près.</p></div>
      <div class="tiprow">${icon('target')}<p><b>Agis tôt.</b> Un aménagement protège aussi aux épisodes suivants. Arbres et haies ont besoin d’un tour pour grandir.</p></div>
    </div>`]
]
function intro(step=0){
  const [title,content]=introSteps[step]()
  const last=step===introSteps.length-1
  modal(title,`${content}
    <small class="intro-step">Étape ${step+1} sur ${introSteps.length}</small>
    <div class="row">${step?action('intro','Retour','secondary',`data-step="${step-1}"`):action('close','Passer','secondary')}${last?action('close','À moi de jouer !'):action('intro','Suivant '+icon('next'),'primary',`data-step="${step+1}"`)}</div>`,'intro')
}
function details(){
  const shield=data.protection.map((v,i)=>v+shields(planted(game.plan))[i])
  modal('Côtes-d’Armor',`
    <p>${goal}</p>
    <div class="table">${risks.map((name,i)=>`<div class="resultline r${i}">${riskIcon(i)}${name}<span>${data.current[i]} %</span><b title="Protection de tes aménagements">−${shield[i]} pt${shield[i]===1?'':'s'}</b></div>`).join('')}</div>
    <small>À droite, la protection de tes aménagements : les points qu’ils retirent à la météo à chaque épisode.</small>
    <p class="inset">${advice[data.current.indexOf(Math.max(...data.current))]}</p>
    <small>Ce bassin versant breton est fictif. Les jauges sont des indices de jeu, sans lien avec les prévisions locales.</small>
    ${data.results.length?action('journal','Journal des tours','secondary'):action('rules','Règle du jeu')}`)
}
function forecast(index=data.round-1) {
  const past=index<game.history.length
  const current=index===game.history.length
  const r=past?data.results[index]:projection(game,game.plan,index).results[index]
  const e=r.event
  const intro=past?(r.build?projects[r.build.project].name+' · '+sites[r.build.site].name:'Aucun aménagement ce tour-ci'):
    current?'Risques après la météo du tour':'Risques à la fin du tour '+(index+1)
  const explanation=past?'Les valeurs incluent l’aménagement et la météo de ce tour.':
    current?'La prévision tient compte des aménagements déjà installés.':
    'Cette projection suppose que tu ne construis plus rien d’ici là. Tes prochains choix peuvent encore la changer.'
  modal('Calendrier météo',`
    <div class="calendar-label"><span>${missions[game.mission].name}</span><small>${data.finished?'Partie terminée':'Tour actuel · '+data.round}</small></div>
    <div class="days">${game.order.map((id,j)=>action('day',`<span>${j+1}</span>${weatherIcon(episodes[id])}`,
      'day'+(j===game.history.length?' now':''),`data-index="${j}" aria-label="Tour ${j+1}, ${episodes[id].name}" aria-pressed="${index===j}"`)).join('')}</div>
    <div class="row event-card">${weatherIcon(e)}<div><h3>${e.name}</h3>${changes(e.change)}</div></div>
    <p>${e.story}</p>
    ${factHTML(e)}
    <h3>${intro}</h3>
    ${table(past?r.before:data.current,r.after)}
    <small>${explanation}</small>
    ${action('close','Retour à la carte')}`,'calendar')
  if(document.activeElement.matches(':focus-visible')) $('.day[aria-pressed=true]').focus({preventScroll:true})
}
function settings(){
  const toggle=(id,label)=>`<div class="row"><b>${label}</b>${action(id,'','switch',`role="switch" aria-label="${label}" aria-checked="${prefs[id]}"`)}</div>`
  modal('Paramètres',`
    ${toggle('audio','Effets sonores')}${toggle('motion','Animations')}
    <div class="inset"><b>${missions[game.mission].name}</b><br>Record de résilience · ${records[game.mission].score || '—'} / 100</div>
    ${action('missions',icon('cup')+'Défis du territoire','secondary')}
    ${data.results.length?action('journal',icon('book')+'Journal des tours','secondary'):''}
    ${action('rules',icon('help')+'Règle du jeu','secondary')}
    ${action('feedback',icon('talk')+'Donner mon avis','secondary')}
    ${action('restart',icon('replay')+'Nouvelle partie','secondary')}
    ${action('about',icon('info')+'Mentions et licence','secondary')}
    <small>Climat Pocket · Côtes-d’Armor<br>Jeu pédagogique. La partie est conservée dans ce navigateur si le stockage local est disponible.</small>`)
}
function about(){
  const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener">${label}</a>`
  modal('Mentions et licence',`
    <p><b>Le jeu.</b> Climat Pocket est un jeu pédagogique. Le bassin versant est fictif et les nombres sont simplifiés : ce n’est ni une prévision ni un conseil pour un lieu réel.</p>
    <p><b>Sources.</b> Repères « Et en Bretagne ? » : projections de ${link(factSource,'Météo-France')}. La carte et les illustrations des aménagements ont été générées par IA. Polices Lilita One et Nunito, sous licence SIL OFL.</p>
    <p><b>Tes données.</b> Ni compte, ni publicité. Ta partie reste dans ce navigateur. Les avis sont anonymes, gardés dans un espace privé et relus avec l’aide d’une IA.</p>
    <p><b>Code.</b> ${link('https://github.com/p-philippe/climatpocket22-code','Code source')}, logiciel libre sous EUPL 1.2 : ${link('licence.html','lire la licence')}.</p>
    <p class="inset"><b>Mentions légales.</b> Ce site est édité à titre non professionnel par un particulier, qui a choisi de rester anonyme comme la loi le permet. Hébergeur : Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis. Ce site mesure sa fréquentation avec Vercel Web Analytics, de façon anonyme et sans cookie publicitaire. Pour toute remarque : bouton « Avis ».</p>
    ${action('feedback',icon('talk')+'Donner mon avis','secondary')}`)
}
function feedback(){
  modal('Ton avis sur le jeu',`
    <form id="opinion">
      <fieldset class="note-choice">
        <legend>Quelle note donnes-tu ?</legend>
        <div>${feedbackNotes.map((name,i)=>`<label><input type="radio" name="note" value="${i+1}" required aria-label="${i+1} sur 5, ${name}" ${opinion.note===i+1?'checked':''}>${icon('star')}</label>`).join('')}</div>
        <output>${feedbackNotes[opinion.note-1]||'Choisis de 1 à 5 étoiles'}</output>
      </fieldset>
      <label class="comment"><b>Un commentaire ?</b> <small>Facultatif</small>
        <textarea name="avis" maxlength="1000" rows="4" placeholder="Ce qui t’a plu, ce qui t’a bloqué…"></textarea></label>
      <input name="site" class="sr" tabindex="-1" autocomplete="off" aria-hidden="true">
      <small>Ton avis est anonyme. N’écris ni ton nom ni tes coordonnées.</small>
      <p id="opinion-error" role="alert" hidden></p>
      <button class="primary" type="submit">Envoyer mon avis</button>
    </form>`,'feedback')
  const form=$('#opinion')
  form.avis.value=opinion.avis
  form.addEventListener('input',()=>{
    opinion.note=+form.note.value
    opinion.avis=form.avis.value
    if(opinion.note)form.querySelector('output').textContent=opinion.note+' / 5 · '+feedbackNotes[opinion.note-1]
  })
  form.addEventListener('submit',e=>{e.preventDefault();sendFeedback(form)})
}
async function sendFeedback(form){
  const button=form.querySelector('[type=submit]')
  const error=form.querySelector('#opinion-error')
  if(button.disabled)return
  button.disabled=true
  button.textContent='Envoi en cours…'
  error.hidden=true
  let status=0
  try{
    const response=await fetch(feedbackService,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...opinion,site:form.site.value}),signal:AbortSignal.timeout(15000)})
    status=response.status
  }catch{}
  if(status===204){
    opinion.note=0
    opinion.avis=''
  }
  // The player may have closed the form while it was being sent.
  if(!form.isConnected||!dialog.open)return
  if(status===204)return modal('Merci !',`<p>Ton avis est bien envoyé. Il aidera à améliorer le jeu.</p>${action('close','Retour au jeu')}`,'feedback')
  button.disabled=false
  button.textContent='Réessayer'
  error.textContent=status===429?'Trop d’avis viennent d’être envoyés d’ici. Réessaie dans une heure.':'L’envoi n’a pas marché. Ton texte est conservé : vérifie ta connexion, puis réessaie.'
  error.hidden=false
}
function restart(){
  modal('Nouvelle partie ?',`<p>Tu repartiras au premier tour avec 100 pièces. La partie en cours sera remplacée. Tes étoiles et tes records seront conservés.</p><div class="row">${action('close','Annuler','secondary')}${action('new','Recommencer')}</div>`,'normal','.secondary')
}
function starsHTML(stars) {
  return `<span class="stars" role="img" aria-label="${stars} étoile${stars===1?'':'s'} sur 3">${[0,1,2].map(n=>icon('star',n<stars?'':'empty')).join('')}</span>`
}
const byLevel=()=>missions.map((m,i)=>({m,i})).sort((a,b)=>a.m.level-b.m.level)
// The next challenge still to win, following the displayed order.
function nextMission(){
  const order=byLevel().map(({i})=>i), here=order.indexOf(game.mission)
  return [...order.slice(here+1),...order.slice(0,here)].find(i=>!records[i].stars)
}
function missionList(){
  const total=records.reduce((sum,r)=>sum+r.stars,0), most=3*missions.length
  modal('Défis du territoire',`
    <div class="collection">${icon('cup')}<div><b>${total} / ${most} étoiles</b>
      <div class="star-track"><span style="width:${100*total/most}%"></span></div></div></div>
    <div class="mission-list">${byLevel().map(({m,i})=>{
      const current=i===game.mission&&!data.finished
      return action('mission',`${icon(m.icon)}<span class="mission-copy"><b>${m.name} <span class="level l${m.level}">${levels[m.level]}</span></b>
        <small>${m.hint}</small>
        <span class="mission-meta">${starsHTML(records[i].stars)}
        ${current?'En cours · Tour '+data.round:records[i].score?'Record · '+records[i].score+' / 100':'À réussir'}</span></span>${icon('right')}`,
        'option mission'+(current?' active':''),`data-id="${i}"`)
    }).join('')}</div>
    <small>Vise 50 % ou moins pour chaque risque au dernier tour. À 45 % ou moins, tu gagnes deux étoiles, à 40 % ou moins, trois.</small>
    ${action(data.finished?'final':'close',data.finished?'Retour au bilan':'Reprendre la partie')}`,'missions')
}
function selectMission(i){
  if(i===game.mission&&!data.finished)return closeModal()
  const mission=missions[i]
  const replace=!data.finished&&(game.plan||game.history.length>0)
  modal(mission.name,`
    <div class="row">${icon(mission.icon)}<div>${mission.hint}</div></div>
    <p class="inset">${goal}</p>
    <div class="row"><b>Niveau ${levels[mission.level].toLowerCase()}</b><b>6 tours</b>${price(funds)}<span>+ ${grant} par tour</span></div>
    ${replace?'<small class="warning">Lancer ce défi remplacera la partie en cours. Les étoiles et les records restent acquis.</small>':''}
    <div class="row">${action('missions','Retour','secondary')}${action('launch','Commencer '+icon('next'),'primary',`data-id="${i}"`)}</div>`,'normal',replace?'.secondary':undefined)
}
function riskChart(index) {
  const values=[initial,...data.results.map(r=>r.after)].map(row=>row[index])
  const coords=values.map((v,j)=>[28+j*50,118-v])
  const label=values.map((n,j)=>(j?'Tour '+j:'Départ')+' · '+n+' %').join(', ')
  return `<svg class="trend r${index}" viewBox="0 0 356 146" role="img" aria-label="${risks[index]}. ${label}">
    <path d="M0 68H356V118H0Z" fill="#e1efd5"/>
    <path d="M0 68H356" stroke="#548350" stroke-width="1.7" stroke-dasharray="5 5"/>
    <path d="M0 118H356" stroke="#dfd5ba"/>
    <polyline points="${coords.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--bottom)" stroke-width="3.5" stroke-linejoin="round"/>
    ${coords.map(([x,y],j)=>`<circle cx="${x}" cy="${y}" r="4.3" stroke="var(--bottom)" stroke-width="3" fill="#fffdf3"/>
      <text x="${x}" y="${values[j]>=25 && values[j]<47 ? y+18 : y-9}" fill="var(--text)" stroke="#fffdf3" stroke-width="4" paint-order="stroke">${values[j]}%</text>`).join('')}
    ${Array.from({length:turns+1},(_,j)=>`<text x="${28+j*50}" y="138" fill="${j<values.length?'#264a39':'#979d8d'}">${j?'T'+j:'Départ'}</text>`).join('')}
    </svg>`
}
function showTrend(index) {
  $$('.risk-switch button').forEach((el,i)=>el.setAttribute('aria-pressed',i===index))
  $('#trend').innerHTML=riskChart(index)
}
function journal(){
  const end=data.results.at(-1).after
  modal('Journal des tours',`
    <div class="history-plot">
      <div class="risk-switch">${risks.map((name,i)=>action('trend',riskIcon(i)+name,'r'+i,`data-index="${i}"`)).join('')}</div>
      <div id="trend" aria-live="polite"></div>
      <small>La zone verte correspond à l’objectif de 50 % ou moins.</small>
    </div>
    <div class="report" tabindex="0" role="region" aria-label="Récapitulatif des tours">${data.results.map((r,j)=>`<div class="inset"><p>${r.build?art(r.build.project):weatherIcon(r.event)}<span><strong>${j+1}. ${r.event.name}</strong><br>${r.build?projects[r.build.project].name+' · '+sites[r.build.site].name:'Aucun aménagement'}</span></p>${changes(r.after.map((v,i)=>v-r.before[i]))}</div>`).join('')}</div>
    <small>Chaque ligne indique la variation des risques sur tout le tour, météo comprise.</small>
    ${data.finished?action('final','Voir le bilan'):action('close','Retour à la carte')}`,'journal')
  showTrend(end.indexOf(Math.max(...end)))
}
// The turn written as an addition, one column per risk. Whatever is already in place shows up
// only as weaker weather, so that nothing is counted twice.
function ledger(r){
  const care=isCare(r.build)
  const weather=r.event.change.map((v,i)=>v-r.blocked[i]+(care?r.cared[i]:0))
  const less=nums=>nums.map(n=>-n)
  const rows=[
    r.build&&[art(r.build.project),care?projects[r.build.project].title:'Ton choix : '+projects[r.build.project].name,less(care?r.cared:planted(r.build))],
    [weatherIcon(r.event),'La météo : '+r.event.name,weather,r.event.change],
    r.grown.some(Boolean)&&[art(r.older.project),projects[r.older.project].name+' a grandi',less(r.grown)]
  ].filter(Boolean)
  const bounded=r.after.some((v,i)=>v!==r.before[i]+rows.reduce((sum,row)=>sum+row[2][i],0))
  const line=(kind,label,cells)=>`<tr class="${kind}"><th scope="row"><span>${label}</span></th>${cells.map((cell,i)=>`<td class="r${i}">${cell}</td>`).join('')}</tr>`
  return `<table class="ledger">
    <thead><tr><td></td>${risks.map((name,i)=>`<th scope="col" class="r${i}">${riskIcon(i)}<span>${i===2?'Chaleur':name}</span></th>`).join('')}</tr></thead>
    <tbody>${line('from','Avant le tour',r.before.map(v=>v+' %'))}
    ${rows.map(([picture,label,nums,full=nums])=>line('',picture+'<span>'+label+'</span>',nums.map((n,i)=>(n?signed(n):'<i>0</i>')+(n===full[i]?'':`<small>au lieu de ${signed(full[i])}</small>`)))).join('')}
    ${line('to','= Fin du tour',r.after.map(v=>`<b${v>limit?' class="over"':''}>${v} %</b>`))}</tbody>
  </table>${weather.some((v,i)=>v!==r.event.change[i])?'<small>« Au lieu de » : tes aménagements affaiblissent la météo.</small>':''}${bounded?'<small>Une jauge reste toujours entre 0 et 100 %.</small>':''}`
}
function endTurn(){
  if(data.finished)return finalReport()
  if(game.plan)return resolve()
  const canAct=availableBuilds(data.installed).some(b=>costs(b)<=data.money)
  const idle=projection(game,null)
  modal(canAct?'Finir sans aménager ?':'Passer ce tour ?',`
    <p>${canAct?`Tu as encore ${data.money} pièces et tu n’as rien installé ce tour-ci. Voici ce qui se passera si tu continues ainsi.`:'Ton budget ne permet aucun aménagement ce tour-ci. Voici l’effet de la météo.'}</p>
    ${ledger(idle.results.at(-1))}
    ${goalNote(idle.current,turns-data.round)}
    ${data.round<turns?`<div class="funds-next">Budget au prochain tour ${price(data.money+grant)}</div>`:''}
    ${canAct?action('close','Choisir un aménagement')+action('pass','Finir le tour sans aménager','secondary'):action('pass','Passer le tour '+icon('next'))+action('close','Retour à la carte','secondary')}`,'pass')
}
function showResult(){
  const r=data.results.at(-1), n=data.results.length
  const saved=r.blocked.reduce((a,b)=>a+b,0)
  const advise=saved||data.finished?'':r.event.coastal?seaAdvice:advice[r.event.type]
  modal('<span class="eyebrow">'+missionLabel()+'</span>Tour '+n+' · '+r.event.name,`
    <p>${r.event.story}</p>
    ${ledger(r)}
    ${data.finished?'':goalNote(r.after,turns-n)}
    ${advise?`<div class="inset">${advise}</div>`:''}
    ${factHTML(r.event)}
    ${!data.finished?`<div class="row coming"><span>${weatherIcon(data.event)} ${data.event.name}</span><span>+ ${price(grant)}</span></div>`:''}
    ${action(data.finished?'final':'close',(data.finished?'Voir le bilan':'Tour suivant')+icon('next'))}`,'result')
}
const starLimits=[limit,45,40]
const listed=names=>names.length>1?names.slice(0,-1).join(', ')+' et '+names.at(-1):names[0]
const pointsText=n=>n+' point'+(n>1?'s':'')
// Say which gauge decides the stars, and what is missing for the next one.
function starReport(stars){
  const peak=Math.max(...data.current)
  const highest=listed(risks.filter((_,i)=>data.current[i]===peak))
  const goal=starLimits[stars]
  const missing=goal===undefined?[]:risks.flatMap((name,i)=>data.current[i]>goal?[name+' de <b>'+pointsText(data.current[i]-goal)+'</b>']:[])
  return `<p>Tes étoiles dépendent de ta jauge la plus haute : <b>${highest}, ${peak} %</b>.</p>
    <div class="star-rules">${starLimits.map((max,i)=>`<div class="${i<stars?'reached':''}">${starsHTML(i+1)}<b>${max} % ou moins</b><small>${i<stars?'Réussi':'Encore '+pointsText(peak-max)}</small></div>`).join('')}</div>
    <p>${missing.length?`Pour ${stars?(stars+1)+' étoiles':'gagner'}, il fallait encore baisser ${listed(missing)}.`:'Tes trois jauges sont à 40 % ou moins : c’est le maximum !'}</p>`
}
function finalReport(){
  if(!game.seen){game.seen=true;write('game',game)}
  const stars=starsFor(data.current)
  const next=data.won?nextMission():undefined
  const other=data.won?null:secondChance(game)
  const works=['planter des arbres','planter une haie','restaurer une zone humide','installer une cuve','poser un sol perméable','végétaliser un toit']
  const places=['dans les prés en pente','près de l’estuaire','à la ferme','sur les berges du pont','sur la place du bourg','au hameau côtier','dans les champs','sur le chemin des bois']
  const deed=other&&(isCare(other.build)?['entretenir la rivière','entretenir les égouts'][other.build.site-8]:works[other.build.project]+' '+places[other.build.site])
  const explanation=data.won?'':
    other?`Au <b>tour ${other.turn+1}</b>, tu pouvais ${deed}. En gardant tes cinq autres choix, ton risque le plus élevé aurait fini à <b>${other.high} %</b>${other.won?', assez pour gagner !':'.'}`:
    advice[data.current.indexOf(Math.max(...data.current))]
  modal(data.won?'Territoire protégé !':'Défi à retenter',`
    <div class="earned">${starsHTML(stars)}<b>${missions[game.mission].name}</b></div>
    ${starReport(stars)}
    <div class="gauges"><small>Du début à la fin de la partie</small>${table(initial,data.current,true)}</div>
    ${data.won?`<div class="inset score"><p><b>Score de résilience</b><b>${data.score} / 100</b></p>
      <small>100 moins la moyenne de tes trois jauges (${100-data.score}). Il sert à battre ton record : ${records[game.mission].score}.</small></div>`:`<p>${explanation}</p>`}
    ${action('journal','Journal des tours','summary-link')}
    ${next===undefined?'':action('mission','Défi suivant · '+missions[next].name,'primary next-mission',`data-id="${next}"`)}
    <div class="row end-actions">${action('missions',icon('cup')+'Défis','secondary')}${action('new',icon('replay')+(data.won?'Rejouer':'Réessayer'),next===undefined?'primary':'secondary')}</div>
    ${action('feedback',icon('talk')+'Donner mon avis','summary-link feedback')}`,'final')
}
function begin(mission=game.mission,retry=false){
  closeModal()
  game=retry?{mission,order:game.order.slice(),history:[],plan:null}:newGame(true,mission)
  selected=null
  resetView()
  render()
  notify(missions[mission].name+(retry?' · Même météo, à toi de changer tes choix !':' · Vise 50 % ou moins par risque au dernier tour.'))
}
function resolve(){
  if(busy||data.finished)return
  closeModal()
  selected=null
  busy=true
  playSound('next')
  const event=data.event
  game.history.push(game.plan)
  game.plan=null
  write('game',game)
  $('#game').setAttribute('aria-busy','true')
  weatherAnimation(event.type,()=>{
    render()
    if(data.finished) {
      saveResult()
      if(data.won)playSound('win')
    }
    resetView()
    busy=false
    $('#game').removeAttribute('aria-busy')
    showResult()
  })
}
function weatherAnimation(type,done){
  if(!prefs.motion)return done()
  map.dataset.event=type
  const canvas=$('#weather')
  canvas.width=width
  canvas.height=height
  const c=canvas.getContext('2d')
  const start=performance.now()
  const particles=Array.from({length:Math.round(width*height/(type===0?2700:13000))},()=>({x:Math.random(),y:Math.random(),s:Math.random()+.6}))
  function frame(t){
    const time=t-start
    c.clearRect(0,0,width,height)
    if(time>=1450){
      delete map.dataset.event
      return done()
    }
    c.globalAlpha=clamp(Math.sin(time/1450*Math.PI)*2,0,1)
    if(type!==0) {
      const sun=c.createRadialGradient(width*.7,0,0,width*.7,0,width*.8)
      sun.addColorStop(0,'#fffaaeaf')
      sun.addColorStop(1,type===1?'#ffc42d22':'#f9621b44')
      c.fillStyle=sun
      c.fillRect(0,0,width,height)
    }
    for(const p of particles){
      const x=(p.x*width-(type===0?.37:.04)*time*p.s+width*4)%width
      const y=(p.y*height+(type===0?1.05:-.075)*time*p.s+height*4)%height
      c.beginPath()
      if(type===0){
        c.lineWidth=p.s*1.65
        c.strokeStyle='#d5faffbf'
        c.moveTo(x,y)
        c.lineTo(x-p.s*6,y+p.s*17)
        c.stroke()
      }else{
        c.fillStyle='#ffedafc4'
        c.arc(x,y,p.s*3,0,Math.PI*2)
        c.fill()
      }
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
function toggle(id) {
  prefs[id]=!prefs[id]
  syncPrefs()
  if(dialog.open)dialog.querySelector('[data-action="'+id+'"]')?.setAttribute('aria-checked',prefs[id])
  if(id==='audio'&&prefs.audio) playSound()
}
function closeSheet(){
  const showFinal=dialog.dataset.kind==='result'&&data.finished
  closeModal()
  if(showFinal)finalReport()
}
const commands={
  sound:()=>toggle('audio'),audio:()=>toggle('audio'),motion:()=>toggle('motion'),
  intro:({step})=>intro(+step),rules,about,feedback,details,settings,forecast:()=>forecast(),schedule:()=>forecast(),day:({index})=>forecast(+index),journal,undo,restart,
  missions:missionList,mission:({id})=>selectMission(+id),launch:({id})=>begin(+id),new:()=>begin(game.mission,dialog.dataset.kind==='final'&&!data.won),
  trend:({index})=>showTrend(+index),
  in:()=>zoom(1.3),out:()=>zoom(1/1.3),fit:resetView,
  west:()=>{panX+=width*.66;setView()},east:()=>{panX-=width*.66;setView()},
  close:closeSheet,cancel:deselect,end:endTurn,pass:resolve,final:finalReport,
  select:({project})=>selectProject(+project),site:({site})=>chooseSite(+site),
  'back-site':({site})=>chooseSite(+site),preview:({site,project})=>preview(+site,+project),
  place:({site,project})=>place(+site,+project),inspect:({site})=>inspect(+site)
}
document.addEventListener('click',e=>{
  if(busy)return
  if(e.target===dialog){
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) closeSheet()
    return
  }
  if(map.contains(e.target)&&performance.now()-lastDrag<140&&e.detail!==0)return
  const control=e.target.closest('button[data-action]')
  if(!control||control.disabled)return
  const name=control.dataset.action
  if(!['place','pass','sound','audio','undo'].includes(name))playSound()
  commands[name]?.(control.dataset)
})
dialog.addEventListener('cancel',e=>{e.preventDefault();closeSheet()})
document.addEventListener('keydown',e=>{
  if(dialog.open||busy||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key==='Escape')deselect()
  if(e.key==='+'||e.key==='=')zoom(1.3)
  if(e.key==='-')zoom(1/1.3)
  if(e.key==='0')resetView()
  if(e.key==='?')rules()
  if(/^([1-8])$/.test(e.key))selectProject(+e.key-1)
  if(e.key.startsWith('Arrow')){
    e.preventDefault()
    if(e.key==='ArrowRight')panX-=60
    if(e.key==='ArrowLeft')panX+=60
    if(e.key==='ArrowUp')panY+=60
    if(e.key==='ArrowDown')panY-=60
    setView()
  }
})
$$('[data-icon]').forEach(node=>node.innerHTML=icon(node.dataset.icon))
$('#cards').innerHTML=projects.map((p,i)=>{
  const helps=mainRisks(p)
  return action('select',`${art(i)}<span>${p.name}</span><span class="facts">${price(p.price)}<span class="helps">${helps.map(riskIcon).join('')}</span></span>`,'tile',
    `data-project="${i}" aria-label="${p.name}, ${p.price} pièces, contre ${helps.map(k=>risks[k].toLowerCase()).join(' et ')}"`)
}).join('')
$('#glints').innerHTML=[[48,6],[54,11],[69,9],[88,13],[96,28],[39,28],[31,40],[33,52],[41,65],[51,76],[36,85],[90,78],[65,13],[91,22]].map(([x,y],i)=>`<span style="left:${x}%;top:${y}%;animation-delay:-${(i*.907)%4.2}s"></span>`).join('')
syncPrefs()
render()
measure()
document.fonts.ready.then(measure)
if(data.finished){
  // Once read, the summary stays one tap away: the player gets the map back.
  saveResult()
  if(!game.seen)finalReport()
} else if(firstVisit) {
  write('intro',true)
  intro()
}

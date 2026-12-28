/* Simulation pédagogique. Tous les nombres sont des paramètres de jeu. */
const risks = ['Inondation', 'Sécheresse', 'Îlot de chaleur']
const projects = [
  {
    name: 'Arbres', price: 25, effect: [3, 4, 13], slow: true,
    description: 'Les arbres ombragent le sol. En libérant de la vapeur d’eau par leurs feuilles, ils rafraîchissent aussi l’air.',
    // Away from the houses, trees help the soil far more than they cool the town.
    rural: [6, 6, 2],
    ruralDescription: 'Ici, les racines aident la pluie à pénétrer dans le sol. Mais loin des maisons, ces arbres rafraîchissent peu le bourg.'
  },
  {
    name: 'Haie bocagère', price: 15, effect: [8, 5, 1], slow: true,
    description: 'Une haie en travers de la pente ralentit le ruissellement. L’eau a plus de temps pour pénétrer dans le sol.'
  },
  {
    name: 'Zone humide', price: 35, effect: [12, 6, 1],
    description: 'Quand la rivière déborde, la prairie humide accueille une partie de l’eau. Elle peut ensuite la restituer peu à peu.'
  },
  {
    name: 'Cuve d’eau', price: 20, effect: [3, 11, 0],
    description: 'Une cuve recueille la pluie du toit. Cette réserve permet d’arroser le jardin sans puiser dans le réseau d’eau potable.'
  },
  {
    name: 'Sol perméable', price: 20, effect: [9, 3, 3],
    description: 'Entre les pavés, la pluie s’infiltre dans la terre. Moins d’eau se précipite vers les avaloirs et la rivière.'
  },
  {
    name: 'Toit végétal', price: 25, effect: [6, 1, 10],
    description: 'Une toiture plantée retient une partie de la pluie. Les plantes et la terre limitent aussi la surchauffe du bâtiment.'
  },
  // Upkeep changes no gauge by itself: it holds back rain for a while, then has to be done again.
  {
    name: 'Rivière', title: 'Entretien de la rivière', price: 10, effect: [0,0,0], care: true
  },
  {
    name: 'Égouts', title: 'Entretien des égouts', price: 10, effect: [0,0,0], care: true
  }
]
// Each site has one especially useful project, with a four-point local bonus.
const sites = [
  {name: 'Les prés en pente', x: 28.5, y: 29, choices: [1,0,2], bonus: 0,
    detail: 'Sur ce versant, une haie freine l’eau avant qu’elle ne rejoigne la rivière.'},
  {name: 'L’estuaire', x: 52.3, y: 26.4, choices: [2,0,1], bonus: 0,
    detail: 'Restaurer la zone humide donne plus de place à l’eau quand le niveau monte.'},
  {name: 'La ferme', x: 16.4, y: 50.2, choices: [3,1,0,5], bonus: 1,
    detail: 'Le grand toit de la grange peut alimenter une cuve pour les périodes sèches.'},
  {name: 'Les berges du pont', x: 43.8, y: 51.9, choices: [2,0,4], bonus: 0,
    detail: 'Au bord du pont, une prairie humide peut recevoir le surplus d’eau de la rivière.'},
  {name: 'La place du bourg', built: true, x: 62.4, y: 46.5, choices: [0,4,5,3], bonus: 2,
    detail: 'La place minérale accumule la chaleur. Des arbres y créent un coin d’ombre pour le marché.'},
  {name: 'Le hameau côtier', built: true, x: 80.4, y: 47.5, choices: [5,3,4,0], bonus: 2,
    detail: 'Végétaliser les toits des maisons réduit la chaleur emmagasinée pendant la journée.'},
  {name: 'Les champs', x: 21.3, y: 68.3, choices: [1,0], bonus: 1,
    detail: 'Le bocage protège les cultures du vent et aide la terre à conserver son humidité.'},
  {name: 'Le chemin des bois', x: 65.5, y: 65.8, choices: [4,1,0], bonus: 0,
    detail: 'Un chemin perméable aide la pluie à s’infiltrer avant d’arriver aux maisons.'},
  // Upkeep has its own places, which can be chosen again at any turn.
  {name: 'Sous le pont', x: 32.4, y: 53.4, choices: [6], against: (event, age) => event.type===0 && !event.coastal ? Math.max(0, 16-4*age) : 0,
    detail: 'Retirer les branches et les arbres tombés laisse passer l’eau sous le pont. Inutile de creuser tout le lit, car l’eau irait plus vite inonder l’aval.',
    lasting: 'S’il pleut ce tour-ci, la jauge Inondation monte de 16 points de moins. Ensuite, cette protection perd 4 points par tour.'},
  {name: 'Les rues du bourg', x: 53.4, y: 53.6, choices: [7], against: (event, age) => event.runoff ? [20,10][age] || 0 : 0,
    detail: 'Des grilles et des tuyaux propres évacuent mieux la pluie des rues. Mais ils ne retiennent pas une rivière qui déborde.',
    lasting: 'Si de fortes pluies ou un orage arrivent ce tour-ci, la jauge Inondation monte de 20 points de moins. Au tour suivant, de 10 points de moins.'}
]
// Regional figures: Météo-France, « Quel climat futur en Bretagne ? », consulted in December 2026.
const factSource = 'https://meteofrance.com/changement-climatique/quel-climat-futur-en-bretagne'
const episodes = [
  {name: 'Fortes pluies',
    fact: 'Vers 2050, il tomberait en moyenne 15 % de pluie en plus l’hiver.',
    type: 0, runoff: true, change: [22,-6,0],
    story: 'La rivière monte. Dans les rues et les prés en pente, la pluie ruisselle vers le pont.'},
  {name: 'Coup de chaud',
    fact: 'Entre 2016 et 2025, il a fait 1,1 °C de plus qu’entre 1976 et 2005.',
    type: 2, change: [0,6,18],
    story: 'Au soleil, les toits et les pavés chauffent. Le soir, le bourg garde plus de chaleur que les bois.'},
  {name: 'Sécheresse',
    fact: 'Les sols seraient secs 140 jours par an vers 2050, contre 124 entre 1976 et 2005.',
    type: 1, change: [0,20,3],
    story: 'Les jours sans pluie se succèdent. Le débit de la rivière baisse et les cultures ont soif.'},
  {name: 'Orage violent',
    fact: 'Les pluies les plus fortes de l’année seraient 10 % plus intenses vers 2050.',
    icon:'storm', type: 0, runoff: true, change: [24,-4,0],
    story: 'Une averse intense s’abat sur les champs. L’eau dévale les pentes et les sols secs absorbent mal la pluie.'},
  {name: 'Étiage sévère',
    fact: 'Les pluies d’été diminueraient de 11 % vers 2050.',
    type: 1, change: [0,20,3],
    story: 'Le niveau de la rivière est très bas. Économiser l’eau permet d’en laisser davantage aux milieux aquatiques.'},
  {name: 'Canicule',
    fact: 'Les jours à plus de 35 °C reviendraient en moyenne chaque année vers 2050.',
    icon:'heat', type: 2, change: [0,8,20],
    story: 'Plusieurs nuits chaudes se suivent. Les surfaces minérales libèrent la chaleur stockée pendant la journée.'},
  {name: 'Grande crue',
    fact: 'Les pluies les plus fortes de l’année seraient 18 % plus intenses vers 2100.',
    icon:'flood', type: 0, change: [46,-5,0],
    story: 'Les sols sont gorgés d’eau. La rivière sort de son lit près du pont. Les prés humides lui laissent de la place.'},
  {name: 'Mois sans pluie',
    fact: 'Les pluies d’été diminueraient de 26 % vers 2100.',
    type: 1, change: [0,16,1],
    story: 'Il n’a pas plu depuis un mois. Les jardins et les champs dépendent des réserves accumulées au printemps.'},
  {name: 'Nuit tropicale',
    fact: 'Il y aurait environ 4 nuits à plus de 20 °C par an vers 2050.',
    icon:'moon', type: 2, change: [0,3,14],
    story: 'Même au petit matin, il fait encore plus de 20 °C. Près de la place, les murs restituent la chaleur du jour.'},
  {name: 'Submersion marine',
    fact: 'La mer monterait d’environ 26 cm vers 2050 et 64 cm vers 2100.',
    icon:'wave', type: 0, coastal: true, change: [34,0,0],
    story: 'Grande marée et tempête poussent la mer dans l’estuaire. Seule sa zone humide peut lui laisser de la place. Haies et sols perméables n’y changent rien.'}
]
// The original game is the default. Each optional challenge has a fixed six-turn forecast.
const missions = [
  {name:'Partie classique', level:0, icon:'leaf', order:[0,1,2,3,4,5],
    hint:'Deux épisodes de chaque type. Trouve un équilibre entre les trois risques.'},
  {name:'Crues d’automne', level:2, icon:'flood', order:[0,2,3,1,4,6],
    hint:'Trois épisodes pluvieux. Ralentis le ruissellement avant la grande crue.'},
  {name:'Un été à sec', level:1, icon:'dry', order:[2,1,3,4,8,7],
    hint:'Un seul orage en six tours. Préserve l’eau pour le dernier mois sans pluie.'},
  {name:'Le bourg en surchauffe', level:1, icon:'heat', order:[1,0,2,5,3,8],
    hint:'Trois pics de chaleur. Crée des coins de fraîcheur sans négliger la rivière.'},
  {name:'Grandes marées', level:2, icon:'wave', order:[2,9,1,4,0,9],
    hint:'La mer monte deux fois. Donne-lui de la place dans l’estuaire.'}
]
const levels = ['Facile', 'Moyen', 'Difficile']
const initial = [45, 30, 35]
const limit = 50
const grant = 10
const turns = missions[0].order.length
const funds = 100

function effect(build) {
  if (!build) return [0,0,0]
  const location = sites[build.site]
  const project = projects[build.project]
  const base = !location.built && project.rural || project.effect
  return base.map((n, i) =>
    n + (build.project === location.choices[0] && i === location.bonus ? 4 : 0))
}
// Trees and hedges start with half their effect and mature at the end of the next turn.
function planted(build) {
  const full = effect(build)
  return build && projects[build.project].slow ? full.map(n => Math.ceil(n/2)) : full
}
function growth(build) {
  const young = planted(build)
  return effect(build).map((n, i) => n - young[i])
}
const shields = reduction => reduction.map(n => Math.floor(n/5))
// Against the sea, only the restored estuary wetland helps.
const shoreShield = 10
const protectsShore = build => build?.project===2 && build.site===1
const isCare = build => !!build && !!projects[build.project].care
// Rise avoided this turn by upkeep. Doing the same upkeep again renews it, it does not add up.
function careShield(history, turn, event) {
  const best={}
  history.slice(0,turn+1).forEach((build,i) => {
    if (isCare(build)) best[build.site]=Math.max(best[build.site]||0, sites[build.site].against(event,turn-i))
  })
  return [Object.values(best).reduce((a,b) => a+b, 0),0,0]
}
function costs(build) { return build ? projects[build.project].price : 0 }
function deduct(values, reduction) {
  return values.map((v, i) => Math.max(0, v - reduction[i]))
}
function newGame(remix=false,mission=0) {
  const order = [...missions[mission].order]
  if (remix && mission===0) {
    // Change the order within each half, so each risk occurs exactly twice.
    for (const start of [0,3]) {
      for (let i=start+2; i>start; i--) {
        const j = start + Math.floor(Math.random() * (i-start+1))
        ;[order[i],order[j]] = [order[j],order[i]]
      }
    }
  }
  return { mission, order, history: [], plan: null }
}

function starsFor(current) {
  const peak=Math.max(...current)
  return peak<=40?3:peak<=45?2:peak<=limit?1:0
}

function availableBuilds(installed) {
  return sites.flatMap((location,site)=>installed.some(b=>b.site===site)
    ? [] : location.choices.map(project=>({site,project})))
}

// Use the very same rules for previews, completed rounds and long-term forecasts.
function projection(state, build=state.plan, until=state.history.length) {
  const history=[...state.history,build]
  while (history.length<=until) history.push(null)
  return simulate({...state,history,plan:null})
}

// Replay choices from the start to keep the budget, undo and saves consistent.
function simulate(state) {
  const results = []
  let values = initial
  let money = funds
  const protection = [0,0,0]
  state.history.forEach((build, turn) => {
    const event = episodes[state.order[turn]]
    const reduction = planted(build)
    const afterBuild = deduct(values, reduction)
    money -= costs(build)
    shields(reduction).forEach((n, i) => { protection[i] += n })
    const shield = event.coastal
      ? [state.history.slice(0, turn+1).some(protectsShore) ? shoreShield : 0, protection[1], protection[2]]
      : protection
    const care = careShield(state.history, turn, event)
    const without = event.change.map((n, i) => Math.min(Math.max(0, n), shield[i]))
    const blocked = event.change.map((n, i) => Math.min(Math.max(0, n), shield[i]+care[i]))
    const cared = blocked.map((n, i) => n-without[i])
    const weathered = afterBuild.map((v, i) => Math.min(100, Math.max(0, v + event.change[i] - blocked[i])))
    // What was planted last turn now reaches its full effect.
    const older = turn ? state.history[turn-1] : null
    const grown = growth(older)
    const young = shields(planted(older))
    shields(effect(older)).forEach((n, i) => { protection[i] += n - young[i] })
    const after = deduct(weathered, grown)
    results.push({event, build, before:values, afterBuild, blocked, cared, grown, older, after, money})
    values = after
    if (turn < turns-1) money += grant
  })
  const finished = results.length === turns
  const installed = [...state.history,state.plan].filter(b => b && !isCare(b))
  const current = deduct(values, planted(state.plan))
  const won = finished && Math.max(...current) <= limit
  const score = Math.round(100 - current.reduce((a,b) => a+b, 0)/3)
  return {results,installed,finished,won,score,money:money-costs(state.plan),current,values,protection,
    event: episodes[state.order[Math.min(results.length,turns-1)]], round: Math.min(turns, results.length+1)}
}

// The first version of upkeep had a single card for both places.
function upgrade(state) {
  for (const build of [...(Array.isArray(state?.history) ? state.history : []), state?.plan])
    if (build?.project===6 && build.site===9) build.project=7
  return state
}

function validate(state) {
  const mission=state?.mission ?? 0
  if (!Number.isInteger(mission) || !missions[mission] || !Array.isArray(state?.order)
    || state.order.length!==turns || state.order.some(v=>!Number.isInteger(v))
    || (mission===0 ? state.order.slice().sort().join()!=='0,1,2,3,4,5' : state.order.join()!==missions[mission].order.join())
    || !Array.isArray(state.history) || state.history.length > turns
    || (state.history.length===turns && state.plan)) return false
  let money = funds
  const used = new Set()
  for (const build of [...state.history,state.plan]) {
    if (build!==null) {
      if (!Number.isInteger(build?.site) || !sites[build.site]?.choices.includes(build.project)
        || !isCare(build) && used.has(build.site) || costs(build)>money) return false
      money -= costs(build)
      used.add(build.site)
    }
    money += grant
  }
  return true
}

// Look for one legal substitution that would have helped, keeping all other turns unchanged.
function secondChance(state) {
  let peak=Math.max(...simulate(state).current)
  let suggestion=null
  for(let turn=turns-1;turn>=0;turn--) {
    const history=state.history.slice()
    history[turn]=null
    for (const build of availableBuilds(history.filter(b => b && !isCare(b)))) {
      const attempt={...state,history:history.map((v,i)=>i===turn?build:v)}
      if (!validate(attempt)) continue
      const result=simulate(attempt)
      const high=Math.max(...result.current)
      if (high<peak) {
        suggestion={turn,build,high,won:result.won}
        peak=high
      }
    }
  }
  return suggestion
}

// Ouvre Climat Pocket dans un vrai navigateur, sur ordinateur et téléphone, et joue une partie entière.
//   node tests/page.mjs jeu captures/                                  le dossier du dépôt, et le fichier autonome
//   node tests/page.mjs https://climatpocket22.vercel.app captures/    le jeu en ligne, avec ses en-têtes
import {createServer} from 'node:http'
import {mkdirSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {extname, join, normalize, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const [cible, dossier = 'captures'] = process.argv.slice(2), enLigne = /^https?:/.test(cible)
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8'}
const defauts = []
mkdirSync(dossier, {recursive: true})

let adresse = cible.replace(/\/$/, ''), serveur
if (!enLigne) {
  serveur = createServer(async (q, r) => {
    const nom = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^\/$/, '/index.html')
    try { const f = await readFile(join(cible, nom)); r.writeHead(200, {'content-type': TYPES[extname(nom)] || 'application/octet-stream'}).end(f) }
    catch { r.writeHead(404).end() }
  }).listen(0)
  await new Promise(ok => serveur.once('listening', ok))
  adresse = `http://localhost:${serveur.address().port}`
} else {
  const h = (await fetch(adresse + '/')).headers
  for (const [nom, attendu] of [['content-security-policy', /frame-ancestors 'none'/], ['x-frame-options', /^DENY$/], ['x-content-type-options', /^nosniff$/], ['referrer-policy', /./]])
    if (!attendu.test(h.get(nom) || '')) defauts.push(`en-tête ${nom} : ${h.get(nom)}`)
  // Les avis ne se lisent pas à l'adresse publique ; un avis sans note est refusé, donc rien n'est enregistré.
  const lire = await fetch(adresse + '/api/avis')
  if (lire.status !== 404) defauts.push(`lecture publique des avis : ${lire.status} au lieu de 404`)
  const envoi = await fetch(adresse + '/api/avis', {method: 'POST', headers: {origin: adresse, 'content-type': 'application/json'}, body: '{}'})
  if (envoi.status !== 400) defauts.push(`avis sans note : ${envoi.status} au lieu de 400`)
}

const navigateur = await chromium.launch()
async function jouer(nom, url, options) {
  const contexte = await navigateur.newContext({...options, locale: 'fr-FR', reducedMotion: 'reduce'}), p = await contexte.newPage()
  p.on('pageerror', e => defauts.push(`${nom} : ${e.message}`))
  p.on('response', r => { if (r.status() >= 400) defauts.push(`${nom} : ${r.status()} ${r.url()}`) })
  await p.goto(url, {waitUntil: 'load'})
  const fiche = p.locator('#dialog[open]'), tour = () => p.locator('#turn').textContent()
  const appuyer = async quoi => { await p.locator(quoi).first().click(); await p.waitForTimeout(400) }
  const controler = async ici => {
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) defauts.push(`${ici} : la page déborde en largeur`)
    const texte = await p.evaluate(() => document.body.innerText)
    for (const m of texte.matchAll(/.{0,40}\b(NaN|undefined|Infinity)\b.{0,40}/g)) defauts.push(`${ici} : texte cassé « ${m[0]} »`)
  }
  await fiche.waitFor()
  await appuyer('#dialog [data-action=close]')
  await controler(`${nom}, départ`)
  await p.screenshot({path: `${dossier}/${nom}-carte.png`})
  // Un aménagement au premier tour, posé sur un emplacement conseillé
  await appuyer('#cards [data-project="2"]')
  await appuyer('#markers .marker.recommended')
  if (await fiche.count()) await appuyer('#dialog .primary[data-action]')
  await p.waitForTimeout(600)
  if (!(await p.locator('#markers .building').count())) defauts.push(`${nom} : l'aménagement n'est pas posé`)
  if (+(await p.locator('#budget').textContent()) >= 100) defauts.push(`${nom} : l'aménagement ne coûte rien`)
  // Puis les six tours, jusqu'au bilan
  const vus = new Set()
  for (let i = 0; i < 40; i++) {
    vus.add(await tour())
    if (await fiche.count()) {
      if (await fiche.locator('.earned').count()) break
      await appuyer(await fiche.locator('[data-action=pass]').count() ? '#dialog [data-action=pass]' : '#dialog [data-action=close]')
    } else await appuyer('#advance')
  }
  const bilan = await fiche.locator('.earned').count() ? await fiche.innerText() : ''
  console.log(nom, 'tours vus :', [...vus].join(' '), '; bilan :', bilan.slice(0, 80).replaceAll('\n', ' '))
  if (vus.size !== 6 || !/Territoire protégé|Défi à retenter/.test(bilan)) defauts.push(`${nom} : la partie ne va pas jusqu'au bilan`)
  await controler(`${nom}, bilan`)
  await p.screenshot({path: `${dossier}/${nom}-bilan.png`})
  for (const [quoi, attendu] of [['rules', /règle/i], ['feedback', /avis/i], ['about', /mentions légales/i]]) {
    if (await fiche.count()) await p.keyboard.press('Escape')
    await p.waitForTimeout(400)
    if (quoi === 'about') await appuyer('[data-action=settings]:visible')
    await appuyer(quoi === 'about' ? '#dialog [data-action=about]' : `[data-action=${quoi}]:visible`)
    if (!attendu.test(await fiche.innerText())) defauts.push(`${nom} : la fiche « ${quoi} » ne s'ouvre pas`)
    await controler(`${nom}, ${quoi}`)
  }
  await contexte.close()
}
const ORDI = {viewport: {width: 1440, height: 900}}, TEL = {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}
await jouer('ordinateur', adresse + '/', ORDI)
await jouer('telephone', adresse + '/', TEL)
if (!enLigne) await jouer('autonome', pathToFileURL(resolve('Climat-Pocket.html')).href, {...TEL, offline: true})
const l = await navigateur.newPage()
await l.goto(adresse + '/licence.html')
if (!(await l.locator('h1').first().innerText())) defauts.push('licence.html : page vide')
await navigateur.close(); serveur?.close()
if (defauts.length) { console.error('Défauts :\n- ' + [...new Set(defauts)].join('\n- ')); process.exit(1) }
console.log('Tout est bon.')

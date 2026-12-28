// Receives players' opinions and lists them for review.
const outside = ['null'] // The standalone HTML file.
const longest = 1000
const perHour = 40 // A whole class often shares one address.
const recent = new Map()
const empty = (status, headers) => new Response(null, {status, headers})

// The game and the relay share one address on Vercel. One other origin is accepted.
function access(request) {
  const origin = request.headers.get('origin')
  if (!origin) return null
  if (outside.includes(origin) || origin === 'https://' + request.headers.get('host')) return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Cache-Control': 'no-store',
    Vary: 'Origin'
  }
  return null
}

// Basic brake against repeated sends. Addresses stay in memory and are never stored.
function tooMany(ip, now = Date.now()) {
  for (const [key, times] of recent) {
    const kept = times.filter(t => now - t < 3600_000)
    if (kept.length) recent.set(key, kept)
    else recent.delete(key)
  }
  const times = recent.get(ip) || []
  if (times.length >= perHour) return true
  recent.set(ip, [...times, now])
  return false
}

export function preflight(request) {
  const headers = access(request)
  return empty(headers ? 204 : 403, headers || undefined)
}

export async function receive(request, save) {
  const headers = access(request)
  if (!headers) return empty(403)
  const raw = await request.text()
  if (raw.length > 8000) return empty(413, headers)
  let body
  try { body = JSON.parse(raw) } catch { return empty(400, headers) }
  const {note, avis, site} = body || {}
  if (!Number.isInteger(note) || note < 1 || note > 5 || typeof avis !== 'string' || avis.length > longest) return empty(400, headers)
  if (site) return empty(204, headers) // Hidden field that only robots fill in.
  if (tooMany(request.headers.get('x-forwarded-for') || '')) return empty(429, headers)
  const recu = new Date().toISOString()
  const id = recu.replace(/[:.]/g, '-') + '-' + crypto.randomUUID().slice(0, 8)
  try {
    // Trial versions keep their own folder.
    const folder = process.env.VERCEL_ENV === 'production' ? 'avis' : 'essais'
    await save(`${folder}/${id}.json`, JSON.stringify({id, recu, note, avis: avis.trim()}))
    return empty(204, headers)
  } catch (error) {
    console.error('Avis non enregistré', error.name)
    return empty(502, headers)
  }
}

// Opinions are private. The public address never lists them: only trial versions and the
// technical address of a deployment do, and Vercel shows those to signed-in members of the team alone.
export async function review(request, load) {
  const technical = process.env.VERCEL_URL && request.headers.get('host') === process.env.VERCEL_URL
  if (process.env.VERCEL_ENV !== 'preview' && !technical) return empty(404)
  const {searchParams} = new URL(request.url)
  const folder = searchParams.get('dossier') === 'essais' ? 'essais' : 'avis'
  const since = searchParams.get('depuis') || ''
  const list = await load(folder + '/', name => name.slice(folder.length + 1) >= since)
  return Response.json({dossier: folder, avis: list}, {headers: {'Cache-Control': 'no-store'}})
}

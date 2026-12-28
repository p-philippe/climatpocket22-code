import {get, list, put} from '@vercel/blob'
import {preflight, receive, review} from '../relais/avis.js'

const access = 'private'

async function load(prefix, wanted) {
  const names = []
  let cursor
  do {
    const page = await list({prefix, cursor})
    names.push(...page.blobs.map(blob => blob.pathname).filter(wanted))
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  // The hundred oldest first: the reader moves "depuis" forward for the rest.
  return Promise.all(names.sort().slice(0, 100).map(async name =>
    new Response((await get(name, {access})).stream).json()))
}

export const OPTIONS = preflight
export const POST = request => receive(request, (name, text) =>
  put(name, text, {access, contentType: 'application/json'}))
export const GET = request => review(request, load)

'use strict'
// Keeps one whole version for starts without a network, and nothing else. `tool pack` fills in the two values.
const FILES = [], VERSION = ''

// All pages of one server share the caches, so the name begins with the folder.
const OWN = registration.scope + '#', KEPT = OWN + VERSION
const hashOf = async data => {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  return [...hash].map(byte => byte.toString(16).padStart(2, '0')).join('')
}
/// The server may still have the old file for some minutes when this list is new already, or the other way round.
const load = async ([name, hash]) => {
  const answer = await fetch(name, { cache: 'no-cache' }), data = await answer.arrayBuffer()
  if (await hashOf(data) !== hash) throw new Error(`${name} belongs to another version`)
  return [name, new Response(data, { headers: { 'content-type': answer.headers.get('content-type') } })]
}
/// Nothing is stored before all has come. If something is missing, the next start tries again.
const install = async () => {
  const files = await Promise.all(FILES.map(load)), kept = await caches.open(KEPT)
  await Promise.all(files.map(([name, file]) => kept.put(name, file)))
  // At once: a page that runs needs no other file, so the next start gets the new version even if it is a reload.
  await skipWaiting()
}
const tidy = async () => {
  const old = (await caches.keys()).filter(name => name.startsWith(OWN) && name !== KEPT)
  await Promise.all(old.map(name => caches.delete(name)))
}
const answer = async request => {
  const address = request.url.replace(/[?#].*/, ''), page = registration.scope + 'index.html'
  return await caches.match(address === page ? registration.scope : address, { cacheName: KEPT }) || fetch(request)
}
addEventListener('install', event => event.waitUntil(install()))
addEventListener('activate', event => event.waitUntil(tidy()))
addEventListener('fetch', event => event.respondWith(answer(event.request)))

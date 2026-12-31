'use strict'
// Keeps one whole version for starts without a network, and nothing else. `tool pack` fills in the two values.
const FILES = [
  ['./', '29b9b575f71d5f6285aba8b6a9cf74c6f12f5791f90761383849f2868831b687'],
  ['manifest.webmanifest', 'aaaca836b4655b6accd1c64dd938c396e345947128b62ec092effe242debdbfd'],
  ['icon-180.png', '8bb67c527259da528b28e69e7b2f5923ca4a41d7112e3b1bc5f44f3215137563'],
  ['icon-192.png', 'e0f04da6ca4387b4f6240ce855252fda3188ad42809c1f908ba748c1ade7b1f8'],
  ['icon-512.png', '38ca8ec5ad78032497d8ca109c5c915cdbaef5b5e4ff3e371afdbfb2482f0831'],
  ['icon-maskable-512.png', 'cdc893072131e2bd0869e4bccddfee6dcef77f4c70b35697536026026bd4e881'],
], VERSION = 'd44a253d3f98d47b'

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
const keep = async anew => {
  const files = await Promise.all(FILES.map(load))
  if (anew) await caches.delete(KEPT)
  const kept = await caches.open(KEPT)
  await Promise.all(files.map(([name, file]) => kept.put(name, file)))
}
const install = async () => {
  await keep()
  // At once: a page that runs needs no other file, so the next start gets the new version even if it is a reload.
  await skipWaiting()
}
const tidy = async () => {
  const old = (await caches.keys()).filter(name => name.startsWith(OWN) && name !== KEPT)
  await Promise.all(old.map(name => caches.delete(name)))
}
const answer = event => {
  const { request } = event, address = request.url.replace(/[?#].*/, '').replace(/index\.html$/, '')
  const found = caches.match(address, { cacheName: KEPT }).catch(() => undefined)
  event.respondWith(found.then(file => file || fetch(request)))
  // The browser may have lost the files, after a power cut for example, and what is left of the cache may be unusable.
  if (address === registration.scope) event.waitUntil(found.then(file => file || keep(true)).catch(() => {}))
}
addEventListener('install', event => event.waitUntil(install()))
addEventListener('activate', event => event.waitUntil(tidy()))
addEventListener('fetch', answer)

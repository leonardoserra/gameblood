'use strict'
// Moves bytes between the browser and the module. What they mean is decided there: see `app/exports.blood`.

const $ = id => document.getElementById(id)
const on = (target, types, run, options) => { for (const type of types.split(' ')) target.addEventListener(type, run, options) }
const quiet = promise => promise?.catch(() => {})
const PIECE = 0x40000, LINE = 1024, SOUND = 32768, LCD = 240 * 160 * 4
let app, memory, stopped = false, handle = 0n, line, piece, sound, lcdPixels, uiPixels, uiSize = 0

// The memory gets a new buffer whenever it grows.
let whole = new Uint8Array(0)
const bytes = () => whole.buffer === memory.buffer ? whole : (whole = new Uint8Array(memory.buffer))
const encoder = new TextEncoder(), decoder = new TextDecoder()
const name = text => [piece, encoder.encodeInto(text, bytes().subarray(piece, piece + PIECE)).written]

/// Nothing reaches the app after this: every export ignores the handle 0.
const halt = text => {
  [stopped, handle] = [true, 0n]
  play(false)
  $('codes').hidden = true
  say(text)
}
const trapped = error => { if (error instanceof WebAssembly.RuntimeError) halt('gameblood has stopped. Tap to start again.') }
on(window, 'error unhandledrejection', event => trapped(event.error || event.reason))

// Time
let frame = 0, timer = 0, picking = 0
const wake = () => { frame ||= requestAnimationFrame(tick) }
const tick = now => {
  clearTimeout(timer)
  frame = 0
  // Between the files of one pick the app must not act.
  if (picking) return
  readPads()
  let wait = app.emu_tick(handle, now, queued(), rate())
  paint()
  hear()
  obey()
  // Gamepads send no events.
  if (pads && shown && wait !== 1) wait = Math.min(wait || 30, 30)
  if (wait === 1) wake()
  else if (wait && !frame) timer = setTimeout(() => tick(performance.now()), wait)
}
/// After each event. The commands come first: some work only while the browser handles a tap or a key.
const act = () => { obey(); wake() }

// Picture
const ui = $('ui').getContext('2d', { alpha: false }), lcd = $('lcd').getContext('2d', { alpha: false })
let uiImage, lcdImage, place, ratio, scale
const imageAt = (old, at, width, height) => old?.data.buffer === memory.buffer && old.data.byteOffset === at && old.width === width && old.height === height
  ? old : new ImageData(new Uint8ClampedArray(memory.buffer, at, width * height * 4), width, height)
const sides = packed => [0n, 16n, 32n, 48n].map(shift => Number(packed >> shift & 0xffffn))
const paint = () => {
  for (let part; (part = app.emu_draw(handle, uiPixels, uiSize));) {
    uiImage = imageAt(uiImage, uiPixels, ui.canvas.width, ui.canvas.height)
    ui.putImageData(uiImage, 0, 0, ...sides(part))
  }
  const size = app.emu_lcd(handle, lcdPixels, LCD), rect = app.emu_lcd_rect(handle)
  if (size) {
    lcdImage = imageAt(lcdImage, lcdPixels, size >>> 16, size & 0xffff)
    if (lcd.canvas.width !== lcdImage.width) [lcd.canvas.width, lcd.canvas.height] = [lcdImage.width, lcdImage.height]
    lcd.putImageData(lcdImage, 0, 0)
  }
  if (rect === place) return
  place = rect
  lcd.canvas.hidden = !rect
  const [left, top, width, height] = sides(rect).map(n => n / ratio + 'px')
  Object.assign(lcd.canvas.style, { left, top, width, height })
}
const resize = () => {
  const { width, height } = $('safe').getBoundingClientRect(), style = getComputedStyle($('safe'))
  if (!handle || !width || !height) return
  ratio = devicePixelRatio
  scale = Math.min(ratio, 2)
  const across = Math.round(width * scale), down = Math.round(height * scale)
  if (across * down * 4 > uiSize) {
    if (uiSize) app.blood_free(uiPixels, uiSize)
    uiSize = across * down * 4
    uiPixels = app.blood_alloc(uiSize, 16) >>> 0
  }
  Object.assign(ui.canvas, { width: across, height: down })
  Object.assign(ui.canvas.style, { width: across / scale + 'px', height: down / scale + 'px' })
  const insets = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].map(side => parseFloat(style[side]))
  const kind = matchMedia('(hover: hover) and (pointer: fine)').matches ? 1 : navigator.standalone === false && navigator.maxTouchPoints > 0 ? 2 : 0
  app.emu_resize(handle, across, down, scale, ratio, ...insets, kind)
  // Now, because a canvas is empty after it got a new size.
  place = undefined
  paint()
  act()
}
const watchRatio = () => on(matchMedia(`(resolution: ${devicePixelRatio}dppx)`), 'change', () => { resize(); watchRatio() }, { once: true })

// Input
let shown = true, pads = 0, typing = false
const show = visible => {
  if (visible === shown) return
  shown = visible
  app.emu_visible(handle, visible ? 1 : 0, Date.now())
  // A hidden page may be closed at any moment.
  visible ? wake() : obey()
}
const point = event => {
  let phase = { pointerdown: 0, pointermove: 1, pointerup: 2, pointercancel: 3 }[event.type]
  if (phase === 1 && !event.buttons) return
  if (phase === 0) {
    show(true)
    // On a Mac, Ctrl and a click are a right click.
    if (event.button === 2 || event.ctrlKey) phase = 4
    else if (event.button) return
  }
  if (phase === 2) allowSound()
  app.emu_pointer(handle, event.pointerId, phase, event.pointerType === 'mouse' ? 0 : 1, event.clientX * scale, event.clientY * scale)
  act()
  // The mouse too is followed outside the window.
  if (phase === 0) ui.canvas.setPointerCapture(event.pointerId)
}
const press = event => {
  const down = event.type === 'keydown'
  if (typing) return down && event.code === 'Escape' ? typed('') : undefined
  // Those belong to the browser.
  if (down && (event.ctrlKey || event.metaKey || event.altKey)) return
  if (down) { show(true); allowSound() }
  if (app.emu_key(handle, ...name(event.code), down ? 1 : 0)) event.preventDefault()
  act()
}
const readPads = () => {
  if (!pads) return
  let buttons = 0, x = 0, y = 0
  for (const pad of [...navigator.getGamepads()].filter(Boolean)) {
    pad.buttons.forEach((button, n) => { if (button.pressed) buttons |= 1 << n })
    if (Math.abs(pad.axes[0]) > Math.abs(x)) x = pad.axes[0]
    if (Math.abs(pad.axes[1]) > Math.abs(y)) y = pad.axes[1]
  }
  app.emu_gamepad(handle, buttons, x, y)
}
const typed = text => {
  typing = false
  $('codes').hidden = true
  // A phone may have moved the page for its keyboard.
  scrollTo(0, 0)
  const data = encoder.encode(text), at = app.blood_alloc(data.length + 1, 16) >>> 0
  bytes().set(data, at)
  app.emu_text(handle, at, data.length)
  app.blood_free(at, data.length + 1)
  act()
}
const listen = () => {
  on(ui.canvas, 'pointerdown pointermove pointerup pointercancel', point)
  // No magnifying glass on iPhones, and no click after a tap.
  on(ui.canvas, 'touchstart', event => event.preventDefault(), { passive: false })
  on(window, 'contextmenu', event => { if (!typing) event.preventDefault() })
  on(window, 'wheel', event => { app.emu_wheel(handle, event.deltaY * [1, 20, innerHeight][event.deltaMode]); act() }, { passive: true })
  on(window, 'keydown keyup', press)
  on(window, 'gamepadconnected gamepaddisconnected', () => {
    // Once more after the last one has gone: nothing is held any longer.
    readPads()
    pads = [...navigator.getGamepads()].filter(Boolean).length
    wake()
  })
  on(document, 'visibilitychange', () => show(!document.hidden))
  on(window, 'focus pageshow', () => show(true))
  on(window, 'blur pagehide', () => show(false))
  on(window, 'dragover drop', event => { event.preventDefault(); if (event.type === 'drop') pick(event.dataTransfer.files) })
  on($('files'), 'change', () => pick($('files').files))
  on($('add'), 'click', () => typed($('text').value))
  on($('cancel'), 'click', () => typed(''))
}

// Sound
const QUEUE = `registerProcessor('queue', class extends AudioWorkletProcessor {
  constructor() {
    super()
    this.waiting = []
    this.at = this.heard = this.left = this.right = 0
    // Without a buffer: forget what waits.
    this.port.onmessage = ({ data }) => { if (data) this.waiting.push(data); else while (this.waiting[0]) this.next() }
  }
  next() {
    const { count, buffer } = this.waiting.shift()
    this.heard += count - this.at
    this.at = 0
    this.port.postMessage({ buffer, heard: this.heard, frame: currentFrame }, [buffer])
  }
  process(_, [[left, right]]) {
    for (let i = 0; i < left.length; i++) {
      const first = this.waiting[0]
      if (first) {
        first.samples ||= new Float32Array(first.buffer)
        this.left = first.samples[this.at * 2]
        this.right = first.samples[this.at * 2 + 1]
        this.heard++
        if (++this.at === first.count) this.next()
      } else {
        // Fades out, because a jump to 0 clicks.
        this.left *= 0.99
        this.right *= 0.99
      }
      left[i] = this.left
      right[i] = this.right
    }
    return true
  }
})`
const spare = []
/// `silent`: frames without sound. After 60 the device rests until there is sound again.
let context, node, playing = false, silent = 0, sent = 0, heard = 0, heardAt = 0, lock
/// Browsers let sound begin only while they handle a tap or a key.
const allowSound = () => {
  if (context && playing && silent < 60 && context.state !== 'running') quiet(context.resume())
  // Pages without https have no worklet.
  if (context !== undefined || !handle || !window.AudioContext || !('audioWorklet' in AudioContext.prototype)) return
  const make = async () => {
    context = new AudioContext()
    if (context.sampleRate > 96000) {
      quiet(context.close())
      context = new AudioContext({ sampleRate: 48000 })
    }
    quiet(context.resume())
    const worklet = context.audioWorklet, code = new Blob([QUEUE], { type: 'text/javascript' })
    // From a file, Chrome takes only the second address.
    await worklet.addModule(URL.createObjectURL(code)).catch(() => worklet.addModule('data:text/javascript,' + encodeURIComponent(QUEUE)))
    node = new AudioWorkletNode(context, 'queue', { numberOfInputs: 0, outputChannelCount: [2] })
    node.port.onmessage = ({ data }) => { spare.push(data.buffer); heard = data.heard; heardAt = data.frame }
    node.connect(context.destination)
    rest()
  }
  make().catch(() => { quiet(context?.close()); context = null })
}
const rest = () => { if (context && !playing) quiet(context.suspend()) }
// 0 while nothing can be heard, so that no samples pile up. During the rest the app has to know the rate to end it.
const rate = () => node && (context.state === 'running' || silent >= 60) ? context.sampleRate : 0
const queued = () => node ? Math.max(Math.round(sent - heard - context.currentTime * context.sampleRate + heardAt), 0) : 0
const hear = () => {
  const count = app.emu_audio(handle, sound, SOUND)
  if (!node || !playing) return
  if (!count && context.state === 'running' && ++silent === 60) quiet(context.suspend())
  if (!count) return
  if (silent >= 60) quiet(context.resume())
  silent = 0
  const buffer = spare.pop() || new ArrayBuffer(SOUND)
  new Uint8Array(buffer).set(bytes().subarray(sound, sound + count * 8))
  node.port.postMessage({ buffer, count }, [buffer])
  sent += count
}
const play = start => {
  playing = start
  silent = 0
  if (start) {
    quiet(context?.resume())
    quiet(navigator.wakeLock?.request('screen').then(got => { quiet(lock?.release()); lock = got; if (!playing) quiet(got.release()) }))
  } else {
    quiet(lock?.release())
    node?.port.postMessage(null)
    // After it has faded out
    setTimeout(rest, 100)
  }
}

// Commands
const valueOf = size => {
  const data = new Uint8Array(size)
  for (let at = 0, count; at < size; at += count) {
    count = app.emu_data(handle, at, piece, PIECE)
    data.set(bytes().subarray(piece, piece + count), at)
  }
  return data
}
const obey = () => {
  const stores = [], loads = []
  for (let length; (length = app.emu_command(handle, line, LINE));) {
    const op = bytes()[line], number = new DataView(memory.buffer).getUint32(line + 1, true)
    const what = decoder.decode(bytes().subarray(line + 5, line + length))
    if (op === 1) stores.push([what, valueOf(number)])
    if (op === 2) loads.push(what)
    if (op === 3) stores.push([what])
    // Emptied, or the same file could not be picked twice.
    if (op === 4) { $('files').value = ''; $('files').click() }
    if (op === 5) download(new File([valueOf(number)], what, { type: 'application/octet-stream' }))
    if (op === 6) navigator.vibrate?.(number)
    if (op === 7) play(number === 1)
    if (op === 8) {
      typing = true
      $('text').value = ''
      $('codes').hidden = false
      $('text').focus()
    }
  }
  if (stores.length) begin({ stores })
  if (loads.length) begin({ loads })
}
const download = async file => {
  const files = [file]
  // An app on the Home Screen of an iPhone has no place for a download.
  if (navigator.standalone !== undefined && navigator.maxTouchPoints > 0 && navigator.canShare?.({ files })) {
    try { return await navigator.share({ files }) } catch (error) { if (error.name === 'AbortError') return }
  }
  const href = URL.createObjectURL(file)
  Object.assign(document.createElement('a'), { href, download: file.name }).click()
  setTimeout(() => URL.revokeObjectURL(href), 60000)
}

// Files and values on their way to the app, one after the other
let feeding = Promise.resolve()
const feed = step => { feeding = feeding.then(step).catch(trapped) }
const give = async (kind, what, data) => {
  const size = data?.size ?? data?.length ?? 0
  if (app.emu_open(handle, kind, ...name(what), Math.min(size, 0xffffffff))) {
    for (let at = 0; at < size; at += PIECE) {
      let next = data
      try { next = data.size ? new Uint8Array(await data.slice(at, at + PIECE).arrayBuffer()) : data.subarray(at, at + PIECE) } catch {
        // A stored value that cannot be read counts as missing, a file as empty.
        return give(kind ? 2 : 0, what)
      }
      bytes().set(next, piece)
      if (!app.emu_chunk(handle, piece, next.length)) break
    }
    app.emu_close(handle)
  }
  act()
}
const pick = files => {
  show(true)
  picking++
  for (const file of [...files]) feed(() => give(0, file.name, file))
  feed(() => { picking--; wake() })
}

// Storage: one transaction for all that belongs together, in the order of the commands
const jobs = []
let base, opening = false, known = false, asked = false, settled
const open = () => new Promise((done, fail) => {
  const request = indexedDB.open('gameblood', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('values')
  // Closed when another page deletes or changes the database. The next transaction opens it again.
  request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); done(request.result) }
  request.onerror = () => fail(request.error)
})
const begin = job => { jobs.push(job); if (!opening) run(job) }
const run = job => {
  // Another page has the games now, and this one must not write over them.
  if (stopped) return
  const mine = then => () => { if (job.work === work) then() }
  let work
  try {
    work = job.work = base.transaction('values', job.stores ? 'readwrite' : 'readonly', { durability: 'strict' })
    const values = work.objectStore('values')
    // A small value lies in the database itself, and is read whole or not at all. Only a large one needs a file.
    job.stores?.forEach(([key, data]) => data ? values.put(data.length > 0x100000 ? new Blob([data]) : data, key) : values.delete(key))
    const found = job.loads?.map(key => values.get(key))
    work.oncomplete = mine(() => {
      known = true
      job.loads?.forEach((key, n) => answer(key, found[n].result))
      if (job.stores && !asked) quiet(navigator.storage?.persist?.())
      asked ||= !!job.stores
      end(job)
    })
    work.onabort = mine(() => retry(job, work.error))
    // Not after a question: Chrome then reports the end before a file from the disk has come.
    if (job.stores) work.commit?.()
  } catch (error) {
    job.work = null
    try { work?.abort() } catch {}
    retry(job, error)
  }
}
const answer = (key, data) => feed(() => give(data ? 1 : 2, key, data))
const end = job => {
  jobs.splice(jobs.indexOf(job), 1)
  if (!jobs.length) settled?.()
}
/// Safari loses its connection now and then. All that is not finished runs again on a new one, in the same order.
const retry = async (job, error) => {
  if (job.again || error?.name === 'QuotaExceededError') return lose(job)
  job.again = true
  if (opening) return
  opening = true
  for (const other of jobs) other.work = null
  base?.close()
  base = await open().catch(() => null)
  opening = false
  for (const other of [...jobs]) run(other)
}
const lose = job => {
  // An empty library would soon be stored over the real one.
  if (job.loads && !known) return halt('Your games could not be read. Tap to try again.')
  job.stores?.forEach(([key]) => app.emu_open(handle, 3, ...name(key), 0))
  job.loads?.forEach(key => answer(key))
  end(job)
  wake()
}

// Start
/// Two pages would each store their own list of games, so the older one stores all it has and stops.
const alone = () => new Promise(go => {
  if (!navigator.locks || !window.BroadcastChannel) return go()
  const channel = new BroadcastChannel('gameblood')
  let free
  const stop = () => halt('gameblood is open in another window. Tap to play here.')
  const held = () => free ? undefined : new Promise(done => { free = done; go() })
  const hold = options => navigator.locks.request('gameblood', options, held).catch(() => free ? stop() : go())
  hold({})
  channel.postMessage('leave')
  channel.onmessage = () => {
    if (!free) return
    show(false)
    settled = () => { stop(); free() }
    if (!jobs.length) settled()
  }
  // The older one may be frozen. Then it was hidden before, and has stored everything.
  setTimeout(() => { if (!free) hold({ steal: true }) }, 500)
})
const start = async () => {
  try {
    const text = atob($('wasm').textContent), code = new Uint8Array(text.length)
    for (let i = 0; i < code.length; i++) code[i] = text.charCodeAt(i)
    app = (await WebAssembly.instantiate(code)).instance.exports
    $('wasm').remove()
  } catch { return say(TOO_OLD) }
  memory = app.memory
  await alone()
  // Some private windows have no storage, and without it a game could not even be added.
  const refused = () => halt('This browser does not let gameblood store games here. Tap to try again.')
  const patience = setTimeout(refused, 10000)
  base = await open().catch(open).catch(refused)
  clearTimeout(patience)
  if (stopped) return
  ;[line, piece, sound, lcdPixels] = [LINE, PIECE, SOUND, LCD].map(size => app.blood_alloc(size, 16) >>> 0)
  handle = app.emu_new(Date.now(), -new Date().getTimezoneOffset())
  new ResizeObserver(resize).observe($('safe'))
  watchRatio()
  // Taps and files have to wait for the library.
  settled = () => { settled = undefined; feed(listen) }
  obey()
}
start()

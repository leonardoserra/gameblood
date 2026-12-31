'use strict'
// Moves bytes between the browser and the module. What they mean is decided there: see `app/exports.blood`.

const $ = id => document.getElementById(id)
const on = (target, types, run, options) => { for (const type of types.split(' ')) target.addEventListener(type, run, options) }
const quiet = promise => promise?.catch(() => {})
const PIECE = 0x40000, LINE = 1024, SOUND = 32768, LCD = 240 * 160 * 4, PART = 0x100000
let app, memory, stopped = false, handle = 0n, line, piece, sound, lcdPixels, uiPixels

// The memory gets a new buffer whenever it grows.
let whole = new Uint8Array(0)
const bytes = () => whole.buffer === memory.buffer ? whole : (whole = new Uint8Array(memory.buffer))
const encoder = new TextEncoder(), decoder = new TextDecoder()
const name = text => [piece, encoder.encodeInto(text, bytes().subarray(piece, piece + PIECE)).written]

/// Nothing reaches the app after this: every export ignores the handle 0.
const halt = text => {
  [stopped, handle] = [true, 0n]
  play(false)
  watch(false)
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
  cancelAnimationFrame(frame)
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
let place, ratio, scale
const imageAt = (at, width, height) => new ImageData(new Uint8ClampedArray(memory.buffer, at, width * height * 4), width, height)
const sides = packed => [0n, 16n, 32n, 48n].map(shift => Number(packed >> shift & 0xffffn))
const paint = () => {
  for (let part; (part = app.emu_draw(handle, uiPixels, PART));) {
    const [left, top, width, height] = sides(part)
    ui.putImageData(imageAt(uiPixels, width, height), left, top)
  }
  const size = app.emu_lcd(handle, lcdPixels, LCD), rect = app.emu_lcd_rect(handle)
  if (size) {
    const image = imageAt(lcdPixels, size >>> 16, size & 0xffff)
    if (lcd.canvas.width !== image.width) [lcd.canvas.width, lcd.canvas.height] = [image.width, image.height]
    lcd.putImageData(image, 0, 0)
  }
  if (rect === place) return
  place = rect
  lcd.canvas.hidden = !rect
  const [left, top, width, height] = sides(rect).map(n => n / ratio + 'px')
  Object.assign(lcd.canvas.style, { left, top, width, height })
}
/// `held`: 0 = as the device, 1 = upright, 2 = sideways. `turn`: degrees by which the page turns itself, because the
/// system does not. `asking`: the system has not answered yet. `screenWidth` and `screenHeight` do not turn.
let held = 0, turn = 0, asking, screenWidth, screenHeight
const wantedTurn = () => {
  const { type, angle } = screen.orientation
  if (!held || type.startsWith(held === 1 ? 'portrait' : 'landscape')) return 0
  // The upper edge of the page comes to the upper edge of the device, or near it.
  return asking ? turn : angle % 180 ? 360 - angle : 90
}
const follow = () => { if (wantedTurn() !== turn) resize() }
const hold = async number => {
  held = number
  // Some tablets neither obey nor refuse, and Chrome says yes before the page sees its new way: `change` tells of that.
  // Not shorter: a phone that obeys slowly would turn twice, and most are held upright when the icon is tapped.
  const patience = new Promise(done => setTimeout(done, 1000))
  const ask = async () => {
    try {
      if (!held) return screen.orientation.unlock()
      await screen.orientation.lock(held === 1 ? 'portrait-primary' : 'landscape')
      await patience
    } catch {}
  }
  const answer = asking = Promise.race([ask(), patience])
  await answer
  if (answer !== asking) return
  asking = undefined
  follow()
}
const resize = () => {
  ;({ width: screenWidth, height: screenHeight } = document.body.getBoundingClientRect())
  const before = turn, stage = $('stage')
  turn = wantedTurn()
  if (turn) {
    stage.dataset.turn = turn
    // Moved by whole pixels, or all of it would be blurred.
    const move = length => Math.round(length * devicePixelRatio) / devicePixelRatio + 'px'
    const transform = turn === 90 ? `translateX(${move(screenWidth)}) rotate(90deg)` : `translateY(${move(screenHeight)}) rotate(270deg)`
    Object.assign(stage.style, { width: screenHeight + 'px', height: screenWidth + 'px', transform })
  } else if (before) {
    delete stage.dataset.turn
    stage.style = ''
  }
  const width = turn ? screenHeight : screenWidth, height = turn ? screenWidth : screenHeight, style = getComputedStyle($('safe'))
  if (!handle || !width || !height) return
  ratio = devicePixelRatio
  scale = Math.min(ratio, 2)
  const across = Math.round(width * scale), down = Math.round(height * scale)
  Object.assign(ui.canvas, { width: across, height: down })
  Object.assign(ui.canvas.style, { width: across / scale + 'px', height: down / scale + 'px' })
  const insets = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].map(side => parseFloat(style[side]))
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches, tab = navigator.standalone === false && navigator.maxTouchPoints > 0
  const kind = (mouse ? 1 : 0) | (tab ? 2 : 0)
  app.emu_resize(handle, across, down, scale, ratio, ...insets, kind)
  // Now, because a canvas is empty after it got a new size.
  place = undefined
  paint()
  act()
}
const watchRatio = () => on(matchMedia(`(resolution: ${devicePixelRatio}dppx)`), 'change', () => { resize(); watchRatio() }, { once: true })

// Input
let shown = true, pads = 0, typing = false, atField = false
const show = visible => {
  if (visible === shown) return
  shown = visible
  // The system may have forgotten it meanwhile.
  if (visible && held) hold(held)
  app.emu_visible(handle, visible ? 1 : 0, Date.now())
  // A hidden page may be closed at any moment, and one without the focus shows its buttons released.
  act()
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
  const { clientX, clientY } = event
  const [x, y] = turn === 90 ? [clientY, screenWidth - clientX] : turn ? [screenHeight - clientY, clientX] : [clientX, clientY]
  app.emu_pointer(handle, event.pointerId, phase, event.pointerType === 'mouse' ? 0 : 1, x * scale, y * scale)
  act()
  // The mouse too is followed outside the window.
  if (phase === 0) ui.canvas.setPointerCapture(event.pointerId)
}
const press = event => {
  const down = event.type === 'keydown'
  // Or Chrome takes it for Back too.
  if (event.code === 'Escape') event.preventDefault()
  // A key that closes the text field or a message may be held longer.
  if (down && !event.repeat) atField = typing || !slow.hidden
  // Enter and Space press the message themselves.
  if (down && !slow.hidden) { if (['Escape', 'BrowserBack'].includes(event.code)) skip(); return }
  if (typing) {
    // An input method cancels its conversion with Escape, and Safari says so only by the number 229.
    if (!down || event.isComposing || event.keyCode === 229 || !['Escape', 'BrowserBack'].includes(event.code)) return
    event.preventDefault()
    return typed('')
  }
  // Those belong to the browser.
  if (down && (event.repeat && atField || event.ctrlKey || event.metaKey || event.altKey)) return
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
/// Back on Android goes to the level above, as long as the app says that there is one. A watcher hears it only once.
let watcher
const watch = below => {
  watcher?.destroy()
  watcher = below && window.CloseWatcher ? new CloseWatcher() : undefined
  if (watcher) watcher.onclose = () => {
    watch(true)
    if (!slow.hidden) return skip()
    if (typing) return typed('')
    app.emu_key(handle, ...name('BrowserBack'), 1)
    act()
  }
}
const listen = () => {
  on(ui.canvas, 'pointerdown pointermove pointerup pointercancel', point)
  // No magnifying glass on iPhones, and no click after a tap.
  on(ui.canvas, 'touchstart', event => event.preventDefault(), { passive: false })
  on(window, 'contextmenu', event => { if (!typing) event.preventDefault() })
  // With Ctrl it zooms the page.
  on(window, 'wheel', event => { if (typing || event.ctrlKey) return; app.emu_wheel(handle, event.deltaY * [1, 20, innerHeight][event.deltaMode]); act() }, { passive: true })
  on(window, 'keydown keyup', press)
  on(window, 'gamepadconnected gamepaddisconnected', () => {
    // Once more after the last one has gone: nothing is held any longer.
    readPads()
    pads = [...navigator.getGamepads()].filter(Boolean).length
    wake()
  })
  on(document, 'visibilitychange', () => show(!document.hidden))
  on(window, 'focus', () => show(true))
  // A page that comes back whole may have lost the games meanwhile, and it stored all when it left.
  on(window, 'pageshow', event => { if (event.persisted) { handle = 0n; location.reload() } })
  // In `pagehide` alone it is too late now and then: Chrome drops a transaction that has not begun when the page is gone.
  on(window, 'blur beforeunload pagehide', () => show(false))
  on(window, 'dragover drop', event => { event.preventDefault(); if (event.type === 'drop' && known) drop(event.dataTransfer) })
  on($('files'), 'change', () => pick($('files').files))
  on($('folder'), 'change cancel', () => chosen([...$('folder').files]))
  on($('add'), 'click', () => typed($('text').value))
  on($('cancel'), 'click', () => typed(''))
  on(slow, 'click', skip)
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
/// Null when there is no memory for it.
const valueOf = size => {
  let data
  try { data = new Uint8Array(size) } catch { return null }
  for (let at = 0, count; at < size; at += count) {
    count = app.emu_data(handle, at, piece, PIECE)
    data.set(bytes().subarray(piece, piece + count), at)
  }
  return data
}
/// The app asks for its library at once, but the storage may have to wait for another window.
let stocked = false
const obey = () => {
  if (!stocked) return
  const stores = [], loads = []
  for (let length; (length = app.emu_command(handle, line, LINE));) {
    const op = bytes()[line], number = new DataView(memory.buffer).getUint32(line + 1, true)
    const what = decoder.decode(bytes().subarray(line + 5, line + length))
    const data = op === 1 || op === 5 ? valueOf(number) : undefined
    if (op === 1) stores.push([what, data])
    if (op === 2) loads.push(what)
    if (op === 3) stores.push([what])
    // Emptied, or the same file could not be picked twice.
    if (op === 4) { $('files').value = ''; $('files').click() }
    if (op === 5 && data) download(new File([data], what, { type: 'application/octet-stream' }))
    if (op === 6) navigator.vibrate?.(number)
    if (op === 7) play(number === 1)
    if (op === 9) watch(number === 1)
    if (op === 10) hold(number)
    if (op === 11) look(number)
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
/// Of the file or value on its way. A file in a cloud comes only when somebody reads it, may stop in the middle or never
/// come: after a while the person may go on without it. The waiting `read` then ends at once, without bytes.
let reader, late
const slow = $('slow'), skip = () => quiet(reader.cancel())
const wait = what => {
  if (stopped) return
  slow.textContent = `Waiting for ${what}. Tap to go on without it.`
  slow.hidden = false
  slow.focus()
}
/// `taken` runs in the same moment in which the app takes the bytes.
const give = async (kind, what, data, taken) => {
  const size = data?.size ?? data?.length ?? 0
  if (app.emu_open(handle, kind, ...name(what), Math.min(size, 0xffffffff))) {
    let rest = data?.stream ? new Uint8Array(0) : data
    reader = undefined
    if (kind !== 1 && data?.stream) late = setTimeout(wait, 2000, what)
    for (let at = 0; at < size;) {
      if (!rest.length) try {
        // Opened once: on Android every slice would ask another process several times.
        reader ||= data.stream().getReader()
        rest = (await reader.read()).value
        // And once more at the end: browsers notice only then that a file has changed since it was picked.
        if (kind !== 1 && at + rest.length >= size) {
          skip()
          reader = data.slice(0, 1).stream().getReader()
          if (!(await reader.read()).value) rest = null
        }
      } catch { rest = null }
      // Broken off, changed or shorter than it was. A file then counts as empty.
      if (!rest) return give(kind === 1 ? 4 : kind, what)
      const next = rest.subarray(0, Math.min(PIECE, size - at))
      bytes().set(next, piece)
      if (!app.emu_chunk(handle, piece, next.length)) break
      rest = rest.subarray(next.length)
      at += next.length
    }
    quiet(reader?.cancel())
    app.emu_close(handle)
    taken?.()
  }
  clearTimeout(late)
  slow.hidden = true
  act()
}
const pick = files => {
  if (typing) typed('')
  show(true)
  picking++
  for (const file of [...files]) feed(() => give(0, file.name, file))
  feed(() => { picking--; wake() })
}

// The folder with games: the app knows the entries of the open level by their numbers. `trail` leads to that level.
let trail = [], entries = [], question = 0, reply
const order = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
/// From now on only answers to this question count.
const ask = () => { const mine = ++question; return reply = (...what) => feed(() => mine === question && give(...what)) }
const stored = () => new Promise((done, fail) => {
  const found = base.transaction('values').objectStore('values').get('folder')
  found.onsuccess = () => done(found.result)
  found.onerror = fail
}).catch(() => {})
/// `number`: 0 the open level, 1 the one above, 2 another folder, then the entries.
const look = async number => {
  const answer = ask(), entry = entries[number - 3], file = entry?.kind === 'file', mode = { id: 'games', mode: 'read' }
  let way = number === 1 && trail[1] ? trail.slice(0, -1) : number === 2 ? [] : entry && !file ? [...trail, entry] : trail, fresh
  if (!way[0] && !window.showDirectoryPicker) {
    // Without a tap the browser would do nothing and not say so.
    if (navigator.userActivation?.isActive === false) return answer(4, '/')
    $('folder').value = ''
    return $('folder').click()
  }
  try {
    if (number !== 2 && !way[0]) way = [await stored()]
    let allowed = await way[0]?.queryPermission?.(mode)
    if (allowed === 'prompt') {
      allowed = await way[0].requestPermission(mode).finally(() => show(true))
      if (allowed !== 'granted') return answer(2, '/')
    }
    if (file && allowed === 'denied') return answer(4, '/')
    if (!way[0] || allowed === 'denied') way = fresh = [await showDirectoryPicker(mode).finally(() => show(true))]
  } catch (error) { return answer(error.name === 'AbortError' ? 2 : 4, '/') }
  if (!file) return unfold(answer, 5, way, fresh)
  // It may have to come from another place first, and nothing else has to wait for that.
  const arrived = async () => { const data = await entry.getFile(); await data.slice(0, 1).arrayBuffer(); return data }
  answer(5, entry.name, await arrived().catch(() => {}))
}
/// Names and kinds only: on Android every file that is opened asks another process.
const read = async folder => {
  const found = [], rank = entry => entry.kind === 'file' ? 1 : 0
  for await (const entry of folder.values()) found.push(entry)
  return found.sort((a, b) => rank(a) - rank(b) || order.compare(a.name, b.name))
}
const unfold = async (answer, kind, way, fresh) => {
  let found = [], text = '/'
  try {
    let last = way[way.length - 1]
    found = await read(last).catch(error => {
      if (error.name !== 'NotFoundError' || last === way[0]) throw error
      way = [last = way[0]]
      return read(last)
    })
    // A slash ends each name, and only a broken one holds any.
    text = [way.length - 1 + '', last.name, ...found.map(entry => entry.kind[0] + entry.name)].map(part => part.replace(/\//g, ' ') + '/').join('')
  } catch { way = [way[0]] }
  answer(kind, '/', encoder.encode(text), () => {
    [trail, entries] = [way, found]
    // Only a handle can be kept for the next start.
    if (fresh && window.FileSystemHandle && way[0] instanceof FileSystemHandle) begin({ stores: [['folder', way[0]]] })
  })
}
/// The files of a whole folder, from browsers that give no handle.
const chosen = files => {
  show(true)
  if (!files.length) return reply(2, '/')
  // Old phones give single files.
  if (!files[0].webkitRelativePath) return pick(files)
  const folder = name => { const inside = new Map(); return { kind: 'directory', name, inside, async *values() { yield* inside.values() } } }
  const top = folder('')
  for (const file of files) {
    const steps = file.webkitRelativePath.split('/'), last = steps.pop()
    let at = top
    for (const step of steps) at = at.inside.get(step) ?? at.inside.set(step, folder(step)).get(step)
    at.inside.set(last, { kind: 'file', name: last, getFile: async () => file })
  }
  unfold(reply, 5, [...top.inside.values()])
}
/// The same from what is dropped there.
const wrapped = entry => ({
  kind: entry.isFile ? 'file' : 'directory', name: entry.name,
  getFile: () => new Promise((...done) => entry.file(...done)),
  async *values() {
    const reader = entry.createReader()
    for (let some; (some = await new Promise((...done) => reader.readEntries(...done))).length;) yield* some.map(wrapped)
  }
})
const drop = async ({ items, files }) => {
  const item = [...items].find(item => item.webkitGetAsEntry?.()?.isDirectory)
  if (!item) return pick(files)
  // Both work only before the first wait.
  const entry = item.webkitGetAsEntry(), found = item.getAsFileSystemHandle?.(), answer = ask()
  if (typing) typed('')
  show(true)
  const way = [await found?.catch(() => {}) ?? wrapped(entry)]
  unfold(answer, 0, way, way)
}

// Storage: one transaction for all that belongs together, in the order of the commands
const jobs = []
let base, fence, opening = false, known = false, asked = false, settled
/// Safari may leave a question without any answer.
const soon = ask => new Promise((done, fail) => { ask(done, fail); setTimeout(fail, 5000) })
const open = () => soon((done, fail) => {
  const request = indexedDB.open('gameblood', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('values')
  // Closed when another page deletes or changes the database. The next transaction opens it again.
  request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); done(request.result) }
  request.onerror = () => fail(request.error)
})
/// The app has only texts as keys, numbers belong to the page. Every start takes the next number, and all that it stores
/// begins with the one after that. If another page has started since, that number is there already, and the whole
/// transaction is void. So nothing old gets in from a page that stood still, unless 1000 others have started meanwhile.
const take = async counted => {
  base = await open()
  // The next page has already counted.
  if (stopped) return
  await soon((done, fail) => {
    // It need not reach the disk, which takes long on some phones: a power cut ends the other page too.
    const work = base.transaction('values', 'readwrite', { durability: 'relaxed' }), values = work.objectStore('values')
    const last = values.openKeyCursor(IDBKeyRange.upperBound(Infinity), 'prev')
    last.onsuccess = () => {
      fence = (last.result?.key ?? 0) + 1
      if (!counted) return
      values.delete(IDBKeyRange.upperBound(fence - 1000))
      values.add(0, fence++)
    }
    work.oncomplete = done
    work.onabort = () => fail(work.error)
  })
}
const begin = job => {
  jobs.push(job)
  if (job.stores?.some(([, data]) => data === null)) lose(job)
  else if (!opening) run(job)
}
const run = job => {
  const mine = then => () => { if (job.work === work) then() }
  let work
  try {
    work = job.work = base.transaction('values', job.stores ? 'readwrite' : 'readonly', { durability: 'strict' })
    const values = work.objectStore('values')
    if (job.stores) { values.add(0, fence); values.delete(fence) }
    // A small value lies in the database itself, and is read whole or not at all. Only a large one needs a file.
    job.stores?.forEach(([key, data]) => data ? values.put(data.length > 0x100000 ? new Blob([data]) : data, key) : values.delete(key))
    const found = job.loads?.map(key => values.get(key))
    // One that cannot be read must not take the others with it.
    found?.forEach(value => { value.onerror = event => event.preventDefault() })
    work.oncomplete = mine(() => {
      // The library cannot do without its list of games. Everything else can be told to the app.
      const failed = job.loads?.filter((_, n) => found[n].error) ?? []
      if (failed.length && !(job.again && (known || !failed.includes('index')))) return retry(job)
      known = true
      job.loads?.forEach((key, n) => answer(key, found[n]))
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
const answer = (key, value) => feed(() => give(!value || value.error ? 4 : value.result ? 1 : 2, key, value?.result))
const end = job => {
  jobs.splice(jobs.indexOf(job), 1)
  if (!jobs.length) settled?.()
}
/// Safari loses its connection now and then. All that is not finished runs again on a new one, in the same order.
const retry = async (job, error) => {
  if (error?.name === 'ConstraintError') return replaced()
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
const replaced = () => halt('gameblood is open in another window. Tap to play here.')
/// Two pages would each store their own list of games, so the older one stores all it has and stops.
const alone = () => new Promise(go => {
  if (!navigator.locks || !window.BroadcastChannel) return go()
  const channel = new BroadcastChannel('gameblood'), patience = new AbortController()
  let free
  const hold = (options, refused) => navigator.locks.request('gameblood', options, () => new Promise(done => { free = done; go() }))
    .catch(() => free ? replaced() : refused())
  hold({ signal: patience.signal }, () => hold({ steal: true }, go))
  channel.postMessage('leave')
  channel.onmessage = () => {
    if (!free) return
    show(false)
    settled = () => { replaced(); free() }
    if (!jobs.length) settled()
  }
  // The older one may be frozen or busy. Once the lock is here this does nothing, so the page never takes it from itself.
  setTimeout(() => patience.abort(), 500)
})
const start = async () => {
  try {
    const text = atob($('wasm').textContent), code = new Uint8Array(text.length)
    for (let i = 0; i < code.length; i++) code[i] = text.charCodeAt(i)
    const module = new Response(code).body.pipeThrough(new DecompressionStream('deflate'))
    app = (await WebAssembly.instantiateStreaming(new Response(module, { headers: { 'content-type': 'application/wasm' } }))).instance.exports
    $('wasm').remove()
  } catch { return say(TOO_OLD) }
  memory = app.memory
  ;[line, piece, sound, lcdPixels, uiPixels] = [LINE, PIECE, SOUND, LCD, PART].map(size => app.blood_alloc(size, 16) >>> 0)
  const ours = alone()
  // The logo is there before the storage is, and is drawn while the page waits for its turn.
  handle = app.emu_new(Date.now(), -new Date().getTimezoneOffset())
  resize()
  const sizes = new ResizeObserver(resize)
  sizes.observe(document.body)
  sizes.observe($('safe'))
  sizes.observe($('inset'))
  watchRatio()
  // Turned by 180 degrees the page has the same size as before.
  on(screen.orientation, 'change', follow)
  // Whoever taps the logo goes on. The commands wait for the storage, and files for the library.
  listen()
  await ours
  // On a full device there is no room for a number either, but the games can be played.
  await take(true).catch(error => take(error?.name !== 'QuotaExceededError'))
    // Some private windows have no storage, and without it a game could not even be added.
    .catch(() => halt('This browser does not let gameblood store games here. Tap to try again.'))
  if (stopped) return
  stocked = true
  settled = () => {
    settled = undefined
    // Keeps the page for starts without a network. From disk and in some private windows there is none.
    quiet(navigator.serviceWorker?.register('sw.js', { updateViaCache: 'none' }))
  }
  obey()
}
start()

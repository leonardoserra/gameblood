# gameblood 1.1.0: implementation plan

One WebAssembly module written in [Blood](https://github.com/anomalyco/blood) emulates Game Boy Pocket, Game Boy Color and Game Boy Advance, draws its own interface, and runs from one web page on Android, iOS, macOS, Linux and Windows.

## Done means

- A person adds a game, picks it, plays it with on-screen buttons, keyboard or gamepad, and finds it saved next time.
- A person chooses one folder that holds all games, in folders at any depth, walks through it and taps a game to play it.
- Every game can be played upright and sideways, with the controls in the same place on every console. The page can be held one way, whichever way the device is held.
- On a computer every button can be given another key.
- Every opening shows the logo before the library.
- Cheat codes made for the GameShark, Xploder and similar devices can be added to a game and switched on and off.
- The app is called `gameblood`, has an icon in 8-bit style, and installs on a phone like any other app.
- The README is a complete guide: a person who has never seen the app can use every function with it.
- Every budget in this file is measured and met.
- An update keeps everything: a profile made by the published version opens in the new one with its games, saves, states, cheats and settings.
- Every step below passed its tests and a review with no open findings.

## Portability: one wasm module, one page

| Option | Android | iOS | macOS | Linux | Windows | Verdict |
|---|---|---|---|---|---|---|
| `wasm32` + web page, installable | yes | yes | yes | yes | yes | **chosen**: 1 artifact |
| Native build per system | needs the NDK | static library only, needs a Mac with Xcode | yes | yes | experimental | 5 builds, 5 hosts |

- Browsers start wasm only from JavaScript, so `web/` holds a small shim.
  - It moves bytes: files, storage, canvas pixels, audio samples, input events, time.
  - It holds no emulator rule and no interface rule. Those are in Blood.
- The same Blood packages also build natively. The command-line tool proves it and runs the tests.

## Install as an app (PWA)

Served over `https`, the finished page can be installed on a phone or computer like an app: an icon on the home screen, full screen without the bars of the browser, and it works without a network.

| System | How |
|---|---|
| Android | Chrome > menu > `Install app` or `Add to Home screen` |
| iPhone, iPad | Safari > `Share` > `Add to Home Screen` |
| Windows, Linux, macOS | Chrome or Edge > install symbol in the address bar |
| macOS | Safari > `File` > `Add to Dock` |

- The version, `1.1.0`, stands in one place in the code. The name, `gameblood`, stands in the app and in three messages of the page script. The app shows both at the end of the library, so that a person can see which version is installed.
- The icon is pixel art on a small grid with few colours, scaled by whole numbers so that every pixel stays sharp: a small handheld that bleeds. It is drawn from Blood code, not from a picture file. One drawing makes the icon files, the animated GIF in the README and the intro.
- It needs a manifest, icons, and a service worker that keeps the page for offline use. An update replaces the page, never games, saves, states, cheats or settings.
- On iPhone and iPad the installed app has a storage of its own: games added in the Safari tab before do not appear in it. So the page says in such a tab: install first, then add games there.
- The service worker keeps one whole version of the page. It knows the hash of every file and stores nothing until all have come and match, so files of two versions never mix. A new version is loaded in the background and used at the next start.
- Back on Android goes one level up: text field > cheat list > menu > library, list of keys > menu, game > menu, folder > folder above > library. Only from the library it leaves the app. So a swipe from the edge while a thumb is on the cross pauses the game and does not close it.
- The manifest asks for `fullscreen`. On some Android phones a light strip then stands beside the camera. Chrome paints it in a colour of its own and lets no page change it, so the picture keeps a distance from the edge instead.
  - `standalone` would take 47 px of a phone 1073 px high for good, and Chrome then refuses to hold the screen one way.
  - The Fullscreen API needs a tap after every start and every return, ends the hold, and takes Android's Back away from the app.
- `docs/` holds the built page, so GitHub Pages can serve it at `https://leonardoserra.github.io/gameblood/`. The owner of the repository switches that on once: `Settings` > `Pages`.

## Packages

| Package | Holds | May touch the OS |
|---|---|---|
| `chip` | parts both machines share: save-state codec, PSG sound channels, resampler, colours | no (`caps: []`) |
| `gb` | Pocket and Color: SM83 CPU, bus, PPU, APU, cartridges | no |
| `gba` | Advance: ARM7TDMI CPU, bus, scheduler, PPU, DMA, timers, APU, BIOS calls, backup memory | no |
| `app` | library, menu, cheat codes, controls, drawing, input, pacing, storage format, ZIP archives, wasm exports | no |
| `tool` | command line: run a ROM, conformance suites, benchmark, page builder | files, stdout |

`caps: []` makes the compiler refuse any OS access, so the emulator cannot depend on one system by accident.

## Decisions, with the measurement behind each

| Decision | Why | Measured |
|---|---|---|
| Opcode dispatch is one `match` | const function tables are refused by the compiler; `match` becomes a jump table | 9.6 ns per random opcode native, 13 ns in wasm |
| ROM enters in 256 KB chunks | a whole-file buffer doubles the memory | 32 MB ROM: 33.7 MB total instead of 65.4 MB, same after 6 open/close cycles |
| One field list writes and reads a save state | two lists drift apart | 262 KB: save 8 µs, load 19 µs |
| The host owns pixel and audio buffers, exports fill them | no allocation, and one copy of the frame, which cover and menu need | 0 heap allocations per frame |
| The module lies compressed in the page (`deflate`, unpacked by the browser while it compiles) | the page would not have room for more functions, and the first visit loads less | page 1,007 KB without, 374 KB with it; download 380 against 274 KB; library after 55 against 43 ms, 314 against 257 ms with the processor 6 times slower. Costs Firefox 89 to 112 |
| The places of the controls follow from the page alone, not from the console | thumbs find them again, and nothing jumps when a phone shows its bars | upright on a phone 502 css px wide, the cross moved 20 to 23 px and the pills 47 px with the bars; now 0 |
| Upright or sideways is chosen by the larger sum of the two picture widths, Color and Advance, for every console | "higher than wide" would be simpler, but makes pictures on nearly square pages up to 51 % smaller. The Color picture alone would take up to 41 % of the Advance picture there | of 21,175 page sizes with touch, the Advance loses more than 10 % against the better way on 0.6 % instead of 5.5 %, the Color on 1.4 % |
| The system is asked to hold the screen first. If the screen does not obey, the page turns itself by 90 degrees | iPhone and iPad never let a page hold the screen, Android only an installed app. A turn in CSS costs the drawing code nothing | time of a tick unchanged; about 0.4 ms more per frame in the browser's drawing process, only where the hold is refused |
| The folder is a source: the app copies the game that is opened and knows nothing of the others | Android asks for permission again after every restart. A library that lives in the folder would ask before every first game and lose games with it | an `id` needs all bytes of a game, so 2,000 games cannot be recognised in a list |
| The page sorts the entries of a folder | one line of JavaScript with the rules of the person's language, against a sort in Blood | 19.6 KB more page for the sort in Blood, before compression |
| Files are read as one stream, not in slices | each slice opens the file anew | 32 MB: 26 against 172 ms; processor 4 times slower: 62 against 239 ms |
| Each setting is a value of its own beside `index` | older versions take a list with one more byte for empty, and would store an empty one over it. A damaged setting costs only itself | the published 1.0.0 shows an empty library after one added byte |

## How it stays fast, small and cool

- **Performance**
  - A master clock and a `next` event time. An instruction costs one add and one compare; video, timers and sound run only when their event is due or their registers are touched.
  - Video is drawn a line at a time. On the Pocket and Color, a register write in the middle of a line first draws the pixels before it.
  - Hot functions use `@overflow(wrap)`, masks and fixed-size arrays so the optimizer can drop checks.
- **Memory**
  - One ROM copy, padded to a power of two. Other memories are allocated once per game.
  - 0 heap allocations per frame, asserted by a test.
- **Energy**
  - A halted CPU jumps straight to the next event.
  - Frames that will not be shown are not drawn. A frame equal to the last one is not uploaded.
  - The interface redraws only the rectangle that changed.
  - No timer and no animation loop while the library or menu is idle. A connected gamepad is the exception: it sends no events, so it is asked every 30 ms. Hidden page: emulation, audio and loop stop, saves are flushed.

## Budgets

| What | Limit | Checked by |
|---|---|---|
| Pocket/Color frame, wasm | ≤ 1.5 ms average | `tool bench` and Chromium |
| Advance frame, wasm | ≤ 4 ms average | `tool bench` and Chromium |
| Heap allocations per frame | 0 | test per machine |
| Memory over the ROM, counted at its full cartridge size (the next power of two) | ≤ 16 MB | Chromium |
| Page size | ≤ 1 MB | `tool pack` |
| Intro | first picture before the storage is opened, library in full after 1.3 s or a tap, at most 30 pictures | Chromium |
| A folder with 2,000 games | list drawn 150 ms after the tap | Chromium |
| Idle library, menu or list, no gamepad connected | 0 frames, 0 timers | Chromium |
| Any ROM content | never traps | random-ROM test per machine |
| Cheats | none on: no cost. 100 codes on: ≤ 1 % of a frame, 0 heap allocations | `tool bench` |

## Storage: no saved game is lost

Games, saves and cheats lie in the browser's own database (IndexedDB) on the device.

| Key | Holds |
|---|---|
| `index` | the library: title, file name, console, size and last played of each game. And whether sound is on. Its form never changes, see "Decisions" |
| `rom/`, `sav/`, `now/`, `slot/`, `pic/`, `cheat/` and the id of the game | the game, its battery memory, the moment it was left, the state saved by hand, the last picture, its cheats |
| `rotation` | one byte: 0 as the device is held, 1 upright, 2 sideways |
| `keys` | the key and its name for each button, one line each. Only after a person has changed one |
| `folder` | the browser's permit for the chosen folder. Written and read by the page, the app never sees it |
| numbers | one per start of the page, the last 1,000 of them |

- What belongs together is stored in one transaction, so a crash leaves the old or the new state, never a mixture.
- Battery memory is stored 1 s after the last write of the game, at the latest 10 s after the first one. Leaving the game, hiding the page or closing it stores everything.
- A setting that is damaged, unknown or cannot be read counts as not set. An older version of the page ignores what it does not know.
- Nothing is ever written into the folder of the person. Saves stay in the app, and `Export save` brings them out.
- A save, a state or cheats that cannot be read are not taken for missing: the game does not open, and nothing replaces them. A game whose own file cannot be read can be added again, and a cover comes back by itself.
- One page has the games at a time.
  - A new page asks the older one to store and stop. Without an answer it takes over after 500 ms. In a browser that cannot tell whether another page is open, it takes over at once.
  - Every start takes the next number in the database, except on a full device, and whatever a page stores is void once a later number exists. So a page that stood still cannot store its old game over a newer one when it wakes up, unless 1,000 others have started meanwhile.

## Interface

- **Intro**: every opening shows the logo with the name for one second, then the library. It begins with the picture that Android has just shown. A tap or a key goes on at once. The library loads under it.
- Two views: **library** and **game**. One menu.
- Library: one card per game with the last frame seen as its cover, one `+`, and one button with a folder.
  - Tap a card: the game resumes at that exact frame.
  - Press a card longer: export its save, import one, or delete the game.
- **Folder**: a list of the folders and games on one level, in the look of the cheats.
  - A folder opens the next level, Back the one above. Each level is found again as one left it.
  - A game is copied into the library and starts. From then on it needs neither folder nor network. The save beside a new game comes with it.
  - Where the browser cannot keep a folder (Safari, Firefox), it is chosen once per start.
  - A folder can also be dropped on the page.
- Names in Greek, Cyrillic, Japanese syllables and Korean are shown in Latin letters, because the pixel font has only those.
- Lists that scroll have a scroll bar that can be dragged, and Left and Right turn pages.
- Game: the LCD, the buttons, one small menu key.
  - Upright, the LCD stands above the buttons, in the middle of the room there. Sideways, it stands between them. Every console can be played both ways.
  - The LCD keeps 6 px from every edge on touch devices, none in a window with mouse and keys.
  - Cross, `A`, `B`, `SELECT`, `START` and the menu key have the same place and size on every console. `L` and `R` appear only for Advance games, right above the cross and above `A` and `B`.
  - The D-pad takes 8 directions and follows a sliding thumb. One thumb can roll over A and B, and press `R` together with `A` or `B`.
  - A button that is held stays held while the bars of a phone come and go.
  - A pressed button lights up and vibrates. With a keyboard, each button shows its key, so no help screen is needed.
- The menu lies under the LCD where its 9 rows fit there (342 px), otherwise over the darkened LCD: sideways, and upright where a Color picture leaves less, as on phones of 360 x 640 px and tablets of 768 x 1024 px. Lower rows would keep it under the LCD on some of them, but are harder to hit with a thumb.
- Menu: Resume, Save, Load, Speed, Sound, Cheats, Restart, Library. After Sound stands `Rotation` where a screen can be turned, and `Keys` where there are mouse and keyboard. Both hold for the whole app. There is no other place for settings.
  - `Rotation` goes from `Auto` to `Portrait` to `Landscape`, at once.
  - `Keys` lists every button with its key. Choose one, press the new key. If another button had it, the two swap, so no button is ever without a key and no key does two things. The names are those printed on the keys of this person: the browser tells them at the press. `Esc` stays the menu key, and arrows, Enter and Esc always work in lists.
  - `Save`, `Load` and `Restart` act at once, and the message that follows offers `Undo` for 5 seconds.
- Leaving a game, hiding the page or closing it saves by itself.
- LCD pixels scale by whole numbers, except on dense phone screens where that would waste more than 15 % of the width.

## Cheat codes

A person pastes codes, as printed in a magazine or on a web page, and switches each cheat on or off while the game runs.

| Device | Console | Code | What it does |
|---|---|---|---|
| GameShark, Action Replay, Xploder GB | Pocket, Color | `01VVLLHH` | writes value `VV` to memory address `HHLL`; `9b` instead of `01` picks work memory bank `b`, `8b` a bank of the cartridge's memory |
| Game Genie | Pocket, Color | `ABC-DEF`, `ABC-DEF-GHI` | replaces a byte of the game program |
| Xploder Advance, CodeBreaker | Advance | `AAAAAAAA VVVV` | writes, conditions, sums, series; plain or encrypted |
| GameShark, Action Replay v1 to v3 | Advance | `XXXXXXXX YYYYYYYY` | the same, and changes to the program; two encryptions, told apart by which one gives valid codes |

- **How it works**
  - The devices hook a routine of the game and rewrite memory about once per frame. Here the codes run between two frames, at the start of the vertical blank, so nothing has to be hooked. Lines that only name a hook address are read and skipped.
  - Program codes change the one copy of the cartridge in memory when a cheat is switched on, and the old bytes come back when it is switched off. The Game Genie compares every single read instead, which would slow down every instruction. On cartridges with banks, each bank that holds the expected old byte is changed, which gives the same result.
  - Switching a cheat translates its text into a flat list once. A frame only walks that list.
- **How it looks**
  - One more line in the menu, `Cheats`, opens a list: a name and `On` or `Off` per cheat, and `+ Add codes`. A longer press on a cheat offers `Delete`.
  - `+ Add codes` opens a text field, so a phone's own keyboard and paste work. It takes one code or a whole list, a line without a code names the cheat after it, and it reads the `.cht` lists of RetroArch as text or as a file.
  - A single new cheat is on at once. A pasted list starts switched off, because lists often hold variants that exclude each other.
  - A cheat with a line that is no valid code for this console is left out, because half a cheat can do harm. The message names the line, and the other cheats are kept.
- **Proof before building**, on the published lists of the libretro database
  - Game Genie: 10,432 of 10,479 addresses land in the cartridge, as the documented layout demands.
  - Advance encryptions: the GameShark v1 formula turns published codes into neighbouring addresses, the v3 formula into lines that hold the game's own ID, and the CodeBreaker formula gives the known result for a code taken from the real device's program.

## Steps

Each step: one agent implements, another reviews, the first fixes, until the review has no findings and all tests pass. Then commit and go on.

| # | Step | Accepted when | State |
|---|---|---|---|
| 1 | Workspace, `chip.Sync`, `gb` CPU, bus, timer, interrupts, cartridges, LCD timing, `tool run` and `tool suite` | blargg `cpu_instrs`, `instr_timing`, `mem_timing`, `mem_timing-2`; mooneye `bits`, `instr`, `interrupts`, `timer`, `oam_dma`, CPU timing and `mbc1`, `mbc2`, `mbc5` | done: 23 tests; every listed ROM passes on both models, except the two combined blargg ROMs on Pocket, which stop there because of their own model check |
| 2 | `gb` PPU for Pocket and Color, HDMA, double speed, joypad, start-up state | `dmg-acid2`, `cgb-acid2`; mooneye `ppu`; blargg `halt_bug`, `interrupt_time`; `mbc3-tester`, `rtc3test`; random ROMs | done: 39 tests; every listed ROM passes except one on Color: `mbc3-tester` differs from its picture only in one shade of green; 1,343 homebrew files run without a crash |
| 3 | PSG sound and resampler | blargg `dmg_sound`, `cgb_sound`; sound cost inside the frame budget | done: 62 tests; both pass 12 of 12, `same-suite` sound passes in full; sound costs about 0.01 ms per frame with music and 0.33 ms at worst (all channels at their highest pitch) |
| 4 | `gba` CPU, bus, wait states, scheduler, bitmap modes, core BIOS calls | jsmolka `arm`, `thumb`, `memory`, `bios`, `nes` | done: 102 tests; every listed ROM and all five FuzzARM ROMs pass; the CPU agrees with a second model written from the documents in 520,000 random cases; 282 homebrew files run without a crash |
| 5 | `gba` full PPU, DMA, timers, interrupts, keypad | jsmolka `ppu`; mGBA suite DMA, timer, memory and I/O parts | done: 138 tests; mGBA suite: memory, I/O, timing, timer, DMA and serial parts pass in full (6,066 checks), and 6 of its 7 pictures are equal; the seventh differs in 16 pixels, because it writes in the middle of a line (see "Out of scope"); a second renderer written from the documents agrees in 8,000 random scenes; 282 homebrew files run without a crash |
| 6 | `gba` sound, SRAM, Flash, EEPROM, clock chip, remaining BIOS calls | jsmolka `save`; mGBA suite BIOS math; random ROMs | done: 203 tests; every listed ROM passes (15 of 15 for the Advance), and the 615 BIOS math checks of the mGBA suite; pitch within 0.1 cent, notes start within 1.5 ms; a frame with sound takes 0.2 to 1.2 ms in wasm; saved games of real homebrew survive a restart with SRAM and both sizes of Flash; EEPROM is proven by own tests only, because no game on hand uses it; 282 homebrew files run twice with sound and their save file without a crash; 1,591 homebrew files of all consoles end with the same picture and save file when their state is saved and loaded back in every frame |
| 7 | `app`: library, storage, input, pacing, menu, drawing, save states | native tests of every flow; screens rendered to PNG at phone, tablet and desktop size | done: 363 tests; screens of 9 sizes looked at; 1,000 random sessions of 300 actions end without a trap, and drawing in parts always equals drawing whole; no saved game lost in 13,164 simulated crashes; 0 gaps in the sound on displays of 24 to 240 Hz; 0 allocations in an ordinary tick; a frame of the opening motion takes at most 6 ms on a phone-sized screen; wasm module 637 KB |
| 8 | Cheat codes: formats, engine, list in the menu, `.cht` import | tests per format with documented codes; each format changes a running game on its console; the published lists are read; cost inside the budget | done: 521 tests; one homebrew game per console changed by a code while it runs; 2,973 published list files read without a trap, and 93 to 99 % of their complete codes work, apart from the `0D` codes below; 100 cheats that are on cost at most 0.002 ms per frame and 0 allocations; the program is whole again, byte for byte, after random switching in 98 homebrew games; 9,000 random sessions with a slow store end with every list at its own game; wasm module 731 KB |
| 9 | `web` shim, page builder, measurements | Chromium: add, play, save, reload, resume; every budget | done: 533 tests; plays in Chromium on emulated phones and desktops, served and opened from disk; a frame takes 0.26 / 0.29 / 0.47 ms on average (Pocket, Color, Advance); at most 5 MB of memory over the ROM on every screen; the library is there after 57 to 76 ms; 0 frames and 0 timers at rest; 0 gaps in the sound, also with the processor 6 times slower; page 999,531 bytes; 0 frames of play lost in 1,417 reloads, links and closed tabs; no save lost, damaged or replaced by an older one in more than 500 forced crashes and reloads at random moments; not tried: real phones, Safari, Firefox |
| 10 | Install as an app (PWA) on phones and computers, name, version, icon in 8-bit style | Chromium names no reason against installing; the installed page starts and plays without a network; an update keeps games, saves and cheats; the hint on iPhone and iPad; icon looked at from 48 to 512 px, round mask included | done: 539 tests; Chromium names no reason against installing, from any folder; the first visit loads less than 1 MB, from the second start on it works without a network; 732 random updates with broken, mixed and cut downloads and 192 forced kills: always a whole version, no game, save, state or cheat lost; a copy that the browser has lost is stored again at the next start with a network; Back goes one level up in 700 random steps; the start is not slower; not tried: installing on a real phone, Safari, Firefox |
| 11 | README as a complete user guide | every function of the app is in it; every instruction followed word by word in the finished page | done: every message of the app stands in its tables, compared with the code by script; a reviewer who did not know the app followed the instructions for playing, saving, moving a save, cheats and updating in Chromium; seven pictures, the games in them under open licences; not tried: installing through the menu or address bar of a browser, a real gamepad, the steps on real phones, in Safari and in Firefox |
| 12 | Final check, merge into `main`, tag `v1.0.0` | clean clone builds the same page and passes all tests | done: 542 tests in debug and release; the three commands of the README give the same page byte for byte in a fresh clone; test programs 15 of 15 and 5,221 of 5,814; the finished page played on all three consoles, as a phone and as a computer, without a network, after an update and after a killed browser; no code of other emulators found; of Nintendo's only the interrupt handler that GBATEK prints, seven instructions, and two words that a public test expects; no BIOS file, boot ROM or logo |
| 13 | Margin around the picture, one place for the controls on every console, `L` and `R` near the thumbs, held buttons | the places in the task are met within 1 px on 8 page sizes; at least 6 px to every edge on touch devices; upright, the LCD stands in the middle above the controls within 1 px; the picture as large as before on phones 360, 393, 412 and 502 px wide; a held button survives the bars of a phone | open |
| 14 | Module compressed in the page; names in Greek, Cyrillic, Japanese syllables and Korean in Latin letters | page ≤ 380,000 bytes; start not slower than 1.0.0 at normal speed and 6 times slower; the same page from two builds; no letter of any script gives a trap or a sign outside the font | open |
| 15 | Intro | first picture at most 40 ms after the page is loaded, library after 1.2 to 1.3 s or a tap, then 0 frames and 0 timers; icons and GIF unchanged byte for byte; every message of the page is seen as early as before | open |
| 16 | `Rotation` | upright and sideways with the device held both ways, with a hold that works, lies, never answers and does not exist; touch, insets and sharpness as on an unturned page; kept for the next start; a list of 1.0.0 is written back byte for byte | open |
| 17 | Lists: scroll bar that can be dragged, pages with Left and Right. Files read as a stream | 9,000 rows from end to end in one drag; a touch on the bar never chooses; a file or value that breaks off in the middle never replaces anything; 32 MB not slower than before | open |
| 18 | A folder with all games | games on three levels opened in Chromium from a real folder; 2,000 files listed 150 ms after the tap; folder moved, deleted, refused, dropped, empty; without a kept folder as in Safari and Firefox; a game played in 1.0.0 finds its save when it is opened from the folder under another name; nothing written into the folder | open |
| 19 | Own keys | each of the 11 functions on every key that a page may have; swap, standard keys, next start; names under the buttons never touch; no key press can shut a person out of menu or lists | open |
| 20 | README, `CLAUDE.md`, pictures, version, update from the published page | every instruction of the README followed word by word in the finished page; a profile of the published 1.0.0 with games, saves, states, cheats and sound off opens with every value unchanged; clean clone builds the same page; every budget measured again | open |

## Out of scope

- Link cable, infrared, printer, camera, Super Game Boy features, netplay.
- In the folder: a mark for games already played, a search over all levels, covers. Each needs the bytes of every file or a walk through every level, and on Android each file costs several calls to another process.
- Other places for the buttons of a gamepad. They follow the standard order of the browser.
- `L` or `R` together with a direction by one thumb. It would make every push upwards doubtful.
- Chinese characters, Arabic, Hebrew, Thai and emoji in names. The pixel font has none of them, and how a Chinese character reads needs a large table and depends on the language. They appear as `?`.
- A black start on iPhone and iPad instead of a white moment. It would need about 20 pictures, one for each size of screen.
- The colour of the strip beside the camera, see "Install as an app".
- Cartridge chips MBC6, MBC7, MMM01, HuC1, HuC3, TAMA5, and Advance tilt, gyro and solar sensors. The app names such a chip of the Pocket and Color instead of failing silently. An Advance game with such a sensor starts, but the sensor does nothing.
- Register writes that land between the two or three reads of one tile fetch act on whole tiles. Finer steps need a renderer that works dot by dot, which costs time and energy on every line of every game.
- On the Pocket, a disabled window inserts one stray pixel only in the line where it is switched off. Pan Docs describes it for later lines too, but a test ROM checked on that console contradicts this.
- The thinner sound of the Pocket and Color: their output filter removes most of the bass below about 700 Hz. All models here use the gentle filter of the first Game Boy, so music keeps its bass.
- On the Advance: its output filter, which removes even more bass than that of the Color, and the inverted wave channel, which clicks when it is switched off. Without both, music sounds fuller and cleaner. Also the turning of the wave memory while it plays: a program that stops the channel half-way finds the bytes in their old order.
- On the Advance, a line is drawn whole with the registers it has when its visible part ends, so a write in the middle of a line acts on all of it. The hardware offers an interrupt and DMA between the lines for such changes, and a renderer for parts of a line would be much code for the few pixels before a late write.
- On the Advance: the slower fetch where opcodes cross into the next 128 KB of the cartridge (a few cycles in 65,536 instructions), what a load leaves on the bus for THUMB code in the fast RAM that then reads unmapped memory, and the carry flag after a multiplication, which the CPU's manual calls meaningless. Each would cost time in every game and is not known to matter in one.
- On the Advance: the sound driver inside the BIOS, whose code is documented nowhere. Its calls return at once, so a game that relies on them instead of a driver in its cartridge has no music. The interrupt that the clock chip can give every minute. The waiting time of Flash and EEPROM, which are ready at once here. One detail of the prefetch buffer during DMA (`DMA Prefetch` in the mGBA suite). The other entry of that suite with open lines, `H-blank bit start`, expects the times of another compile of the program: its own code takes 3 cycles more.
- Cheat codes that cannot be read or have no counterpart; the app says so when one is added.
  - Encoded codes of the Xploder GB, which start with `0D` or `0C`. Their byte table is published nowhere. Comparing lists of the same games recovers about 110 of its 256 entries, and a wrong entry would write to a wrong address. The same device also takes the plain `01` codes above.
  - Advance codes after a `DEADFACE` line, which changes the key with tables that the hardware documents do not give and no published list uses, and codes that wait for the device's own button or slow the game down.
- Original BIOS and boot ROM files. Their documented behaviour is written in Blood; no copyrighted file is needed or shipped.

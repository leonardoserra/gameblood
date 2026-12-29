# Implementation plan

One WebAssembly module written in [Blood](https://github.com/anomalyco/blood) emulates Game Boy Pocket, Game Boy Color and Game Boy Advance, draws its own interface, and runs from one web page on Android, iOS, macOS, Linux and Windows.

## Done means

- A person adds a game, picks it, plays it with on-screen buttons, keyboard or gamepad, and finds it saved next time.
- Every budget in this file is measured and met.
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

## Packages

| Package | Holds | May touch the OS |
|---|---|---|
| `chip` | parts both machines share: save-state codec, PSG sound channels, resampler | no (`caps: []`) |
| `gb` | Pocket and Color: SM83 CPU, bus, PPU, APU, cartridges | no |
| `gba` | Advance: ARM7TDMI CPU, bus, scheduler, PPU, DMA, timers, APU, BIOS calls, backup memory | no |
| `app` | library, menu, controls, drawing, input, pacing, storage format, wasm exports | no |
| `tool` | command line: run a ROM, conformance suites, benchmark, page builder | files, stdout |

`caps: []` makes the compiler refuse any OS access, so the emulator cannot depend on one system by accident.

## Decisions, with the measurement behind each

| Decision | Why | Measured |
|---|---|---|
| Opcode dispatch is one `match` | const function tables are refused by the compiler; `match` becomes a jump table | 9.6 ns per random opcode native, 13 ns in wasm |
| ROM enters in 256 KB chunks | a whole-file buffer doubles the memory | 32 MB ROM: 33.7 MB total instead of 65.4 MB, same after 6 open/close cycles |
| One field list writes and reads a save state | two lists drift apart | 262 KB: save 8 µs, load 19 µs |
| The host owns pixel and audio buffers, exports fill them | no allocation and no copy inside the module | 0 heap allocations per frame |

## How it stays fast, small and cool

- **Performance**
  - A master clock and a `next` event time. An instruction costs one add and one compare; video, timers and sound run only when their event is due or their registers are touched.
  - Video is drawn a line at a time. A register write in the middle of a line first draws the pixels before it.
  - Hot functions use `@overflow(wrap)`, masks and fixed-size arrays so the optimizer can drop checks.
- **Memory**
  - One ROM copy, padded to a power of two. Other memories are allocated once per game.
  - 0 heap allocations per frame, asserted by a test.
- **Energy**
  - A halted CPU jumps straight to the next event.
  - Frames that will not be shown are not drawn. A frame equal to the last one is not uploaded.
  - The interface redraws only the rectangle that changed.
  - No timer and no animation loop while the library or menu is idle. Hidden page: emulation, audio and loop stop, saves are flushed.

## Budgets

| What | Limit | Checked by |
|---|---|---|
| Pocket/Color frame, wasm | ≤ 1.5 ms average | `tool bench` and Chromium |
| Advance frame, wasm | ≤ 4 ms average | `tool bench` and Chromium |
| Heap allocations per frame | 0 | test per machine |
| Memory over the ROM, counted at its full cartridge size (the next power of two) | ≤ 16 MB | Chromium |
| Page size | ≤ 1 MB | `tool pack` |
| Idle library or menu | 0 frames, 0 timers | Chromium |
| Any ROM content | never traps | random-ROM test per machine |

## Interface

- Two views: **library** and **game**. One menu.
- Library: one card per game with the last frame seen as its cover, and one `+`.
  - Tap a card: the game resumes at that exact frame.
- Game: the LCD, the buttons, one small menu key.
  - Portrait puts the LCD on top and the buttons under it. Landscape puts the LCD between them.
  - The D-pad takes 8 directions and follows a sliding thumb. One thumb can roll over A and B.
  - A pressed button lights up and vibrates. With a keyboard, each button shows its key, so no help screen is needed.
  - `L` and `R` appear only for Advance games.
- Menu: Resume, Save, Load, Speed, Sound, Restart, Library.
- Leaving a game, hiding the page or closing it saves by itself.
- LCD pixels scale by whole numbers, except on dense phone screens where that would waste more than 15 % of the width.

## Steps

Each step: one agent implements, another reviews, the first fixes, until the review has no findings and all tests pass. Then commit and go on.

| # | Step | Accepted when | State |
|---|---|---|---|
| 1 | Workspace, `chip.Sync`, `gb` CPU, bus, timer, interrupts, cartridges, LCD timing, `tool run` and `tool suite` | blargg `cpu_instrs`, `instr_timing`, `mem_timing`, `mem_timing-2`; mooneye `bits`, `instr`, `interrupts`, `timer`, `oam_dma`, CPU timing and `mbc1`, `mbc2`, `mbc5` | done: 23 tests; every listed ROM passes on both models, except the two combined blargg ROMs on Pocket, which stop there because of their own model check |
| 2 | `gb` PPU for Pocket and Color, HDMA, double speed, joypad, start-up state | `dmg-acid2`, `cgb-acid2`; mooneye `ppu`; blargg `halt_bug`, `interrupt_time`; `mbc3-tester`, `rtc3test`; random ROMs | done: 39 tests; every listed ROM passes except one on Color: `mbc3-tester` differs from its picture only in one shade of green; 1,343 homebrew files run without a crash |
| 3 | PSG sound and resampler | blargg `dmg_sound`, `cgb_sound`; sound cost inside the frame budget | done: 62 tests; both pass 12 of 12, `same-suite` sound passes in full; sound costs about 0.01 ms per frame with music and 0.33 ms at worst (all channels at their highest pitch) |
| 4 | `gba` CPU, bus, wait states, scheduler, bitmap modes, core BIOS calls | jsmolka `arm`, `thumb`, `memory`, `bios`, `nes` | done: 102 tests; every listed ROM and all five FuzzARM ROMs pass; the CPU agrees with a second model written from the documents in 520,000 random cases; 282 homebrew files run without a crash |
| 5 | `gba` full PPU, DMA, timers, interrupts, keypad | jsmolka `ppu`; mGBA suite DMA, timer, memory and I/O parts | |
| 6 | `gba` sound, SRAM, Flash, EEPROM, clock chip, remaining BIOS calls | jsmolka `save`; mGBA suite BIOS math; random ROMs | |
| 7 | `app`: library, storage, input, pacing, menu, drawing, save states | native tests of every flow; screens rendered to PNG at phone, tablet and desktop size | |
| 8 | `web` shim, page builder, offline install, measurements | Chromium: add, play, save, reload, resume, offline; every budget | |
| 9 | README, final check, push | clean clone builds and passes | |

## Out of scope

- Link cable, infrared, printer, camera, Super Game Boy features, cheats, netplay.
- Cartridge chips MBC6, MBC7, MMM01, HuC1, HuC3, TAMA5, and Advance tilt, gyro and solar sensors. The app names the unsupported chip instead of failing silently.
- Register writes that land between the two or three reads of one tile fetch act on whole tiles. Finer steps need a renderer that works dot by dot, which costs time and energy on every line of every game.
- On the Pocket, a disabled window inserts one stray pixel only in the line where it is switched off. Pan Docs describes it for later lines too, but a test ROM checked on that console contradicts this.
- The thinner sound of the Pocket and Color: their output filter removes most of the bass below about 700 Hz. All models here use the gentle filter of the first Game Boy, so music keeps its bass.
- On the Advance: the slower fetch where opcodes cross into the next 128 KB of the cartridge (a few cycles in 65,536 instructions), what a load leaves on the bus for THUMB code in the fast RAM that then reads unmapped memory, and the carry flag after a multiplication, which the CPU's manual calls meaningless. Each would cost time in every game and is not known to matter in one.
- Original BIOS and boot ROM files. Their documented behaviour is written in Blood; no copyrighted file is needed or shipped.

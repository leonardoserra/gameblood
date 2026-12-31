<p align="center"><img src="docs/pictures/gameblood.gif" alt="Icon: a small handheld that bleeds, in pixel art" width="288" height="342"></p>
<h1 align="center">gameblood</h1>
<p align="center">Version 1.0.0</p>

- Plays **Game Boy Pocket**, **Game Boy Color** and **Game Boy Advance** games in one web page, on Android, iPhone, iPad, Windows, macOS and Linux, with or without a network.
- Add a game, play with buttons on the screen, a keyboard or a gamepad, close the page. Next time the game goes on where you left it.
- Written in [Blood](https://github.com/anomalyco/blood), a new programming language, with a thin page of JavaScript around it.
- No game is included. You add your own files, and they stay on your device.

**Open it: <https://leonardoserra.github.io/gameblood/>** On an iPhone or iPad, [install it](#install) before you add games.

<p align="center"><img src="docs/pictures/landscape.png" alt="An Advance game on a phone in landscape, with the cross on the left and the buttons A and B on the right" width="780"></p>

**Contents**

- Guide: [Open and install](#open-and-install) · [Add a game](#add-a-game) · [Play](#play) · [Menu](#menu) · [Saving](#saving) · [Cheats](#cheats) · [Library](#library) · [Updates and offline](#updates-and-offline) · [When something does not work](#when-something-does-not-work) · [Limits](#limits)
- Project: [How it works](#how-it-works) · [Measured](#measured) · [Tested](#tested) · [Build](#build) · [Put it online](#put-it-online) · [Licences](#licences)

## Open and install

| Way | How |
|---|---|
| Online | open <https://leonardoserra.github.io/gameblood/> |
| From disk, on a computer | open [`docs/index.html`](docs/index.html) on GitHub, `Download raw file`, then open the file. It is complete by itself. Its games are separate from those of the online page |
| As an app | see below: an icon, full screen, no network needed |

Oldest browsers: Chrome 91, Edge 91, Firefox 89, Safari 16.4 (iOS 16.4).

### Install

| System | Steps |
|---|---|
| Android | Chrome: menu with three dots > `Add to Home screen` > `Install`. Some versions show `Install app` in the menu itself. Samsung Internet can install it too. Other browsers only make a shortcut |
| iPhone, iPad | Safari: `Share` > `Add to Home Screen` > `Add`. If you see no `Share`, as on many iPhones since iOS 26, tap the three dots beside the address first. Leave `Open as Web App` on |
| Windows, Linux, macOS | Chrome or Edge: install symbol at the right end of the address bar |
| macOS | Safari: `File` > `Add to Dock` |

**iPhone and iPad: install first, then add games**

1. Install it as above.
2. Open it once from the Home Screen while you have a network.
3. Add your games there.

- Why: the empty library in a Safari tab says it in short. The installed app has a storage of its own, so games that you added in the Safari tab do not appear in it. Safari may also delete the games of a tab that you do not visit, up to version 17 after 7 days, from version 18 on after 30 days. The installed app is exempt.
- On a Mac, Safari deletes in the same way. `Add to Dock` or another browser avoids it.
- On Android, the installed app should show the same games as the browser that installed it.

## Add a game

1. Tap `+`.
2. Pick one file or several. On a computer you can also drop files on the page.
3. A single new game starts at once. Several new games wait in the library.

| File | What happens |
|---|---|
| `.gb`, `.gbc`, `.gba`, up to 32 MB | is added as a game |
| `.zip`, up to 64 MB | its first game is added. Without a game in it, its first save is imported. Unpack `.7z` and `.rar` files first |
| `.sav`, `.srm` | goes to the game whose file has the same name, see [Move a save](#move-a-save) |
| `.cht` | a list of [cheats](#cheats) |

**Where games come from**

- Homebrew, made by fans and free to download: [Homebrew Hub](https://hh.gbdev.io) has games for all three consoles.
- Cartridges that you own, copied with a cartridge reader. The law on such copies differs between countries.

## Play

<table>
<tr>
<td><img src="docs/pictures/library.png" alt="The library with four games" width="190"></td>
<td><img src="docs/pictures/play.png" alt="A Pocket game in portrait, with up, right and A pressed" width="190"></td>
<td><img src="docs/pictures/menu.png" alt="The menu under the paused game" width="190"></td>
<td><img src="docs/pictures/cheats.png" alt="The list of cheats, one on and one off" width="190"></td>
</tr>
<tr><td align="center">Library</td><td align="center">Game</td><td align="center">Menu</td><td align="center">Cheats</td></tr>
</table>

### Controls in a game

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Directions | cross | arrow keys | cross or left stick |
| A | `A` | `C` | bottom button |
| B | `B` | `X` | right or left button |
| L, R (Advance only) | `L`, `R` | `S`, `D` | upper shoulder buttons |
| Start | `START` | `Enter` | start |
| Select | `SELECT` | `Backspace` | select |
| Menu | key with three lines | `Esc` | logo button |
| 4x speed while held | – | `Space` | lower right shoulder button |

- **Cross:** 8 directions. Keep the thumb down and slide, the cross follows it even outside its edge.
- **A and B with one thumb:** touch between them, both are pressed. You can also slide from one to the other.
- **Portrait or landscape:** turn the phone. In portrait the buttons lie under the picture, in landscape beside it. If the picture does not turn, the rotation lock of the phone is on.
- **Keyboard:** each button on the screen shows its key. The places of the keys count, not the letters: on a keyboard with another layout, `C` is the third letter key of the lowest row.
- **Gamepad:** connect it and press a button. The buttons on the screen disappear and the picture gets their room. A touch brings them back.
- **Menu without its key:** hold Start and Select together for 0.6 seconds, on the screen, the keyboard or the gamepad.
- **Full screen:** the installed app has it. On a computer, use the full screen of the browser (`F11` on Windows and Linux).
- **Sound:** begins with your first tap or key. It is off while the game runs faster than 1x.
- A pressed button lights up, and on phones that can do it, a touch vibrates. The screen stays on while a game plays.

<p align="center"><img src="docs/pictures/computer.png" alt="An Advance game on a computer, with the name of its key under each button" width="640"></p>

### Controls in the library and the lists

| | Touch | Mouse | Keyboard | Gamepad |
|---|---|---|---|---|
| Move | swipe | wheel | arrow keys | cross or left stick |
| Choose | tap | click | `Enter` or `C` | bottom button or start |
| More about a game, delete a cheat | long press | right click | `Delete` or `Backspace` | select |
| Back | tap beside the list | click beside the list | `Esc` | right button or logo button |

- `+` comes after the last game when you move with keys or a gamepad.
- An outline shows where you are. While there is none, after the start or after a tap or click, the first arrow key in the library and the first key in the list of cheats (except `Esc`) only bring it up.
- In the library, `Enter` right after the start goes on with the last game.
- **Back on Android** (key or gesture) goes one level up: list of cheats > menu > library, and from a game to its menu. In the library it leaves the app. This needs Chrome 126 or newer.

## Menu

| Line | What it does |
|---|---|
| `Resume` | goes back to the game. A tap beside the lines does the same |
| `Save` | keeps a state: the game exactly as it is now. There is one per game, a new one replaces it |
| `Load` | goes back to that state. The line shows its age, and is grey while there is none, or only one from a version that this one cannot read |
| `Speed` | 1x, 2x, 4x. Every start of a game begins with 1x |
| `Sound` | on or off, for all games |
| `Cheats` | opens the [codes](#cheats) of this game, and shows how many are on |
| `Restart` | switches the console off and on |
| `Library` | leaves the game |

**`Undo`** stands in the message at the lower edge of the picture for 5 seconds. Tap or click it, there is no key for it.

| After | `Undo` brings back |
|---|---|
| `Save` | the state that was saved before. The first `Save` of a game offers no `Undo`, because there is nothing older |
| `Load`, `Restart` | the game as it was just before |

## Saving

| | Made by | Holds |
|---|---|---|
| Save **inside the game** | the game itself, for example in its own menu | what the cartridge would keep |
| **Moment** | gameblood, each time you open the menu, leave the game, switch apps or close the page | the exact frame, for going on next time |
| **State** | you, with `Save` in the menu | the exact frame, for `Load` |

**What survives**

| What happens | Result |
|---|---|
| You leave the game, reload or close the page, switch apps | nothing is lost |
| Browser or phone crashes | the save inside the game may miss the last second, at most 10 seconds in a game that writes all the time. The moment is the one from the last time you opened the menu, left the game or hid the page, or the game saved |
| You load an older state | the newer save inside the game stays stored until the game itself saves again. `Restart` starts with it |
| gameblood is updated | games, saves and cheats stay. A later version may refuse old states and moments; then the game starts with the save inside the game |
| Time passes while the game is closed | a clock in the cartridge goes on. It follows the clock of the device |
| You delete the game, or the data of the site in the browser | everything about it is gone |

So save inside the game too, where it can do that. And export what you do not want to lose.

### Move a save

To another device or emulator, and from there to gameblood. Only the save inside the game can be moved.

1. In the library (from a game: menu > `Library`), press the card of the game long. With a mouse, click it with the right button.
2. `Export save` gives you a `.sav` file with the name of the game file. An iPhone or iPad opens the share sheet instead of a download.
3. On the other device, add the same game first. It starts at once, so go to menu > `Library`.
4. Press its card long, tap `Import save` and pick the `.sav` or `.srm` file. If the game has a save already, tap `Replace save` or `Cancel`.

- After an import the game starts from its title with the new save. Use `Continue` or `Load` of the game itself.
- A save with the same name as its game file can also be added with `+` or dropped on the page.
- States, moments and cheats cannot be exported.

## Cheats

**Add**

1. In a game, open the menu > `Cheats` > `+ Add codes`.
2. Paste or type the codes.
3. Tap `Add`. `Cancel` or `Esc` closes the field without adding.

```
Clock stands still
01002CC7
Clock past 500
01052BC7
```

- This example is for the free game Geometrix, listed under [Licences](#licences).
- A line without a code names the cheat after it. Name and code may also share a line: `Clock stands still 01002CC7`.
- Several codes under one name are one cheat. So are codes pasted together without any name: it is called `Cheat 1`, the next `Cheat 2`. To switch codes one by one, name each or paste them one by one.
- One cheat alone is on at once. Of several, all are off, because lists often hold variants that exclude each other.
- Lists for RetroArch (`.cht`): while the game is open, drop the file on the page. Or add it in the library with `+`; then its name has to be the name of the game file. The text of a list can be pasted too.

**Use**

| To | Do this |
|---|---|
| Switch on or off | tap the cheat. The game goes on, no restart is needed |
| Delete | press it long, then tap `Delete` |
| Leave the list | tap beside it, or `Esc` |

**Codes that work**

| Device | Console | Example of the form |
|---|---|---|
| GameShark, Action Replay, Xploder | Pocket, Color | `01FF16D0` |
| Game Genie | Pocket, Color | `3EA-4BF-E60` or `3EA-4BF` |
| CodeBreaker, Xploder | Advance | `32001234 0009`, plain or encrypted |
| GameShark, Action Replay, versions 1 to 3 | Advance | `8212A4CD CA2569BD`, plain or encrypted |

- Codes belong to one version of a game. The same code can do nothing, or harm, in the version of another country.
- Some encrypted lists for the Advance begin with a line for the device, often called `(M)` or `Must be on`. Paste it together with the codes after it.
- Not readable: Xploder codes for Pocket and Color that begin with `0D`, `0C` or `8C`. They use a table that is published nowhere.
- A cheat can break a running game. Before you try one, use `Save` in the menu.

## Library

- The game played last comes first, with a large card. Each card shows the last frame that you saw.
- The dot beside the name shows the console: grey for Pocket, green for Color, violet for Advance.
- The name comes from the file, without what stands in brackets. To change it, rename the file before you add it.
- The version stands at the end.

A long press on a card opens this list:

| Line | What it does |
|---|---|
| `Export save` | see [Move a save](#move-a-save) |
| `Import save` | the same |
| `Delete` | asks `Tap again to delete`, then deletes the game with its save, moment, state and cheats. This cannot be undone. Your own file outside gameblood stays |
| `Cancel` | closes the list |

## Updates and offline

- **Offline:** after the first visit the page starts without a network. The first visit loads less than 1 MB.
- **Updates:** come by themselves. At a start with a network, gameblood looks for a new version, loads it in the background and uses it at the next start.
- To get one now: open gameblood with a network, wait some seconds, close it, open it again. The version is at the end of the library.
- The file from disk does not update. Download it again.

## When something does not work

### Without a message

| What you see | Why | What to do |
|---|---|---|
| No sound on an iPhone | the switch or setting for silent mode mutes web pages | turn silent mode off |
| No sound elsewhere | `Sound` is off, the speed is above 1x, or the page was not touched yet | look into the menu, tap the page once |
| No sound, page from a server without `https` | browsers allow sound of this kind only with `https` or from disk | use `https` |
| Games are gone from a Safari tab | Safari deletes the data of pages that you do not visit | [install](#install) it, add them again |
| Games are missing after installing on an iPhone | the app has a storage of its own | add them in the app |
| Games are gone after a private window | it forgets everything when it is closed | use a normal window |
| The picture stays black or white | some games need some seconds. The file may be damaged, or the game needs something from the [limits](#limits) | wait, then `Restart`, then try another copy of the file |
| The game stops or behaves strangely | a cheat or a loaded state | switch the cheats off, then `Restart` |
| The buttons on the screen are gone | a gamepad is in use | touch the screen |
| The game pauses by itself | the window lost the focus, or the phone took the swipe on the cross as Back | tap the page, or `Resume` |
| `L` and `R` are missing | only the Advance has them | – |

### Messages over the whole page

| Message | Why | What to do |
|---|---|---|
| `gameblood cannot run in this browser. It needs Chrome 91, Edge 91, Firefox 89, Safari 16.4 or a newer one.` | the browser is too old | update it or use another one |
| `gameblood is open in another window. Tap to play here.` | only one window plays at a time, so that no save is overwritten. The games were stored | tap to go on here |
| `gameblood has stopped. Tap to start again.` | a fault in gameblood | tap. What was stored is still there |
| `Your games could not be read. Tap to try again.` | the storage of the browser did not answer | tap. If it stays, restart the browser |
| `This browser does not let gameblood store games here. Tap to try again.` | storage is forbidden, as in some private windows | use a normal window, or allow storage for the page |

### Messages about files

| Message | Why, and what to do |
|---|---|
| `Not a Game Boy file` | it is no game for these consoles, it is damaged, or it is an archive like `.7z` or `.rar`: only ZIP is read, unpack others. A save has to end in `.sav` or `.srm` |
| `This file is empty` | it has no content or cannot be read. Copy or download it again |
| `This file is too large` | the limits are 32 MB for a game and 64 MB for a ZIP file |
| `No game in this archive` | the ZIP file holds no `.gb`, `.gbc`, `.gba`, `.sav` or `.srm` file. Unpack ZIP files inside it first |
| `This archive is damaged` | download it again |
| `This kind of archive cannot be read` | it has a password or an unusual compression. Unpack it and add the game itself |
| `Cartridge chip ... is not supported` | the game needs the chip named there, see [limits](#limits) |
| `Already in the library` | nothing to do. The file was stored again, the save stays |
| `No room for this game` | the device or the share of the browser is full. Free some space, add the game again |
| `Not saved: the device may be full` | free some space, then open the menu once: it stores again |
| `The file of this game is gone. Add it again` | the browser lost it. Add the same file, the save is still there |

### Messages about saves

| Message | Why, and what to do |
|---|---|
| `Saved`, `Loaded`, `Restarted`, `Save imported` | done |
| `Nothing saved yet` | the game has not saved by itself so far, so there is nothing to export. `Save` in the menu does not count here |
| `No game with the name of this save` | add its game first, or press the card long and use `Import save`, where the name does not matter |
| `This save does not fit the game` | it belongs to another game, or its size is wrong. Nothing was changed |
| `The saved game does not fit` | the stored save could not be used, so the game started without it. Import a copy if you have one |
| `The saved game could not be read. Try again` | the browser could not read it. Nothing was replaced. Open the game again, or restart the browser |
| `This state cannot be used` | it is damaged. The game goes on. `Save` makes a new one |

### Messages about cheats

| Message | Why, and what to do |
|---|---|
| `1 cheat added`, `12 cheats added` | done. Of several, switch on what you want |
| `Already in the list` | nothing was added. A single code that was off is on now |
| `No codes found` | the text holds nothing that looks like a code |
| `Line 3 is not a code for this console` | a digit is missing or wrong, or the code is for another console. This cheat is left out, the others are added |
| `Replace ?? with a value` | the list leaves a value to you, for example the number of lives. Write two digits from `00` to `FF` in its place |
| `Xploder codes with 0D cannot be read` | also with `0C` and `8C`. Look for a code of another device |
| `This code is not needed here` | it only starts the old device. Leave it out |
| `This code does nothing alone` | it is a condition or a key. Paste it together with the codes after it |
| `This code needs the device's button` | the old device had a button for it, gameblood has none |
| `This code only slows the game down` | not built |
| `Codes after DEADFACE cannot be read` | this line changes the encryption in a way that is not published |
| `Open the game first` | no game has the name of this `.cht` file. Open its game, then drop the file on the page, or paste its text |
| `The cheats could not be read. Try again` | the browser could not read them. Nothing was replaced |
| `This list is too large`, `Too many cheats for one game` | the limits are 1 MB per list and 10,000 cheats or 1 MB per game. Paste only what you need |

## Limits

- **Never tried:** real phones and tablets, Safari, Firefox, Windows, macOS, a real gamepad, games from shops. gameblood was tested in Chromium on Linux, with emulated phones. What this guide says about other systems follows from their documentation and from published guides.
- **Not built:** link cable, infrared, printer, camera, rumble, sensors for tilt, turning and sunlight, and the cartridge chips MBC6, MBC7, MMM01, HuC1, HuC3 and TAMA5.
- **Advance games that use the music program inside the console** instead of one of their own have no music. How many do is not known.
- **Sound** has more bass than on the consoles, except the first Game Boy, whose filter all three use here.
- One `Save` per game, and no keys of your own choice.

## How it works

```
web/page.js    input, pixels, sound, files, storage: moves bytes only        JavaScript, 498 lines
  app          library, menu, buttons, drawing, timing, saves, cheats        Blood
    gb         Pocket and Color: processor, picture, sound, cartridges       Blood
    gba        Advance: processor, picture, sound, memory copies, saves      Blood
      chip     what both share: four sound channels, mixing, states          Blood
tool           command line: plays a game, tests, measures, builds the page  Blood
```

- **Why a web page:** one file runs on five systems, and a phone installs it without a store. A program for each system would mean five builds, and the one for iPhones needs a Mac.
- **What it costs:** little. A frame takes less than 1 of its 16.7 ms, see [Measured](#measured).
- About 15,000 lines of Blood become one WebAssembly module of 734 KB. The tool has 1,400 more, the tests 11,000.
- Browsers start WebAssembly only from JavaScript, so `page.js` exists. It knows nothing about games or menus.
- The compiler refuses the packages `gb`, `gba`, `chip` and `app` any access to files or the network.

**One refresh of the display**

1. The page passes on touches and keys and asks for the next step.
2. `app` decides how many frames are due. The consoles show 59.73 frames per second and most displays 60. So the game follows the display, and its sound is stretched by the same small amount.
3. The console runs one frame. Its processor executes the instructions of the game; picture, timers and sound catch up when something looks at them.
4. Cheats that are on write their values between two frames. Codes that change the program (Game Genie, some for the Advance) do so once, when they are switched on.
5. The page gets the sound, and the picture if it has changed.

**Accuracy**

- One clock counts for the whole console. Instructions, memory accesses and copies take as long as on the real one, because games rely on it.
- Pictures are made line by line. On Pocket and Color, a change in the middle of a line first draws the part before it.
- No file with the start-up program or BIOS of a console is needed. What games use of it is written anew in Blood, except seven instructions of the interrupt handler, which the hardware documentation prints.

**Storage**

- Games, saves, states and cheats lie in the database of the browser (IndexedDB). They are never sent anywhere.
- What belongs together is written in one transaction, so a crash leaves the old or the new state, never a mixture.
- `sw.js` keeps the page for starts without a network. It checks the hash of every file before it uses a new version.

## Measured

Chromium on Linux without a graphics card, a screen like that of a phone. Not measured on real phones, which are slower.

| What | Result |
|---|---|
| Time per frame, of 16.7 ms | 0.3 ms Pocket, 0.4 ms Color, 0.6 to 0.9 ms Advance |
| Memory of the module | 13 MB with a game of 8 MB, 37 MB with one of 32 MB |
| Memory requested while a game runs | none |
| Start until the library is there | 64 to 82 ms |
| Library, menu, hidden page | 0 frames, 0 timers, sound device asleep. A connected gamepad is asked every 30 ms, except on a hidden page |
| Gaps in the sound | 0 in 30 seconds of each of 4 games |

**Where that comes from**

- **Speed:** besides its own work, an instruction costs one addition and one comparison.
- **Memory:** each game is in memory once and arrives in pieces of 256 KB.
- **Energy:** a console that waits is moved straight to the moment when it wakes up. Pictures that nobody sees are not drawn, equal pictures are not passed on, and only the changed part of the interface is drawn again.

## Tested

| What | Result |
|---|---|
| Own tests | 542 pass |
| [Test programs](https://github.com/c-sp/game-boy-test-roms) for Pocket and Color | 5,221 of 5,814 checks pass. Of the others, 501 belong to gambatte, 45 to gbmicrotest, 38 to mealybug-tearoom-tests and 9 to the rest |
| Test programs for Advance: [gba-tests](https://github.com/jsmolka/gba-tests), [FuzzARM](https://github.com/DenSinH/FuzzARM) | all 15 programs pass |
| [mGBA suite](https://github.com/mgba-emu/suite) for Advance | 6,973 of 6,998 checks pass, and 6 of 7 pictures are equal |
| Homebrew | 1,343 files for Pocket and Color and 282 for Advance run without a crash |
| Saving | no save lost in 13,164 simulated crashes, and in more than 500 forced crashes and reloads of the browser |
| Closing and reloading | 0 frames of play lost in 1,417 tries |
| Updates | 732 with broken, mixed or cut downloads: always one whole version, nothing lost |
| Cheats | 2,973 published lists are read without a crash |

## Build

Needs the [Blood](https://github.com/anomalyco/blood) compiler 0.0.26 and nothing else. In the folder of the repository:

```sh
blood build app -o build/app.wasm --emit cdylib --target wasm32-unknown-unknown   # the module
blood build tool.main -o build/tool                                               # the tool
build/tool pack docs                                                              # the page
```

```sh
blood --frozen test --release                          # the tests
build/tool run game.gb --frames 600 --png picture.png  # plays 600 frames, writes the last picture
build/tool bench game.gba                              # time per frame
build/tool                                             # lists all commands
```

| Folder | Holds |
|---|---|
| `app`, `gb`, `gba`, `chip`, `tool` | the packages, see [How it works](#how-it-works). Tests end in `_tests.blood` |
| `web` | the parts of the page: `page.html`, `page.js`, `sw.js` |
| `docs` | the built page: `index.html`, `manifest.webmanifest`, `sw.js`, four icons. In `docs/pictures`, the pictures of this guide |

- **A new version:** change `VERSION` in `app/app.blood` and the number at the top of this file, build, commit, set a git tag.
- [`PLAN.md`](PLAN.md) holds the decisions with their reasons, and the state of every step.

### Put it online

- **GitHub Pages:** `Settings` > `Pages` > `Deploy from a branch` > the branch and the folder `/docs` > `Save`.
- **Any other server:** copy the folder `docs` to it, into any folder. Without `https`, installing, offline use and sound do not work.

## Licences

- The page contains compiled parts of Blood, which is under the MIT licence. Its text stands at the beginning of `docs/index.html`.
- Game Boy is a trademark of Nintendo. This project has nothing to do with Nintendo.

Games in the pictures, with the licence that their own repositories name:

| Game | Author | Licence |
|---|---|---|
| [The Hat Chooses the Wizard](https://github.com/agbrs/agb/tree/master/examples/the-hat-chooses-the-wizard) | Corwin Kuiper and Gwilym Kuiper, music by Otto Halmén | MPL-2.0 |
| [The Purple Night](https://github.com/agbrs/agb/tree/master/examples/the-purple-night) | Corwin Kuiper and Gwilym Kuiper, music by Sam Williams | MPL-2.0 |
| [Geometrix](https://github.com/AntonioND/geometrix) | AntonioND | GPL-3.0-or-later |
| [Tobu Tobu Girl](https://github.com/SimonLarsen/tobutobugirl) | Tangram Games | MIT, pictures and sound [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

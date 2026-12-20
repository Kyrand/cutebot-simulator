# Cutebot Simulator

**Live:** https://kyrand.github.io/cutebot-simulator/

A browser-based 3D simulator for the ELECFREAKS **Cutebot** (EF08209) micro:bit smart car.
It runs real MakeCode JavaScript against a physical model of the car, so a program that works
here can be pasted into [makecode.microbit.org](https://makecode.microbit.org) and flashed to
the real thing unchanged.

All fifteen cases from the
[ELECFREAKS wiki](https://wiki.elecfreaks.com/en/microbit/microbit-smart-car/microbit-smart-cutebot/)
ship as presets, with the worlds they need (a desk with the printed line map and real edges,
and a floor arena with boxes, a tunnel and a lamp), plus a second virtual micro:bit for the
radio-remote and Joystick:bit cases.

## Running it

Development uses Vite:

```
make dev        # pnpm install on first run, then vite on http://127.0.0.1:5180 in the background
make tail-log   # last lines of logs/vite.log and logs/browser.log
make stop       # stops this project's vite (only the one on port 5180)
```

In `vite dev` the page mirrors its console, uncaught errors, CSP violations and WebGL
context events to `logs/browser.log` (see `dev-log.js` and the plugin in `vite.config.js`), so
problems that only show up in a real browser can be read from a file. `pnpm build` writes a
static site to `dist/` for GitHub Pages or any static host.

Pushing to `main` builds and deploys the site to GitHub Pages through
`.github/workflows/pages.yml`.

`make artifact` extracts the claude.ai artifact form of the page (no doctype or head) into
`dist-artifact/index.html`; publish that file plus `src/**` and `thumb.jpg`.

Libraries (three.js, Babel standalone, CodeMirror 5, lz-string) load from cdnjs, so the page
needs an internet connection.

## Using it

* **Cases** tab: click a case to load its program and world and run it. The case's key bindings
  are shown in the Program tab.
* **Program** tab: edit the MakeCode JavaScript, Run / Restart, and *Copy for MakeCode*.
* **Remote** tab: the program for the second micro:bit (cases 11 to 13). Keys and the gamepad act
  on it while it runs.
* **World** tab: start position, night / lamp, sonar noise, motor mismatch, rendering quality,
  and buttons to drop any object in front of the bot. Objects and the bot can be dragged with
  the mouse; `Q` / `E` rotate the bot.
* **Library** tab: share codes (text you can send to a friend), programs saved in this browser,
  and, on the published claude.ai page, a shared library.

Keys: `A` `B` `N` micro:bit buttons (Shift forces the remote), arrows and Enter are the IR remote
and the remote's tilt / rocker, `G` manual drive, `Space` pause, `R` reset, `Esc` stop, `C` camera,
`L` lamp, `T` night, `H` shake. A standard gamepad is picked up automatically.

When self-hosting, a URL ending in `#p<share code>` opens that shared program.

## Transfer to a real Cutebot

1. New project at makecode.microbit.org, add the **cutebot** extension (plus **neopixel** for
   case 06 and **joystickbit** for the case 13 remote).
2. Switch to JavaScript, paste the program, download the .hex.
3. For the remote cases, do the same with the remote program on the second micro:bit.

## What is modelled

* Differential drive: 43 mm wheels on a 94 mm track, N20 motors at about 260 RPM under load,
  9 % dead band, 130 ms lag, slight left/right mismatch, wheel slip noise.
* The "full speed" blocks really send 80 %, exactly like the pxt-cutebot extension.
* HC-SR04 sonar: 15° cone, 2 to 400 cm, returns 0 when nothing echoes.
* Line probes on P13 / P14: low on the printed line, and low when nothing is underneath
  (table edge, nose lifted).
* micro:bit light level from room ambient, the cardboard tunnel and the lamp as seen from the
  front of the board; accelerometer from the car's motion; buttons, gestures, radio, IR
  receiver (ELECFREAKS remote key codes), buzzer on P0, servos S1 / S2 (readout only).
* Headlights and rainbow LEDs light their surroundings. The `ALL` headlight option dims green
  by 0.38, as the extension does.
* Hard starts lift the universal wheel; the car falls off the desk if driven over the edge;
  the ping-pong ball can be pushed.

## Layout

```
index.html            the page (Vite entry); the ARTIFACT-START/END comments mark the artifact body
dist-artifact/        generated artifact form of index.html
dev-log.js            dev-only console-to-file bridge, injected by vite.config.js
src/main.js           UI, HUD, input routing, main loop
src/view/flat.js      2D top-down fallback when WebGL is unavailable
src/cases.js          the 15 wiki cases + extras, as MakeCode JavaScript
src/input.js          keyboard and gamepad
src/sim/physics.js    bot model, collisions, sensors
src/sim/worlds.js     worlds and the printed track maps
src/view/scene.js     three.js scene, Cutebot model, cameras
src/runtime/          program transform (Babel), scheduler, virtual micro:bit, MakeCode API shim
```

MIT licensed. Unofficial; not affiliated with ELECFREAKS or the Micro:bit Educational Foundation.

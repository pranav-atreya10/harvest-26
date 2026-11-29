# Rubber Comeback

> Also in this repo: **[Ghost Run](ghost-run/README.md)**, a puzzle-platformer where your failed runs come back as ghost helpers.

*A tiny platformer about failing forward. Made for the **"Bounce Back"** game jam.*

You are a rubber ball. Every time you pop, you come back **bouncier**: higher jumps, springier landings and better air control. Levels that look impossible at first become beatable, because every failure makes you stronger.

## How to play

Open `index.html` in any modern browser. That's it: no install, no build step, no internet needed (Phaser is included in `lib/`).

| Key | Action |
| --- | --- |
| ← → or A D | Roll left / right |
| SPACE (or ↑ / W) | Jump. Hold for a higher jump, tap for a short hop |
| R | Pop on purpose and respawn (counts as a death, and gives you an upgrade) |
| M | Mute / unmute (sound effects + music) |
| ESC / P | Pause menu (resume, restart, level select) |

Menus work with the keyboard (arrows + SPACE/ENTER) or the mouse.

**Tip: the bounce-jump.** The ball always bounces a little when it lands. Press jump right as you land to keep part of that bounce and go a bit higher.

## How it fits the theme: "Bounce Back"

- **Dying is how you get stronger.** Each death in a level raises your *Bounce Level* by 1. Your ball changes color and glows brighter as it powers up.
- **The upgrades stop at a limit.** Bounce Level stops at **8**, so you still need skill to finish. Some spots get *harder* when you're super bouncy. In *Spike Garden* and *Leap of Faith*, ceiling spikes punish full-power jumps, so you have to short-hop.
- **Every level starts fresh.** Your Bounce Level resets at the start of each level, so each level makes you earn your comeback again.
- The ending screen sums up your run: **"You bounced back X times."**

### Your past lives matter

The unique twist: **every life you lose sticks around and helps you.**

- **Failures become stepping stones.** Pop on spikes and your flattened past self stays there as a squishy trampoline. You can bounce on it safely, so your failures literally build the path forward.
- **Ghost of your last life.** A see-through ghost replays your previous attempt next to you, so you can see where it went wrong.
- **"Every life at once" replay.** When you reach the flag, every attempt you made replays at the same time. Each ghost pops where it died, and the winning ball leads them all home. Press SPACE to skip.

### Upgrade stats (per Bounce Level)

| Stat | Level 0 | Each level adds | Level 8 (max) |
| --- | --- | --- | --- |
| Jump power | 540 | +28 | 764 (+41%) |
| Landing bounce | 32% | +5% | 72% |
| Air control | 55% | +4.5% | 91% |
| Bounce-pad launch | 820 | +22 | 996 |

## Things to find and dodge

- ⭐ **Stars**: 3 hidden in every level (24 total). Your best stars and times are saved in the browser.
- 🔺 **Spikes**: pop on touch.
- ⚙️ **Saw blades**: spin and slide along a dotted track. Time your move.
- 🟫 **Cracked ledges**: crumble a moment after you land, then grow back.
- 🟦 **Moving platforms**: carry you along.
- 🟨 **Bounce pads**: MEGA BOING. They get stronger as your bounce level rises.

## Levels

1. **Hello, Ball**: learn to roll, jump and bounce
2. **Pointy Business**: spikes, and a ledge that's *just* too tall
3. **Moving Day**: moving platforms over a pit
4. **Spike Garden**: long spike rows and spikes on the ceiling
5. **Bounce House**: yellow bounce pads (MEGA BOING)
6. **Elevator Panic**: lifts over a floor of spikes
7. **Leap of Faith**: gaps that need upgrades to cross
8. **The Comeback**: everything at once, plus one last wall

Beat a level to unlock the next one in **Level Select**. For testing, add `?level=5` to the URL to jump straight to level 5.

## Juice

- Squash-and-stretch on the ball (wobbly elastic landings, stretching when moving fast)
- Screen shake and flash when you pop, plus a burst of ball-colored bits
- A sparkle burst and chime when you respawn
- Every sound ("boing!", jump, pop, power-up, star, win) **and the background music** is generated live with the **Web Audio API**. There are no audio files.
- Menus, the HUD, the level banner and the results screens are animated with **GSAP** (bouncy logo, popping stars, counting numbers).
- The ball blinks, leaves a motion trail at speed, and the camera looks ahead in the direction you're rolling.
- Every level has its own color theme with layered hills, drifting clouds and a spinning sun.
- All art is drawn from simple shapes in code. There are no image files and no copyrighted assets.

## Project layout

```
index.html               loads everything (plain <script> tags, no build step)
lib/phaser.min.js        Phaser 3.80.1 (MIT license)
lib/gsap.min.js          GSAP 3.12.5 (menu/UI animation)
lib/fonts/fredoka.css    Fredoka font, embedded (SIL Open Font License)
src/main.js              game config
src/audio.js             Web Audio sound effects
src/textures.js          shape-drawn art (blocks, spikes, ball, background)
src/upgrades.js          the bounce upgrade system
src/save.js              saved stars / best times / unlocked levels
src/levels.js            all 8 levels as data
src/player.js            the ball: movement, jumping, bouncing, squash & stretch
src/ghosts.js            records every life and plays them back as ghosts
src/scenes/              Boot, Title, LevelSelect, Game, UI (HUD + pause), LevelComplete, End
make-zip.sh              builds rubber-comeback.zip for itch.io
```

## Uploading to itch.io

1. Run `./make-zip.sh` (or zip `index.html`, `lib/` and `src/` yourself, with `index.html` at the top of the zip).
2. On itch.io, create a new project, set **Kind of project** to **HTML**, and upload the zip.
3. Tick **"This file will be played in the browser"**. A 960×540 viewport works well.

## Credits

- Game, code, art and sound: made for the "Bounce Back" jam
- Engine: [Phaser 3](https://phaser.io) (MIT)
- Animation: [GSAP](https://gsap.com) (free "no charge" license)
- Font: [Fredoka](https://github.com/hafontia/Fredoka-One) (SIL Open Font License)

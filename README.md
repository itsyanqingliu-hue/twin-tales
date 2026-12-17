# Twin Tales — Spot the Difference

A complete, original spot-the-difference game. Two near-identical living
pictures sit side by side; find every change before the clock runs out.

## Play

Open `game/index.html` in a desktop browser. No build step, no network —
everything (art, animation, sound) is generated in code at runtime.

- Click a difference on **either** picture. Wrong clicks cost 5 seconds
  and break your combo.
- **4 levels** with rising difficulty: Harbor Morning (5 differences),
  Forest Camp (7), Night Market (9), Snow Village (11). Each run picks a
  fresh set, spread across foreground/background layers and mixed across
  difference kinds — colour, count, flip, vanish, size, move, text/symbol
  and detail changes.
- **Combo chain**: finds within 9 seconds of each other stack +50 each,
  with rising-pitch chimes, particle bursts and floating score text.
- **Tools**: limited hints (H), a 2.1× magnifier loupe (Z), and one
  10-second time-freeze per level (F) with a frost-frame effect.
- **Living scenes**: falling snow, drifting fireflies, market sparkle and
  water glitter animate identically on both twins — atmosphere and search
  difficulty, never a difference themselves.
- **Three-star ratings** per level, level unlocking, best-score memory
  (localStorage), flawless-play bonus, confetti celebration.
- Keyboard aiming: arrow keys move a reticle, Enter guesses
  (Shift for fine steps). `R` restart · `M` mute · `1–4` jump to level.
- Sound effects are synthesized with WebAudio — no audio files.

## Structure

- `game/index.html` — page shell and HUD
- `game/style.css` — layout and theme
- `game/scenes.js` — original procedural Canvas scene painters; each scene
  is a list of elements with an original and a mutated variant, plus
  shared helpers (shading, shadows, hills, bushes, photographic grade)
- `game/game.js` — game logic: difference taxonomy and balanced picker,
  combo scoring, particles, magnifier, freeze, stars/unlocks, sound
- `screenshots/` — real browser renders of each level mid-game

## License

MIT — see `LICENSE`. All artwork is drawn in code; no external assets.

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/itsyanqingliu-hue/twin-tales/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/itsyanqingliu-hue/twin-tales/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

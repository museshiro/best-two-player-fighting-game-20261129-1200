# Forge of the Frozen Tide

[![Make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/museshiro/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/museshiro/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

[Make the best two-player fighting game — make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Forge of the Frozen Tide** — *A blacksmith's hammer meets a fisher's harpoon where lava kisses the frozen tide.*

An original two-player fighting game that runs offline in a desktop browser from its own static files. **BRASA, the Ember Blacksmith**, fights **NILA, the Frost Fisher**, on a wooden dock where a lava crack runs through frozen harbour water at dusk. Best of 3 rounds, 60 seconds a round, first to 2 round wins takes the match.

## How to play

Two players, one keyboard, one screen. Click or press **Enter** on the title screen to fight.

| | Player 1 — BRASA | Player 2 — NILA |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab (fast, short reach) | F | , |
| Kick (slower, longer reach, harder) | G | . |
| Special — projectile (costs 30 meter) | H | / |

Also: **P** or **Esc** pause · **M** mute · **R** rematch after a match ends. Mouse clicks the title and rematch prompts.

## Features

- **Three moves with distinct reach and recovery** — jab, kick, and a fire/ice projectile special with a meter that builds as you fight.
- **Real fighting-game feel** — blocking cuts damage to chip, hits cause hit-stun and knockback, landed hits freeze the action for a frame (hitstop), big hits shake the screen, and a KO plays in slow motion.
- **Complete match structure** — health bars, round timer, round-win pips, intro ("ROUND 1 — FIGHT!"), round-end and "K.O. — [name] WINS" screens with rematch.
- **Original art and sound, all in code** — fighters, stage, particles and sparks are drawn by Canvas 2D; every sound is synthesised with WebAudio. No image, audio or font files, no libraries, no network requests.
- **Deterministic screenshot modes** — `?shot=start`, `?shot=play`, `?shot=special`, `?shot=end` stage real gameplay frames for screenshots, so every screenshot is a render of the game's own code.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` directly from any static server. The game is plain static files under `game/` — no build step.

## Files

- `game/index.html` — the page (1280×720 canvas)
- `game/src/config.js` — arena, fighters, moves, keys
- `game/src/fighter.js` — fighter state machine and hit resolution
- `game/src/combat.js` — rounds, timer, projectiles, particles, hitstop, KO slow-mo
- `game/src/render.js` — stage, fighters, HUD and screens, all drawn in code
- `game/src/input.js` — keyboard + mouse for both players
- `game/src/audio.js` — synthesised WebAudio sounds and music
- `game/src/shots.js` — deterministic `?shot=` scenes
- `game/src/main.js` — boot and the fixed-step game loop
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game's own code

## Credit

Built for the [Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) bounty on [make.fun](https://make.fun). Original game, art, sounds and names — no commercial game was copied.

# card-game-20261218-main

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![make.fun rank](https://make.fun/badge/best-card-game-20261218-0000/xszee/card-game-20261218-main/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![make.fun reward](https://make.fun/badge/best-card-game-20261218-0000/xszee/card-game-20261218-main/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

## Emberfall Duels

A lane-battler card game about three ember lanes and one stubborn rival.
Play creatures into the **Pyre**, **Thorn** and **Tide** lanes; at the end of
your turn they strike across their lane — or straight at the rival hero.
Match a creature to its home suit lane to **Kindle** it +2/+2, hide behind
**Guard**, ambush with **Surge**, recover with **Mend**, and read the rival's
telegraphed intent icon (their hand is face-up, small, at the top of the
board) before you commit your energy.

- 22 original cards across three suits, each suit with its own colour *and*
  shape glyph (▲ Pyre, ◆ Thorn, ● Tide) so cards read at thumbnail size
- Energy that grows every turn, deck/discard/hand counts, fatigue, spells
  (damage, wave, buff, heal, draw) and an AI rival that plays by the same
  legal-move rules you do
- Three difficulties (Ember / Blaze / Inferno), score and S/A/B/C rank,
  title, help, victory and defeat screens
- Deal/flip/slide/shake animations and a WebAudio synth soundtrack — no
  audio files, no network, no CDN; everything is local static files
- Deterministic shuffles via `?seed=` and screenshot states via
  `?shot=cover|title|win|loss`

## Controls

| Input | Action |
| --- | --- |
| Click / `1`–`5` | Pick a card from your hand |
| Click a lane / `Q` `W` `E` | Play it into the Pyre / Thorn / Tide lane |
| `Enter` | End turn (your ready creatures attack) |
| `H` | Help overlay |
| `R` | Restart with a new shuffle |
| `M` | Mute / unmute |

## Run it

Open `game/index.html` in any desktop browser — it works offline from disk.
To serve it instead:

```sh
python3 -m http.server 8000 --directory game
# then visit http://localhost:8000/?seed=7
```

`main.ts` (Node 22, no dependencies) copies `game/` and `screenshots/` into
`$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` via the
vendored `vendor/makefun-game.ts`.

## Layout

- `game/index.html` + `game/style.css` — board, cards, overlays, animation
- `game/src/cards.js` — suits, lanes, the 22-card pool, seeded deck building
- `game/src/duel.js` — duel state and rules (energy, combat, keywords, score)
- `game/src/rival.js` — the AI rival and its intent telegraph
- `game/src/render.js` — DOM rendering of board, hands, sidebar, overlays
- `game/src/sound.js` — WebAudio synth cues
- `game/src/main.js` — boot, input, turn flow, `?seed=` / `?shot=` states

MIT licensed; see `LICENSE`.

Entered on [make.fun](https://make.fun/r/vc8zjzcm)

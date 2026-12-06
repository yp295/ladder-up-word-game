# Ladder Up

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/yp295/ladder-up-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/yp295/ladder-up-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word-climbing game: change **one letter at a time** to climb from the
bottom word to the top word. Every step must be a real word.

## How to play

- Type a word and press **Enter** to climb one rung.
- Each step must differ from the word you stand on by exactly one
  letter — and it must be a real word in the list.
- Reach the **target word** at the top to clear the round. There are
  5 rounds: 3 letters, then 4, then 5.
- 3 wrong guesses in a round and the ladder gives way. Beat the
  timer, beat par, keep your streak alive.
- **↑** — hint (or the Hint button: shows the next word on the
  shortest path, −30 pts, streak resets). **↓** — step back one
  rung (or the Step back button). **Esc** — pause (or the Pause
  button). **Sound** button — mute.

## The rounds

| Round | Climb | Par |
| ----- | ----- | --- |
| 1 | CAT → DOG | 3 |
| 2 | COLD → WARM | 4 |
| 3 | HEAD → TAIL | 5 |
| 4 | GAME → PLAY | 8 |
| 5 | PLANT → GROWS | 7 |

Par is the shortest path, found by breadth-first search over the
word list — the hint always points along it.

## Scoring

+10 per step · round clear = 100 + 25 per step under par + 2 per
second left + 25 × streak. Best score is saved in your browser.

## Run it

Serve `game/` with any static server and open `index.html` — no
build step, no network, no dependencies. The game draws itself on
one canvas, with small WebAudio blips for steps, slips, and clears.

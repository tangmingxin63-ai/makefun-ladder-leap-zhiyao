# Ladder Leap

A small, complete, original word game that runs in desktop Chrome from static
files — no install, no network, no build step.

![competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)
![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tangmingxin63-ai/makefun-ladder-leap-zhiyao/rank.svg)
![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tangmingxin63-ai/makefun-ladder-leap-zhiyao/reward.svg)

Built for the [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty on make.fun ($100 in USDC).

## The game

Turn one word into another, one letter at a time. Each step must be a real
word from the game's built-in list, and every step's letters that already
match the target in the same spot turn green.

The twist is the **⚡ LEAP rung**: every 3rd rung lets you change **two**
letters at once — the shortcut that beats par. Five rounds per game, each a
par ladder verified by breadth-first search over the game's own word list
(see `game/src/config.js` for the puzzles and their shortest solutions).
Score comes from finishing fast, finishing at par, and keeping a streak;
hints cost 15 points each, extra steps cost 10.

## How to play

- Type letters on your keyboard, or tap the on-screen keyboard.
- `ENTER` steps onto the next rung, `U` steps back, `H` buys a clue.
- Green tiles already match the target in that spot.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Or open `game/index.html` directly in a browser.

Screenshots are staged with `?shot=start|play|leap|end` (see `shots.json`).
`main.ts` hands the game in: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored make.fun
library (`vendor/makefun-game.ts`, copied unchanged from the kit starter).

## License

MIT — see `LICENSE`.

// The screenshot scenes behind ?shot=start|play|leap|end. Each one stages a
// real game state — the same puzzles, the same rules, the same renderer —
// so the frame is what a short game really looks like, and the same seed
// always gives the same frame.
import { PUZZLES, ROUNDS, SCORE } from './config.js';

function playState(overrides) {
  return {
    roundIndex: 0,
    roundsTotal: ROUNDS,
    puzzle: PUZZLES[0],
    ladder: [],
    current: '',
    hintsUsed: 0,
    hintsMax: SCORE.hintsPerRound,
    hintedPositions: new Set(),
    score: 0,
    streak: 0,
    best: 812,
    elapsed: 0,
    ...overrides,
  };
}

/**
 * Set the named scene (start, play, leap or end; any other name is start).
 * `seed` is accepted for symmetry with the live game; the staged scenes are
 * fixed so screenshots never depend on it.
 */
export function stageShot(name, renderer, seed) {
  void seed;
  if (name === 'play') {
    renderer.showPlay(playState({
      puzzle: PUZZLES[0],
      ladder: ['band', 'bond'],
      current: 'font',
      elapsed: 42,
    }));
    renderer.setMessage('Rung 3 is a ⚡ LEAP rung — FONT changes two letters from BOND. Press ENTER to leap!', 'info');
    return;
  }
  if (name === 'leap') {
    renderer.showPlay(playState({
      roundIndex: 1,
      puzzle: PUZZLES[6],
      ladder: ['moan', 'moat'],
      current: 'soar',
      hintsUsed: 1,
      hintedPositions: new Set([2]),
      score: 186,
      streak: 1,
      elapsed: 67,
    }));
    renderer.setMessage('⚡ LEAP RUNG — SOAR changes TWO letters from MOAT. Clue: the target has A in spot 3.', 'info');
    return;
  }
  if (name === 'end') {
    const rounds = [
      { puzzle: PUZZLES[0], steps: 4, roundScore: 172 },
      { puzzle: PUZZLES[1], steps: 4, roundScore: 168 },
      { puzzle: PUZZLES[2], steps: 4, roundScore: 165 },
      { puzzle: PUZZLES[3], steps: 5, roundScore: 159 },
      { puzzle: PUZZLES[4], steps: 4, roundScore: 148 },
    ];
    renderer.showOver(
      {
        total: 812,
        grade: 'A',
        line: 'Sharp climber. Nearly perfect.',
        atPar: 4,
        rounds,
      },
      812,
    );
    return;
  }
  renderer.showTitle(812);
}

// Boot and the one loop: input is read every frame, the round timer ticks
// with the clock, and the renderer paints what is there. The game moves
// between four screens: title, play, round-clear and game over.
//
// ?seed=N fixes the puzzle draw. ?shot=start|play|leap|end (with &seed=N)
// stages that scene instead of running the loop, paints it and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, GRADES, PUZZLES, ROUNDS, SCORE } from './config.js';
import { letterDiff, stepProblem } from './ladder.js';
import { ACTION_BACKSPACE, ACTION_CONFIRM, ACTION_HINT, ACTION_UNDO, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

/** Tiny deterministic PRNG, so a seed always draws the same five puzzles. */
function mulberry32(a) {
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Five puzzles for this game: a seeded draw, kept in difficulty order. */
export function drawPuzzles(seedValue) {
  const random = mulberry32(seedValue);
  const pool = [...PUZZLES];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, ROUNDS).sort((a, b) => a.par - b.par);
}

const renderer = createRenderer();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function gradeFor(total) {
  for (const band of GRADES) if (total >= band.min) return band;
  return GRADES[GRADES.length - 1];
}

function runShot(name) {
  stageShot(name, renderer, seed);
  let painted = 0;
  function paint() {
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const puzzles = drawPuzzles(seed);
  let best = readBest();
  let screen = SCREEN_TITLE;
  let roundIndex = 0;
  let puzzle = puzzles[0];
  let ladder = [];
  let current = '';
  let hintsUsed = 0;
  let hintedPositions = new Set();
  let score = 0;
  let streak = 0;
  let results = [];
  let roundStart = 0;
  let lastSecond = -1;
  let roundResult = null;

  const status = document.getElementById('status');
  function announce(message) {
    status.textContent = message;
  }

  function state() {
    return {
      roundIndex, roundsTotal: ROUNDS, puzzle, ladder, current,
      hintsUsed, hintsMax: SCORE.hintsPerRound, hintedPositions,
      score, streak, best,
      elapsed: screen === SCREEN_PLAY ? (performance.now() - roundStart) / 1000 : 0,
    };
  }

  function startRound(index) {
    roundIndex = index;
    puzzle = puzzles[index];
    ladder = [];
    current = '';
    hintsUsed = 0;
    hintedPositions = new Set();
    roundStart = performance.now();
    lastSecond = -1;
    screen = SCREEN_PLAY;
    renderer.showPlay(state());
    renderer.setMessage(
      `Turn ${puzzle.start.toUpperCase()} into ${puzzle.target.toUpperCase()} in ${puzzle.par} steps. Change 1 letter per rung — 2 on a ⚡ LEAP rung.`,
      'info',
    );
    announce(`Round ${index + 1}. Turn ${puzzle.start} into ${puzzle.target}. Par ${puzzle.par} steps.`);
  }

  function finishRound(seconds) {
    const steps = ladder.length;
    const atPar = steps <= puzzle.par;
    const timeBonus = Math.max(0, SCORE.timeBonusMax - Math.floor(seconds));
    const parBonus = atPar ? SCORE.parBonus : 0;
    if (atPar) streak += 1;
    else streak = 0;
    const streakBonus = streak > 1 && atPar ? SCORE.streakBonus * (streak - 1) : 0;
    const hintCost = hintsUsed * SCORE.hintCost;
    const extraSteps = Math.max(0, steps - puzzle.par);
    const extraCost = extraSteps * SCORE.extraStepCost;
    const roundScore = Math.max(0, SCORE.base + timeBonus + parBonus + streakBonus - hintCost - extraCost);
    score += roundScore;
    roundResult = {
      roundIndex, puzzle, steps, seconds, base: SCORE.base, timeBonus,
      parBonus, streak, streakBonus, hintCost, extraSteps, extraCost,
      roundScore, total: score,
    };
    results.push(roundResult);
    screen = SCREEN_ROUND;
    renderer.showRound(roundResult);
    // The HUD stays visible over the round panel: keep its score current.
    document.getElementById('hud-score').textContent = `SCORE ${score}`;
    announce(`Round clear in ${steps} steps. Round score ${roundScore}. Total ${score}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (score > best) {
      best = score;
      saveBest(best);
    }
    const band = gradeFor(score);
    renderer.showOver(
      {
        total: score,
        grade: band.grade,
        line: band.line,
        atPar: results.filter((r) => r.steps <= r.puzzle.par).length,
        rounds: results,
      },
      best,
    );
    announce(`Game over. Total ${score}, grade ${band.grade}. Best ${best}.`);
  }

  function submitGuess() {
    const guess = current.toLowerCase();
    const stepNumber = ladder.length + 1;
    const from = ladder.length === 0 ? puzzle.start : ladder[ladder.length - 1];
    const problem = stepProblem(from, guess, stepNumber);
    if (problem) {
      renderer.setMessage(problem, 'error');
      const ladderBox = document.getElementById('ladder');
      ladderBox.classList.remove('shake');
      void ladderBox.offsetWidth;
      ladderBox.classList.add('shake');
      announce(problem);
      return;
    }
    ladder = [...ladder, guess];
    current = '';
    if (guess === puzzle.target) {
      finishRound((performance.now() - roundStart) / 1000);
      return;
    }
    const changed = letterDiff(from, guess);
    const matched = [...guess].filter((ch, i) => ch === puzzle.target[i]).length;
    renderer.updatePlay(state());
    renderer.setMessage(
      changed === 2
        ? `⚡ LEAP! ${guess.toUpperCase()} jumps two letters at once — and ${matched} of its letters already sit in the target's spots.`
        : `${guess.toUpperCase()} accepted. ${matched} letter${matched === 1 ? '' : 's'} already match${matched === 1 ? 'es' : ''} the target's spots.`,
      'success',
    );
  }

  function useHint() {
    if (screen !== SCREEN_PLAY) return;
    if (hintsUsed >= SCORE.hintsPerRound) {
      renderer.setMessage('No hints left this round.', 'error');
      return;
    }
    const unrevealed = [0, 1, 2, 3].filter((i) => !hintedPositions.has(i));
    if (unrevealed.length === 0) return;
    const pick = unrevealed[Math.floor(Math.random() * unrevealed.length)];
    hintedPositions = new Set([...hintedPositions, pick]);
    hintsUsed += 1;
    renderer.updatePlay(state());
    renderer.setMessage(
      `Clue (−${SCORE.hintCost}): the target has ${puzzle.target[pick].toUpperCase()} in spot ${pick + 1}.`,
      'info',
    );
  }

  function undoStep() {
    if (screen !== SCREEN_PLAY || ladder.length === 0) return;
    ladder = ladder.slice(0, -1);
    current = '';
    renderer.updatePlay(state());
    renderer.setMessage('Stepped back one rung.', 'info');
  }

  const input = createInput(
    (letter) => {
      if (screen !== SCREEN_PLAY || current.length >= 4) return;
      current += letter;
      renderer.updatePlay(state());
    },
    () => {},
  );

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_BACKSPACE) {
      if (screen === SCREEN_PLAY && current.length > 0) {
        current = current.slice(0, -1);
        renderer.updatePlay(state());
      } else undoStep();
      return;
    }
    if (actions & ACTION_UNDO) {
      undoStep();
      return;
    }
    if (actions & ACTION_HINT) {
      useHint();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) {
        score = 0;
        streak = 0;
        results = [];
        startRound(0);
      } else if (screen === SCREEN_PLAY) {
        if (current.length === 4) submitGuess();
      } else if (screen === SCREEN_ROUND) {
        if (roundIndex + 1 < ROUNDS) startRound(roundIndex + 1);
        else endGame();
      } else if (screen === SCREEN_OVER) {
        score = 0;
        streak = 0;
        results = [];
        startRound(0);
      }
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    // The clock: only the HUD time text moves, once a second.
    if (screen === SCREEN_PLAY) {
      const second = Math.floor((performance.now() - roundStart) / 1000);
      if (second !== lastSecond) {
        lastSecond = second;
        const mins = Math.floor(second / 60);
        document.getElementById('hud-time').textContent = `⏱ ${mins}:${String(second % 60).padStart(2, '0')}`;
      }
    }
  }

  // Leaving the tab keeps the clock honest: the timer is wall-clock, and the
  // round can be finished whenever the player comes back.
  renderer.showTitle(best);
  announce('Ladder Leap. Press Space or click Start to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

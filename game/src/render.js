// Drawing only: game state in, DOM out. The stage is a fixed 1280x720 area
// the stylesheet scales to the window. Screens: title (with the how-to),
// play, round-clear and game-over. Nothing here decides a rule.
import { WORD_LEN } from './config.js';
import { isLeapRung, letterMatches } from './ladder.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND = 'round';
export const SCREEN_OVER = 'over';

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** One word as four letter tiles; `matches` greens the letters already in the target's spot. */
function wordTiles(word, matches, cls) {
  const row = el('div', `tiles ${cls || ''}`);
  for (let i = 0; i < WORD_LEN; i += 1) {
    const tile = el('span', 'tile', (word[i] || '').toUpperCase());
    if (matches && matches[i]) tile.classList.add('match');
    if (!word[i]) tile.classList.add('empty');
    row.appendChild(tile);
  }
  return row;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function createRenderer() {
  const stage = document.getElementById('stage');
  const hud = document.getElementById('hud');
  const screens = {
    [SCREEN_TITLE]: document.getElementById('screen-title'),
    [SCREEN_PLAY]: document.getElementById('screen-play'),
    [SCREEN_ROUND]: document.getElementById('screen-round'),
    [SCREEN_OVER]: document.getElementById('screen-over'),
  };
  const ladderBox = document.getElementById('ladder');
  const messageBox = document.getElementById('message');
  const keyboardBox = document.getElementById('keyboard');

  // Fit the fixed 1280x720 stage into any window, keeping its proportions.
  function fit() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `scale(${scale})`;
  }
  fit();
  window.addEventListener('resize', fit);

  // The on-screen keyboard is built once; input.js listens for its clicks.
  for (const row of KEY_ROWS) {
    const rowEl = el('div', 'key-row');
    for (const letter of row) {
      rowEl.appendChild(el('button', 'key', letter.toUpperCase())).dataset.key = letter;
    }
    if (row === 'zxcvbnm') {
      const back = el('button', 'key wide', '⌫');
      back.dataset.action = 'back';
      rowEl.appendChild(back);
    }
    keyboardBox.appendChild(rowEl);
  }

  function show(screen) {
    for (const [name, node] of Object.entries(screens)) node.hidden = name !== screen;
    hud.hidden = screen === SCREEN_TITLE;
    stage.dataset.screen = screen;
  }

  function setHud(state) {
    document.getElementById('hud-round').textContent = `ROUND ${state.roundIndex + 1} / ${state.roundsTotal}`;
    document.getElementById('hud-score').textContent = `SCORE ${state.score}`;
    document.getElementById('hud-streak').textContent = state.streak > 1 ? `🔥 STREAK x${state.streak}` : '🔥 STREAK —';
    document.getElementById('hud-time').textContent = `⏱ ${formatTime(state.elapsed)}`;
    document.getElementById('hud-best').textContent = `BEST ${state.best}`;
  }

  function setMessage(text, kind) {
    messageBox.textContent = text;
    messageBox.dataset.kind = kind || 'info';
  }

  function drawLadder(state) {
    const { puzzle, ladder, current } = state;
    ladderBox.replaceChildren();
    // Rung 0: the start word, locked in place.
    const startRow = el('div', 'rung start');
    startRow.appendChild(el('span', 'rung-no', 'START'));
    startRow.appendChild(wordTiles(puzzle.start, letterMatches(puzzle.start, puzzle.target), 'locked'));
    ladderBox.appendChild(startRow);

    ladder.forEach((word, index) => {
      const stepNumber = index + 1;
      const row = el('div', 'rung done');
      const label = el('span', 'rung-no', String(stepNumber));
      if (isLeapRung(stepNumber)) {
        const badge = el('span', 'leap-badge', '⚡ LEAP');
        label.appendChild(badge);
      }
      row.appendChild(label);
      row.appendChild(wordTiles(word, letterMatches(word, puzzle.target), 'locked'));
      ladderBox.appendChild(row);
    });

    // The rung being climbed now: the live guess.
    const nextStep = ladder.length + 1;
    const guessRow = el('div', 'rung current');
    const label = el('span', 'rung-no', String(nextStep));
    if (isLeapRung(nextStep)) label.appendChild(el('span', 'leap-badge', '⚡ LEAP'));
    guessRow.appendChild(label);
    guessRow.appendChild(wordTiles(current, null, 'guess'));
    ladderBox.appendChild(guessRow);

    // The rungs still ahead, as dotted outlines, so the par stays visible.
    const shown = ladder.length + 1;
    const total = Math.max(puzzle.par + 1, shown + 1);
    for (let rung = shown + 1; rung <= total; rung += 1) {
      const row = el('div', 'rung future');
      const futureLabel = el('span', 'rung-no', String(rung));
      if (isLeapRung(rung)) futureLabel.appendChild(el('span', 'leap-badge', '⚡ LEAP'));
      row.appendChild(futureLabel);
      row.appendChild(wordTiles('', null, 'ghost'));
      ladderBox.appendChild(row);
    }
  }

  function drawPuzzle(state) {
    const { puzzle } = state;
    document.getElementById('puzzle-start').textContent = puzzle.start.toUpperCase();
    document.getElementById('puzzle-target').textContent = puzzle.target.toUpperCase();
    document.getElementById('puzzle-par').textContent = `PAR ${puzzle.par} STEPS`;
    document.getElementById('puzzle-steps').textContent = `STEPS ${state.ladder.length}`;
    document.getElementById('puzzle-hints').textContent = `HINTS ${state.hintsUsed}/${state.hintsMax}`;
    const leapNote = document.getElementById('leap-note');
    const nextStep = state.ladder.length + 1;
    leapNote.textContent = isLeapRung(nextStep)
      ? '⚡ LEAP RUNG — this step may change TWO letters!'
      : `Rung ${nextStep}: change 1 letter. Rung 3, 6, 9… are ⚡ LEAP rungs (2 letters).`;
    leapNote.classList.toggle('hot', isLeapRung(nextStep));
    const hinted = [...state.hintedPositions].sort((a, b) => a - b);
    document.getElementById('hint-clue').textContent = hinted.length === 0
      ? 'No clues yet — press H for a hint (−15).'
      : `Clue: the target has ${hinted.map((i) => `${puzzle.target[i].toUpperCase()} in spot ${i + 1}`).join(', ')}.`;
  }

  return {
    showTitle(best) {
      show(SCREEN_TITLE);
      document.getElementById('title-best').textContent = best > 0 ? `Best score: ${best}` : 'Your first climb starts here.';
    },
    showPlay(state) {
      show(SCREEN_PLAY);
      setHud(state);
      drawPuzzle(state);
      drawLadder(state);
    },
    updatePlay(state) {
      setHud(state);
      drawPuzzle(state);
      drawLadder(state);
    },
    setMessage,
    showRound(result) {
      show(SCREEN_ROUND);
      document.getElementById('round-title').textContent = `Round ${result.roundIndex + 1} clear!`;
      document.getElementById('round-words').textContent = `${result.puzzle.start.toUpperCase()} → ${result.puzzle.target.toUpperCase()}`;
      const rows = [
        ['Steps', `${result.steps} (par ${result.puzzle.par})`],
        ['Time', formatTime(result.seconds)],
        ['Base', `+${result.base}`],
        ['Time bonus', `+${result.timeBonus}`],
        ...(result.parBonus ? [['Par bonus', `+${result.parBonus}`]] : []),
        ...(result.streakBonus ? [[`Streak bonus (x${result.streak})`, `+${result.streakBonus}`]] : []),
        ...(result.hintCost ? [['Hints', `−${result.hintCost}`]] : []),
        ...(result.extraCost ? [[`Extra steps ×${result.extraSteps}`, `−${result.extraCost}`]] : []),
        ['Round score', `+${result.roundScore}`],
        ['Total', `${result.total}`],
      ];
      const table = document.getElementById('round-breakdown');
      table.replaceChildren();
      for (const [label, value] of rows) {
        const row = el('div', 'break-row');
        row.appendChild(el('span', '', label));
        row.appendChild(el('span', 'break-val', value));
        table.appendChild(row);
      }
      setMessage('', 'info');
    },
    showOver(summary, best) {
      show(SCREEN_OVER);
      document.getElementById('over-total').textContent = String(summary.total);
      document.getElementById('over-grade').textContent = summary.grade;
      document.getElementById('over-line').textContent = summary.line;
      document.getElementById('over-best').textContent = `Best: ${best}  •  Rounds at par: ${summary.atPar}/${summary.rounds.length}`;
      const table = document.getElementById('over-rounds');
      table.replaceChildren();
      summary.rounds.forEach((round, index) => {
        const row = el('div', 'break-row');
        row.appendChild(el('span', '', `${index + 1}. ${round.puzzle.start.toUpperCase()} → ${round.puzzle.target.toUpperCase()}`));
        row.appendChild(el('span', 'break-val', `${round.steps} steps · +${round.roundScore}`));
        table.appendChild(row);
      });
    },
  };
}

// Every tuning number and puzzle in one place. The stage is a fixed 1280x720
// logical area; the stylesheet scales it to the window, so no rule below
// depends on the screen size.
//
// Puzzles: each start -> target pair was verified by breadth-first search
// over the game's own word list (game/src/words.js, WORDS4). `par` is the
// shortest possible number of steps when the LEAP rule applies (every 3rd
// rung lets you change TWO letters at once); `solution` is one shortest
// path, kept so the game can show a worked example and so the par can be
// re-checked by tests. Puzzles are ordered easy -> hard.

export const PUZZLES = [
  { start: 'hand', target: 'foot', par: 4, solution: ['hand', 'band', 'bond', 'font', 'foot'] },
  { start: 'rise', target: 'fall', par: 4, solution: ['rise', 'vise', 'vile', 'fill', 'fall'] },
  { start: 'sand', target: 'rock', par: 4, solution: ['sand', 'band', 'bank', 'rack', 'rock'] },
  { start: 'ship', target: 'boat', par: 4, solution: ['ship', 'chip', 'chap', 'coat', 'boat'] },
  { start: 'wind', target: 'calm', par: 4, solution: ['wind', 'wild', 'will', 'call', 'calm'] },
  { start: 'work', target: 'rest', par: 4, solution: ['work', 'pork', 'port', 'pest', 'rest'] },
  { start: 'moon', target: 'star', par: 4, solution: ['moon', 'moan', 'moat', 'soar', 'star'] },
  { start: 'safe', target: 'risk', par: 4, solution: ['safe', 'cafe', 'case', 'rise', 'risk'] },
  { start: 'hard', target: 'soft', par: 4, solution: ['hard', 'card', 'cord', 'sort', 'soft'] },
  { start: 'wise', target: 'fool', par: 4, solution: ['wise', 'wire', 'wore', 'wool', 'fool'] },
  { start: 'book', target: 'page', par: 5, solution: ['book', 'look', 'lock', 'lace', 'pace', 'page'] },
  { start: 'cook', target: 'bake', par: 5, solution: ['cook', 'book', 'boom', 'bore', 'bare', 'bake'] },
  { start: 'dark', target: 'gold', par: 5, solution: ['dark', 'dare', 'care', 'cord', 'cold', 'gold'] },
  { start: 'fast', target: 'slow', par: 5, solution: ['fast', 'fest', 'feat', 'slat', 'slot', 'slow'] },
  { start: 'fish', target: 'bird', par: 5, solution: ['fish', 'fist', 'mist', 'mind', 'bind', 'bird'] },
  { start: 'hope', target: 'fear', par: 5, solution: ['hope', 'hole', 'sole', 'soar', 'sear', 'fear'] },
  { start: 'word', target: 'play', par: 5, solution: ['word', 'worn', 'corn', 'clan', 'plan', 'play'] },
  { start: 'rain', target: 'snow', par: 6, solution: ['rain', 'rail', 'fail', 'fool', 'foot', 'soot', 'snow'] },
  { start: 'wolf', target: 'bear', par: 6, solution: ['wolf', 'golf', 'gold', 'load', 'loaf', 'leaf', 'bear'] },
  { start: 'road', target: 'path', par: 6, solution: ['road', 'roar', 'rear', 'peat', 'pest', 'past', 'path'] },
];

/** Rounds in one game. Five puzzles are drawn per game, in difficulty order. */
export const ROUNDS = 5;

/** A rung whose number is a multiple of this lets the player change TWO letters. */
export const LEAP_EVERY = 3;

/** Letters in every word. */
export const WORD_LEN = 4;

/** Scoring: a finished round is worth a base, plus speed, plus par and streak bonuses. */
export const SCORE = {
  base: 100,
  parBonus: 30,
  streakBonus: 25,
  hintCost: 15,
  extraStepCost: 10,
  /** Time bonus starts at this many points and falls by one per second. */
  timeBonusMax: 60,
  /** Hints allowed per round. */
  hintsPerRound: 2,
};

/** Grade bands for the final total (5 rounds, par play, no hints: 5 x 190 = 950 max-ish). */
export const GRADES = [
  { min: 850, grade: 'S', line: 'Word wizard. Flawless ladders.' },
  { min: 700, grade: 'A', line: 'Sharp climber. Nearly perfect.' },
  { min: 500, grade: 'B', line: 'Solid wordplay. Room to leap higher.' },
  { min: 300, grade: 'C', line: 'You finished! The ladder gets friendlier with practice.' },
  { min: 0, grade: 'D', line: 'Every ladder starts with one rung. Try again!' },
];

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'ladder-leap.best';

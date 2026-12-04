// Keyboard and on-screen keyboard input. Letters feed the current guess,
// one-shot presses (enter, undo, hint, start, next) are queued as bit flags
// and taken once by the loop, so a press between two frames is never lost
// and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_UNDO = 2;
export const ACTION_HINT = 4;
export const ACTION_BACKSPACE = 8;

const CONFIRM = new Set(['Space', 'Enter']);
const UNDO = new Set(['KeyU', 'Backspace']);
const HINT = new Set(['KeyH']);

/**
 * `onLetter(letter)` is called for every typed letter; `onAction(flag)` for
 * one-shot presses. The on-screen keyboard calls the same two callbacks, so
 * mouse, touch and physical keyboard play identically.
 */
export function createInput(onLetter, onAction) {
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^Key[A-Z]$/.test(event.code)) {
      onLetter(event.code.slice(3).toLowerCase());
      event.preventDefault();
      return;
    }
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (UNDO.has(event.code)) {
      if (!event.repeat) actions |= event.code === 'Backspace' ? ACTION_BACKSPACE : ACTION_UNDO;
    } else if (HINT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HINT;
    } else return;
    event.preventDefault();
  });

  // The on-screen keyboard: buttons carry data-key="a".."z" or
  // data-action="enter|back|undo|hint".
  document.addEventListener('click', (event) => {
    const keyButton = event.target.closest('[data-key]');
    if (keyButton) {
      onLetter(keyButton.dataset.key);
      return;
    }
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    if (action === 'enter') actions |= ACTION_CONFIRM;
    else if (action === 'back') actions |= ACTION_BACKSPACE;
    else if (action === 'undo') actions |= ACTION_UNDO;
    else if (action === 'hint') actions |= ACTION_HINT;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Queue a confirm (used by the big on-screen ENTER / start buttons). */
    confirm() {
      actions |= ACTION_CONFIRM;
    },
  };
}

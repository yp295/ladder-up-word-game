// Keyboard and pointer input. Letters are typed into a buffer the loop
// reads; one-shot presses (submit, hint, step back, pause, mute) are
// queued as bit flags and taken once, so a press between two frames is
// never lost and never counted twice. Clicks are reported as field
// coordinates for the buttons the renderer draws.

export const ACTION_SUBMIT = 1;
export const ACTION_HINT = 2;
export const ACTION_BACK = 4;
export const ACTION_PAUSE = 8;
export const ACTION_CONFIRM = 32;

const SUBMIT = new Set(['Enter']);
const HINT = new Set(['ArrowUp']);
const BACK = new Set(['ArrowDown']);
const PAUSE = new Set(['Escape']);
const CONFIRM = new Set(['Space']);

export function createInput(canvas) {
  let typed = '';
  let actions = 0;
  let click = null;

  // Letters always type: every KeyA–KeyZ appends its letter, so a
  // word containing H, U, P or M (WARM, PLAY, HEAD) is never
  // hijacked by a hotkey. The actions live on keys that are not
  // letters: Enter submits, Backspace deletes, Escape pauses, and
  // the arrow keys ask for a hint (up) or step back (down). The
  // Hint, Step back, Pause and Sound buttons are clickable too.
  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (SUBMIT.has(code)) {
      if (!event.repeat) actions |= ACTION_SUBMIT;
    } else if (HINT.has(code)) {
      if (!event.repeat) actions |= ACTION_HINT;
    } else if (BACK.has(code)) {
      if (!event.repeat) actions |= ACTION_BACK;
    } else if (PAUSE.has(code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (CONFIRM.has(code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (code === 'Backspace') {
      typed = typed.slice(0, -1);
    } else if (/^Key[A-Z]$/.test(code) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (typed.length < 12) typed += code.slice(3);
    } else {
      return;
    }
    event.preventDefault();
  });

  // A key released while the tab is hidden never sends keyup: nothing
  // here is held, so there is nothing to let go of on blur.
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  });

  return {
    /** The letters typed since the last submit, as typed. */
    typed() {
      return typed;
    },
    /** Replace the typed buffer (used when a word is submitted). */
    setTyped(next) {
      typed = next.slice(0, 12);
    },
    /** Clear the typed buffer. */
    clearTyped() {
      typed = '';
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click's field coordinates, if any, then forgotten. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}

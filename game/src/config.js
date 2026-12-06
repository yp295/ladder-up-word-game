// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const ROUNDS_TOTAL = 5;

/** A wrong guess costs one slip; three slips in a round fail the round. */
export const MAX_SLIPS = 3;

/** What a hint costs: points, and the streak back to zero. */
export const HINT_COST = 30;

/** Points for one good step, and the round-clear base. */
export const STEP_POINTS = 10;
export const ROUND_BASE = 100;
/** Bonus per step under par on a cleared round, and per second left. */
export const PAR_BONUS = 25;
export const TIME_BONUS = 2;
/** Bonus per round of the current streak on a cleared round. */
export const STREAK_BONUS = 25;

/** Seconds of thinking time the round timer grants, by word length. */
export const ROUND_SECONDS = { 3: 60, 4: 75, 5: 90 };

/** How long a round-clear panel waits before the next round (seconds). */
export const CLEAR_WAIT = 2.6;
/** How long a hint's ghost word stays on the next rung (seconds). */
export const HINT_SHOW = 6;
/** How long feedback stays fully visible before it fades (seconds). */
export const FEEDBACK_HOLD = 2.2;

export const PALETTE = {
  backdrop: '#141210',
  paper: '#f6ead2',
  paperEdge: '#e3d3ae',
  wood: '#8a5a33',
  woodDark: '#6d4423',
  rung: '#c98f4e',
  rungDone: '#e8a93d',
  rungNow: '#0f766e',
  ink: '#2b2118',
  text: '#2b2118',
  muted: '#b8a98a',
  /** Muted text on the light paper (the plain `muted` is for dark panels). */
  mutedPaper: '#6f6250',
  panel: '#241c14',
  panelEdge: '#4a3823',
  good: '#4ade80',
  bad: '#f87171',
  gold: '#f2c94c',
  teal: '#2dd4bf',
  tealDark: '#0f766e',
  heart: '#ef4444',
  heartEmpty: '#5b4632',
  timer: '#2dd4bf',
  timerLow: '#f87171',
  input: '#fff8e7',
  inputEdge: '#8a5a33',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'ladder-up.best';

/** Clickable buttons, in field coordinates; render draws them here. */
export const BUTTONS = {
  hint: { x: 1064, y: 566, width: 168, height: 50 },
  back: { x: 1064, y: 628, width: 168, height: 50 },
  pause: { x: 1160, y: 14, width: 96, height: 38 },
  sound: { x: 1084, y: 14, width: 66, height: 38 },
};

/** The ladder's rails, in field coordinates. */
export const LADDER = { left: 150, right: 430, top: 150, bottom: 628 };

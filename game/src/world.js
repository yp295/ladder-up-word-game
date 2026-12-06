// The game's rules and state, with no drawing and no browser in it:
// rounds, the word the player stands on, the rungs climbed, score,
// streak, slips, the round timer, hints and feedback. tick() advances
// one fixed step and returns what happened as bit flags, so the caller
// can react (and play sounds) without the world knowing about screens.

import {
  CLEAR_WAIT, FEEDBACK_HOLD, HINT_COST, HINT_SHOW, MAX_SLIPS, PAR_BONUS,
  ROUND_BASE, ROUND_SECONDS, ROUNDS_TOTAL, STEP_POINTS, STREAK_BONUS,
  TIME_BONUS,
} from './config.js';
import { LADDERS } from './ladders.js';
import { checkStep, nextHint } from './ladder.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CLEAR = 'clear';
export const SCREEN_OVER = 'over';

export const EVENT_STEP = 1;
export const EVENT_WRONG = 2;
export const EVENT_CLEAR = 4;
export const EVENT_FAIL = 8;
export const EVENT_OVER = 16;
export const EVENT_BACK = 32;

function gradeFor(score) {
  if (score >= 1200) return { title: 'Ladder Legend', line: 'A flawless climb. The ladder salutes you.' };
  if (score >= 900) return { title: 'Word Wizard', line: 'Quick feet, sharp words. Nearly perfect.' };
  if (score >= 600) return { title: 'Sharp Climber', line: 'Solid climbing — the top rungs are in reach.' };
  if (score >= 300) return { title: 'Steady Climber', line: 'You found your footing. Climb again, higher.' };
  return { title: 'First Steps', line: 'Every climber starts at the bottom rung.' };
}

export function createWorld() {
  const state = {
    screen: SCREEN_TITLE,
    roundIndex: 0,
    start: '',
    target: '',
    current: '',
    history: [],
    score: 0,
    streak: 0,
    bestStreak: 0,
    slips: 0,
    stepsTaken: 0,
    timeLeft: 0,
    roundSeconds: 0,
    roundsCleared: 0,
    roundResult: null,
    roundScore: 0,
    roundReason: '',
    feedback: { text: '', kind: '', at: -99 },
    hintWord: null,
    hintUntil: 0,
    clearTimer: 0,
    elapsed: 0,
    grade: { title: '', line: '' },
  };

  function say(text, kind) {
    state.feedback = { text, kind, at: state.elapsed };
  }

  function reset() {
    state.screen = SCREEN_TITLE;
    state.roundIndex = 0;
    state.start = '';
    state.target = '';
    state.current = '';
    state.history = [];
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.slips = 0;
    state.stepsTaken = 0;
    state.timeLeft = 0;
    state.roundSeconds = 0;
    state.roundsCleared = 0;
    state.roundResult = null;
    state.roundScore = 0;
    state.roundReason = '';
    state.feedback = { text: '', kind: '', at: -99 };
    state.hintWord = null;
    state.hintUntil = 0;
    state.clearTimer = 0;
    state.elapsed = 0;
    state.grade = { title: '', line: '' };
  }

  function startRound(index) {
    const ladder = LADDERS[index];
    state.roundIndex = index;
    state.start = ladder.start;
    state.target = ladder.target;
    state.current = ladder.start;
    state.history = [ladder.start];
    state.slips = 0;
    state.stepsTaken = 0;
    state.roundSeconds = ROUND_SECONDS[ladder.start.length] ?? ladder.seconds;
    state.timeLeft = state.roundSeconds;
    state.roundResult = null;
    state.roundScore = 0;
    state.roundReason = '';
    state.hintWord = null;
    state.hintUntil = 0;
    state.feedback = { text: '', kind: '', at: -99 };
    state.screen = SCREEN_PLAY;
  }

  function startRun() {
    reset();
    startRound(0);
  }

  function failRound(reason) {
    state.streak = 0;
    state.hintWord = null;
    state.roundResult = 'fail';
    state.roundScore = 0;
    state.roundReason = reason;
    state.screen = SCREEN_CLEAR;
    state.clearTimer = CLEAR_WAIT;
  }

  function clearRound() {
    const ladder = LADDERS[state.roundIndex];
    const underPar = Math.max(0, ladder.par - state.stepsTaken);
    const timeBonus = Math.ceil(state.timeLeft) * TIME_BONUS;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.roundScore = ROUND_BASE + underPar * PAR_BONUS + timeBonus + state.streak * STREAK_BONUS;
    state.score += state.roundScore;
    state.roundsCleared += 1;
    state.roundResult = 'clear';
    state.roundReason = '';
    state.hintWord = null;
    state.screen = SCREEN_CLEAR;
    state.clearTimer = CLEAR_WAIT;
  }

  function advance() {
    if (state.roundIndex + 1 < ROUNDS_TOTAL) {
      startRound(state.roundIndex + 1);
    } else {
      state.grade = gradeFor(state.score);
      state.screen = SCREEN_OVER;
    }
  }

  /**
   * Submit a typed word. A legal step climbs one rung; reaching the
   * target clears the round; a bad guess costs a slip, and three slips
   * fail the round.
   */
  function submitWord(typed) {
    if (state.screen !== SCREEN_PLAY) return 0;
    // An empty submit is a nudge, not a slip: an accidental Enter
    // must never cost the round.
    if (typed.trim().length === 0) {
      say('Type a word first.', 'bad');
      return 0;
    }
    const checked = checkStep(state.current, typed);
    if (!checked.ok) {
      state.slips += 1;
      say(checked.reason, 'bad');
      if (state.slips >= MAX_SLIPS) {
        failRound('Three slips — the ladder gave way.');
        return EVENT_WRONG | EVENT_FAIL;
      }
      return EVENT_WRONG;
    }
    const word = checked.word;
    state.current = word;
    state.history.push(word);
    state.stepsTaken += 1;
    state.score += STEP_POINTS;
    state.hintWord = null;
    if (word === state.target) {
      say(`${word} — the top rung!`, 'good');
      clearRound();
      return EVENT_STEP | EVENT_CLEAR;
    }
    say(`${word} — nice climb! +${STEP_POINTS}`, 'good');
    return EVENT_STEP;
  }

  /** Show the next word on the shortest path, for points and the streak. */
  function useHint() {
    if (state.screen !== SCREEN_PLAY) return 0;
    if (state.hintWord !== null) return 0;
    const hint = nextHint(state.current, state.target);
    if (hint === null) {
      say('No path from here — step back with U.', 'bad');
      return EVENT_WRONG;
    }
    state.hintWord = hint;
    state.hintUntil = state.elapsed + HINT_SHOW;
    state.score = Math.max(0, state.score - HINT_COST);
    state.streak = 0;
    say(`Hint: ${hint} is on the shortest path. −${HINT_COST} pts.`, 'hint');
    return EVENT_STEP;
  }

  /** Climb back down one rung; the step still counts against par. */
  function stepBack() {
    if (state.screen !== SCREEN_PLAY) return 0;
    if (state.history.length <= 1) {
      say('Already at the bottom rung.', 'bad');
      return EVENT_WRONG;
    }
    state.history.pop();
    state.current = state.history[state.history.length - 1];
    state.hintWord = null;
    say(`Stepped back to ${state.current}.`, 'hint');
    return EVENT_BACK;
  }

  /** One fixed step of time: the round timer, the clear panel's wait. */
  function tick(dt) {
    state.elapsed += dt;
    if (state.screen === SCREEN_PLAY) {
      state.timeLeft -= dt;
      if (state.hintWord !== null && state.elapsed >= state.hintUntil) state.hintWord = null;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        failRound('Time ran out — the ladder gave way.');
        return EVENT_FAIL;
      }
    } else if (state.screen === SCREEN_CLEAR) {
      state.clearTimer -= dt;
      if (state.clearTimer <= 0) advance();
    }
    return 0;
  }

  function feedbackAge() {
    return state.elapsed - state.feedback.at;
  }

  function feedbackVisible() {
    return state.feedback.text !== '' && feedbackAge() < FEEDBACK_HOLD + 1.2;
  }

  reset();
  return {
    state, reset, startRun, startRound, submitWord, useHint, stepBack,
    tick, advance, gradeFor, feedbackVisible,
  };
}

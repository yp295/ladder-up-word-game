// Boot, the fixed-step loop, and the input routing: keys and clicks
// become world calls, world events become sounds, and the best score
// is kept in localStorage. A ?shot=<name>&seed=<n> URL stages one
// deterministic scene and raises window.__shotReady once it is painted,
// which is how the screenshots are taken.

import { BEST_KEY, BUTTONS, STEP } from './config.js';
import { createInput, ACTION_BACK, ACTION_CONFIRM, ACTION_HINT, ACTION_PAUSE, ACTION_SUBMIT } from './input.js';
import { createWorld, EVENT_BACK, EVENT_CLEAR, EVENT_FAIL, EVENT_STEP, EVENT_WRONG, SCREEN_CLEAR, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { createRenderer } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const canvas = document.querySelector('#game');
const status = document.querySelector('#status');
const input = createInput(canvas);
const world = createWorld();
const renderer = createRenderer(canvas);
const sound = createSound();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const muted = params.get('muted') === '1';

let best = 0;
try {
  best = Number(localStorage.getItem(BEST_KEY)) || 0;
} catch {
  best = 0;
}

function saveBest() {
  if (world.state.score > best) {
    best = world.state.score;
    try {
      localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Best score is a nicety, never a blocker.
    }
  }
}

function inside(rect, point) {
  return point !== null && point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

function setStatus() {
  const state = world.state;
  status.textContent =
    state.screen === SCREEN_TITLE
      ? `Ladder Up — best ${best}. Press Enter or click to start.`
      : state.screen === SCREEN_OVER
        ? `Climb complete! ${state.grade.title}, score ${state.score}, best ${best}. Press Enter to play again.`
        : `Round ${state.roundIndex + 1} of 5 — climb from ${state.start} to ${state.target}. Score ${state.score}, best ${best}.`;
}

function playEvents(events) {
  if (events & EVENT_STEP) sound.step();
  if (events & EVENT_BACK) sound.back();
  if (events & EVENT_WRONG) sound.wrong();
  if (events & EVENT_CLEAR) sound.clear();
  if (events & EVENT_FAIL) sound.over();
}

function handleActions(actions) {
  const state = world.state;
  if (state.screen === SCREEN_TITLE) {
    if (actions & (ACTION_SUBMIT | ACTION_CONFIRM)) {
      world.startRun();
      sound.click();
    }
  } else if (state.screen === SCREEN_PLAY) {
    if (actions & ACTION_SUBMIT) {
      const events = world.submitWord(input.typed());
      input.clearTyped();
      playEvents(events);
    }
    if (actions & ACTION_HINT) {
      const events = world.useHint();
      playEvents(events);
    }
    if (actions & ACTION_BACK) {
      const events = world.stepBack();
      playEvents(events);
    }
    if (actions & ACTION_PAUSE) {
      world.state.screen = SCREEN_PAUSED;
      sound.click();
    }
  } else if (state.screen === SCREEN_PAUSED) {
    if (actions & ACTION_PAUSE) {
      world.state.screen = SCREEN_PLAY;
      sound.click();
    }
  } else if (state.screen === SCREEN_OVER) {
    if (actions & (ACTION_SUBMIT | ACTION_CONFIRM)) {
      world.startRun();
      sound.click();
    }
  }
}

function handleClick(point) {
  if (point === null) return;
  const state = world.state;
  if (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER) {
    world.startRun();
    sound.click();
    return;
  }
  if (inside(BUTTONS.sound, point)) {
    sound.toggleMute();
    return;
  }
  if (state.screen === SCREEN_CLEAR) return;
  if (inside(BUTTONS.hint, point)) {
    playEvents(world.useHint());
    return;
  }
  if (inside(BUTTONS.back, point)) {
    playEvents(world.stepBack());
    return;
  }
  if (inside(BUTTONS.pause, point)) {
    world.state.screen = state.screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
    sound.click();
  }
}

let accumulator = 0;
let last = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = now - last;
  last = now;
  accumulator += Math.min(elapsed, 100) / 1000;
  let guard = 0;
  while (accumulator >= STEP && guard < 5) {
    const events = world.tick(STEP);
    playEvents(events);
    accumulator -= STEP;
    guard += 1;
  }
  if (world.state.screen === SCREEN_OVER) saveBest();
  handleActions(input.takeActions());
  handleClick(input.takeClick());
  renderer.draw(world.state, world.state.screen, best, input.typed(), world.state.elapsed, sound.isMuted());
  setStatus();
}

if (shot !== null) {
  const staged = stageShot(shot, world, input);
  if (staged) {
    if (muted) sound.toggleMute();
    if (world.state.screen === SCREEN_OVER) saveBest();
    renderer.draw(world.state, world.state.screen, best, input.typed(), world.state.elapsed, sound.isMuted());
    renderer.draw(world.state, world.state.screen, best, input.typed(), world.state.elapsed, sound.isMuted());
    setStatus();
    window.__shotReady = true;
  } else {
    requestAnimationFrame(frame);
  }
} else {
  requestAnimationFrame(frame);
}

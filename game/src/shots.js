// Staged scenes for the screenshots, played through the real rules:
// every climb here is a legal submitWord, and every round cleared is
// cleared by walking its shortest path. A shot is a deterministic scene
// the judge reads at a glance, so each one is staged to show a
// different moment: the rules, a climb in progress, a late-round
// squeeze, and the final score.

import { LADDERS } from './ladders.js';
import { shortestPath } from './ladder.js';

/** Walk a round's shortest path, one legal step at a time. */
function walkRound(world, index) {
  const path = shortestPath(LADDERS[index].start, LADDERS[index].target);
  for (let step = 1; step < path.length; step += 1) world.submitWord(path[step]);
}

const SCENES = {
  /** The title screen, with the rules and a worked example ladder. */
  start(world) {
    world.reset();
  },
  /** Round 1 mid-climb: one rung up, the next word already typed. */
  play(world, input) {
    world.startRun();
    world.submitWord('COT');
    input.setTyped('DOT');
  },
  /** Round 4, late: six rungs climbed, three rounds cleared, the
      timer nearly gone, and the hint's ghost word on the next rung. */
  climb(world, input) {
    world.startRun();
    for (let round = 0; round < 3; round += 1) {
      walkRound(world, round);
      world.advance();
    }
    const path = shortestPath(LADDERS[3].start, LADDERS[3].target);
    for (let step = 1; step <= 6; step += 1) world.submitWord(path[step]);
    world.useHint();
    world.state.streak = 3;
    world.state.bestStreak = 3;
    world.state.timeLeft = 12;
    input.setTyped('PEAT');
  },
  /** All five rounds cleared: the game-over screen with the grade. */
  end(world) {
    world.startRun();
    for (let round = 0; round < 5; round += 1) {
      walkRound(world, round);
      world.advance();
    }
  },
};

/** Stage a named scene, then return whether it exists. */
export function stageShot(name, world, input) {
  const scene = SCENES[name];
  if (!scene) return false;
  scene(world, input);
  return true;
}

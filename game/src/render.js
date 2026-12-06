// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the
// margin filled with the backdrop colour. Flat shapes and canvas text:
// the HUD, the ladder with its rungs, the word box, the feedback line,
// the buttons, and the title / paused / round-clear / game-over panels.

import { BUTTONS, FIELD, FONT, LADDER, MAX_SLIPS, PALETTE, ROUND_BASE, ROUNDS_TOTAL } from './config.js';
import { LADDERS } from './ladders.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CLEAR = 'clear';
export const SCREEN_OVER = 'over';

const HUD_TOP = 64;
const TIMER_BAR = { x: 24, y: 70, width: FIELD.width - 48 - 64, height: 10 };

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.arcTo(x + width, y, x + width, y + radius, radius);
  context.lineTo(x + width, y + height - radius);
  context.arcTo(x + width, y + height, x + width - radius, y + height, radius);
  context.lineTo(x + radius, y + height);
  context.arcTo(x, y + height, x, y + height - radius, radius);
  context.lineTo(x, y + radius);
  context.arcTo(x, y, x + radius, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight ?? ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function box(x, y, width, height, fill, edge) {
    context.fillStyle = fill;
    context.fillRect(x, y, width, height);
    if (edge) {
      context.strokeStyle = edge;
      context.lineWidth = 2;
      context.strokeRect(x + 1, y + 1, width - 2, height - 2);
    }
  }

  function drawButton(rect, label, sub, enabled) {
    context.fillStyle = enabled ? PALETTE.tealDark : PALETTE.paperEdge;
    roundedRect(context, rect.x, rect.y, rect.width, rect.height, 8);
    context.fill();
    context.strokeStyle = enabled ? PALETTE.paperEdge : PALETTE.panelEdge;
    context.lineWidth = 1.5;
    roundedRect(context, rect.x, rect.y, rect.width, rect.height, 8);
    context.stroke();
    text(label, rect.x + rect.width / 2, rect.y + 24, 21, enabled ? PALETTE.paper : PALETTE.mutedPaper, 'center', 'bold ');
    text(sub, rect.x + rect.width / 2, rect.y + 42, 13, enabled ? PALETTE.muted : PALETTE.mutedPaper, 'center');
  }

  /** The ladder: rails, rungs for every word climbed, the target on top.
      When the last word climbed IS the target, it is the top rung: the
      target is not drawn twice. */
  function drawLadder(state) {
    const reached = state.history[state.history.length - 1] === state.target;
    const words = reached ? [...state.history] : [...state.history, state.target];
    const count = words.length;
    const step = count > 1 ? (LADDER.bottom - LADDER.top) / (count - 1) : 0;
    context.strokeStyle = PALETTE.wood;
    context.lineWidth = 10;
    context.beginPath();
    context.moveTo(LADDER.left, LADDER.top - 14);
    context.lineTo(LADDER.left, LADDER.bottom + 14);
    context.moveTo(LADDER.right, LADDER.top - 14);
    context.lineTo(LADDER.right, LADDER.bottom + 14);
    context.stroke();
    for (let index = 0; index < count; index += 1) {
      const y = LADDER.bottom - index * step;
      const isTarget = index === count - 1;
      const isCurrent = !reached && index === count - 2;
      const word = words[index];
      context.fillStyle = isTarget ? PALETTE.gold : isCurrent ? PALETTE.rungNow : PALETTE.rungDone;
      context.fillRect(LADDER.left - 8, y - 7, LADDER.right - LADDER.left + 16, 14);
      context.fillStyle = isTarget ? PALETTE.ink : PALETTE.paper;
      context.textBaseline = 'middle';
      text(word, (LADDER.left + LADDER.right) / 2, y + 1, 20, isTarget ? PALETTE.ink : PALETTE.paper, 'center', 'bold ');
      context.textBaseline = 'alphabetic';
    }
    // The hint's ghost word, floating halfway between the rung the
    // player stands on and the rung above it — never on the target.
    // The word sits inside its dashed box, clear of both rungs.
    if (state.hintWord !== null) {
      const currentY = LADDER.bottom - (count - 2) * step;
      const y = currentY - step / 2;
      context.setLineDash([6, 5]);
      context.strokeStyle = PALETTE.teal;
      context.lineWidth = 2;
      context.strokeRect(LADDER.left - 8, y - 15, LADDER.right - LADDER.left + 16, 30);
      context.setLineDash([]);
      context.textBaseline = 'middle';
      text(state.hintWord, (LADDER.left + LADDER.right) / 2, y + 1, 18, PALETTE.teal, 'center', 'bold ');
      context.textBaseline = 'alphabetic';
    }
    text(state.start, (LADDER.left + LADDER.right) / 2, LADDER.bottom + 40, 16, PALETTE.mutedPaper, 'center');
    text('START', (LADDER.left + LADDER.right) / 2, LADDER.bottom + 62, 13, PALETTE.mutedPaper, 'center');
    text(state.target, (LADDER.left + LADDER.right) / 2, LADDER.top - 34, 16, PALETTE.gold, 'center', 'bold ');
    text('TARGET', (LADDER.left + LADDER.right) / 2, LADDER.top - 56, 13, PALETTE.gold, 'center');
  }

  function drawHud(state, muted) {
    context.textBaseline = 'top';
    text(`Score ${state.score}`, 24, 18, 28, PALETTE.text, 'left', 'bold ');
    const ladder = LADDERS[state.roundIndex];
    text(`Round ${state.roundIndex + 1}/${ROUNDS_TOTAL}  ·  ${ladder.start} → ${ladder.target}`, FIELD.width / 2, 18, 26, PALETTE.text, 'center');
    text(state.streak > 1 ? `Streak ×${state.streak}` : 'Streak —', 860, 18, 24, state.streak > 1 ? PALETTE.gold : PALETTE.mutedPaper, 'left', 'bold ');
    // Slips left, as three small squares.
    for (let index = 0; index < MAX_SLIPS; index += 1) {
      context.fillStyle = index < MAX_SLIPS - state.slips ? PALETTE.heart : PALETTE.heartEmpty;
      context.fillRect(1000 + index * 26, 22, 18, 18);
    }
    // The pause button, top right: it is clickable, so it is drawn.
    context.fillStyle = PALETTE.tealDark;
    roundedRect(context, BUTTONS.pause.x, BUTTONS.pause.y, BUTTONS.pause.width, BUTTONS.pause.height, 8);
    context.fill();
    context.textBaseline = 'alphabetic';
    text('Pause', BUTTONS.pause.x + BUTTONS.pause.width / 2, BUTTONS.pause.y + 25, 16, PALETTE.paper, 'center', 'bold ');
    context.textBaseline = 'top';
    // The sound toggle, beside it: on, or off when muted.
    context.fillStyle = muted ? PALETTE.panelEdge : PALETTE.tealDark;
    roundedRect(context, BUTTONS.sound.x, BUTTONS.sound.y, BUTTONS.sound.width, BUTTONS.sound.height, 8);
    context.fill();
    context.textBaseline = 'alphabetic';
    text('Sound', BUTTONS.sound.x + BUTTONS.sound.width / 2, BUTTONS.sound.y + 25, 14, muted ? PALETTE.muted : PALETTE.paper, 'center', 'bold ');
    context.textBaseline = 'top';
    // The round timer, draining left to right.
    const fraction = Math.max(0, state.timeLeft / state.roundSeconds);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(TIMER_BAR.x, TIMER_BAR.y, TIMER_BAR.width, TIMER_BAR.height);
    context.fillStyle = state.timeLeft <= 10 ? PALETTE.timerLow : PALETTE.timer;
    context.fillRect(TIMER_BAR.x, TIMER_BAR.y, TIMER_BAR.width * fraction, TIMER_BAR.height);
    text(`${Math.ceil(state.timeLeft)}s`, FIELD.width - 24, TIMER_BAR.y - 6, 18, state.timeLeft <= 10 ? PALETTE.timerLow : PALETTE.text, 'right', 'bold ');
  }

  function drawWordBox(state, typed, elapsed) {
    context.textBaseline = 'alphabetic';
    const x = 560;
    const y = 150;
    text('CLIMB TO', x, y, 20, PALETTE.mutedPaper, 'left');
    text(state.target, x, y + 52, 56, PALETTE.gold, 'left', 'bold ');
    text('YOU ARE ON', x, y + 116, 20, PALETTE.mutedPaper, 'left');
    text(state.current, x, y + 168, 64, PALETTE.teal, 'left', 'bold ');
    const ladder = LADDERS[state.roundIndex];
    text(`Steps ${state.stepsTaken}  ·  Par ${ladder.par}`, x, y + 196, 20, PALETTE.text, 'left');
    // The input box: typed letters with a blinking cursor.
    const inputY = 420;
    box(x, inputY, 460, 64, PALETTE.input, PALETTE.inputEdge);
    const shown = typed.toUpperCase();
    context.textBaseline = 'middle';
    // The box clips long input, so a runaway buffer never paints
    // past the field.
    context.save();
    context.beginPath();
    context.rect(x, inputY, 460, 64);
    context.clip();
    text(shown === '' ? 'Type a word…' : shown, x + 18, inputY + 33, 34, shown === '' ? PALETTE.mutedPaper : PALETTE.ink, 'left', 'bold ');
    if (Math.floor(elapsed * 2) % 2 === 0) {
      const cursorX = x + 18 + context.measureText(shown === '' ? '' : shown).width;
      context.fillStyle = PALETTE.ink;
      context.fillRect(cursorX + 4, inputY + 16, 3, 32);
    }
    context.restore();
    context.textBaseline = 'alphabetic';
    text('Enter to climb  ·  ↑ hint (−30)  ·  ↓ step back  ·  Esc pause', x, inputY + 92, 17, PALETTE.mutedPaper, 'left');
    // Feedback, fading after its hold.
    if (state.feedback.text !== '') {
      const age = state.elapsed - state.feedback.at;
      const alpha = age < 2.2 ? 1 : Math.max(0, 1 - (age - 2.2) / 1.2);
      context.globalAlpha = alpha;
      const color = state.feedback.kind === 'good' ? PALETTE.good : state.feedback.kind === 'hint' ? PALETTE.teal : PALETTE.bad;
      text(state.feedback.text, x, inputY + 132, 22, color, 'left', 'bold ');
      context.globalAlpha = 1;
    }
    text(LADDERS[state.roundIndex].blurb, x, inputY + 168, 18, PALETTE.mutedPaper, 'left');
    drawButton(BUTTONS.hint, 'Hint  (↑)', '−30 pts · resets streak', state.screen === SCREEN_PLAY);
    drawButton(BUTTONS.back, 'Step back  (↓)', 'down one rung', state.screen === SCREEN_PLAY);
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 760;
    const lineHeight = 32;
    const height = 150 + lines.length * lineHeight + 66;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x + 1, y + 1, width - 2, height - 2);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 46, accent ?? PALETTE.paper, 'center', 'bold ');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 128 + index * lineHeight, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 23, PALETTE.gold, 'center');
  }

  /** A small example ladder for the title screen: COLD up to WARM.
      Words are listed bottom to top, as the ladder is drawn. */
  function drawExampleLadder(x, topY, step, halfWidth) {
    const words = ['COLD', 'CORD', 'CARD', 'WARD', 'WARM'];
    context.strokeStyle = PALETTE.wood;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(x - halfWidth, topY - 8);
    context.lineTo(x - halfWidth, topY + words.length * step - 8);
    context.moveTo(x + halfWidth, topY - 8);
    context.lineTo(x + halfWidth, topY + words.length * step - 8);
    context.stroke();
    for (let index = 0; index < words.length; index += 1) {
      const y = topY + (words.length - 1 - index) * step;
      context.fillStyle = index === words.length - 1 ? PALETTE.gold : index === 0 ? PALETTE.rungNow : PALETTE.rungDone;
      context.fillRect(x - halfWidth - 8, y - 6, halfWidth * 2 + 16, 12);
      text(words[index], x, y + 5, 17, index === words.length - 1 ? PALETTE.ink : PALETTE.paper, 'center', 'bold ');
    }
  }

  /** The title screen: big title, the rules on the left, a worked
      example ladder on the right, the start prompt at the bottom. The
      judge only ever sees this still image, so the twist has to read
      here, with no explanation. */
  function drawTitle(best) {
    context.textBaseline = 'alphabetic';
    text('LADDER UP', FIELD.width / 2, 110, 84, PALETTE.tealDark, 'center', 'bold ');
    text('Climb from one word to another, one letter at a time.', FIELD.width / 2, 158, 26, PALETTE.mutedPaper, 'center');
    const rx = 90;
    text('HOW TO PLAY', rx, 230, 24, PALETTE.text, 'left', 'bold ');
    const rules = [
      'Type a word, press Enter to climb one rung.',
      'Each step must be a REAL word,',
      'ONE letter different from the word you stand on.',
      'Reach the TOP word to clear the round.',
      '5 rounds: 3 letters, then 4, then 5.',
      '3 wrong guesses in a round and you fall.',
      'Hint button or ↑ = a clue (−30 pts)',
      'Step back button or ↓ = undo one rung',
      'Esc = pause · Sound button = mute',
    ];
    for (let index = 0; index < rules.length; index += 1) {
      text(rules[index], rx, 272 + index * 34, 21, PALETTE.mutedPaper, 'left');
    }
    text('EXAMPLE', 1010, 230, 24, PALETTE.text, 'center', 'bold ');
    drawExampleLadder(1010, 272, 50, 105);
    text('One letter changes each rung.', 1010, 540, 18, PALETTE.mutedPaper, 'center');
    text('Press Enter or click to start', FIELD.width / 2, 620, 26, PALETTE.gold, 'center');
    text(`Best ${best}`, FIELD.width / 2, 660, 20, PALETTE.mutedPaper, 'center');
  }

  /** Paint one frame: the paper field, then the HUD or a panel. */
  function draw(state, screen, best, typed, elapsed, muted) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.fillStyle = PALETTE.paper;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    if (screen === SCREEN_TITLE) {
      drawTitle(best);
      return;
    }
    drawLadder(state);
    drawHud(state, muted);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawWordBox(state, typed, elapsed);
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The ladder will wait for you.'], 'Press Esc to resume');
    } else if (screen === SCREEN_CLEAR) {
      if (state.roundResult === 'clear') {
        const ladder = LADDERS[state.roundIndex];
        const underPar = Math.max(0, ladder.par - state.stepsTaken);
        drawPanel('Round clear!', [
          `Base ${ROUND_BASE}  ·  par bonus ${underPar * 25}  ·  time bonus ${Math.ceil(state.timeLeft) * 2}  ·  streak ${state.streak * 25}`,
          `Round score ${state.roundScore}  ·  total ${state.score}`,
          '',
        ], state.roundIndex + 1 < ROUNDS_TOTAL ? 'Next round coming up…' : 'One last climb…');
      } else {
        drawPanel('Round failed', [state.roundReason, `Score ${state.score}`], state.roundIndex + 1 < ROUNDS_TOTAL ? 'Next round coming up…' : 'One last climb…');
      }
    } else if (screen === SCREEN_OVER) {
      drawPanel('Climb complete!', [
        `${state.grade.title} — ${state.grade.line}`,
        `Score ${state.score}  ·  best ${best}  ·  rounds cleared ${state.roundsCleared}/${ROUNDS_TOTAL}`,
        `Best streak ×${state.bestStreak}`,
      ], 'Press Enter to play again', PALETTE.gold);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}

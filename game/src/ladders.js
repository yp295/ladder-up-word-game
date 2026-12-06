// The ladder puzzles: one start word at the bottom rung, one target word
// at the top. `par` is the shortest path between them, counted by the
// breadth-first search in ladder.js over the word list.

export const LADDERS = [
  {
    start: 'CAT',
    target: 'DOG',
    par: 3,
    seconds: 60,
    blurb: 'Cat to dog — the classic three-step climb.',
  },
  {
    start: 'COLD',
    target: 'WARM',
    par: 4,
    seconds: 75,
    blurb: 'Cold to warm — four rungs to find your feet.',
  },
  {
    start: 'HEAD',
    target: 'TAIL',
    par: 5,
    seconds: 75,
    blurb: 'Head to tail — five rungs, mind the middle.',
  },
  {
    start: 'GAME',
    target: 'PLAY',
    par: 8,
    seconds: 75,
    blurb: 'Game to play — the long climb. Plan your route.',
  },
  {
    start: 'PLANT',
    target: 'GROWS',
    par: 7,
    seconds: 90,
    blurb: 'Plant to grows — the final climb, five letters.',
  },
];

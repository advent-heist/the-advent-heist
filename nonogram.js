(() => {
  'use strict';
  const SIZE = 16;
  const KEY = 'advent-heist-nonogram-v1'; // Same key as the previous version: keeps saved progress.
  const COMPLETE_KEY = 'advent-heist-nonogram-completed-v1';
  // Exact filled-square solution from the completed screenshot (X marks are optional).
  // '#' = filled; '.' = unfilled. Each row has exactly 16 positions.
  const SOLUTION = [
    '####............',
    '#...............',
    '#...............',
    '####.#..........',
    '...#.#..........',
    '...#.#..........',
    '####.#.####.....',
    '.....#....#.....',
    '.....#....#.....',
    '.....#.####.####',
    '.......#.......#',
    '.......#.......#',
    '.......####..###',
    '...............#',
    '...............#',
    '............####'
  ];
  const correctFills = SOLUTION.join('').split('').map(char => char === '#');
  if (correctFills.length !== SIZE*SIZE) throw new Error('Invalid solution grid');


  // Transcribed from the original (plain, non-AI) Nonograms puzzle image.
  const rows = [
    [4], [1], [1], [4,1], [1,1], [1,1], [4,1,4], [1,1],
    [1,1], [1,4,4], [1,1], [1,1], [4,3], [1], [1], [4]
  ];
  const cols = [
    [4,1], [1,1,1], [1,1,1], [1,4], [], [7], [], [1,4],
    [1,1,1], [1,1,1], [4,1], [], [1,1], [1,1,1], [1,1,1], [7]
  ];
  // Zero-based row/column positions of the original printed Xs.
  const fixedX = [
    [0,4],[0,8], [1,4],[2,4],[3,4],[4,4],
    [5,4],[5,15], [6,4],[6,12], [7,4],[7,7],
    [8,4], [9,4], [10,4], [11,2],[11,4],[11,10],
    [12,4],[12,5], [13,4],[14,4], [15,1],[15,4]
  ];
  const locked = new Set(fixedX.map(([r,c]) => r*SIZE+c));
  const board = document.getElementById('nonogram-grid');
  const topClues = document.getElementById('nonogram-column-clues');
  const sideClues = document.getElementById('nonogram-row-clues');
  const progress = document.getElementById('nonogram-progress');
  const reset = document.getElementById('nonogram-reset');
  const resetDialog = document.getElementById('nonogram-reset-dialog');
  const cancelReset = document.getElementById('reset-dialog-cancel');
  const confirmReset = document.getElementById('reset-dialog-confirm');
  const completedDialog = document.getElementById('nonogram-complete-dialog');
  const completedClose = document.getElementById('complete-dialog-close');

  if (!board || !topClues || !sideClues) return;

  cols.forEach((values, c) => {
    const clue = document.createElement('div');
    clue.className = 'nonogram-column-clue' + ((c+1)%5===0 && c!==15 ? ' group-end' : '');
    clue.setAttribute('aria-label', `Column ${c+1}: ${values.length ? values.join(', ') : 'no numbered clue'}`);
    values.forEach(n => { const digit = document.createElement('span'); digit.textContent = n; clue.appendChild(digit); });
    topClues.appendChild(clue);
  });
  rows.forEach((values, r) => {
    const clue = document.createElement('div');
    clue.className = 'nonogram-row-clue' + ((r+1)%5===0 && r!==15 ? ' group-end' : '');
    clue.setAttribute('aria-label', `Row ${r+1}: ${values.join(', ')}`);
    values.forEach(n => { const digit = document.createElement('span'); digit.textContent = n; clue.appendChild(digit); });
    sideClues.appendChild(clue);
  });

  let states = Array(SIZE*SIZE).fill('');
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (Array.isArray(saved) && saved.length === SIZE*SIZE) states = saved.map(x => x==='fill' || x==='cross' ? x : '');
  } catch (_) { /* Game still works when browser storage is blocked. */ }
  for (const i of locked) states[i] = '';
  let congratulated = false;
  try { congratulated = localStorage.getItem(COMPLETE_KEY) === 'yes'; } catch (_) {}
  // Only compare the filled cells: optional X markings do not affect the result.
  function isComplete() {
    return states.every((state, index) => (state === 'fill') === correctFills[index]);
  }
  function showCompletedDialog() {
    if (!completedDialog) return;
    if (typeof completedDialog.showModal === 'function') completedDialog.showModal();
    else completedDialog.setAttribute('open', '');
    completedClose?.focus();
  }
  function dismissCompletedDialog() {
    if (!completedDialog) return;
    if (typeof completedDialog.close === 'function') completedDialog.close();
    else completedDialog.removeAttribute('open');
  }

  const buttons = [];
  const mode = () => document.querySelector('input[name="nonogram-mode"]:checked')?.value || 'fill';
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(states)); } catch (_) {} };
  const refresh = () => {
    buttons.forEach((b, i) => {
      if (locked.has(i)) return;
      b.dataset.state = states[i];
      b.setAttribute('aria-pressed', states[i] !== '' ? 'true' : 'false');
      b.setAttribute('aria-label', `Row ${Math.floor(i/SIZE)+1}, column ${i%SIZE+1}: ${states[i]==='fill' ? 'filled' : states[i]==='cross' ? 'X marked' : 'blank'}`);
    });
    const filled = states.filter(x=>x==='fill').length;
    const crosses = states.filter(x=>x==='cross').length;
    if (progress) progress.textContent = isComplete() ? `✓ Puzzle solved! ${filled} filled · Saved on this device` : `${filled} filled · ${crosses} marked X · Saved on this device`;
  };
  function mark(i, selected) {
    if (locked.has(i)) return;
    states[i] = selected==='erase' || states[i]===selected ? '' : selected;
    persist(); refresh();
    if (isComplete() && !congratulated) {
      congratulated = true;
      try { localStorage.setItem(COMPLETE_KEY, 'yes'); } catch (_) {}
      showCompletedDialog();
    }
  }
  for (let i=0;i<SIZE*SIZE;i++) {
    const r = Math.floor(i/SIZE), c=i%SIZE;
    const b = document.createElement('button');
    b.type='button';
    b.className='nonogram-cell';
    if ((c+1)%5===0 && c!==15) b.classList.add('group-right');
    if ((r+1)%5===0 && r!==15) b.classList.add('group-bottom');
    if (locked.has(i)) {
      b.classList.add('locked'); b.disabled=true;
      b.setAttribute('aria-label', `Row ${r+1}, column ${c+1}: original fixed X`);
      b.title='Original fixed X';
    } else {
      b.addEventListener('click', ()=>mark(i,mode()));
      b.addEventListener('contextmenu', e=>{ e.preventDefault(); mark(i,'cross'); });
    }
    board.appendChild(b); buttons.push(b);
  }
  // Only clear when the player explicitly confirms in the themed dialog.
  reset?.addEventListener('click', () => {
    if (!resetDialog) return;
    if (typeof resetDialog.showModal === 'function') {
      resetDialog.showModal();
      cancelReset?.focus();
    } else {
      // Older browsers: retain progress rather than showing a native alert.
      resetDialog.setAttribute('open', '');
      cancelReset?.focus();
    }
  });

  function closeResetDialog() {
    if (!resetDialog) return;
    if (typeof resetDialog.close === 'function') resetDialog.close();
    else resetDialog.removeAttribute('open');
    reset?.focus();
  }

  cancelReset?.addEventListener('click', closeResetDialog);
  confirmReset?.addEventListener('click', () => {
    states.fill('');
    congratulated = false;
    try { localStorage.removeItem(COMPLETE_KEY); } catch (_) {}
    persist();
    refresh();
    closeResetDialog();
  });

  resetDialog?.addEventListener('click', (event) => {
    if (event.target === resetDialog) closeResetDialog();
  });
  resetDialog?.addEventListener('close', () => reset?.focus());
  completedClose?.addEventListener('click', dismissCompletedDialog);
  completedDialog?.addEventListener('click', event => {
    if (event.target === completedDialog) dismissCompletedDialog();
  });

  refresh();
})();

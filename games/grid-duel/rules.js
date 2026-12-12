export function start() {
  return { board: Array(25).fill(0), round: 0, scores: [0, 0] };
}

export function resolveRound(state, a, b) {
  if (state.round >= 8) throw new Error("对局已结束");
  for (const cell of [a, b]) {
    if (!Number.isInteger(cell) || state.board[cell] !== 0)
      throw new Error("无效落子");
  }
  const board = state.board.slice();
  board[a] = 1;
  board[b] = a === b ? 3 : 2;
  const scores = [0, 0];
  board.forEach((owner, i) => {
    if (owner !== 1 && owner !== 2) return;
    if (i % 5 && board[i - 1] === owner) scores[owner - 1]++;
    if (board[i - 5] === owner) scores[owner - 1]++;
  });
  return { board, round: state.round + 1, scores };
}

// The score card at the end of a trip. Everybody counts their own habits on their own phone, sends them around once it's over, and every phone works out the same awards from them.
export const HABITS = ['shots', 'hits', 'downs', 'blasts', 'still', 'boards', 'food', 'wraps', 'spent', 'early', 'loot', 'swings']; // the order they travel in. New ones go at the end
export const blank = () => Object.fromEntries(HABITS.map(k => [k, 0]));
export const pack = h => HABITS.map(k => Math.round(h[k]));
export const open = l => Object.fromEntries(HABITS.map((k, i) => [k, Math.max(0, Math.min(1e5, l[i] || 0))]));
// The awards, in the order of T.AWARDS: how much somebody deserves it (1 is a lot), and the numbers for the line under it
const LIST = [
  p => [p.shots > 20 ? (1 - p.hits / p.shots) * 1.7 : 0, p.shots, p.hits], p => [p.downs * 0.7, p.downs], p => [p.still / 150, p.still], p => [p.blasts / 60, p.blasts], p => [p.food / 5, p.food], p => [p.boards / 26, p.boards], p => [p.spent / 5, p.spent],
  p => [p.early / 9, p.early], p => [p.kills ? 0 : 1.6], p => [p.wraps / 4, p.wraps], p => [p.loot / 30, p.loot], p => [p.swings / 45, p.swings], p => [0.04], p => [p.kills / 80, p.kills],
];
// people: [{ seat, kills, ...habits }]. Answers { seat: [which award, ...numbers] }. No two people get the same one, unless they both did nothing at all
export function hand(people) {
  const all = people.flatMap(p => LIST.map((f, i) => { const [v, ...n] = f(p); return { seat: p.seat, i, v, n }; })).sort((a, b) => b.v - a.v || a.i - b.i || (a.seat < b.seat ? -1 : 1)), out = {}, used = new Set();
  for (const q of all) if (!out[q.seat] && (!used.has(q.i) || q.i === 12)) { out[q.seat] = [q.i, ...q.n.map(Math.round)]; used.add(q.i); } return out;
}

/**
 * The hand-written networks-flows questions in structured form (see
 * tests/networks-flows.test.js). Every number is read from the question's own
 * figure; `texts` must appear in order in the printed context and question.
 * `kind` says what is asked, and the test answers it again with its own code:
 *   unknown     the value of the link or outside arrow labelled `ask`, from the
 *               junction balances, by trying every whole-number value of every
 *               unknown (`atLeast`: every link carries at least that; `want: 'max'`
 *               asks for the greatest possible value instead of the only one)
 *   count       routes from s to t, by listing them
 *   through     routes from s to t that pass through `via`
 *   least       least total from s to t (Bellman–Ford), without the links in `drop`
 *   within      routes from s to t whose total is at most `limit`
 *   flow        maximum flow from s to t (augmenting paths found depth-first),
 *               after `drop` (links shut) and `set` (new capacities)
 *   widenPick   the one option (a link) whose widening by `by` raises the flow
 *   closePick   the one option (a link) that can be shut with no loss of flow
 *   addPick     the option (a new link of capacity `value`) that raises the flow most
 */

export const questions = [
  { id: 'networks-flows-q-001', kind: 'unknown', ask: 'x', texts: ['No water is stored or lost', 'flow x'] },
  { id: 'networks-flows-q-002', kind: 'count', s: 'S', t: 'T', texts: ['one-way roads', 'from S to T'] },
  { id: 'networks-flows-q-003', kind: 'least', s: 'S', t: 'T', texts: ['travel times in minutes', 'from S to T'] },
  { id: 'networks-flows-q-004', kind: 'flow', s: 'S', t: 'T', texts: ['capacities', 'from S to T'] },
  { id: 'networks-flows-q-005', kind: 'unknown', ask: '?', texts: ['Nothing is stored', 'leave the network at D'] },
  { id: 'networks-flows-q-006', kind: 'count', s: 'A', t: 'I', texts: ['to the right or downwards', 'from A to I'] },
  { id: 'networks-flows-q-007', kind: 'least', s: 'S', t: 'T', drop: ['A→B'], before: 7, texts: ['takes 7 minutes', 'from A to B (dashed) is now closed'] },
  { id: 'networks-flows-q-008', kind: 'flow', s: 'S', t: 'T', texts: ['capacities', 'from S to T'] },
  { id: 'networks-flows-q-009', kind: 'unknown', ask: 'z', texts: ['60 cars a minute enter at J and 25 at K, and 85 leave at M', 'L→M (z)'] },
  { id: 'networks-flows-q-010', kind: 'widenPick', s: 'S', t: 'T', by: 5, texts: ['widened, by 5 litres per second', 'from S to T'] },
  { id: 'networks-flows-q-011', kind: 'least', s: 'P', t: 'Q', texts: ['travel time on each road in minutes', 'from P to Q'] },
  { id: 'networks-flows-q-012', kind: 'count', s: 'P', t: 'Q', texts: ['one-way roads', 'from P to Q'] },
  { id: 'networks-flows-q-013', kind: 'least', s: 'P', t: 'Q', drop: ['B→C'], texts: ['The road B→C is closed', 'from P to Q'] },
  { id: 'networks-flows-q-014', kind: 'within', s: 'P', t: 'Q', limit: 21, texts: ['from P to Q take at most 21 minutes'] },
  { id: 'networks-flows-q-015', kind: 'flow', s: 'S', t: 'T', texts: ['from the source S to the tank T', 'reach T'] },
  { id: 'networks-flows-q-016', kind: 'flow', s: 'S', t: 'T', drop: ['A→D'], texts: ['The pipe A→D bursts'] },
  { id: 'networks-flows-q-017', kind: 'flow', s: 'S', t: 'T', set: { 'E→T': 18 }, texts: ['E→T is replaced by a wider one of capacity 18'] },
  { id: 'networks-flows-q-018', kind: 'closePick', s: 'S', t: 'T', texts: ['could be shut without reducing the maximum flow'] },
  { id: 'networks-flows-q-019', kind: 'addPick', s: 'S', t: 'T', value: 6, texts: ['capacity 6 litres per second', 'raise the maximum flow into T the most'] },
  { id: 'networks-flows-q-020', kind: 'unknown', ask: 'r', atLeast: 5, want: 'max', texts: ['50 enter at A and 30 at B; 35 leave at D and 45 at C', 'at least 5 vehicles', 'greatest possible value of r'] },
  { id: 'networks-flows-q-021', kind: 'through', s: 'S', t: 'T', via: 'E', texts: ['from S to T pass through E'] }
];

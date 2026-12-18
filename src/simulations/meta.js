/**
 * What the app needs to list simulations without loading them: id, topic,
 * title, summary and challenge ids. `alsoTopicIds` lists other topics whose
 * pages should show it too (the Explore page lists it once, under its own topic). The models themselves (index.js) load
 * only when a simulation is opened. tests/simulations.test.js fails if this
 * list falls out of step with index.js.
 */

export const SIMULATION_META = [
  {
    id: 'successive-change',
    topicId: 'percentages',
    title: 'Two percentage changes in a row',
    summary: 'Why up 10% then down 10% does not bring you back to where you started.',
    taskIds: ['cancel', 'equal-rises', 'up-down']
  },
  {
    id: 'markup-discount',
    topicId: 'profit-loss-discount',
    title: 'Mark up, then discount',
    summary: 'How far can a shop cut the marked price before it starts losing money?',
    taskIds: ['break-even', 'generous', 'equal']
  },
  {
    id: 'ci-vs-si',
    topicId: 'compound-interest',
    alsoTopicIds: ['simple-interest'],
    title: 'Compound vs simple interest',
    summary: 'Watch interest earn interest: the gap between the two curves grows every year.',
    taskIds: ['double', 'half-again', 'two-years']
  },
  {
    id: 'alligation-seesaw',
    topicId: 'mixtures-alligation',
    alsoTopicIds: ['weighted-average', 'weighted-mean'],
    title: 'The alligation seesaw',
    summary: 'A mixture balances like a seesaw: the bigger quantity pulls the balance point towards itself.',
    taskIds: ['thirty', 'equal-amounts']
  },
  {
    id: 'proportion-curves',
    topicId: 'direct-inverse-proportion',
    alsoTopicIds: ['ratio-proportion'],
    title: 'Direct or inverse?',
    summary: 'Double x and see what happens to y: a straight line through zero, or a curve that never touches the axes.',
    taskIds: ['inverse-six', 'direct-twenty', 'halve']
  },
  {
    id: 'work-together',
    topicId: 'time-and-work',
    alsoTopicIds: ['work-and-wages'],
    title: 'Working together',
    summary: 'Add up what each worker does in a day, not the days: see why the LCM method works.',
    taskIds: ['six-days', 'half', 'three']
  },
  {
    id: 'tank-filling',
    topicId: 'pipes-cisterns',
    title: 'Filling a tank',
    summary: 'Open inlets and a drain, and watch the water level at any minute.',
    taskIds: ['twelve', 'never', 'half']
  },
  {
    id: 'tsd-meeting',
    topicId: 'time-speed-distance',
    alsoTopicIds: ['races'],
    title: 'When do two travellers meet?',
    summary: 'A distance–time graph of two travellers: where the lines cross, they meet.',
    taskIds: ['halfway', 'three-hours', 'catch-up']
  },
  {
    id: 'train-crossing',
    topicId: 'trains',
    title: 'What a crossing really covers',
    summary: 'Draw the train to scale against a pole, a platform or another train, and see the distance it must cover.',
    taskIds: ['pole', 'twice', 'overtake']
  },
  {
    id: 'boats-streams',
    topicId: 'boats-streams',
    title: 'Rowing with and against the stream',
    summary: 'A current helps one way and hurts the other. See why the round trip always takes longer.',
    taskIds: ['twice', 'fastest', 'stuck']
  },
  {
    id: 'clock-angle',
    topicId: 'clocks',
    title: 'The angle between the hands',
    summary: 'Set any time and see why the hour hand is never exactly on the hour.',
    taskIds: ['right-angle', 'straight', 'nearly-together']
  },
  {
    id: 'quadratic-roots',
    topicId: 'quadratic-equations',
    alsoTopicIds: ['quadratic-comparison'],
    title: 'Shape a parabola',
    summary: 'Change a, b and c and watch the roots, the vertex and the discriminant move together.',
    taskIds: ['touch', 'none', 'two-three', 'frown']
  },
  {
    id: 'two-lines',
    topicId: 'simultaneous-equations',
    alsoTopicIds: ['linear-equations'],
    title: 'Two equations, two lines',
    summary: 'The solution of a pair of equations is where their lines cross, and parallel lines never do.',
    taskIds: ['meet', 'parallel', 'same']
  },
  {
    id: 'inequality-line',
    topicId: 'inequalities',
    title: 'Solve and shade an inequality',
    summary: 'Solve ax + b against c step by step, and watch the sign flip when you divide by a negative.',
    taskIds: ['flip', 'closed', 'everything']
  },
  {
    id: 'ap-pairing',
    topicId: 'arithmetic-progression',
    title: 'Why an AP sum is n(first + last) ÷ 2',
    summary: 'Stack the series on itself reversed: every column is first + last, so the sum is half of n columns.',
    taskIds: ['gauss', 'odd', 'twenty']
  },
  {
    id: 'ap-vs-gp',
    topicId: 'geometric-progression',
    title: 'Adding vs multiplying',
    summary: 'An AP adds the same amount each time; a GP multiplies. Watch which one wins, and how a GP with r < 1 settles.',
    taskIds: ['overtake', 'settle']
  },
  {
    id: 'log-curves',
    topicId: 'logarithms',
    title: 'Powers and logarithms are mirror images',
    summary: 'y = bˣ and y = log_b x reflect in the line y = x. A logarithm answers "what power?".',
    taskIds: ['three', 'half', 'negative']
  },
  {
    id: 'triangle-angles',
    topicId: 'triangles',
    title: 'Angles of a triangle',
    summary: 'Choose two angles and the third is fixed: they always add to 180°. Watch the shape and its type change.',
    taskIds: ['equilateral', 'right', 'isosceles-obtuse']
  },
  {
    id: 'circle-angles',
    topicId: 'circles',
    title: 'The angle at the centre is twice the angle at the edge',
    summary: 'Move the point P around the circle: the angle it makes with A and B never changes, until P crosses to the other arc.',
    taskIds: ['semicircle', 'thirty', 'other-arc']
  },
  {
    id: 'polygon-angles',
    topicId: 'polygons',
    title: 'Angles of a regular polygon',
    summary: 'Add sides and watch the interior angles open up while the exterior angles always total 360°.',
    taskIds: ['one-forty', 'twenty', 'twenty-four']
  },
  {
    id: 'solid-volumes',
    topicId: 'mensuration-3d',
    title: 'Cone, sphere and cylinder',
    summary: 'Compare the volumes of a cone, a sphere and a cylinder with the same radius, and discover the 1 : 2 : 3.',
    taskIds: ['archimedes', 'sphere-cylinder', 'sphere-cone']
  },
  {
    id: 'trig-triangle',
    topicId: 'trigonometry',
    title: 'Sine, cosine and tangent in a triangle',
    summary: 'Turn the angle and watch the sides change. The ratios depend only on the angle, never on the size.',
    taskIds: ['equal', 'root-three', 'half']
  },
  {
    id: 'heights-observer',
    topicId: 'heights-distances',
    title: 'How tall is the tower?',
    summary: 'Stand somewhere, look up at the top, and the angle and the distance tell you the height.',
    taskIds: ['equal', 'thirty-sixty', 'hundred']
  },
  {
    id: 'probability-trials',
    topicId: 'probability',
    title: 'Probability in the long run',
    summary: 'Run an experiment many times and watch the share of successes settle at the theory.',
    taskIds: ['settle', 'mislead']
  },
  {
    id: 'mean-median-mode',
    topicId: 'mean-median-mode',
    alsoTopicIds: ['averages'],
    title: 'Mean, median and mode',
    summary: 'Drag five values and see which average reacts to an extreme value and which one holds steady.',
    taskIds: ['pull', 'mode', 'balance']
  },
  {
    id: 'spread-transform',
    topicId: 'dispersion',
    title: 'What moves the spread?',
    summary: 'Add a constant, multiply by a constant, or add an extreme value, and see what happens to the mean and the standard deviation.',
    taskIds: ['double', 'shift', 'outlier']
  },
  // --- numbers.js (Phase F): add entries below this line, in the same order as numberSims ---
  {
    id: 'ratio-bar-model',
    topicId: 'ratio-proportion',
    title: 'Split a total in a ratio',
    summary: 'Draw every share as equal blocks: find what one block is worth, and each share follows.',
    taskIds: ['b-600', 'four-hundred-more', 'hundred-a-block']
  },
  {
    id: 'partnership-shares',
    topicId: 'partnership',
    title: 'Profit by capital × months',
    summary: 'Each partner is a rectangle: capital up, months across. The profit splits in the ratio of the areas.',
    taskIds: ['equal', 'twice', 'small-but-biggest']
  },
  {
    id: 'hcf-tiles',
    topicId: 'hcf-lcm',
    title: 'The largest square tile',
    summary: 'Tile a rectangle with equal squares and no gaps. The biggest square that fits both sides is the HCF.',
    taskIds: ['seven', 'six-tiles', 'only-ones', 'four-times']
  },
  {
    id: 'lcm-bells',
    topicId: 'hcf-lcm',
    title: 'When do the bells ring together?',
    summary: 'Bells ring every few seconds. They all ring together again only at a common multiple, first at the LCM.',
    taskIds: ['sixty', 'product', 'third']
  },
  {
    id: 'ages-timeline',
    topicId: 'problems-on-ages',
    title: 'Two ages on a timeline',
    summary: 'Both ages rise one year per year: the lines are parallel, so the gap never changes, but the ratio does.',
    taskIds: ['twice', 'five-times-ago', 'three-then-two']
  },
  {
    id: 'calendar-odd-days',
    topicId: 'calendars',
    title: 'Odd days move the weekday',
    summary: 'Step a date forward some years: each year adds 1 odd day, a 29 February adds another, and only the leftover after whole weeks counts.',
    taskIds: ['six-years', 'jump-two', 'century', 'not-28']
  },
  {
    id: 'fraction-bars',
    topicId: 'fractions',
    title: 'Fractions as bars',
    summary: 'Cut two bars into equal parts. To compare, add or subtract, cut both into the same number of parts first.',
    taskIds: ['equal', 'make-one', 'twelfth', 'smaller-top']
  },
  // --- end of numbers.js ---
  // --- patterns.js (Phase F): add entries below this line, in the same order as patternSims ---
  {
    id: 'identity-area',
    topicId: 'algebraic-identities',
    title: 'Identities you can see',
    summary: 'Cut a square into pieces and the identities appear: (a + b)², (a − b)² and a² − b² as areas.',
    taskIds: ['hundred', 'balance', 'tiny', 'thirty-three']
  },
  {
    id: 'line-explorer',
    topicId: 'coordinate-geometry',
    title: 'A line through two points',
    summary: 'Move A and B and watch the slope, the equation, the distance AB and the midpoint change together.',
    taskIds: ['flat', 'five', 'two-x-plus-one', 'origin']
  },
  {
    id: 'function-shift',
    topicId: 'functions-graphs',
    title: 'Shift, stretch and flip a graph',
    summary: 'y = a·f(x − h) + k: h slides the graph sideways, k lifts it, and a stretches or flips it.',
    taskIds: ['vertex', 'peak', 'root']
  },
  {
    id: 'venn-explorer',
    topicId: 'venn-diagrams',
    alsoTopicIds: ['set-theory'],
    title: 'Fill a Venn diagram',
    summary: 'Set the sizes of U, A, B and the overlap, and see "only A", "only B", "both" and "neither" fall into place.',
    taskIds: ['disjoint', 'inside', 'everyone', 'least']
  },
  {
    id: 'counting-slots',
    topicId: 'permutations',
    alsoTopicIds: ['counting-principle'],
    title: 'Fill the slots',
    summary: 'Count arrangements slot by slot: multiply the choices for each slot, with or without repeats.',
    taskIds: ['shelf', 'pin', 'seven-twenty', 'run-out']
  },
  {
    id: 'pascal-ncr',
    topicId: 'combinations',
    title: 'Pascal’s triangle and ⁿCᵣ',
    summary: 'Every entry of Pascal’s triangle is an ⁿCᵣ: see its mirror image, its two parents and its row total.',
    taskIds: ['mirror', 'twenty', 'parents', 'row-total']
  },
  {
    id: 'sequence-differences',
    topicId: 'sequences',
    title: 'Differences reveal the rule',
    summary: 'Build a sequence and take differences, then differences of differences, or ratios, until something stays constant.',
    taskIds: ['thirty', 'squares', 'fibonacci', 'self']
  },
  // --- end of patterns.js ---
  // --- numberSense.js (Phase G): add entries below this line, in the same order as numberSenseSims ---
  {
    id: 'prime-sieve',
    topicId: 'number-system',
    alsoTopicIds: ['factors-multiples'],
    title: 'The sieve of Eratosthenes',
    summary: 'Cross out the multiples of each prime in turn. Whatever survives is prime, and the sieve can stop at the square root.',
    taskIds: ['fifty', 'idle', 'lone-survivor']
  },
  {
    id: 'divisibility-checker',
    topicId: 'divisibility',
    title: 'Divisibility tests at work',
    summary: 'Build a five-digit number and pick a divisor. See which digits the test reads, and check its verdict against the real remainder.',
    taskIds: ['nine-not-six', 'eleven-zero', 'eleven-eleven', 'four-not-eight']
  },
  {
    id: 'factor-pairs',
    topicId: 'factors-multiples',
    alsoTopicIds: ['number-system'],
    title: 'Factor pairs as rectangles',
    summary: 'Every way to arrange N squares in a rectangle is a factor pair. Count the rectangles and you count the factors.',
    taskIds: ['three', 'twelve', 'strip', 'nine']
  },
  {
    id: 'decimal-zoom',
    topicId: 'decimals',
    title: 'Zoom into a decimal',
    summary: 'Each zoom cuts one gap of the number line into ten: tenths, then hundredths, then thousandths. Two decimals part at the first place their digits differ.',
    taskIds: ['part', 'longer-smaller', 'thousandth-apart', 'same-hundredth']
  },
  // --- end of numberSense.js ---
  // --- basics.js (Phase G): add entries below this line, in the same order as basicsSims ---
  {
    id: 'index-laws',
    topicId: 'surds-indices',
    title: 'The laws of indices, factor by factor',
    summary: 'Write powers out as rows of factors: multiplying joins them, dividing cancels them, and a power of a power repeats them.',
    taskIds: ['equal-one', 'sixty-four', 'one-eighth', 'agree']
  },
  {
    id: 'unit-ladder',
    topicId: 'unit-conversions',
    alsoTopicIds: ['time-speed-distance'],
    title: 'The unit ladder',
    summary: 'Step a length up or down the metric ladder, × 10 or ÷ 10 a step, and turn km/h into m/s through 1 km = 1000 m and 1 h = 3600 s.',
    taskIds: ['thousand', 'one', 'tiny', 'seventy-two', 'ten-ms']
  },
  {
    id: 'algebra-tiles',
    topicId: 'algebraic-expressions',
    title: 'Algebra tiles: add two expressions',
    summary: 'Lay out two expressions as x², x and 1 tiles. Like tiles group together, and a tile and its negative cancel as a zero pair.',
    taskIds: ['cancel-x', 'x-squared-plus-one', 'zero', 'four-pairs']
  },
  // --- end of basics.js ---
  {
    id: 'di-bar-graphs',
    topicId: 'di-bar-graphs',
    title: 'Comparing two bars',
    summary: 'Set the bars, pick two years, and read the ratio, the difference and the % change. A bar twice as tall is +100%, not +200%.',
    taskIds: ['double', 'quarter', 'same-gap']
  },
  {
    id: 'di-line-graphs',
    topicId: 'di-line-graphs',
    title: 'The biggest rise or the fastest growth?',
    summary: 'Slide a window over eight years of a line graph. The year with the largest rise and the year with the largest % rise are often not the same.',
    taskIds: ['same', 'opposite', 'double']
  },
  {
    id: 'di-pie-charts',
    topicId: 'di-pie-charts',
    title: 'Angles, percentages and amounts in a pie',
    summary: 'Resize the slices of a monthly budget and set the total. Every 1% of a pie is 3.6°, and a slice is worth total × angle ÷ 360°.',
    taskIds: ['right-angle', 'amount', 'savings']
  },
  {
    id: 'di-tables',
    topicId: 'di-tables',
    title: 'Percentage points or per cent?',
    summary: 'Pick a base year and the table colours each cell by its change. A share going from 20% to 25% is up 5 percentage points, which is a 25% rise.',
    taskIds: ['points', 'flat', 'same']
  },
  {
    id: 'data-sufficiency',
    topicId: 'data-sufficiency',
    title: 'Is it enough? Watch the answers shrink',
    summary: 'Switch each statement on and watch the set of possible answers shrink. The data is sufficient only when exactly one value is left.',
    taskIds: ['two-roots', 'together', 'each', 'never']
  },
  // --- end of dataInterpretation.js ---
  {
    id: 'lines-angles',
    topicId: 'lines-angles',
    title: 'Parallel lines and a transversal',
    summary: 'Turn a line across two parallel lines and only two angle sizes appear. Colour-matched pairs show which angles are equal and which add to 180°; tilt one line and the rules break.',
    taskIds: ['right', 'co-interior', 'break', 'meet']
  },
  {
    id: 'quadrilaterals',
    topicId: 'quadrilaterals',
    title: 'The quadrilateral family',
    summary: 'Ask for parallel sides, equal sides or a right angle, and the shape snaps from parallelogram to rhombus or rectangle to square. The name, the diagonals and the 360° update as it changes.',
    taskIds: ['rhombus', 'rectangle', 'square', 'snap']
  },
  {
    id: 'perimeter-area',
    topicId: 'perimeter-area',
    title: 'Same fence, different area',
    summary: 'Bend 24 m of fence into rectangles and watch the area trace a parabola that peaks at the square. Then fix the area instead: the square needs the least fence.',
    taskIds: ['most', 'twenty', 'least', 'thirty']
  },
  {
    id: 'mensuration-2d',
    topicId: 'mensuration-2d',
    title: 'Shaded area = outer − inner',
    summary: 'Corners left by a circle in a square, a path round a garden, a ring: each shaded region is the outer area minus the inner one. Resize them and follow the formula.',
    taskIds: ['corners', 'path-garden', 'ring']
  },
  {
    id: 'volume-surface-area',
    topicId: 'volume-surface-area',
    title: 'Melt it down: volume stays, surface grows',
    summary: 'Melt a sphere or a cylinder into many small spheres or cones. The total volume never changes, but the total surface area keeps growing.',
    taskIds: ['double', 'three-four-five', 'cylinder']
  },
  // --- end of geometry.js ---
  // --- numberMethods.js: remainders, factorials, roots, speed maths ---
  {
    id: 'remainder-wheel',
    topicId: 'remainders',
    alsoTopicIds: ['number-system'],
    title: 'The remainder wheel',
    summary: 'Walk round a clock of n positions as the power rises, and watch the remainders fall into a loop.',
    taskIds: ['unit-cycle', 'always-one', 'full-circle', 'tail']
  },
  {
    id: 'factorial-fives',
    topicId: 'factorials',
    title: 'Counting primes inside n!',
    summary: 'Shade the multiples of a prime in 1 to n, layer by layer, and see where the zeros of n! come from.',
    taskIds: ['six-zeros', 'three-to-ten', 'seven-squared']
  },
  {
    id: 'root-bracket',
    topicId: 'squares-cubes-roots',
    title: 'A square root from its two ends',
    summary: 'Narrow a root down in three steps: the last digit, the bracket of tens, then the midpoint.',
    taskIds: ['ends-in-six', 'one-candidate', 'cube-swap']
  },
  {
    id: 'base-method',
    topicId: 'speed-maths',
    alsoTopicIds: ['squares-cubes-roots', 'simplification'],
    title: 'The base method as an area',
    summary: 'Multiply two numbers near 100 by cutting strips off a 100 × 100 square, and see why the corner is added back.',
    taskIds: ['carry', 'mixed', 'square-above']
  },
  // --- end of numberMethods.js ---
  // --- moreTopics.js: simplification, approximation, counting, sets, caselets, radar, races, wages, quadratic comparison ---
  {
    id: 'bodmas-stack',
    topicId: 'simplification',
    title: 'The BODMAS stack',
    summary: 'Collapse an expression one operation at a time, with the next one lit up. Switch to a common wrong order and watch a different answer appear.',
    taskIds: ['collapse', 'mistake', 'bracket']
  },
  {
    id: 'estimate-band',
    topicId: 'approximation',
    title: 'Round, estimate, check the band',
    summary: 'Estimate 48.6 × 21.6 by rounding each number. The exact answer stays hidden; an error band shows how far off the estimate can be. Round one up and one down and the band shrinks.',
    taskIds: ['cancel', 'both-up', 'pick']
  },
  {
    id: 'choice-tree',
    topicId: 'counting-principle',
    title: 'A tree of choices: and multiplies, or adds',
    summary: 'Grow a tree one layer per choice: every branch splits again, so "a shirt and trousers and shoes" multiplies. Switch to "or" and the branches sit side by side, so they add.',
    taskIds: ['twenty-four', 'same', 'one-option']
  },
  {
    id: 'set-elements',
    topicId: 'set-theory',
    title: 'Elements in sets, and the power set',
    summary: 'Numbers from 1 to n drop into sets of multiples. Read the roster form, check n(A ∪ B) = n(A) + n(B) − n(A ∩ B), then watch the power set double with every new element.',
    taskIds: ['disjoint', 'subset', 'all-three', 'sixteen']
  },
  {
    id: 'caselet-table',
    topicId: 'di-caselet',
    title: 'From a paragraph to a table',
    summary: 'Read a caselet one sentence at a time. Facts stated outright fill their cells as "given"; a cell whose inputs are all known fills itself as "derived". Leave a fact out and see what can never be found.',
    taskIds: ['commerce', 'four-at-once', 'missing']
  },
  {
    id: 'radar-or-bars',
    topicId: 'di-mixed-radar',
    title: 'Radar or bars: read values, not areas',
    summary: 'The same two students\' marks drawn as a radar chart or as grouped bars. Reorder the spokes and the shapes change size while every mark stays the same.',
    taskIds: ['asha-lead', 'ravi-lead', 'order']
  },
  {
    id: 'race-track',
    topicId: 'races',
    title: 'A beats B by x metres',
    summary: 'Two runners on a straight track. Set B\'s speed and head start, and read the margin at the moment the winner crosses the line, and the head start that makes it a dead heat.',
    taskIds: ['beat-twenty', 'dead-heat', 'b-wins', 'double']
  },
  {
    id: 'wage-split',
    topicId: 'work-and-wages',
    title: 'Wages follow the work, not the days',
    summary: 'Two workers fill one progress bar in their own colours. The wage pile splits in the same colours: by the share of the job each did, not by the days each spent.',
    taskIds: ['equal', 'double', 'leave']
  },
  {
    id: 'compare-roots',
    topicId: 'quadratic-comparison',
    title: 'Compare x and y on two number lines',
    summary: 'Set the coefficients of two quadratics and see their roots on two number lines. The answer badge follows: x > y, x < y, x ≥ y, x ≤ y, or no relation when the roots interleave.',
    taskIds: ['less', 'shared', 'overlap']
  },
  // --- end of moreTopics.js ---
  // quantityComparison.js
  {
    id: 'quantity-lines',
    topicId: 'quantity-comparison',
    title: 'Every value of Quantity I against every value of Quantity II',
    summary: 'Quantity I is a quadratic whose two roots you set; Quantity II is one number, or the two values of y² = k². Both sit on one scale, and the answer follows from how the two sets of values lie: apart, touching at one end, or overlapping.',
    taskIds: ['touch', 'between', 'plus-minus', 'equal']
  },
  // Logical reasoning (reasoning.js), in the order of reasoningSims.
  {
    id: 'seating-clues',
    topicId: 'seating-arrangement',
    title: 'Seat people one clue at a time',
    summary: 'Apply the clues in order and watch people slide into the seats that are certain. A clue that contradicts the others leaves no arrangement at all.',
    taskIds: ['first-fixed', 'two-left', 'all-seated', 'contradiction']
  },
  {
    id: 'puzzle-grid',
    topicId: 'puzzles',
    title: 'Ticks, crosses and forced cells',
    summary: 'Read the clues one by one into a person × value grid. Switch on forced cells to see every tick and cross that follows, not just the ones a clue states.',
    taskIds: ['floors-solved', 'stated-only', 'leela-city']
  },
  {
    id: 'syllogism-venn',
    topicId: 'syllogism',
    title: 'Every picture the statements allow',
    summary: 'Move the three circles into every arrangement the two statements allow. A conclusion definitely follows only if it stays true in all of them; a possibility needs just one.',
    taskIds: ['break', 'possible', 'cannot-touch', 'either']
  },
  {
    id: 'inequality-chain',
    topicId: 'reasoning-inequalities',
    title: 'Follow the path between two letters',
    summary: 'Set the signs between five letters and pick two of them. A definite relation needs every sign on the path between them to point the same way.',
    taskIds: ['break', 'weak', 'equal', 'q-s-t']
  },
  {
    id: 'family-tree',
    topicId: 'blood-relations',
    title: 'A family tree, one statement at a time',
    summary: 'Read the statements one by one and watch the tree grow. Squares are men, circles women, diamonds people whose gender is not known yet. Pick any two people to name their relation.',
    taskIds: ['grandfather', 'unknown', 'reveal', 'in-law']
  },
  // --- end of reasoning.js ---
  // --- reciprocals.js ---
  {
    id: 'reciprocal-ladder',
    topicId: 'algebraic-identities',
    title: 'The x + 1/x ladder',
    summary: 'Slide k = x + 1/x and climb to x⁸ + 1/x⁸ using only k, never x itself, and see why k cannot lie between −2 and 2.',
    taskIds: ['no-real-x', 'touch', 'forty-seven', 'eleven']
  },
  // --- end of reciprocals.js ---
  // --- trigWaves.js ---
  {
    id: 'trig-wave',
    topicId: 'trigonometry',
    title: 'a sin θ + b cos θ as a rotating vector',
    summary: 'Two arrows at right angles add to one arrow of length √(a² + b²). Turn it: its height is a sin θ + b cos θ, and its peak is never a + b.',
    taskIds: ['equal-peak', 'thirteen', 'least-cos', 'unit-equal']
  },
  // --- end of trigWaves.js ---
  // --- frustums.js ---
  {
    id: 'frustum-slice',
    topicId: 'mensuration-3d',
    title: 'Slice the top off a cone',
    summary: 'Cut a cone or a square pyramid parallel to its base. The small top keeps only the cube of the height ratio, and the frustum keeps the rest.',
    taskIds: ['seven-eighths', 'one-in-64', 'slant-ten', 'pyramid-350']
  },
  // --- end of frustums.js ---
  // --- twoCircles.js ---
  {
    id: 'two-circle-tangents',
    topicId: 'circles',
    title: 'Two circles and their common tangents',
    summary: 'Move two circles apart and together: their common tangents appear and vanish, 4, 3, 2, 1, 0. The direct ones use r₁ − r₂, the transverse ones r₁ + r₂, and a right triangle shows why.',
    taskIds: ['three', 'two', 'one', 'direct-twelve']
  },
  // --- end of twoCircles.js ---
  // --- groupedData.js ---
  {
    id: 'histogram-ogive',
    topicId: 'grouped-data',
    alsoTopicIds: ['mean-median-mode'],
    title: 'From raw data to histogram, polygon and ogive',
    summary: 'Sort 50 values into classes, then change the width and move the class edges: the median barely moves, but the modal class jumps.',
    taskIds: ['modal-jump', 'tie', 'first-class']
  },
  // --- end of groupedData.js ---
  // --- catTopics.js: modulus, polynomials, integer solutions, cryptarithms ---
  {
    id: 'modulus-distance',
    topicId: 'modulus',
    alsoTopicIds: ['inequalities'],
    title: 'Modulus as distance, and the flat bottom',
    summary: 'Read |x − a| as the distance from x to a on a number line. Add a second distance and the V graph gets a flat bottom: its least value is the gap between a and b.',
    taskIds: ['one-answer', 'on-bottom', 'flat', 'none']
  },
  {
    id: 'remainder-curve',
    topicId: 'polynomials',
    alsoTopicIds: ['quadratic-equations'],
    title: 'The remainder is the height of the curve',
    summary: 'Change the coefficients of a cubic and the point a. Dividing p(x) by (x − a) leaves p(a), the height of the curve at a; when the curve crosses the axis there, x − a is a factor.',
    taskIds: ['factor', 'sum-zero', 'one-root', 'touch']
  },
  {
    id: 'lattice-line',
    topicId: 'integer-solutions',
    alsoTopicIds: ['linear-equations'],
    title: 'Whole-number points on a line',
    summary: 'Draw ax + by = c over a grid. The points where it passes exactly through a grid corner are its whole-number solutions, and they are evenly spaced: x steps by b/g and y by a/g.',
    taskIds: ['miss', 'five', 'axes']
  },
  {
    id: 'column-solver',
    topicId: 'cryptarithmetic',
    title: 'Solve a letter sum column by column',
    summary: 'Work a letter sum from the units column leftwards. Each column, with its carry, rules out digits; watch each letter’s candidates shrink until one digit is left for every letter.',
    taskIds: ['solve-six', 'units', 'three']
  },
  // --- end of catTopics.js ---
  // More logical reasoning (reasoningMore.js), in the order of reasoningMoreSims.
  {
    id: 'direction-walk',
    topicId: 'direction-sense',
    title: 'Follow the walker, turn by turn',
    summary: 'Step through a route of turns and walks. The dashed line from the start is the shortest way back: its length comes from Pythagoras, its direction from the signs of the east and north totals.',
    taskIds: ['five-km', 'face-west', 'end-r2']
  },
  {
    id: 'coding-wheels',
    topicId: 'coding-decoding',
    title: 'Two alphabet wheels',
    summary: 'Turn the inner wheel to shift every letter by the same amount, or switch to opposite letters (A ↔ Z). Read a letter on the outer wheel and its code just inside it; the word below is coded live.',
    taskIds: ['india', 'back-one', 'zebra', 'thirteen']
  },
  {
    id: 'ranking-row',
    topicId: 'order-ranking',
    title: 'Counting from both ends',
    summary: 'A row of people with A and B marked. Count A’s place from each end and see why the total is left + right − 1; swap A and B and watch both positions change.',
    taskIds: ['four-six', 'middle', 'three-between', 'swap']
  },
  {
    id: 'cube-paint',
    topicId: 'cubes-dice',
    title: 'Cut a painted cube',
    summary: 'A cube painted on every face is cut into n × n × n small cubes. Colour them by painted faces: the 8 corners have three, the edges two, the faces one, and the hidden inside none. Switch to the net of a die to see which faces end up opposite.',
    taskIds: ['two-faces', 'inside', 'equal', 'net']
  },
  {
    id: 'paper-fold',
    topicId: 'mirror-paper-folding',
    title: 'Fold, punch, unfold',
    summary: 'Fold a sheet once, twice or along a diagonal, punch one hole through every layer, and open it out: each fold doubles the holes, reflected across the fold line. In clock mode, a mirror shows 11:60 minus the time.',
    taskIds: ['two-open', 'diagonal', 'mirror-930', 'same']
  },
  // --- end of reasoningMore.js ---
  // --- taxes.js ---
  {
    id: 'gst-supply-chain',
    topicId: 'taxes-commission',
    alsoTopicIds: ['profit-loss-discount'],
    title: 'GST through a supply chain',
    summary: 'Set the price at each sale from manufacturer to buyer. Each trader pays GST only on the value it adds, because it claims back the GST it paid when buying; together they pay exactly GST on the final price.',
    taskIds: ['equal', 'zero', 'total', 'igst']
  },
  // --- end of taxes.js ---
  // The last reasoning topics, one file each, in the order of index.js.
  // reasoningTournament.js
  {
    id: 'round-robin',
    topicId: 'logical-sets',
    title: 'A round-robin points table',
    summary: 'Enter the six results of a four-team league and watch the crosstable, points and places update. The total is fixed by the number of matches (and the draws), and a count shows how many full sets of results give the same table: totals pin down the unknowns.',
    taskIds: ['level', 'sixteen', 'many-ways', 'one-draw']
  },
  // reasoningSeries.js
  {
    id: 'alphabet-strip',
    topicId: 'reasoning-series',
    title: 'Letters are numbers',
    summary: 'Mark a letter series on a numbered alphabet strip and read the gaps between the terms: a constant gap, gaps that grow, gaps that alternate, or two series taking turns. Switch on positions from the Z end (27 − n) to see a falling series rise.',
    taskIds: ['growing', 'from-z', 'two-series', 'alternating']
  },
  // reasoningOperations.js
  {
    id: 'symbol-swap',
    topicId: 'mathematical-operations',
    title: 'Swap the symbols, then BODMAS',
    summary: 'Turn a key on and every printed sign flips to the sign it stands for; or interchange two signs to mend a wrong equation. Then work the expression one operation at a time, × and ÷ before + and −.',
    taskIds: ['decode', 'printed', 'fix', 'disagree']
  },
  // reasoningMachine.js
  {
    id: 'input-machine',
    topicId: 'input-output',
    title: 'The rearranging machine',
    summary: 'Feed a line of words and numbers into a machine and step through its rule. Each step moves one element (or one word and one number) next to those already placed; the rest keep their order, which is why any step can be read without the ones before it.',
    taskIds: ['finish-mixed', 'take-turns', 'place-64', 'back-to-start']
  },
  // reasoningSufficiency.js
  {
    id: 'ds-arrangements',
    topicId: 'reasoning-data-sufficiency',
    title: 'Enough to seat them? Strike out the rows',
    summary: 'Every way four friends can sit in a row, as little rows of seats. Switch each statement on and watch it strike out the rows it rules out. The data is sufficient when every row left gives the same answer, even if more than one row is left.',
    taskIds: ['one-alone', 'together', 'each', 'never']
  },
  // --- end of the last reasoning topics ---
  // reasoningArgument.js (critical reasoning)
  {
    id: 'argument-gap',
    topicId: 'critical-reasoning',
    title: 'Mind the gap: what moves an argument',
    summary: 'Map a short argument as premises, gap and conclusion, then try five statements against it. Watch how far each one moves the argument, whether it answers the question asked or falls into a classic trap, and use the negation test: only the assumption the argument needs, turned false, breaks it.',
    taskIds: ['close-gap', 'other-cause', 'negation', 'opposite']
  },
  // statementReasoning.js
  {
    id: 'statement-tests',
    topicId: 'statement-reasoning',
    title: 'Put each statement through its tests',
    summary: 'Choose a family (assumption, conclusion, course of action, argument, or cause and effect), pick two candidates as I and II, and watch each one go through that family\'s tests. The answer, Only I, Only II, Both or Neither, is built from the two separate verdicts.',
    taskIds: ['both-implicit', 'only-extreme', 'opposite-strong', 'common-cause']
  },
  // reasoningSelections.js
  {
    id: 'committee-picker',
    topicId: 'selections-groupings',
    title: 'Pick a committee, watch the conditions',
    summary: 'Choose four of seven people for a committee. Each condition is shown as its arrow and contrapositive and turns red the moment your pick breaks it. A count shows how many committees keep every condition, how many still contain everyone you picked, and who is in every valid committee or in none.',
    taskIds: ['valid', 'no-elan', 'one-broken', 'dinesh']
  },
  // classVenn.js
  {
    id: 'class-arranger',
    topicId: 'class-venn',
    title: 'Three classes, three pairs, one picture',
    summary: 'Choose three classes and set how each pair sits: overlapping, one inside the other, or apart. The circles redraw to match (or the app tells you no picture can do it), and each pair is checked against the real classes.',
    taskIds: ['true-dwm', 'impossible', 'common-part', 'numbers']
  },
  // figureSeries.js
  {
    id: 'figure-stepper',
    topicId: 'figure-series',
    title: 'Step through a figure series',
    summary: 'Pick a shape, how it turns and how a dot moves round the box. The series is drawn figure by figure with the next one worked out from the rules, and the app tells you when the figure first comes back to how it started, or when a turn cannot be seen at all.',
    taskIds: ['full-circle', 'invisible', 'down-bottom']
  },
  // figureMatrix.js
  {
    id: 'matrix-builder',
    topicId: 'figure-matrix',
    title: 'Build a figure matrix',
    summary: 'Choose how the shape, the shading and the number of dots change over a 3 × 3 matrix, hide one cell, and see which candidate fits it. Each wrong candidate is marked with the rule it breaks.',
    taskIds: ['all-different', 'two-threes', 'column-dots']
  },
  // numberFigures.js
  {
    id: 'number-figure-builder',
    topicId: 'number-figures',
    title: 'Fill a number matrix, then crack it',
    summary: 'Choose a rule and watch a matrix (or three triangles) fill row by row with the working shown. Then hide the last number and try rules against the complete rows: the app marks each row fits or fails, and counts how many rules in its catalogue fit the puzzle.',
    taskIds: ['fill-triangles', 'accident', 'crack']
  },
  // alphaDigits.js
  {
    id: 'arrangement-lab',
    topicId: 'word-alphabet-digits',
    title: 'Rearrange digits, measure letters',
    summary: 'Apply a bank operation to five 3-digit numbers and watch the highest and lowest change (or stay), then switch to an alphabet ruler that marks a word\'s letters on A–Z and draws every pair with as many letters between them in the word as in the alphabet, forward and backward.',
    taskIds: ['asc-largest', 'new-lowest', 'backward']
  },
  // figureImages.js
  {
    id: 'punch-unfold',
    topicId: 'figure-images-cutting',
    title: 'Fold, punch, open',
    summary: 'Fold a square sheet once, twice or along its diagonals, punch a hole or cut a notch where the folds meet, then open it one fold at a time and watch each hole gain its mirror-image twin. A second mode shows a figure in a mirror, in water, or in both.',
    taskIds: ['eight-holes', 'centre-hole', 'half-turn']
  },
  // countingFigures.js
  {
    id: 'counting-steps',
    topicId: 'counting-figures',
    title: 'Count the shapes one by one',
    summary: 'Pick a figure and whether to count triangles, squares or rectangles, then step through them, smallest first. Each shape lights up as it is counted, and the running count is kept size by size, with the formula to check it where there is one.',
    taskIds: ['all-eight', 'first-four', 'twenty']
  },
  // truthConnectives.js
  {
    id: 'truth-explorer',
    topicId: 'truth-and-connectives',
    title: 'Who is lying? A world explorer',
    summary: 'Set each speaker to truth-teller or liar, or choose a culprit, and watch every statement that its speaker could not have made turn red, until one consistent world is left. Then switch to "if P, then Q" and see which rows make it, its converse, inverse and contrapositive true.',
    taskIds: ['one-world', 'pen', 'converse-fails']
  },
  // quartilesPercentiles.js
  {
    id: 'box-plot-builder',
    topicId: 'quartiles-percentiles',
    title: 'Build a box plot, then shade the bell curve',
    summary: 'Drag the smallest and largest values, or add a point, and watch Q1, the median, Q3, the fences and the outlier flags move. Then switch to the normal curve and shade the 68–95–99.7 areas with a z slider.',
    taskIds: ['outlier', 'same-median', 'top-tail']
  },
  // binomialTheorem.js
  {
    id: 'binomial-builder',
    topicId: 'binomial-theorem',
    title: 'Build (ax + b)ⁿ on Pascal’s triangle',
    summary: 'Set a, b and n, then slide r to pick the general term Tᵣ₊₁. Its coefficient ⁿCᵣ lights up in Pascal’s triangle, with the two entries above that add to it, and the readouts work out the term, the middle term and the sum of the coefficients.',
    taskIds: ['middle-eight', 'x-squared', 'sum-243']
  },
  // networksFlows.js
  {
    id: 'network-flow-lab',
    topicId: 'networks-flows',
    title: 'Pipes and roads: bottlenecks and detours',
    summary: 'Widen or shut pipes and watch the maximum flow and its bottleneck cut move; close a road and watch the quickest route find a detour.',
    taskIds: ['thirty', 'spare', 'detour']
  },
  // expectationBayes.js
  {
    id: 'bayes-tree',
    topicId: 'expectation-bayes',
    title: 'Grow a probability tree, then reverse it',
    summary: 'Pick a story (a screening test, two machines or a witness), set the chances, and grow the tree a stage at a time: branches, path products, then the reversed tree that is Bayes\' theorem.',
    taskIds: ['rare-positive', 'even-split', 'half-sure']
  },
  // matrices.js
  {
    id: 'matrix-transform',
    topicId: 'matrices-determinants',
    title: 'What a matrix does to a square',
    summary: 'Set the four entries of a 2 × 2 matrix and watch the unit square become a parallelogram whose area is the determinant. Make it flip, flatten it to a line (a singular matrix), and find a matrix that is its own inverse.',
    taskIds: ['singular', 'flip-six', 'own-inverse']
  },
  // distributions.js
  {
    id: 'distribution-explorer',
    topicId: 'distributions-derangements',
    title: 'Objects into boxes, letters into envelopes',
    summary: 'Put objects into boxes and switch the objects and the boxes between different and identical to see all four counts side by side. Then put letters into envelopes with exactly some of them right.',
    taskIds: ['twenty-five', 'five-forty', 'forty-four']
  },
  {
    id: 'grid-routes',
    topicId: 'distributions-derangements',
    title: 'Shortest routes on a street grid',
    summary: 'Change the size of a street grid and count the shortest routes from corner to corner. Then close a crossing, or make one compulsory, move it around, and watch the count split into routes through it and routes around it.',
    taskIds: ['one-two-six', 'thirty-four', 'eighteen']
  },
  // eligibility.js
  {
    id: 'eligibility-checker',
    topicId: 'eligibility-tests',
    title: 'Tick the conditions, see the decision',
    summary: 'A Probationary Officer notice with five conditions and two exceptions. Mark each condition met, not met or not given for a candidate, and each exception too, and see which of the five courses of action follows, and why.',
    taskIds: ['refer-gm', 'two-failures', 'missing-decided']
  },
  // timeSequence.js
  {
    id: 'time-sequence-explorer',
    topicId: 'time-sequence',
    title: 'Time line explorer',
    summary: 'Put the clues on a line. Slide how long ago the last bus left and watch the enquiry clerk move between departures; turn "the day before yesterday was …" into a strip of days; and narrow two people\'s memories to the one date both allow.',
    taskIds: ['clerk-1006', 'tomorrow-sunday', 'only-16th']
  },
  // sineCosineRules.js
  {
    id: 'sine-cosine-explorer',
    topicId: 'sine-cosine-rules',
    title: 'Move a corner: the sine and cosine rules hold',
    summary: 'Drag corner C and watch a/sin A, b/sin B and c/sin C stay equal to the circle’s diameter while the cosine rule and three area formulas agree. Then swing side a in the ambiguous case and see no, one or two triangles.',
    taskIds: ['right-at-c', 'diameter-ten', 'two-triangles']
  },
  // maximaMinima.js
  {
    id: 'objective-line',
    topicId: 'maxima-minima',
    title: 'Slide the profit line across the region',
    summary: 'Set the profit on each product, then slide the line Z = px + qy across the feasible region. The last corner it touches is the best plan; change the profits and watch the best corner move.',
    taskIds: ['last-touch', 'move-best', 'tie']
  }
];

const byId = new Map(SIMULATION_META.map((meta) => [meta.id, meta]));

export const getSimulationMeta = (id) => byId.get(id) || null;
/** Simulations for a topic page: those that belong to it, then those that also suit it (`alsoTopicIds`). */
export const simulationMetaForTopic = (topicId) => [
  ...SIMULATION_META.filter((meta) => meta.topicId === topicId),
  ...SIMULATION_META.filter((meta) => (meta.alsoTopicIds || []).includes(topicId))
];

/** Load the models and the drawing code (a separate chunk). */
export function loadSimulationKit() {
  return Promise.all([import('./index.js'), import('../components/Simulation.js')]).then(([models, ui]) => ({
    getSimulation: models.getSimulation,
    simulationPanel: ui.simulationPanel
  }));
}

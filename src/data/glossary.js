/**
 * Words exam papers use, for learners who studied maths in Hindi or Tamil: the English
 * term, its usual textbook word in each language, and what it means in plain English.
 *
 * Each entry: [term, Hindi, Tamil, meaning, topic id to learn it from]. Corrections from
 * native speakers are welcome; only this file needs changing.
 */

const group = (id, title, rows) => ({
  id,
  title,
  entries: rows.map(([term, hi, ta, meaning, topicId]) => ({ term, hi, ta, meaning, topicId }))
});

export const GLOSSARY = [
  group('phrases', 'Words that change the question', [
    ['At least', 'कम से कम', 'குறைந்தபட்சம்', 'That number or more. “At least 3” allows 3, 4, 5 and so on.', 'inequalities'],
    ['At most', 'अधिक से अधिक', 'அதிகபட்சம்', 'That number or less. “Not more than” means the same.', 'inequalities'],
    ['Respectively', 'क्रमशः', 'முறையே', 'In the same order. “A and B are 4 and 5 respectively” means A is 4 and B is 5.', 'ratio-proportion'],
    ['Increased by / increased to', '20 की वृद्धि / बढ़कर 20', '20 அதிகரித்தது / 20 ஆக அதிகரித்தது', '“By 20” is the size of the change. “To 20” is the new value.', 'percentages'],
    ['Exceeds', 'से अधिक है', 'விட அதிகம்', 'Is more than. “A exceeds B by 5” means A = B + 5.', 'linear-equations'],
    ['Consecutive', 'क्रमागत', 'அடுத்தடுத்த', 'One straight after another: 7, 8, 9. Consecutive even numbers go 6, 8, 10.', 'number-system'],
    ['Distinct', 'अलग-अलग', 'வெவ்வேறான', 'All different, with no repeats.', 'permutations'],
    ['Alternate', 'एकांतर', 'ஒன்றுவிட்டு ஒன்று', 'Every second one: the 1st, 3rd, 5th. “Work on alternate days” means taking turns.', 'time-and-work'],
    ['Approximately', 'लगभग', 'தோராயமாக', 'Close to, not exact. Round the numbers before you calculate.', 'approximation'],
    ['Altogether', 'कुल मिलाकर', 'மொத்தமாக', 'The total of everything.', 'averages'],
    ['Initially', 'प्रारंभ में', 'தொடக்கத்தில்', 'At the start, before anything changed.', 'mixtures-alligation'],
    ['Sufficient', 'पर्याप्त', 'போதுமானது', 'Enough to settle the answer. You need not work the answer out.', 'data-sufficiency']
  ]),
  group('numbers', 'Numbers and fractions', [
    ['Natural number', 'प्राकृत संख्या', 'இயல் எண்', 'A counting number: 1, 2, 3 and so on.', 'number-system'],
    ['Whole number', 'पूर्ण संख्या', 'முழு எண்', 'Zero and the counting numbers: 0, 1, 2, 3.', 'number-system'],
    ['Integer', 'पूर्णांक', 'முழுக்கள்', 'A whole number that may be negative: −2, −1, 0, 1, 2.', 'number-system'],
    ['Prime number', 'अभाज्य संख्या', 'பகா எண்', 'A number above 1 divisible only by 1 and itself. 2 is the only even prime.', 'number-system'],
    ['Composite number', 'भाज्य संख्या', 'பகு எண்', 'A number above 1 that is not prime, such as 9 = 3 × 3.', 'number-system'],
    ['Even / odd', 'सम / विषम', 'இரட்டை / ஒற்றை', 'Even numbers divide by 2 exactly; odd numbers leave 1.', 'number-system'],
    ['Digit', 'अंक', 'இலக்கம்', 'One of the symbols 0 to 9. The number 507 has three digits.', 'number-system'],
    ['Place value', 'स्थानीय मान', 'இடமதிப்பு', 'What a digit is worth where it stands. In 507 the 5 is worth 500.', 'number-system'],
    ['Factor', 'गुणनखंड', 'காரணி', 'A number that divides another exactly. 4 is a factor of 12.', 'factors-multiples'],
    ['Multiple', 'गुणज', 'மடங்கு', 'What you get by multiplying a number: 12 is a multiple of 4.', 'factors-multiples'],
    ['HCF', 'महत्तम समापवर्तक (म.स.)', 'மீப்பெரு பொதுக் காரணி', 'The largest number that divides all the given numbers. Also called the GCD.', 'hcf-lcm'],
    ['LCM', 'लघुत्तम समापवर्त्य (ल.स.)', 'மீச்சிறு பொது மடங்கு', 'The smallest number that all the given numbers divide.', 'hcf-lcm'],
    ['Divisor', 'भाजक', 'வகுத்தி', 'The number you divide by. In 17 ÷ 5 it is 5.', 'remainders'],
    ['Quotient', 'भागफल', 'ஈவு', 'How many whole times the divisor goes in. In 17 ÷ 5 it is 3.', 'remainders'],
    ['Remainder', 'शेषफल', 'மீதி', 'What is left over. In 17 ÷ 5 it is 2.', 'remainders'],
    ['Numerator', 'अंश', 'தொகுதி', 'The top number of a fraction.', 'fractions'],
    ['Denominator', 'हर', 'பகுதி', 'The bottom number of a fraction.', 'fractions'],
    ['Reciprocal', 'व्युत्क्रम', 'தலைகீழி', '1 divided by the number: the reciprocal of 4 is 1/4.', 'fractions'],
    ['Decimal', 'दशमलव', 'தசமம்', 'A number written with a point, such as 0.75.', 'decimals'],
    ['Square root', 'वर्गमूल', 'வர்க்கமூலம்', 'The number that gives this when multiplied by itself: √49 = 7.', 'squares-cubes-roots'],
    ['Cube root', 'घनमूल', 'கனமூலம்', 'The number that gives this when multiplied by itself three times: ∛64 = 4.', 'squares-cubes-roots'],
    ['Exponent', 'घातांक', 'அடுக்கு', 'The small raised number: in 2⁵ it is 5. Also called the index or power.', 'surds-indices']
  ]),
  group('money', 'Ratio, percentage and money', [
    ['Ratio', 'अनुपात', 'விகிதம்', 'How two amounts compare by division. 10 : 15 is 2 : 3.', 'ratio-proportion'],
    ['Proportion', 'समानुपात', 'விகிதசமம்', 'Two equal ratios: 2 : 3 = 10 : 15.', 'ratio-proportion'],
    ['Percentage', 'प्रतिशत', 'சதவீதம்', 'A part out of every 100.', 'percentages'],
    ['Average', 'औसत', 'சராசரி', 'The total shared equally: total ÷ how many.', 'averages'],
    ['Cost price', 'क्रय मूल्य', 'வாங்கிய விலை', 'What the seller paid. Profit and loss percentages are taken on it.', 'profit-loss-discount'],
    ['Selling price', 'विक्रय मूल्य', 'விற்ற விலை', 'What the buyer pays the seller.', 'profit-loss-discount'],
    ['Marked price', 'अंकित मूल्य', 'குறித்த விலை', 'The price on the label. Discount percentages are taken on it.', 'profit-loss-discount'],
    ['Discount', 'छूट', 'தள்ளுபடி', 'The amount taken off the marked price.', 'profit-loss-discount'],
    ['Profit / loss', 'लाभ / हानि', 'இலாபம் / நட்டம்', 'Selling price above cost is profit; below cost is loss.', 'profit-loss-discount'],
    ['Principal', 'मूलधन', 'அசல்', 'The money lent or borrowed, before any interest.', 'simple-interest'],
    ['Rate of interest', 'ब्याज दर', 'வட்டி வீதம்', 'The percentage of the principal charged each period, usually a year.', 'simple-interest'],
    ['Simple interest', 'साधारण ब्याज', 'தனிவட்டி', 'Interest on the principal only, the same every year.', 'simple-interest'],
    ['Compound interest', 'चक्रवृद्धि ब्याज', 'கூட்டுவட்டி', 'Interest on the principal and on the interest already added.', 'compound-interest'],
    ['Amount', 'मिश्रधन', 'மொத்தத் தொகை', 'In interest questions: principal + interest.', 'simple-interest'],
    ['Instalment', 'किस्त', 'தவணை', 'One of several equal payments that clear a loan.', 'compound-interest'],
    ['Depreciation', 'मूल्यह्रास', 'தேய்மானம்', 'The fall in value of a machine or vehicle with age.', 'percentages']
  ]),
  group('rates', 'Work, speed and time', [
    ['Efficiency', 'कार्यक्षमता', 'செயல்திறன்', 'Work done per day or hour. Twice as efficient means half the time.', 'time-and-work'],
    ['Cistern', 'हौज', 'தொட்டி', 'A water tank.', 'pipes-cisterns'],
    ['Speed', 'चाल', 'வேகம்', 'Distance covered in one unit of time.', 'time-speed-distance'],
    ['Relative speed', 'सापेक्ष चाल', 'சார்பு வேகம்', 'How fast the gap between two moving things changes: add speeds if they approach, subtract if one follows.', 'trains'],
    ['Upstream', 'धारा के विरुद्ध', 'நீரோட்டத்திற்கு எதிராக', 'Against the current, so slower.', 'boats-streams'],
    ['Downstream', 'धारा के अनुकूल', 'நீரோட்டத்தின் திசையில்', 'With the current, so faster.', 'boats-streams'],
    ['Leap year', 'अधिवर्ष', 'நெட்டாண்டு', 'A year of 366 days, with a 29 February.', 'calendars']
  ]),
  group('algebra', 'Algebra', [
    ['Variable', 'चर', 'மாறி', 'A letter that stands for a number, such as x.', 'algebraic-expressions'],
    ['Constant', 'अचर', 'மாறிலி', 'A fixed number: in 3x + 5 it is 5.', 'algebraic-expressions'],
    ['Coefficient', 'गुणांक', 'கெழு', 'The number multiplying a variable: in 3x it is 3.', 'algebraic-expressions'],
    ['Expression', 'व्यंजक', 'கோவை', 'Numbers and variables joined by + − × ÷, with no equals sign.', 'algebraic-expressions'],
    ['Equation', 'समीकरण', 'சமன்பாடு', 'Two expressions joined by an equals sign.', 'linear-equations'],
    ['Inequality', 'असमिका', 'அசமன்பாடு', 'Two expressions joined by <, >, ≤ or ≥.', 'inequalities'],
    ['Quadratic equation', 'द्विघात समीकरण', 'இருபடிச் சமன்பாடு', 'An equation whose highest power is x².', 'quadratic-equations'],
    ['Root', 'मूल', 'மூலம்', 'A value of x that makes the equation true.', 'quadratic-equations'],
    ['Polynomial', 'बहुपद', 'பல்லுறுப்புக் கோவை', 'A sum of terms with whole-number powers of x, such as x³ − 2x + 1.', 'polynomials'],
    ['Function', 'फलन', 'சார்பு', 'A rule that gives exactly one output for each input.', 'functions-graphs'],
    ['Arithmetic progression', 'समांतर श्रेढ़ी', 'கூட்டுத் தொடர்வரிசை', 'A list that grows by adding the same number: 3, 7, 11, 15.', 'arithmetic-progression'],
    ['Geometric progression', 'गुणोत्तर श्रेढ़ी', 'பெருக்குத் தொடர்வரிசை', 'A list that grows by multiplying by the same number: 3, 6, 12, 24.', 'geometric-progression'],
    ['Logarithm', 'लघुगणक', 'மடக்கை', 'The power needed: log₂ 8 = 3 because 2³ = 8.', 'logarithms'],
    ['Slope', 'ढाल', 'சாய்வு', 'How steep a line is: rise ÷ run.', 'coordinate-geometry']
  ]),
  group('geometry', 'Shapes and measurement', [
    ['Perimeter', 'परिमाप', 'சுற்றளவு', 'The distance all the way round a shape.', 'perimeter-area'],
    ['Area', 'क्षेत्रफल', 'பரப்பளவு', 'The surface a flat shape covers, in square units.', 'perimeter-area'],
    ['Volume', 'आयतन', 'கன அளவு', 'The space inside a solid, in cubic units.', 'mensuration-3d'],
    ['Surface area', 'पृष्ठीय क्षेत्रफल', 'புறப்பரப்பு', 'The total area of the outside of a solid.', 'mensuration-3d'],
    ['Parallel', 'समांतर', 'இணை', 'Lines that stay the same distance apart and never meet.', 'lines-angles'],
    ['Perpendicular', 'लंब', 'செங்குத்து', 'At a right angle, 90°.', 'lines-angles'],
    ['Acute / obtuse angle', 'न्यून कोण / अधिक कोण', 'குறுங்கோணம் / விரிகோணம்', 'Acute: less than 90°. Obtuse: between 90° and 180°.', 'lines-angles'],
    ['Hypotenuse', 'कर्ण', 'கர்ணம்', 'The longest side of a right-angled triangle, opposite the right angle.', 'triangles'],
    ['Diagonal', 'विकर्ण', 'மூலைவிட்டம்', 'A line joining two corners that are not next to each other.', 'quadrilaterals'],
    ['Similar', 'समरूप', 'வடிவொத்த', 'The same shape, perhaps a different size: equal angles, sides in one ratio.', 'triangles'],
    ['Congruent', 'सर्वांगसम', 'சர்வசம', 'The same shape and the same size.', 'triangles'],
    ['Radius / diameter', 'त्रिज्या / व्यास', 'ஆரம் / விட்டம்', 'Radius: centre to the circle. Diameter: right across, twice the radius.', 'circles'],
    ['Chord', 'जीवा', 'நாண்', 'A straight line joining two points of a circle.', 'circles'],
    ['Tangent', 'स्पर्श रेखा', 'தொடுகோடு', 'A line that touches a circle at one point.', 'circles'],
    ['Arc', 'चाप', 'வில்', 'Part of the circle’s curve.', 'circles'],
    ['Sector', 'त्रिज्यखंड', 'வட்டக்கோணப் பகுதி', 'A slice of a circle between two radii.', 'circles'],
    ['Cylinder', 'बेलन', 'உருளை', 'A solid shaped like a tin or a pipe.', 'mensuration-3d'],
    ['Cone', 'शंकु', 'கூம்பு', 'A solid with a round base and a point.', 'mensuration-3d'],
    ['Sphere', 'गोला', 'கோளம்', 'A ball.', 'mensuration-3d'],
    ['Angle of elevation', 'उन्नयन कोण', 'ஏற்றக்கோணம்', 'How far you look up from the horizontal.', 'heights-distances'],
    ['Angle of depression', 'अवनमन कोण', 'இறக்கக்கோணம்', 'How far you look down from the horizontal.', 'heights-distances']
  ]),
  group('data', 'Counting, chance and data', [
    ['Permutation', 'क्रमचय', 'வரிசை மாற்றம்', 'An arrangement, where order matters.', 'permutations'],
    ['Combination', 'संचय', 'சேர்மானம்', 'A selection, where order does not matter.', 'combinations'],
    ['Probability', 'प्रायिकता', 'நிகழ்தகவு', 'How likely something is, from 0 (never) to 1 (certain).', 'probability'],
    ['Set', 'समुच्चय', 'கணம்', 'A collection of different things.', 'set-theory'],
    ['Union / intersection', 'संघ / सर्वनिष्ठ', 'சேர்ப்பு / வெட்டு', 'Union: in either set or both. Intersection: in both.', 'set-theory'],
    ['Median', 'माध्यिका', 'இடைநிலை அளவு', 'The middle value once the data are in order.', 'mean-median-mode'],
    ['Mode', 'बहुलक', 'முகடு', 'The value that comes most often.', 'mean-median-mode'],
    ['Range', 'परिसर', 'வீச்சு', 'Largest value minus smallest.', 'dispersion'],
    ['Standard deviation', 'मानक विचलन', 'திட்ட விலக்கம்', 'How far values usually lie from the mean.', 'dispersion'],
    ['Frequency', 'बारंबारता', 'நிகழ்வெண்', 'How many times a value occurs.', 'grouped-data'],
    ['Bar graph', 'दंड आलेख', 'பட்டை விளக்கப்படம்', 'A chart that shows each amount as the height of a bar.', 'di-bar-graphs'],
    ['Pie chart', 'वृत्त आलेख', 'வட்ட விளக்கப்படம்', 'A circle cut into slices; the whole circle is 360° or 100%.', 'di-pie-charts']
  ]),
  group('reasoning', 'Reasoning', [
    ['Statement', 'कथन', 'கூற்று', 'A sentence you must take as true, even if it sounds odd.', 'syllogism'],
    ['Conclusion', 'निष्कर्ष', 'முடிவு', 'What must follow from the statements.', 'syllogism'],
    ['Assumption', 'पूर्वधारणा', 'அனுமானம்', 'Something unsaid that the speaker takes for granted.', 'statement-reasoning'],
    ['Clockwise / anticlockwise', 'दक्षिणावर्त / वामावर्त', 'கடிகாரத் திசையில் / எதிர்க் கடிகாரத் திசையில்', 'Turning the way a clock’s hands move, or the opposite way.', 'direction-sense'],
    ['Sibling', 'भाई या बहन', 'உடன்பிறந்தவர்', 'A brother or sister.', 'blood-relations'],
    ['Paternal / maternal', 'पिता की ओर का / माता की ओर का', 'தந்தை வழி / தாய் வழி', 'On the father’s side, or the mother’s side.', 'blood-relations']
  ])
];

/** The languages the glossary gives, with their names as their own readers write them. */
export const GLOSSARY_LANGUAGES = [
  { id: 'hi', label: 'हिन्दी', name: 'Hindi' },
  { id: 'ta', label: 'தமிழ்', name: 'Tamil' }
];

const fold = (text) => text.toLowerCase().normalize('NFC');

/** The groups with only the entries whose term, translation or meaning contains `query`. */
export function searchGlossary(query = '') {
  const needle = fold(query.trim());
  if (!needle) return GLOSSARY;
  return GLOSSARY.map((section) => ({
    ...section,
    entries: section.entries.filter((e) => [e.term, e.hi, e.ta, e.meaning].some((text) => fold(text).includes(needle)))
  })).filter((section) => section.entries.length);
}

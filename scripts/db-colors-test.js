// Tests the spreadsheet's score columns in database-v2.js (no browser): there is no Bolt Score column; Dedup Rating (High / Medium / Low) is worked out
// from Dedup Score (our points) with the same cut-offs as the main script's SCORE_CUT, and is the coloured cell.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const ui = fs.readFileSync(path.join(root, 'Element451-UI-Perfection-v2.user.js'), 'utf8');
const db = fs.readFileSync(path.join(root, 'database-v2.js'), 'utf8');
let failures = 0;
const check = (ok, label) => { console.log((ok ? 'ok   ' : 'FAIL ') + label); if (!ok) failures++; };

const ea = ui.indexOf('// ---- SCORE ENGINE START'), eb = ui.indexOf('// ---- SCORE ENGINE END');
const { SCORE_CUT } = new Function(ui.slice(ea, eb) + '\nreturn { SCORE_CUT };')();
const pa = db.indexOf('    function parsePoints(v)'), pb = db.indexOf('    function recordEntry(dept)');
const ca = db.indexOf('    const DB_COLUMNS = ['), cb = db.indexOf('    // Rows (first = header) -> database entries.');
if (pa < 0 || pb < pa || ca < 0 || cb < ca) { console.error('database-v2.js blocks not found'); process.exit(1); }
const { dbRows, XL_PAINT, DB_COLUMNS } = new Function(db.slice(pa, pb) + '\n' + db.slice(ca, cb) + '\nreturn { dbRows, XL_PAINT, DB_COLUMNS };')();

const col = (k) => DB_COLUMNS.findIndex(c => c.key === k);
const entry = (points, score) => ({ points, score, sparkId1: 'a', sparkId2: 'b', dept: 'UnderGrad', merged: 'N', scanDate: '2026-01-01' });
const paint = (points, key, score) => { const rows = dbRows([entry(points, score)]); return rows[1].paint.get(col(key)); };
const cell = (points, key, score) => dbRows([entry(points, score)])[1][col(key)];

check(DB_COLUMNS.map(c => c.header).slice(0, 2).join('|') === 'Dedup Rating|Dedup Score' && !DB_COLUMNS.some(c => /bolt score/i.test(c.header)), 'the first two columns are Dedup Rating and Dedup Score; there is no Bolt Score column');
check(cell(SCORE_CUT.high, 'rating', 'low') === 'High' && cell(SCORE_CUT.high - 1, 'rating', 'high') === 'Medium', 'the rating is read from the points (' + SCORE_CUT.high + ' High, one less Medium), whatever Bolt said');
check(cell(SCORE_CUT.medium, 'rating') === 'Medium' && cell(SCORE_CUT.medium - 1, 'rating', 'high') === 'Low', 'the rating at the Medium cut-off (' + SCORE_CUT.medium + ') is Medium, one less is Low');
check(cell(0, 'rating') === 'Low' && cell(-38, 'rating') === 'Low', '0 and negative totals are Low');
check(cell('', 'rating', 'high') === '' && cell(undefined, 'rating', 'high') === '', 'no points: the rating is blank (Bolt\'s score is not used)');
check(cell(80, 'points') === '80', 'Dedup Score is the number');
check(paint(SCORE_CUT.high, 'rating') === 'score:high' && paint(SCORE_CUT.medium, 'rating') === 'score:medium' && paint(SCORE_CUT.medium - 1, 'rating') === 'score:low', 'the Dedup Rating cell is green / orange / red by its rating');
check(paint('', 'rating') === undefined, 'no points: not coloured');
check(paint(80, 'points') === undefined, 'the Dedup Score number is plain');
check(XL_PAINT.some(x => x[0] === 'score:high') && XL_PAINT.some(x => x[0] === 'score:medium') && XL_PAINT.some(x => x[0] === 'score:low'), 'the three colours exist');
if (failures) { console.error('\n' + failures + ' check(s) failed'); process.exit(1); }
console.log('all checks passed');

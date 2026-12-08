// Tests the spreadsheet's cell colours in database-v2.js (no browser): the Dedup Score cell is coloured by the rating our points give,
// with the same cut-offs as the main script's SCORE_CUT, and the Bolt Score cell is left plain.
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
const paint = (points, score, key) => { const rows = dbRows([entry(points, score)]); return rows[1].paint.get(col(key)); };

check(paint(SCORE_CUT.high, 'low', 'points') === 'score:high', 'points at the High cut-off (' + SCORE_CUT.high + ') are green, whatever Bolt said');
check(paint(SCORE_CUT.high - 1, 'high', 'points') === 'score:medium', 'one point below High is orange');
check(paint(SCORE_CUT.medium, '', 'points') === 'score:medium', 'points at the Medium cut-off (' + SCORE_CUT.medium + ') are orange');
check(paint(SCORE_CUT.medium - 1, 'high', 'points') === 'score:low', 'one point below Medium is red');
check(paint(0, '', 'points') === 'score:low' && paint(-38, '', 'points') === 'score:low', '0 and negative totals are red');
check(paint('', 'high', 'points') === undefined && paint(undefined, 'high', 'points') === undefined, 'no points: the cell is not coloured');
check(paint(80, 'high', 'score') === undefined && paint(80, 'low', 'score') === undefined, 'the Bolt Score cell is not coloured');
check(XL_PAINT.some(x => x[0] === 'score:high') && XL_PAINT.some(x => x[0] === 'score:medium') && XL_PAINT.some(x => x[0] === 'score:low'), 'the three colours exist');
if (failures) { console.error('\n' + failures + ' check(s) failed'); process.exit(1); }
console.log('all checks passed');

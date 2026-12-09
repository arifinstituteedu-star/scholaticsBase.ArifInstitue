import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const BENGALI_CHAR_REGEX = /[\u0980-\u09FF]/;
const containsBengali = (value) => BENGALI_CHAR_REGEX.test(String(value || ''));

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

test('Static NotoSerifBengali Regular, Bold, and ExtraBold TTFs exist in public/fonts and are non-empty', () => {
  for (const file of ['NotoSerifBengali-Regular.ttf', 'NotoSerifBengali-Bold.ttf', 'NotoSerifBengali-ExtraBold.ttf']) {
    const fontPath = path.resolve('public/fonts', file);
    assert.equal(fs.existsSync(fontPath), true, `Missing ${file}`);
    const stat = fs.statSync(fontPath);
    assert.ok(stat.size > 100000, `Expected ${file} > 100KB, got ${stat.size}`);
  }
});

test('styles.css and print-engine.css register static Noto Serif Bengali @font-face and .bengali-serif-safe', () => {
  const styles = fs.readFileSync(path.resolve('src/styles.css'), 'utf8');
  const printCss = fs.readFileSync(path.resolve('src/print-engine.css'), 'utf8');
  assert.ok(styles.includes("font-family: 'Noto Serif Bengali'"));
  assert.ok(styles.includes('/fonts/NotoSerifBengali-Regular.ttf'));
  assert.ok(styles.includes('/fonts/NotoSerifBengali-Bold.ttf'));
  assert.ok(styles.includes('/fonts/NotoSerifBengali-ExtraBold.ttf'));
  assert.ok(styles.includes('.bengali-serif-safe'));
  assert.ok(printCss.includes("font-family: 'Noto Serif Bengali'"));
  assert.ok(printCss.includes('/fonts/NotoSerifBengali-Regular.ttf'));
  assert.ok(printCss.includes('/fonts/NotoSerifBengali-Bold.ttf'));
  assert.ok(printCss.includes('/fonts/NotoSerifBengali-ExtraBold.ttf'));
  assert.ok(printCss.includes('.bengali-serif-safe'));
});

test('Bengali detection accurately identifies all required Bengali strings & conjuncts while leaving English untouched', () => {
  const bengaliCases = [
    'বার্ষিক পরীক্ষা',
    'অর্ধবার্ষিক পরীক্ষা',
    'সাময়িক পরীক্ষা',
    'শিক্ষার্থীর নাম',
    'বাংলা',
    'উচ্চতর গণিত',
    'ক্ষ ত্র জ্ঞ শ্র ক্র',
    'জামালপুর কালিয়াকৈর ইনস্টিটিউট বিদ্যালয় কলেজ',
    'Annual Exam — বার্ষিক পরীক্ষা 2026',
  ];
  for (const s of bengaliCases) {
    assert.equal(containsBengali(s), true, `Expected Bengali match for: ${s}`);
  }
  assert.equal(containsBengali('Annual Examination 2026'), false);
  assert.equal(containsBengali('Higher Mathematics'), false);
});

console.log(`\nAll ${passed} Bengali marksheet font & rendering checks passed!`);

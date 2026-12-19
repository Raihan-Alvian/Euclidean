// test
const assert = require('node:assert');
const A = require('../assets/js/algoritma.js');

for (const [a, b, fpb] of [[48, 18, 6], [19360, 10681, 11], [7, 0, 7], [0, 7, 7], [1, 1, 1], [832040, 514229, 1]]) {
  assert.strictEqual(A.fpbIteratif(a, b), fpb, `iteratif ${a},${b}`);
  assert.strictEqual(A.fpbRekursif(a, b), fpb, `rekursif ${a},${b}`);
}
for (let i = 0; i < 10000; i++) {
  const a = Math.floor(Math.random() * 1e9), b = Math.floor(Math.random() * 1e9);
  assert.strictEqual(A.fpbIteratif(a, b), A.fpbRekursif(a, b));
}

assert.deepStrictEqual(A.operan('terburuk', 10), [8, 5]);
assert.deepStrictEqual(A.operan('terburuk', 1), [1, 1]);
assert.deepStrictEqual(A.operan('terbaik', 7), [7, 7]);
assert.deepStrictEqual(A.operan('data', 3, 'ABA', 3), [2, 1, 2, 0, 1, 0]);

assert.strictEqual(A.jejakIteratif(8, 5).langkah.length, 4);
assert.strictEqual(A.jejakIteratif(8, 5).fpb, 1);
assert.deepStrictEqual(A.jejakIteratif(1071, 462).langkah, [[1071, 462, 147], [462, 147, 21], [147, 21, 0]]);

console.log('okayy chuy');

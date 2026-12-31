// Çizimlerin hâli: sınırlar, verisiz koşucu, ara ve kötü gün geriletmez.   Çalıştır: node test/durum.js
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app'), durum = require(SRC + '/ekip/durum.js'), AY = require(SRC + '/ekip/ayar.js').durum, assert = require('assert');
assert.deepStrictEqual(durum({}), { hoca: 1, yuk: 1, beden: 1, gelisim: 1, uyku: 2, gece: 1 }); // yeni kullanıcı: suçlayan hâl yok
const uzun = { dakika: [...Array(8).fill(160)], tamam: 12, kosu: 150, dusus: 4 }, a = durum(uzun), b = durum({ ...uzun, dakika: [...uzun.dakika, 0, 0, 0, 0, 0, 0] });
assert.deepStrictEqual([a.hoca, a.yuk, a.beden, a.gelisim], [3, 3, 4, 2]); assert.deepStrictEqual(a, b); // altı haftalık ara hiçbir şeyi geriletmez
for (const [avg7, bek] of [[6.4, 1], [6.8, 2], [7.1, 3], [7.4, 4]]) assert.strictEqual(durum({ uyku: { avg7, avg60: 7.3 } }).uyku, bek);
const R = (kapsam, fren = null) => ({ raporlar: [{ kim: 'gece', yon: -1, kapsam, fren }] }); assert.deepStrictEqual([durum(R('gun')).gece, durum(R('hafta')).gece, durum(R('gun', 'dinlen')).gece], [2, 3, 3]);
for (const k in AY) assert(AY[k].every((x, i) => !i || x > AY[k][i - 1]), k);
// her hâlin çizimi var, katmanların iki boyu da depoda, tabloda olmayan çizim dosyası kalmamış
const fs = require('fs'), CZ = require(SRC + '/ekip/cizim.js'), HAL = { hoca: 5, uyku: 4, gece: 3, yuk: 4, beden: 5, gelisim: 3 }, kul = new Set;
for (const k in HAL) { assert.strictEqual(CZ[k].length, HAL[k], k); if (AY[k]) assert.strictEqual(AY[k].length + 1, HAL[k], k); for (const h of CZ[k]) for (const [ad] of h) for (const b of ['', 'b']) kul.add('e-' + ad + b + '.webp'); }
assert.deepStrictEqual(fs.readdirSync(SRC + '/medya').filter(f => /^e-.*webp$/.test(f)).sort(), [...kul].sort());
console.log('durum tamam');

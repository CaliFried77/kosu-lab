// Tüm testleri sırayla çalıştırır; biri bile kırmızıysa çıkış kodu 1.   Çalıştır: node test/all.js
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const tests = fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && f !== 'all.js' && f !== 'esik-kosucu.js').sort(), bad = [];
for (const f of tests) {
  const t0 = Date.now(), r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8', timeout: 300e3, env: { ...process.env, TZ: 'Europe/Istanbul' } });
  const ok = r.status === 0, out = (r.stdout + r.stderr).trim().split('\n');
  console.log((ok ? 'GEÇTİ  ' : 'KALDI  ') + f.padEnd(12) + ((Date.now() - t0) / 1000).toFixed(1).padStart(5) + ' sn  ' + out[out.length - 1].slice(0, 90));
  if (!ok) { bad.push(f); console.log(out.slice(-15).map(l => '    ' + l).join('\n')); }
}
console.log(bad.length ? '\n' + bad.length + '/' + tests.length + ' test kaldı: ' + bad.join(', ') : '\n' + tests.length + ' testin hepsi geçti');
process.exit(bad.length ? 1 : 0);

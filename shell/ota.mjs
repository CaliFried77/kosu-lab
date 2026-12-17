// Telefona yeniden kurmadan güncelleme yayınlar: www'yi üretir (kaynak ../app), zip'ler, bu deponun köküne koyup main'e gönderir.
// Kullanım (shell/ içinden, main dalında, testler geçtikten sonra): npm run ota   |   yalnız yerel paket: OTA_NOPUSH=1 npm run ota
// KOSU_VER yüklü sürümden büyük olmalı (eklenti sürümleri karşılaştırır), ör. KOSU_VER=2026.1217.1200
import fs from 'node:fs'; import path from 'node:path'; import {execSync} from 'node:child_process'; import {createHash, createPrivateKey, createPublicKey, sign, verify} from 'node:crypto';
const REPO = path.resolve(process.env.OTA_REPO || '..'), sh = (c, o = {}) => execSync(c, {stdio: 'inherit', ...o});
if (!fs.existsSync(REPO + '/.git')) throw new Error('Depo yok: ' + REPO);
const branch = execSync(`git -C ${REPO} rev-parse --abbrev-ref HEAD`, {encoding: 'utf8'}).trim();
if (!process.env.OTA_NOPUSH && branch !== 'main') throw new Error('OTA yalnız main dalından yayınlanır (şu an: ' + branch + ')');
sh('node build-www.mjs');
const ver = fs.readFileSync('www/VERSION', 'utf8').trim(), file = `bundle-${ver}.zip`;
for (const f of fs.readdirSync(REPO)) if (/^bundle-.*\.zip$/.test(f)) fs.rmSync(`${REPO}/${f}`);
sh(`zip -qr ${REPO}/${file} .`, {cwd: 'www'}); // index.html zip'in kökünde olmalı
const sha256 = createHash('sha256').update(fs.readFileSync(`${REPO}/${file}`)).digest('hex');
// 6 İmza: özel anahtar depoda değil (OTA_KEY, varsayılan proje dosyaları); update.js'teki açık anahtarla doğrulanır
const key = createPrivateKey(fs.readFileSync(process.env.OTA_KEY || '/mnt/project-files/kosu-app-apk/ota-key.pem')), msg = Buffer.from(ver + '\n' + file + '\n' + sha256);
const sig = sign('sha256', msg, {key, dsaEncoding: 'ieee-p1363'}).toString('base64');
const PUB = /const PUB = '([^']+)'/.exec(fs.readFileSync('update.js', 'utf8'))[1];
if (!verify('sha256', msg, {key: createPublicKey({key: Buffer.from(PUB, 'base64'), format: 'der', type: 'spki'}), dsaEncoding: 'ieee-p1363'}, Buffer.from(sig, 'base64'))) throw new Error('OTA anahtarı update.js\'teki açık anahtarla eşleşmiyor');
fs.writeFileSync(`${REPO}/version.json`, JSON.stringify({version: ver, file, sha256, sig}) + '\n');
if (process.env.OTA_NOPUSH) { console.log('yerel paket hazır:', ver); process.exit(0); }
sh(`git -C ${REPO} add -A && git -C ${REPO} commit -qm "Sürüm ${ver}" && git -C ${REPO} -c push.negotiate=true push -q origin HEAD:main`);
console.log('yayınlandı:', ver);

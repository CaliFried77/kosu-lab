// Telefona yeniden kurmadan güncelleme yayınlar: www'yi üretir (kaynak ../app), zip'ler, bu deponun köküne koyup main'e gönderir.
// Kullanım (shell/ içinden, main dalında, testler geçtikten sonra): npm run ota   |   yalnız yerel paket: OTA_NOPUSH=1 npm run ota
// KOSU_VER yüklü sürümden büyük olmalı (eklenti sürümleri karşılaştırır), ör. KOSU_VER=2026.1217.1200
import fs from 'node:fs'; import path from 'node:path'; import {execSync} from 'node:child_process'; import {createHash} from 'node:crypto';
const REPO = path.resolve(process.env.OTA_REPO || '..'), sh = (c, o = {}) => execSync(c, {stdio: 'inherit', ...o});
if (!fs.existsSync(REPO + '/.git')) throw new Error('Depo yok: ' + REPO);
const branch = execSync(`git -C ${REPO} rev-parse --abbrev-ref HEAD`, {encoding: 'utf8'}).trim();
if (!process.env.OTA_NOPUSH && branch !== 'main') throw new Error('OTA yalnız main dalından yayınlanır (şu an: ' + branch + ')');
sh('node build-www.mjs');
const ver = fs.readFileSync('www/VERSION', 'utf8').trim(), file = `bundle-${ver}.zip`;
for (const f of fs.readdirSync(REPO)) if (/^bundle-.*\.zip$/.test(f)) fs.rmSync(`${REPO}/${f}`);
sh(`zip -qr ${REPO}/${file} .`, {cwd: 'www'}); // index.html zip'in kökünde olmalı
const sha256 = createHash('sha256').update(fs.readFileSync(`${REPO}/${file}`)).digest('hex');
fs.writeFileSync(`${REPO}/version.json`, JSON.stringify({version: ver, file, sha256}) + '\n');
if (process.env.OTA_NOPUSH) { console.log('yerel paket hazır:', ver); process.exit(0); }
sh(`git -C ${REPO} add -A && git -C ${REPO} commit -qm "Sürüm ${ver}" && git -C ${REPO} -c push.negotiate=true push -q origin HEAD:main`);
console.log('yayınlandı:', ver);

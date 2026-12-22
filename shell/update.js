// Telefona yeniden kurmadan güncelleme: GitHub'daki version.json daha yeni bir paket gösterirse indirir.
// Yeni paket uygulama arka plana geçince ya da "Yenile"ye basınca devreye girer; açılmazsa eklenti eski sürüme döner.
(() => {
  const VER = '__VER__', BASE = 'https://raw.githubusercontent.com/CaliFried77/kosu-lab/main/';
  // 6 İmzalı OTA: version.json'daki sürüm, dosya ve SHA-256 bu açık anahtarın özel eşiyle (ECDSA P-256) imzalı olmalı. Özel anahtar yalnız
  // proje dosyalarında (kosu-app-apk/ota-key.pem), depoda yok: GitHub hesabı ele geçse bile imzasız paket telefona kurulmaz.
  const PUB = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAErxdbqsS2adhJhaNuEtzwQpgimID15JGgNLDPnVDr6X1VKYPo/uJI3slPoLVkeATyu4p9KS9C0/m3HouQW+UFxw==';
  const b64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const signed = async (version, file, sha256, sig) => {
    if (!sig || !crypto.subtle) return false;
    try { const k = await crypto.subtle.importKey('spki', b64(PUB), {name: 'ECDSA', namedCurve: 'P-256'}, false, ['verify']);
      return await crypto.subtle.verify({name: 'ECDSA', hash: 'SHA-256'}, k, b64(sig), new TextEncoder().encode(version + '\n' + file + '\n' + sha256)); } catch (e) { return false; }
  };
  const U = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.CapacitorUpdater;
  if (!U) return;
  // app.js ilk çizim hatasız bitince çağırır; 10 sn içinde çağrılmazsa paket bozuk sayılıp önceki sürüme dönülür
  window.appReady = () => { if (!window.appReady.done) { window.appReady.done = 1; U.notifyAppReady(); } };
  let pending = null;
  const note = () => {
    if (document.getElementById('updNote')) return;
    const b = document.createElement('button');
    b.id = 'updNote'; b.type = 'button'; b.textContent = 'Yeni sürüm hazır · yenile';
    b.style.cssText = 'position:fixed;left:16px;right:16px;max-width:360px;margin:0 auto;bottom:calc(80px + max(env(safe-area-inset-bottom), var(--safe-area-inset-bottom, 0px)));z-index:15;background:var(--brand-fill);color:var(--on-deep);box-shadow:4px 4px 0 var(--edge)';
    b.onclick = () => U.set({id: pending.id});
    document.body.appendChild(b);
  };
  const check = async () => {
    if (pending) return note();
    try {
      const r = await fetch(BASE + 'version.json?t=' + Date.now(), {cache: 'no-store'});
      if (!r.ok) return say('denetlenemedi (' + r.status + ')');
      const {version, file, sha256, sig} = await r.json();
      // 9.5 yalnız daha yeni sürüm kurulur: imzalı ama eski bir paket geri yüklenemez (sürüm YYYY.AAGG.SSDD, parça parça sayı)
      const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
      if (!version || !newer(version, VER)) return say('güncel');
      if (!await signed(version, file, sha256, sig)) return say('yeni sürüm ' + version + ' imzasız ya da imzası geçersiz, kurulmadı');
      say('yeni sürüm ' + version + ' indiriliyor');
      pending = await U.download({url: BASE + file, version, checksum: sha256}); // eklenti 9 sağlama toplamı olmadan indirmez
      say('yeni sürüm ' + version + ' hazır, yeniden açınca geçer');
      await U.next({id: pending.id});
      note();
    } catch (e) { say('güncelleme hatası: ' + (e && e.message || e)); }
  };
  let state = 'denetleniyor';
  const say = t => { state = t; const p = document.getElementById('updState'); if (p) p.textContent = 'Uygulama sürümü ' + VER + ' · ' + t; };
  const ver = () => { const s = document.getElementById('stravaReset'); if (s) { s.insertAdjacentHTML('afterend', '<p id="updState" style="opacity:.6;font-size:12px;margin-top:8px"></p>'); say(state); } };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ver) : ver();
  setTimeout(check, 3000); // açılıştaki Strava senkronunun önünü kesmesin
  Capacitor.Plugins.App.addListener('resume', check);
})();

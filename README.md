# K.A.U · Koşu analiz uygulaması (eski adıyla Koşu Lab)

Strava verinden çalışan, kişisel bir koşu antrenörü. Android uygulaması, Türkçe.

![Karakter: dayanıklılık, dengeli ve güç tipi koşucu](docs/karakter.png)

K.A.U bütün koşularını okur ve sana özel bir model kurar. Genel formüller yerine senin nabız–hız ilişkini, eşiğini ve dayanıklılığını kendi verinden hesaplar. Bunları bir oyun karakteri kartı gibi gösterir. Yapay zekâ kullanmaz: antrenör notları kurallardan ve senin sayılarından üretilir.

## Neler var?

- **Karakter:** Altı stat (aerobik motor, eşik, dayanıklılık, sürat, verimlilik, kondisyon), seviye ve koşucu sınıfı. Koşan figürün görünüşü antrenmanından değişir: kas yapısı lif eğiliminden, adım hızı gerçek kadansından, duruşu yorgunluğundan gelir.
- **Antrenör:** Günün antrenmanı, kısa bir antrenör notu, haftalık plan, ara verme etkisi ve hedef yarış planı. Bir önceki tavsiyeye uyup uymadığını da hatırlar.
- **Koşular:** Her koşu için harita, kilometre bölümleri, nabız bölgeleri ve aynı rotadaki koşularla karşılaştırma.
- **Hava durumu:** Rüzgârın rotana etkisi ve koşu için en uygun saat.
- **Analiz:** Modelin ne kadar doğru olduğu kendi verinle sınanır: nabız tahmini hatası, eşik nabzının üç yöntemle karşılaştırması, yarış tahminlerinin geri testi.
- **Bildirim:** Antrenör koşudan önce planı, koşun Strava'ya düşünce yorumunu, ertesi gün de sorusunu telefonuna gönderir. Dinlenme günlerinde susar.
- **Ana ekran widget'ları:** Tebeşirle çizili üç widget: ortasında genel puanın yazan kurdeleli madalya, koşu derecen ve seviyen. Değerler değişince kendiliğinden güncellenir, renkleri uygulamanın görünümüne uyar (Ayarlar (sağ üstteki dişli) > "Ana ekran widget'ları").
- **Toparlanma (isteğe bağlı):** Saatinin gece ölçtüğü uyku, dinlenik nabız ve (varsa) HRV Intervals.icu'dan okunur; koşular yine Strava'dan gelir. Sabah nabzının 7 günlük eğilimi, uyku borcun ve düzenin, koşunun bitiş saatinin uykuna etkisi, kendi verinden toparlanma süren (sert koşudan sonra sabah nabzın kaç gün yüksek kalıyor) ve uykunun/sabah nabzının koşu nabzına etkisi güven aralığıyla hesaplanır. Toparlanma eksikse günün sert antrenmanı kolaya çevrilir.

Her sayının yanındaki (?) işareti, o sayının nasıl hesaplandığını ve kaynağını açar.

## Kurulum

1. [**kosu-lab.apk** dosyasını indir](https://github.com/CaliFried77/kosu-lab/raw/main/apk/kosu-lab.apk) (sürüm 1.15) ve telefonda aç. Android "bilinmeyen kaynaklardan yükleme" izni isteyebilir.
2. Strava'ya bağlanmak için kendi (ücretsiz) Strava API uygulamanı oluştur. Bir kez yapılır:
   - [strava.com/settings/api](https://www.strava.com/settings/api) sayfasında bir uygulama oluştur. Ad ve web sitesi alanlarına istediğini yazabilirsin.
   - **Authorization Callback Domain** alanına `localhost` yaz.
   - Sayfadaki **Client ID** ve **Client Secret** değerlerini uygulamanın ilk açılış ekranına gir.

3. (İsteğe bağlı) Uyku ve dinlenik nabız için ücretsiz bir [Intervals.icu](https://intervals.icu) hesabı aç ve Huawei Health'e bağla ([rehber](https://www.intervals.icu/integrations/huawei/)). Sonra intervals.icu → Settings → Developer Settings'teki sporcu kimliğini ve API key'i uygulamada Ayarlar (sağ üstteki dişli) > "Huawei verisi" bölümüne gir. Garmin, Polar, Oura gibi Intervals.icu'ya bağlanan başka saatler de aynı yoldan çalışır.

Her kullanıcı kendi Strava uygulamasını kullandığı için verin yalnız senin telefonunla Strava arasında kalır. Uygulamanın sunucusu yoktur.

Güncellemeler uygulama içinden gelir: yeni sürüm hazır olunca ekranda "Yeni sürüm hazır · yenile" düğmesi çıkar. Yeniden kurulum yalnızca yeni bir telefon izni ya da yerel özellik gerektiğinde gerekir.

## Gizlilik

- Koşu verilerin, Strava anahtarların ve ayarların yalnızca telefonunda saklanır.
- Uygulama yalnızca şu adreslere bağlanır: Strava (koşuların), Intervals.icu (isteğe bağlı, uyku ve dinlenik nabız), Open-Meteo (hava durumu), OpenStreetMap ve CARTO (harita) ve bu depo (güncellemeler, açılıştaki hareketli sahne).

## Hesaplar ve kaynaklar

| Ne | Nasıl |
|---|---|
| VO2max | Daniels & Gilbert (1979) VDOT denklemleri, en iyi eforlarından |
| Eşik | Kritik hız (Monod & Scherrer 1965; Jones ve ark. 2019), MLSS ≈ %95 CS |
| Eşik nabzı (LTHR) | Kişisel nabız–hız modeli, Friel saha testi penceresi ve en sert 25–70 dk koşu |
| Nabız bölgeleri | Friel, LTHR yüzdeleri |
| Verimlilik derecesi | Nabız aralığının %75'indeki hız (Karvonen), aynı zorlukta dünya düzeyindeki hıza oranla: WMA 10K standardı, %HRR → %VO2R (Swain 1998) |
| Antrenman yükü | Banister TRIMP; fitness / yorgunluk / form (CTL 42 gün, ATL 7 gün) |
| Yarış tahmini | Daniels eşdeğeri ve kişisel dayanıklılık eğimi (mesafe uzadıkça VDOT kaybı) |
| Nabız kayması | Friel aerobik ayrışma (Pa:HR), en az 40 dakikalık sabit koşular |
| İnterval | Tekrarlar saniye saniye hızdan (iki kümeli eşik); aralar kadansla yürüyüş ya da koşu (140 adım/dk, Chase ve ark. 2023); ara nabzı kişisel modelin beklentisiyle karşılaştırılır. İnterval koşusunun ortalama nabzı modele girmez |
| Ara verme | Coyle 1984, 1986; Houmard 1992; Mujika & Padilla 2000; ve kendi verinle karşılaştırma |
| Toparlanma | Dinlenik nabız eğilimi (Buchheit 2014), HRV ln(RMSSD) (Kiviniemi 2007; Plews 2012), uyku ≥ 7 sa (Watson 2015; Van Dongen 2003; Milewski 2014), koşu sonrası toparlanma süresi (Stanley 2013), uyku borcu (Rajdev 2013; Ramakrishnan 2016), uyku düzeni (Huang 2020), koşunun bitiş saati ve uyku (Leota 2025), uyku ve dinlenik nabız (Reichenberger 2023), uyku/sabah nabzı → koşu nabzı (Pearson r, Fisher %95 aralığı) |
| Yük çeşitliliği | Foster (1998) monotonluk ve zorlanma |
| Rüzgâr | Pugh (1971) hava direnci, logaritmik rüzgâr profili |

**Sınırlar:** En iyi eforlar çoğunlukla antrenman koşularından gelir. Bir yarış ya da test koşusu değerleri keskinleştirir. "Lif eğilimi" bir biyopsi değildir; antrenman yoğunluğundan çıkarılan bir eğilimdir. Uygulama tıbbi bir araç değildir.

## Geliştirme

- `app/`: uygulamanın kendisi (HTML ve JavaScript, derleme adımı yok). `model.js` saf koşu bilimi, `coach.js` kişisel model ve antrenör, `data.js` Strava / Open-Meteo bağlantısı, `app.js` arayüz, `runner.js` koşan figür.
- `shell/`: Capacitor Android kabuğu. Derlemek için Node, JDK 21 ve Android SDK gerekir:
  ```
  cd shell && npm ci && KOSU_SRC=../app npm run apk
  ```
  Kendi imza anahtarınla imzalamak için `shell/android/keystore.properties` dosyası oluştur. Bu dosya ve anahtar depoda yoktur.
- `test/`: Fizyolojisi bilinen sentetik koşucularla model testleri (`synth`, `profile`, `detr`, `well`, `events`, `trend`) ve uygulamanın açılış/bağlantı testi (`boot`, Playwright gerekir; yoksa atlanır). Her değişiklikten sonra hepsi geçmeli; tek komutla:
  ```
  node test/all.js
  ```
- Kök dizindeki `version.json` ve `bundle-*.zip` dosyaları, uygulamanın kendini güncellemek için okuduğu paketlerdir. Yeni paketi `shell/` içinden `npm run ota` üretir ve gönderir (yalnız `main` dalında).

## Lisans

[MIT](LICENSE)

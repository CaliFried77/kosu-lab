<p align="center"><img src="docs/simge.png" width="112" alt="K.A.U simgesi: tebeşirle çizilmiş altıgen madalya"></p>

<h1 align="center">K.A.U</h1>

<p align="center"><b>Koşu Analiz Uygulaması.</b> Strava koşularını okuyan, seni tanıdıkça planını sana göre kuran kişisel koşu antrenörü.<br>Android, Türkçe, açık kaynak.</p>

<p align="center"><a href="https://github.com/CaliFried77/kosu-lab/raw/main/apk/kosu-lab.apk"><b>Uygulamayı indir (APK 1.16)</b></a> · <a href="#kurulum">Kurulum</a> · <a href="#hesaplar-ve-kaynaklar">Hesaplar ve kaynaklar</a></p>

<p align="center">
  <a href="docs/karakter.webp"><img src="docs/karakter.webp" width="24%" alt="Karakter ekranı, gece: altı statın altıgeni, genel puan ve seviye"></a>
  <a href="docs/antrenor.webp"><img src="docs/antrenor.webp" width="24%" alt="Antrenör ekranı: bugünün koşusu"></a>
  <a href="docs/ekip.webp"><img src="docs/ekip.webp" width="24%" alt="Antrenör ekibi: Kheiron kararı söylüyor, Eir soru soruyor"></a>
  <a href="docs/toparlanma.webp"><img src="docs/toparlanma.webp" width="24%" alt="Toparlanma: HRV grafiği"></a>
</p>

K.A.U bütün koşularını okur ve hangi hızda nabzının kaç olduğunu, eşiğini ve dayanıklılığını senin verinden öğrenir. Sonucu bir oyun karakterinin kartı gibi gösterir, her gün de ne koşacağını söyler. Antrenörün sözlerini yapay zekâ yazmaz; hepsi kurallardan ve senin sayılarından çıkar.

## Neler var?

**Karakter.** Altı stat, genel puan, koşu derecesi (F'den S'ye), seviye ve koşucu sınıfı. Doğum yılını yazınca derecen, yaşına göre dünya düzeyiyle karşılaştırılarak bulunur.

**Antrenör.** Bugünün koşusu, haftanın planı, hedef yarış ve ara verdiysen dönüş yolu. Plan uykuna, yorgunluğuna ve söylediklerine göre değişir.

**Antrenör ekibi.** Ayarlar'dan "Yeni ekip" seçilince beş antrenör ayrı ayrı bakar, kararı Kheiron verir:

| Antrenör | Neye bakar? |
|---|---|
| Kheiron | Hepsini dinler, bugünkü koşuya karar verir |
| Hypnos | Uykuna |
| Maat | Gece nabzına ve HRV'ne |
| Atlas | Ne kadar koştuğuna ve bacaklarının buna alışıp alışmadığına |
| Eir | Senin söylediklerine: ağrı, yorgunluk, hastalık, keyif |
| Atalanta | Aynı hızda nabzının düşüp düşmediğine |

Eir sana kısa sorular sorar ve öğrendiklerini defterine yazar. Yanlış bir şey görürsen dokunup düzeltirsin. Aynı düzende o günün koşusuna göre ne yiyebileceğini anlatan bir beslenme kartı da açılır.

**Koşular.** Her koşunun haritası, kilometreleri, nabız bölgeleri ve antrenör yorumu. İntervalde tekrarları ve araları kendisi bulur, benzer koşularınla karşılaştırır.

**Hava.** Rüzgârın rotana etkisi ve koşmak için en uygun saat.

**Analiz.** Model, antrenman yükü, gelişim, toparlanma ve uyku. Modelin tahminleri senin geçmiş koşularınla sınanır, ne kadar yanıldığı da yazar.

**Telefonunda.** Koşudan önce plan, koşudan sonra yorum bildirimi; ana ekran için üç widget; bir antrenöre gösterebileceğin PDF raporu; gece ve gündüz görünümü.

<p align="center">
  <a href="docs/gunduz.webp"><img src="docs/gunduz.webp" width="24%" alt="Karakter ekranı, gündüz"></a>
  <a href="docs/hafta.webp"><img src="docs/hafta.webp" width="24%" alt="Bu haftanın planı"></a>
  <a href="docs/kosu.webp"><img src="docs/kosu.webp" width="24%" alt="Bir koşunun sayfası ve antrenör yorumu"></a>
  <a href="docs/yuk.webp"><img src="docs/yuk.webp" width="24%" alt="Antrenman yükü ve form"></a>
</p>

<p align="center"><sub>Görüntülerdeki koşucu ve bütün sayılar uydurmadır.</sub></p>

## Kurulum

Android 8 ya da üstü gerekir.

1. **[kosu-lab.apk](https://github.com/CaliFried77/kosu-lab/raw/main/apk/kosu-lab.apk)** dosyasını telefonuna indir ve aç. Android, bilinmeyen kaynaklardan yükleme izni isteyebilir.
2. **Strava'yı bağla.** Bunun için kendi Strava API uygulamanı bir kez oluşturman gerekir. Strava, 2026'dan beri bunu yalnız ücretli aboneliği olan hesaplara açıyor ([Strava'nın açıklaması](https://developers.strava.com/docs/getting-started/)).
   - [strava.com/settings/api](https://www.strava.com/settings/api) sayfasında bir uygulama oluştur. Ad ve web sitesi alanlarına istediğini yazabilirsin.
   - **Authorization Callback Domain** alanına `localhost` yaz.
   - Sayfadaki **Client ID** ve **Client Secret** değerlerini K.A.U'nun ilk açılış ekranına gir.
3. **Uyku ve dinlenik nabzı bağla (istersen).** Ücretsiz bir [Intervals.icu](https://intervals.icu) hesabı aç ve saatinin uygulamasını oraya bağla ([Huawei için anlatım](https://www.intervals.icu/integrations/huawei/)). Sonra Intervals.icu'da Settings › Developer Settings sayfasındaki API key'i K.A.U'da Ayarlar › "Huawei verisi" bölümüne yapıştır. Huawei gece HRV'sini göndermez; istersen sabahları kendin yazarsın.

Güncellemeler uygulamanın içinden gelir. Yeni APK kurmak yalnız telefona ait bir özellik değişince gerekir.

## Gizlilik

K.A.U'nun sunucusu yoktur. Koşuların, sağlık kayıtların, anahtarların ve ayarların telefonunda durur. Uygulama yalnız şu adreslere bağlanır:

- **Strava:** koşuların
- **Intervals.icu:** bağladıysan uykun ve dinlenik nabzın
- **Open-Meteo:** hava tahmini ve hava kalitesi
- **OpenStreetMap (Overpass sunucuları):** harita
- **GitHub (bu depo):** güncellemeler ve ana ekrandaki hareketli sahne

## Hesaplar ve kaynaklar

Uygulamada sayıların yanındaki (?) işareti, o sayının nasıl bulunduğunu açar.

<details>
<summary><b>Bütün yöntemler ve dayandıkları araştırmalar</b></summary>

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

</details>

**Sınırlar:** En iyi eforlar çoğunlukla antrenman koşularından gelir. Bir yarış ya da test koşusu değerleri keskinleştirir. "Lif eğilimi" bir biyopsi değildir; antrenman yoğunluğundan çıkarılan bir eğilimdir. Uygulama tıbbi bir araç değildir.

## Geliştirme

- `app/`: uygulamanın kendisi (HTML ve JavaScript, derleme adımı yok). `model.js` saf koşu bilimi, `coach.js` kişisel model ve antrenör, `data.js` Strava / Open-Meteo bağlantısı, `app.js` arayüz, `runner.js` koşan figür, `ekip/` antrenör ekibi ve Eir'in soruları.
- `shell/`: Capacitor Android kabuğu. Derlemek için Node, JDK 21 ve Android SDK gerekir:
  ```
  cd shell && npm ci && KOSU_SRC=../app npm run apk
  ```
  Kendi imza anahtarınla imzalamak için `shell/android/keystore.properties` dosyası oluştur. Bu dosya ve anahtar depoda yoktur.
- `sahne/`: ana ekrandaki koşu ve antrenör sahnesinin Blender kaynağı.
- `test/`: Fizyolojisi bilinen uydurma koşucularla model testleri, antrenör testleri ve tarayıcıda açılan ekran testleri (bunlar için Playwright gerekir). Her değişiklikten sonra hepsi geçmeli; tek komutla:
  ```
  node test/all.js
  ```
- Kök dizindeki `version.json` ve `bundle-*.zip` dosyaları, uygulamanın kendini güncellemek için okuduğu paketlerdir. Yeni paketi `shell/` içinden `npm run ota` üretir ve gönderir (yalnız `main` dalında).

## Lisans

[MIT](LICENSE)

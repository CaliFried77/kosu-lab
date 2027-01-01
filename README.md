<p align="center"><img src="docs/simge.png" width="112" alt="K.A.U simgesi: tebeşirle çizilmiş altıgen madalya"></p>

<h1 align="center">K.A.U</h1>

<p align="center"><b>Koşu Analiz Uygulaması.</b> Koşularını saatinden okuyan, seni tanıdıkça planını sana göre kuran kişisel koşu antrenörü.<br>Android, Türkçe, açık kaynak.</p>

<p align="center"><a href="https://github.com/CaliFried77/kosu-lab/raw/main/apk/kosu-lab.apk"><b>Uygulamayı indir (APK 1.17)</b></a> · <a href="#kurulum">Kurulum</a> · <a href="#hangi-saatlerle-çalışır">Saatler</a> · <a href="#hesaplar-ve-kaynaklar">Hesaplar ve kaynaklar</a></p>

<p align="center">
  <a href="docs/karakter.webp"><img src="docs/karakter.webp" width="24%" alt="Karakter ekranı, gece: altı statın altıgeni, genel puan ve seviye"></a>
  <a href="docs/antrenor.webp"><img src="docs/antrenor.webp" width="24%" alt="Antrenör ekranı: bugünün koşusu"></a>
  <a href="docs/ekip.webp"><img src="docs/ekip.webp" width="24%" alt="Antrenör ekibi: Kheiron kararı söylüyor, Eir soru soruyor"></a>
  <a href="docs/toparlanma.webp"><img src="docs/toparlanma.webp" width="24%" alt="Toparlanma: HRV grafiği"></a>
</p>

K.A.U bütün koşularını okur ve hangi hızda nabzının kaç olduğunu, eşiğini ve dayanıklılığını senin verinden öğrenir. Sonucu bir oyun karakterinin kartı gibi gösterir, her gün de ne koşacağını söyler. Antrenörün sözlerini yapay zekâ yazmaz; hepsi kurallardan ve senin sayılarından çıkar.

## Neler var?

**Karakter.** Altı stat, genel puan, koşu derecesi (F'den S'ye), seviye ve koşucu sınıfı. Statlar herkes için aynı ölçekle, dünya düzeyine göre puanlanır. Harfler doğrudan puandan gelir; yaş ve cinsiyet ikisini de değiştirmez. Yaşına göre karşılaştırma Analiz'de ayrı bir karttadır.

**Antrenör.** Bugünün koşusu, haftanın planı, hedef yarış ve ara verdiysen dönüş yolu. Plan uykuna, yorgunluğuna ve söylediklerine göre değişir.

**Antrenör ekibi.** Ayarlar › Antrenörlerin bölümünde "Yeni ekip" seçilince beş antrenör ayrı ayrı bakar, kararı Kheiron verir:

| Antrenör | Neye bakar? |
|---|---|
| Kheiron | Hepsini dinler, bugünkü koşuya karar verir |
| Hypnos | Uykuna |
| Maat | Gece nabzına ve HRV'ne |
| Atlas | Ne kadar koştuğuna ve bacaklarının buna alışıp alışmadığına |
| Eir | Senin söylediklerine: ağrı, yorgunluk, hastalık, keyif |
| Atalanta | Aynı hızda nabzının düşüp düşmediğine |

Eir sana kısa sorular sorar ve öğrendiklerini defterine yazar. Yanlış bir şey görürsen dokunup düzeltirsin. Aynı düzende o günün koşusuna göre ne yiyebileceğini anlatan bir beslenme kartı da açılır.

**Koşular.** Her koşunun haritası, kilometreleri, nabız bölgeleri ve antrenör yorumu. İntervalde tekrarları ve araları kendisi bulur. Koşunun rekorların arasındaki yerini, gücünü (watt) ve verimliliğini ölçeğin üstünde gösterir. Her koşuyu kendi türüyle karşılaştırır: kolayı kolayla, tempoyu tempoyla, intervali intervalle. İstediğin kilometre ya da dakika aralığını seçip ayrıca inceleyebilirsin.

**Hava.** Rüzgârın rotana etkisi ve koşmak için en uygun saat.

**Analiz.** Model, antrenman yükü, gelişim, toparlanma ve uyku. Antrenman piramidi koşularının tabanını mı, eşiğini mi yoksa tepeni mi çalıştırdığını tek üçgende gösterir; fazla çalışan kat çizginin dışına taşar. Aynı tempoda nabzının ve aynı nabızda gücünün aydan aya nasıl değiştiğini de burada görürsün. Modelin tahminleri senin geçmiş koşularınla sınanır, ne kadar yanıldığı da yazar.

**Telefonunda.** Koşudan önce plan, koşudan sonra yorum bildirimi; ana ekran için üç widget; bir antrenöre gösterebileceğin PDF raporu (statların, güç ve nabız bölgelerin, antrenman piramidin, en iyi sürelerin, planın); gece ve gündüz görünümü.

<p align="center">
  <a href="docs/gunduz.webp"><img src="docs/gunduz.webp" width="24%" alt="Karakter ekranı, gündüz"></a>
  <a href="docs/hafta.webp"><img src="docs/hafta.webp" width="24%" alt="Bu haftanın planı"></a>
  <a href="docs/kosu.webp"><img src="docs/kosu.webp" width="24%" alt="Bir koşunun sayfası ve antrenör yorumu"></a>
  <a href="docs/piramit.webp"><img src="docs/piramit.webp" width="24%" alt="Antrenman piramidi: tebeşirle çizilmiş dört katlı üçgen ve dengeli üçgenin çizgisi"></a>
</p>

<p align="center">
  <a href="docs/guc.webp"><img src="docs/guc.webp" width="24%" alt="Koşu gücü: watt değeri kişinin kendi bölgeleri üzerinde ve koşu boyunca"></a>
  <a href="docs/olcu.webp"><img src="docs/olcu.webp" width="24%" alt="Koşunun ölçüleri: verimlilik, VO2max tahmini ve kadans ölçekleri"></a>
  <a href="docs/tur.webp"><img src="docs/tur.webp" width="24%" alt="Koşudan koşuya: kolay koşular yalnız kolay koşularla karşılaştırılıyor"></a>
  <a href="docs/bolge.webp"><img src="docs/bolge.webp" width="24%" alt="Bölgelere göre güç, on iki ay"></a>
</p>

<p align="center"><sub>Görüntülerdeki koşucu ve bütün sayılar uydurmadır.</sub></p>

## Kurulum

Android 8 ya da üstü gerekir.

1. **[kosu-lab.apk](https://github.com/CaliFried77/kosu-lab/raw/main/apk/kosu-lab.apk)** dosyasını telefonuna indir ve aç. Android, bilinmeyen kaynaklardan yükleme izni isteyebilir.
2. **Saatini seç.** Uygulama ilk açılışta hangi saati kullandığını sorar, koşularının nereden geleceğini ona göre adım adım anlatır. Kaç koşu geldiğini görürsün, sonra yaşını ve haftada kaç koşabileceğini sorar. Eski bir yedeğin varsa ilk ekrandan geri yükleyebilirsin.

<p align="center">
  <a href="docs/kurulum-1.webp"><img src="docs/kurulum-1.webp" width="24%" alt="İlk açılış: karşılama ekranı"></a>
  <a href="docs/kurulum-2.webp"><img src="docs/kurulum-2.webp" width="24%" alt="Saat seçimi"></a>
  <a href="docs/kurulum-3.webp"><img src="docs/kurulum-3.webp" width="24%" alt="Seçilen saatten ne geleceği ve bağlama adımları"></a>
  <a href="docs/kurulum-4.webp"><img src="docs/kurulum-4.webp" width="24%" alt="Gelen koşular ay ay"></a>
</p>

Sonradan başka bir yol eklemek istersen Ayarlar › Bağlantılar bölümüne bak. Birkaç yol birlikte çalışır, aynı koşu iki kez eklenmez.

## Hangi saatlerle çalışır?

Tablodaki işaretler markaların ve Intervals.icu'nun kendi açıklamalarından çıkarıldı (1 Ocak 2027'de okundu). Gerçek bir saatle şimdiye kadar yalnız Huawei denendi. Dosya okuma, Garmin ve Suunto saatlerinin gerçek kayıtlarıyla da karşılaştırıldı. Başka bir saatte bir şey eksik gelirse [buradan](https://github.com/CaliFried77/kosu-lab/issues) yazabilirsin.

| Saat | Yol (önce yazan önerilir) | Koşu | Nabız | Harita | Uyku | Dinlenik nabız | HRV | Gerçek saatle denendi mi? |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|---|
| Huawei | Intervals.icu, dosya | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | evet |
| Garmin | Intervals.icu, Health Connect, dosya | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | hayır |
| Samsung | Health Connect, dosya | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ | hayır |
| Fitbit, Pixel Watch | Health Connect, dosya | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | hayır |
| Amazfit | Intervals.icu, dosya | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | hayır |
| Polar | Intervals.icu, dosya | ✓ | ✓ | ✓ | ✓ | ? | ✗ | hayır |
| Suunto | Intervals.icu, dosya | ✓ | ✓ | ✓ | ✓ | ✓ | ? | hayır |
| COROS | Intervals.icu, dosya | ✓ | ✓ | ✓ | ✓ | ✓ | ? | hayır |
| Xiaomi, Redmi | Health Connect, dosya | ? | ? | ? | ? | ? | ? | hayır |
| Wahoo | Intervals.icu, dosya | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ | hayır |

✓ gelir, ✗ gelmez, ? bilmiyoruz. İşaretler önerilen yol içindir; dosyadan yalnız koşular gelir.

- **Başka markalar:** Saatin Intervals.icu'ya ya da Health Connect'e bağlanabiliyorsa veya koşunu FIT, TCX ya da GPX dosyası olarak verebiliyorsa çalışır.
- **Saatsiz:** Telefonla koştuğun uygulamadan aldığın dosyaları ekleyebilirsin.
- **Apple Watch:** Yalnız iPhone ile çalıştığı için bağlanamaz.
- **Garmin:** Garmin'in yeni kuralları yüzünden Intervals.icu, Garmin koşularını başka uygulamalara vermeyi bırakabilir ([Intervals.icu'nun açıklaması](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/883)). Öyle olursa Health Connect ya da dosya yolu kalır.
- **Samsung:** Health Connect'e koşunun haritasını göndermez. Samsung Health'in "Kişisel verileri indir" klasöründe harita da vardır.
- **Huawei:** En çok bir yıl geriye verir ([bağlama anlatımı](https://www.intervals.icu/integrations/huawei/)). Gece HRV'sini göndermez; istersen sabahları kendin yazarsın (Ayarlar › Sabah HRV).

### Yollar

**Intervals.icu (ücretsiz hesap).** Koşuların, uykun ve dinlenik nabzın birlikte gelir. [Intervals.icu](https://intervals.icu)'da hesap aç, Settings sayfasında saatinin markasını bağla ve aynı sayfanın altındaki Developer Settings bölümünde yazan **API key**'i K.A.U'ya yapıştır. Koşular oraya saatinden doğrudan gitmeli: Intervals.icu, Strava üzerinden aldığı koşuları başka uygulamalara vermez.

**Health Connect (Android 14 ve üstü, APK 1.17'den beri).** Telefonundaki sağlık uygulamalarının ortak defteridir. Saatinin uygulamasında Health Connect'e yazmayı aç, sonra K.A.U'ya okuma izni ver. Koşunun haritası için Android ayrıca sorar.

**Dosya.** FIT, TCX ve GPX dosyalarını, bunları içeren ZIP'leri, Strava ve Garmin'den istediğin arşivi ve Samsung Health'in indirdiği klasörü okur. Koşu olmayan kayıtları atlar. Yeni koşularını da aynı yolla eklersin. Dosyadan ve Health Connect'ten gelen koşuların saniyelik kaydı yedeğe girmez; yeni telefonda koşuların listesi ve özetleri yedekten gelir, ayrıntı için dosyaları yeniden eklemen gerekir.

**Strava.** Koşularını Strava'dan doğrudan okumak için kendi Strava API uygulamanı bir kez oluşturman gerekir. Strava, 2026'dan beri bunu yalnız ücretli aboneliği olan hesaplara açıyor ([Strava'nın açıklaması](https://developers.strava.com/docs/getting-started/)).
- [strava.com/settings/api](https://www.strava.com/settings/api) sayfasında bir uygulama oluştur. Ad ve web sitesi alanlarına istediğini yazabilirsin.
- **Authorization Callback Domain** alanına `localhost` yaz.
- Sayfadaki **Client ID** ve **Client Secret** değerlerini K.A.U'ya gir.

Intervals.icu ve Strava birlikte bağlıysa yeni koşular Intervals.icu'dan alınır. Orada bulunmayan koşular ve Strava'daki ayakkabıların Strava'dan gelir; aynı koşu iki kez sayılmaz. Bunu Ayarlar › Bağlantılar bölümünden değiştirebilirsin. Ayakkabılarını Strava olmadan da Ayarlar › Ayakkabıların bölümünden eklersin, kilometreleri koşularından toplanır.

Koşu bitince uygulama kapalıyken gelen yorum bildirimi, Intervals.icu ya da Strava bağlıyken çalışır (Intervals.icu için APK 1.17 gerekir). İkisi birden bağlıysa aynı koşu için tek bildirim gelir. Yalnız Health Connect ya da dosya kullanıyorsan yeni koşun, uygulamayı açınca ya da dosyayı ekleyince görünür.

## Gizlilik

K.A.U'nun sunucusu yoktur. Koşuların, sağlık kayıtların, anahtarların ve ayarların telefonunda durur. Uygulama yalnız şu adreslere bağlanır:

- **Intervals.icu:** bağladıysan koşuların, uykun ve dinlenik nabzın
- **Strava:** bağladıysan koşuların ve ayakkabıların
- **Open-Meteo:** hava tahmini ve hava kalitesi
- **OpenStreetMap (Overpass sunucuları):** harita
- **GitHub (bu depo):** güncellemeler ve ana ekrandaki hareketli sahne

Health Connect'ten okunanlar ve eklediğin koşu dosyaları telefonundan dışarı çıkmaz. K.A.U, Health Connect'e hiçbir şey yazmaz.

## Hesaplar ve kaynaklar

Uygulamada sayıların yanındaki (?) işareti, o sayının nasıl bulunduğunu açar.

<details>
<summary><b>Bütün yöntemler ve dayandıkları araştırmalar</b></summary>

| Ne | Nasıl |
|---|---|
| VO2max | Daniels & Gilbert (1979) VDOT denklemleri, en iyi eforlarından |
| Eşik temposu | En iyi eforlardan bulunan VDOT'un %88'i (Daniels) |
| Eşik nabzı (LTHR) | Kişisel nabız–hız modeli, Friel saha testi penceresi ve en sert 25–70 dk koşu |
| Nabız bölgeleri | Friel, LTHR yüzdeleri |
| Verimlilik | Nabız aralığının %75'indeki hız (Karvonen), aynı zorlukta dünya düzeyindeki hıza oranla: WMA 10K standardı, %HRR → %VO2R (Swain 1998) |
| Koşu gücü | Saat ölçmediyse tahmin: kilo × hız × 0,25 × metre başına enerji. Düz yol 3,8 J/kg (di Prampero), yokuş Minetti (2002), hava direnci Pugh (1971). Bölge güçleri kişisel nabız modelinden |
| Stat puanları ve harfleri | Dünya düzeyinin yüzdesi, 0–99 (WMA 2025); harf puandan gelir. Yaşa ve cinsiyete göre değişmez |
| Koşunun mesafesi | Aynı yoldan en az üç başka koşuda geçildiyse, ölçülen uzunlukların ortancası |
| Antrenman yükü | Banister TRIMP; fitness / yorgunluk / form (CTL 42 gün, ATL 7 gün) |
| Yarış tahmini | Daniels eşdeğeri ve kişisel dayanıklılık eğimi (mesafe uzadıkça VDOT kaybı) |
| Nabız kayması | İkinci yarıdaki nabız artışından tempo, yokuş, rüzgâr ve sıcağın payı çıkarılınca kalan (Hunt 2015; Davies 1980; da Silva 2022; Wingo 2005); en az 40 dakikalık koşular |
| Antrenman piramidi | Koşunun saniyeleri dört kata dağıtılır (Jones 2019; Hill 2002), eski koşuların payı Coyle (1984) ölçümlerine uyan eğriyle azalır; dengeli şekil dayanıklılık sporcularının dağılımından (Filipas 2022; Haugen 2022) |
| İnterval | Tekrarlar saniye saniye hızdan (iki kümeli eşik); aralar kadansla yürüyüş ya da koşu (140 adım/dk, Chase ve ark. 2023); ara nabzı kişisel modelin beklentisiyle karşılaştırılır. İnterval koşusunun ortalama nabzı modele girmez |
| Ara verme | Coyle 1984, 1986; Houmard 1992; Mujika & Padilla 2000; ve kendi verinle karşılaştırma |
| Toparlanma | Dinlenik nabız eğilimi (Buchheit 2014), HRV ln(RMSSD) (Kiviniemi 2007; Plews 2012), uyku ≥ 7 sa (Watson 2015; Van Dongen 2003; Milewski 2014), koşu sonrası toparlanma süresi (Stanley 2013), uyku borcu (Rajdev 2013; Ramakrishnan 2016), uyku düzeni (Huang 2020), koşunun bitiş saati ve uyku (Leota 2025), uyku ve dinlenik nabız (Reichenberger 2023), uyku/sabah nabzı → koşu nabzı (Pearson r, Fisher %95 aralığı) |
| Yük çeşitliliği | Foster (1998) monotonluk ve zorlanma |
| Rüzgâr | Pugh (1971) hava direnci, logaritmik rüzgâr profili |

</details>

**Sınırlar:** En iyi eforlar çoğunlukla antrenman koşularından gelir. Bir yarış ya da test koşusu değerleri keskinleştirir. "Lif eğilimi" bir biyopsi değildir; antrenman yoğunluğundan çıkarılan bir eğilimdir. Uygulama tıbbi bir araç değildir.

## Geliştirme

- `app/`: uygulamanın kendisi (HTML ve JavaScript, derleme adımı yok). `model.js` saf koşu bilimi, `coach.js` kişisel model ve antrenör, `inceleme.js` tek koşunun ölçüleri, `kayma.js` nabız kaymasının sebepleri, `piramit.js` ve `tebesir.js` antrenman piramidi ve tebeşir çizimi, `report.js` PDF raporu, `data.js` Intervals.icu / Strava / Open-Meteo bağlantısı, `dosya.js` koşu dosyaları, `saat.js` saat markaları ve Health Connect kaydı, `kurulum.js` ilk kurulum, `app.js` arayüz, `runner.js` koşan figür, `ekip/` antrenör ekibi ve Eir'in soruları.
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

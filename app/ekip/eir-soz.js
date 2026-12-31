// Eir'in sözleri. Kerem onayladı (31 Aralık 2026, 13:06): cümle değiştirilmez, yenisi eklenmez. Sonradan Kerem'in isteğiyle eklenenler: 'gunluk' başlıkları ve 'def.g.'.
(function (root) {
// Eir'in bütün sözleri ve Kheiron'un ona bağlı kart sözleri. Tek kaynak: PDF, sozler.md ve deneme buradan üretilir.
// b okunur ad, k kim konuşur (E Eir, K Kheiron, A uygulama), yer, z ne zaman, s sözler (sırayla karıştırılır), c seçenekler [yazı, gittiği başlık], ek koşula bağlı seçenek, not uygulayana.
// sabit: güvenlik ya da onaylı söz, uzunluk sınırı 200. Yer tutucuları ekler.js üretir.
const C = {
  hafta: [["Aynı düzende","tanis.3"],["Vardiyalı","tanis.3.degisen"],["Her hafta değişiyor","tanis.3.degisen"],["Günden güne değişiyor","tanis.3.gunluk"]],
  erteleten: [["Vakit","tanis.4"],["Yorgunluk","tanis.4"],["Üşenmek","tanis.4.usen"],["Ağrı","tanis.4.agri"],["Pek ertelemem","tanis.4.pek"]],
  seven: [["Uzun ve sakin","tanis.5"],["Kısa ve hızlı","tanis.5"],["Bir hızlı bir yavaş","tanis.5"],["Fark etmez","tanis.5"]],
  once: [["Evet, çıkacağım","gun.cikacak"],["Emin değilim","gun.emin"],["Bugün koşamayacağım","gun.neden"]],
  neden: [["Vaktim yok ya da başka planım var","neden.yalniz"],["Yorgunum","neden.yorgun"],["Hastayım ya da ağrım var","neden.hasta"],["Üşeniyorum","neden.usen.yok"],["Bu koşu bana ağır geliyor","neden.agir"],["Başka bir şey var","durum.liste"]],
  bozan: [["Tamam, çıkıyorum","k.cikiyor"],["Yalnız on dakika çıkarım","k.ondk.evet"],["Kolay koşayım","k.kolaya"],["Bugün olmayacak","k.birak"]],
  zorluk: [["Rahattı","kosu.iyi"],["Normal","kosu.iyi"],["Zordu","kosu.neden"],["Çok zordu","kosu.neden"]],
  zorlukSert: [["Rahattı","kosu.iyi"],["Normal","kosu.iyi"],["Zordu","kosu.zor.beklenen"],["Çok zordu","kosu.neden"]],
  zorgelen: [["Tempoyu tutturamıyorum","duzen.tur.son"],["Nefesim yetmiyor","duzen.tur.nefes"],["Sıkılıyorum","duzen.tur.son"],["Başlamadan gözümde büyüyor","duzen.tur.son"],["Şu ara hızlanmak istemiyorum","duzen.tur.istemiyor"],["Bilmiyorum","usen.alt.bilmiyor"]],
};
const S = {

  // ───────── Tanışma
  "tanis.ac": { g: "Tanışma", b: "İlk açılış", k: "E", yer: "Eir'in penceresi", z: "Geçmiş koşular okunduktan sonra, bir kez", sabit: 1,
    s: [
      "Merhaba, ben Eir. Nabzını saatinden görüyoruz ama seni neyin zorladığını ancak sen söyleyebilirsin. Şimdi birkaç şey sorayım mı, yoksa yavaş yavaş mı gidelim?"],
    c: [["Şimdi sor","tanis.1"],["Yavaş yavaş","tanis.yavas"]] },
  "tanis.ac.nabizsiz": { g: "Tanışma", b: "Koşuları var, nabız yok", k: "E", yer: "Eir'in penceresi", z: "Hiçbir koşuda nabız kaydı yoksa", sabit: 1,
    s: [
      "Merhaba, ben Eir. Koşularını görüyoruz ama seni neyin zorladığını ancak sen söyleyebilirsin. Şimdi birkaç şey sorayım mı, yoksa yavaş yavaş mı gidelim?"],
    c: [["Şimdi sor","tanis.1"],["Yavaş yavaş","tanis.yavas"]] },
  "tanis.ac.bos": { g: "Tanışma", b: "Hiç koşusu yok", k: "E", yer: "Eir'in penceresi", z: "Kayıtlı koşu yoksa", sabit: 1,
    s: [
      "Merhaba, ben Eir. Henüz hiç koşunu görmedim, seni önce senden dinlemek isterim. Şimdi birkaç şey sorayım mı, yoksa yavaş yavaş mı gidelim?"],
    c: [["Şimdi sor","tanis.1"],["Yavaş yavaş","tanis.yavas"]] },
  "tanis.ac.eski": { g: "Tanışma", b: "Yeni ekibi sonradan açan", k: "E", yer: "Eir'in penceresi", z: "Geçmişte hem soğukta hem yağmurda koşmuşsa", sabit: 1,
    s: [
      "Merhaba, ben Eir. Geçmiş koşularında seni soğuk da yağmur da durdurmamış ama neyin zorladığını ancak sen söyleyebilirsin. Şimdi birkaç şey sorayım mı, yoksa yavaş yavaş mı gidelim?"],
    c: [["Şimdi sor","tanis.1"],["Yavaş yavaş","tanis.yavas"]] },
  "tanis.1": { g: "Tanışma", b: "Birinci soru", k: "E", yer: "Eir'in penceresi", z: "Şimdi sor",
    s: [
      "Güzel, beş kısa sorum var, istediğin yerde bırakabilirsin. Koşudan bu ara en çok ne istiyorsun?"],
    c: [["Hızlanmak","tanis.2.hiz"],["Daha uzun koşmak","tanis.2.uzun"],["Sağlıklı kalmak","tanis.2.saglik"],["Kafamı dinlemek","tanis.2.kafa"],["Yarışa hazırlanmak","tanis.2.yaris"]] },
  "tanis.2.hiz": { g: "Tanışma", b: "İkinci soru, hızlanmak isteyene", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Hız sabırla geliyor ama güzel geliyor. Peki haftan genelde nasıl geçiyor?"],
    c: "hafta" },
  "tanis.2.uzun": { g: "Tanışma", b: "İkinci soru, uzun koşmak isteyene", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Uzun koşunun yeri ayrıdır. Peki haftan genelde nasıl geçiyor?"],
    c: "hafta" },
  "tanis.2.saglik": { g: "Tanışma", b: "İkinci soru, sağlıklı kalmak isteyene", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Bunun için düzenli koşman yeter, kendini ezmen gerekmez. Peki haftan genelde nasıl geçiyor?"],
    c: "hafta" },
  "tanis.2.kafa": { g: "Tanışma", b: "İkinci soru, kafasını dinlemek isteyene", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Ne güzel bir sebep. Peki haftan genelde nasıl geçiyor?"],
    c: "hafta" },
  "tanis.2.yaris": { g: "Tanışma", b: "İkinci soru, yarışa hazırlanana", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Yarışının gününü Ayarlar'a yazarsan planın ona göre kurulur. Peki haftan genelde nasıl geçiyor?"],
    c: "hafta" },
  "tanis.3": { g: "Tanışma", b: "Üçüncü soru", k: "E", yer: "Eir'in penceresi", z: "Aynı düzende",
    s: [
      "Anladım. Koşuyu en çok ne erteletiyor?"],
    c: "erteleten" },
  "tanis.3.degisen": { g: "Tanışma", b: "Üçüncü soru, haftası değişene", k: "E", yer: "Eir'in penceresi", z: "Vardiyalı ya da her hafta değişiyor",
    s: [
      "O zaman pazar akşamları sana hangi günlerin boş olduğunu sorarım. Koşuyu en çok ne erteletiyor?"],
    c: "erteleten" },
  "tanis.3.gunluk": { g: "Tanışma", b: "Üçüncü soru, günü günden güne değişene", k: "E", yer: "Eir'in penceresi", z: "Günden güne değişiyor",
    s: [
      "O zaman koşularını günlere bağlamayız, hangi gün uygunsan o gün koşarsın. Koşuyu en çok ne erteletiyor?"],
    c: "erteleten" },
  "tanis.4": { g: "Tanışma", b: "Dördüncü soru", k: "E", yer: "Eir'in penceresi", z: "Vakit, yorgunluk ya da ağrı",
    s: [
      "Anlaştık, buna dikkat ederiz. Hangi koşuyu daha çok seversin?"],
    c: "seven" },
  "tanis.4.usen": { g: "Tanışma", b: "Dördüncü soru, üşenene", k: "E", yer: "Eir'in penceresi", z: "Üşenmek",
    s: [
      "Açıkça söylemen hoşuma gitti. Hangi koşuyu daha çok seversin?"],
    c: "seven" },
  "tanis.4.bos": { g: "Tanışma", b: "Dördüncü soru, hiç koşusu olmayana", k: "E", yer: "Eir'in penceresi", z: "\"Hangi koşuyu seversin\" yerine",
    s: [
      "Bir de şunu bileyim, planın ilk günden sana uysun. Durmadan kaç dakika koşabilirsin?"],
    c: [["Hiç denemedim","tanis.5"],["10 dakika kadar","tanis.5"],["20 dakika kadar","tanis.5"],["30 dakika ve üstü","tanis.5"]] },
  "tanis.4.agri": { g: "Tanışma", b: "Dördüncü soru, ağrısı erteleten", k: "E", yer: "Eir'in penceresi", z: "Ağrı",
    s: [
      "Demek ağrı seni yoruyor, onu arada sorarım. Hangi koşuyu daha çok seversin?"],
    c: "seven" },
  "tanis.4.pek": { g: "Tanışma", b: "Dördüncü soru, pek ertelemeyene", k: "E", yer: "Eir'in penceresi", z: "Pek ertelemem",
    s: [
      "Ne güzel, işimiz kolay demek. Hangi koşuyu daha çok seversin?"],
    c: "seven" },
  "tanis.5": { g: "Tanışma", b: "Beşinci soru", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Son sorum bu. Son bir yılda seni haftalarca durduran bir sakatlığın oldu mu?"],
    c: [["Hayır","tanis.son"],["Evet, geçti","tanis.son.sakat"],["Evet, hâlâ ara sıra","tanis.son.sakat"]] },
  "tanis.son": { g: "Tanışma", b: "Kapanış", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Teşekkürler, artık seni biraz tanıyorum. Bunları ana antrenörün Kheiron'a anlatıyorum, ilk planını o kuracak."] },
  "tanis.son.sakat": { g: "Tanışma", b: "Kapanış, sakatlığı olana", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Geçmiş olsun, bunu aklımda tutacağım ve arada ağrını soracağım. Hepsini ana antrenörün Kheiron'a anlatıyorum, ilk planını o kuracak."] },
  "tanis.birak": { g: "Tanışma", b: "Yarıda bırakınca", k: "E", yer: "Eir'in penceresi", z: "Sonra devam edelim",
    s: [
      "Olur, kalanı sonraya kalsın. Söylediklerini ana antrenörün Kheiron'a anlatıyorum, ilk planını o kuracak."] },
  "tanis.yavas": { g: "Tanışma", b: "Yavaş yavaş seçince", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Olur, planın bugünden hazır olacak. Merak ettiklerimi ara ara sorarım, istemediğini geçersin."] },
  "tanis.yavas.bos": { g: "Tanışma", b: "Yavaş yavaş seçince, hiç koşusu olmayan", k: "E", yer: "Eir'in penceresi", z: "Kayıtlı koşu yoksa tanis.yavas yerine",
    s: [
      "Olur, kalanını ara ara sorarım. Yalnız şunu şimdi bileyim, durmadan kaç dakika koşabilirsin?"],
    c: [["Hiç denemedim","tanis.yavas.bos.son"],["10 dakika kadar","tanis.yavas.bos.son"],["20 dakika kadar","tanis.yavas.bos.son"],["30 dakika ve üstü","tanis.yavas.bos.son"]] },
  "tanis.yavas.bos.son": { g: "Tanışma", b: "Karşılık", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Teşekkürler, bu bana yeter. İlk koşularını Kheiron buna göre yazacak."] },
  "tanis.y1": { g: "Tanışma", b: "Yavaş yol, 3. gün", k: "E", yer: "Eir'in satırı", z: "Tek başına gelir",
    s: [
      "Seni koşuya çıkaran şeyi merak ediyorum. Bu ara koşudan en çok ne istiyorsun?"],
    c: [["Hızlanmak","tesekkur"],["Daha uzun koşmak","tesekkur"],["Sağlıklı kalmak","tesekkur"],["Kafamı dinlemek","tesekkur"],["Yarışa hazırlanmak","tesekkur"]] },
  "tanis.y2": { g: "Tanışma", b: "Yavaş yol, 6. gün", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Koşuları günlerine göre koyuyoruz ama haftanı daha bilmiyorum. Genelde nasıl geçiyor?"],
    c: [["Aynı düzende","tesekkur"],["Vardiyalı","tanis.y2.degisen"],["Her hafta değişiyor","tanis.y2.degisen"],["Günden güne değişiyor","tanis.y2.gunluk"]] },
  "tanis.y2.degisen": { g: "Tanışma", b: "Haftası değişene karşılık", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "O zaman pazar akşamları sana hangi günlerin boş olduğunu sorarım. Haftan da ona göre kurulur."] },
  "tanis.y2.gunluk": { g: "Tanışma", b: "Günü günden güne değişene karşılık", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "O zaman koşularını günlere bağlamayız. Hangi gün uygunsan o gün sıradakini koşarsın."] },
  "tanis.y3": { g: "Tanışma", b: "Yavaş yol, 9. gün", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Herkesin koşuyu ertelettiği bir şey vardır. Sende en çok hangisi?"],
    c: [["Vakit","tesekkur"],["Yorgunluk","tesekkur"],["Üşenmek","tesekkur"],["Ağrı","tanis.sakat"],["Pek ertelemem","tesekkur"]] },
  "tanis.y4": { g: "Tanışma", b: "Yavaş yol, 12. gün", k: "E", yer: "Eir'in satırı", z: "12. gün. Hiç koşusu olmayan yeni kullanıcıya bir ay sonra sorulur",
    s: [
      "Seçme şansı sende olsa hangi koşuya çıkardın?"],
    c: [["Uzun ve sakin","tesekkur"],["Kısa ve hızlı","tesekkur"],["Bir hızlı bir yavaş","tesekkur"],["Fark etmez","tesekkur"]] },
  "tanis.y5": { g: "Tanışma", b: "Yavaş yol, 14. gün", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Seni kollayabilmem için geçmişini de bilmem gerek. Son bir yılda haftalarca süren bir sakatlığın oldu mu?"],
    c: [["Hayır","tesekkur"],["Evet, geçti","tanis.sakat"],["Evet, hâlâ ara sıra","tanis.sakat"]] },
  "tanis.sakat": { g: "Tanışma", b: "Sakatlığı olana karşılık", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Geçmiş olsun, bunu aklımda tutuyorum. Arada ağrını sorarsam bil ki bu yüzden."] },
  "tanis.siklik": { g: "Tanışma", b: "Sıklığı değiştirebileceğini söylemek", k: "E", yer: "Eir'in satırı", z: "Hızlı yoldan bir gün sonra, bir kez",
    s: [
      "Daha sık ya da daha az sormamı istersen Ayarlar'dan değiştirebilirsin."] },
  "k.tanis.gecmis": { g: "Tanışma", b: "Kheiron, hızlı yoldan sonra", k: "K", yer: "Bugün kartı", z: "Eir'in penceresi kapanınca", sabit: 1,
    s: [
      "Merhaba, ben Kheiron. İlk haftanı kurdum, {haftaOzet}. Seni koşarken gördükçe günleri ve uzunlukları sana göre ayarlarım."] },
  "k.tanis.degisen": { g: "Tanışma", b: "Kheiron, haftası değişene", k: "K", yer: "Bugün kartı", z: "", sabit: 1,
    s: [
      "Merhaba, ben Kheiron. Haftan sık değiştiği için koşularını her hafta söylediğin boş günlere dizeceğim. İlk koşun hazır, sana uygun olan gün çık."] },
  "k.tanis.gunluk": { g: "Tanışma", b: "Kheiron, günü günden güne değişene", k: "K", yer: "Bugün kartı", z: "", sabit: 1,
    s: [
      "Merhaba, ben Kheiron. Koşularını sıraya koydum ama günlere bağlamadım. Vaktin olduğu gün sıradakini koş, dinlenmen gereken günü ben söylerim."] },
  "k.gunluk.bekler": { g: "Kheiron'un kararı", b: "Günü günden güne değişen bugün koşmayacak", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Olur, bugün koşu yok. {Adin} sırada bekliyor, uygun olduğun gün koşarsın.",
      "Tamam, bugünü boş bırak. {Adin} yerini koruyor, vaktin olunca çıkarsın."] },
  "k.gunluk.bugun": { g: "Kheiron'un kararı", b: "Günü günden güne değişen boş günde koşmak istedi", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Olur, {adini} bugüne aldım.",
      "Uygun görünüyor, bugün çık. Kalan koşuların sırası değişmiyor."] },
  "k.gunluk.dinlen": { g: "Kheiron'un kararı", b: "Günü günden güne değişen koşmak istedi ama dinlenmesi gerek", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Birkaç gündür üst üste koşuyorsun, bugün bacakların dinlensin. {Adin} sırada bekliyor."],
    c: [["Tamam",null]] },
  "k.gunluk.dur": { g: "Kheiron'un kararı", b: "Durdurma bitti, günü günden güne değişene", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Yeniden başlıyoruz. İlk koşun {dk} dakika ve kolay, hazır hissettiğin gün çık. Kötü hissedersen hemen dur."] },
  "k.tanis.yavas": { g: "Tanışma", b: "Kheiron, yavaş yolda", k: "K", yer: "Bugün kartı", z: "Geçmişi olan koşucu",
    s: [
      "Merhaba, ben Kheiron. İlk haftanı geçmiş koşularına bakarak kurdum, seni tanıdıkça sana daha çok uyacak."] },
  "k.tanis.bos": { g: "Tanışma", b: "Kheiron, geçmişi olmayana", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Merhaba, ben Kheiron. İlk haftanı sakin tuttum, önce nasıl koştuğunu görmek istiyorum."] },
  "k.tanis.eski": { g: "Tanışma", b: "Kheiron, mevcut kullanıcıya", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Haftan olduğu gibi duruyor. Söylediklerin gelecek haftanın planına girecek."] },

  // ───────── Koşu günü
  "gun.once.kolay": { g: "Koşu günü", b: "Geç koşana, saatinden önce, kolay koşu", k: "E", yer: "Bildirim ve Eir'in penceresi", z: "Koşudan önce, en geç 21:30",
    s: [
      "Bu gece {kosun} var. Çıkmayı düşünüyor musun?",
      "{Kosun} seni bekliyor. Bu gece çıkıyor musun?",
      "Bu gece için {kosun} yazılı. Çıkabilecek gibi misin?",
      "{Kosun} bu geceye yazılı. Her şey yolundaysa iyi koşular, değilse bana söyle.",
      "Akşam oldu, sıra {kosuna} geldi. Hazır mısın?",
      "Bu gece dışarı çıkıyor musun? Planda {kosun} var.",
      "Bugün yorucu geçtiyse bilmek isterim. Bu geceki {kosun} hâlâ uygun mu?"],
    c: "once" },
  "gun.once.sert": { g: "Koşu günü", b: "Geç koşana, saatinden önce, sert koşu", k: "E", yer: "Bildirim ve Eir'in penceresi", z: "",
    s: [
      "Bu gece sert koşun var. Hâlâ uygun mu?",
      "Haftanın sert koşusu bu gece. Kendini nasıl hissediyorsun, çıkıyor musun?",
      "Bu gece tempolu bir koşu yazılı. Gücün yerinde mi?",
      "Sert koşudan önce sormak istedim, bugün sana uygun mu?",
      "Bu geceki koşu haftanın en serti. Bacakların buna hazır mı?",
      "Planda bu gece sert bir koşu var. Bugün yapabilecek gibi misin?"],
    c: "once" },
  "gun.once.uzun": { g: "Koşu günü", b: "Geç koşana, saatinden önce, uzun koşu", k: "E", yer: "Bildirim ve Eir'in penceresi", z: "",
    s: [
      "Bu gece uzun koşun var, {km} km. Hâlâ uygun mu?",
      "Haftanın uzun koşusu bu geceye yazılı. Vaktin ve gücün var mı?",
      "Uzun koşu bu gece. {Km} kilometre için kendini hazır hissediyor musun?",
      "Bu gece yolun uzun, {km} km. Bugün sana uygun mu?"],
    c: "once" },
  "gun.hatirlat": { g: "Koşu günü", b: "Hep çıkan gece koşucusuna düz hatırlatma", k: "E", yer: "Bildirim", z: "Son 8 koşu gününün en az 7'sinde koştuysa soru yerine. Gündüz koşanda gun.hatirlat.gunduz",
    s: [
      "Bu gece {kosun} var. İyi koşular.",
      "{Kosun} hazır, keyfini çıkar.",
      "Bu gecenin koşusu {kosu}. Nasıl geçtiğini sabah konuşuruz.",
      "Bu gece {kosun} yazılı, sana kolay gelsin.",
      "Planda {kosun} var. Yolun açık olsun.",
      "Bu geceki koşun {kosu}. Nasıl geçtiğini merak edeceğim.",
      "Hatırlatayım dedim, bu gece {kosun} var.",
      "Akşam koşun {kosu}. Güzel geçsin."],
    c: [["Bugün olmuyor","gun.neden"]] },
  "gun.hatirlat.gunduz": { g: "Koşu günü", b: "Gündüz koşana düz hatırlatma", k: "E", yer: "Bildirim", z: "Haftada iki sohbet dolduysa üçüncü koşu gününde, koşu saatinden önce",
    s: [
      "Bugün {kosun} var. İyi koşular.",
      "Bugünün koşusu {kosu}. Nasıl geçtiğini sonra konuşuruz.",
      "Planda bugün {kosun} var, yolun açık olsun.",
      "{Kosun} bugüne yazılı. Güzel geçsin."],
    c: [["Bugün olmuyor","gun.neden"]] },
  "gun.emin": { g: "Koşu günü", b: "Emin değilim", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Olur, hemen karar vermen gerekmiyor. Seni düşündüren ne?",
      "Acele etme, gün daha bitmedi. Aklına takılan ne?"],
    c: "neden" },
  "gun.gecti": { g: "Koşu günü", b: "Saat geçti, kayıt yok", k: "E", yer: "Bildirim ve Eir'in penceresi", z: "Koşu saatinden 2 saat sonra",
    s: [
      "Genelde {saatte} çıkıyorsun, bugünkü kaydını daha görmedim. Çıkabildin mi?",
      "{Saat} koşunun kaydı bana ulaşmadı. Çıkabildin mi?",
      "Bugün {saatte} bir koşun vardı, kaydını bekliyorum. Bir aksilik mi çıktı?",
      "Bugünkü koşunu merak ettim, kaydı daha gelmedi. Planın değişti mi?",
      "Koşu saatin geçti ama kayıt göremiyorum. Çıktın da saatin mi göndermedi?",
      "Bugün koşu günün. Hâlâ çıkmayı düşünüyor musun?",
      "{Kosun} hâlâ seni bekliyor gibi. Bugün olur mu?"],
    c: [["Daha sonra koşacağım","gun.sonra"],["Bugün koşamayacağım","gun.neden"],["Koştum, kaydı gelmedi","gun.kostum"]],
    not: "\"Genelde\" ile başlayan söz yalnız saat tahminse, \"Koşun vardı\" yalnız saati koşucu seçtiyse çıkar" },
  "gun.cikacak": { g: "Koşu günü", b: "Evet, çıkacağım", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Güzel, iyi koşular. Nasıl geçtiğini sabah sorarım.",
      "Harika, keyfini çıkar. Sabah konuşuruz.",
      "Tamam, yolun açık olsun. Gerisini sabah konuşuruz.",
      "Güzel, tadını çıkar. Nasıl geçtiğini sabah anlatırsın.",
      "İyi koşular. Dönünce bir şey yazman gerekmez, sabah konuşuruz.",
      "Tamam, keyifli geçsin."] },
  "gun.kostum": { g: "Koşu günü", b: "Koştum, kaydı gelmedi", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Ayağına sağlık. Kaydın gelince bakarım, nasıl hissettiğini şimdiden söylemek ister misin?",
      "Ne güzel, çıkmışsın. Kayıt gelene kadar koşmuş sayıyorum, sana nasıl geldi?",
      "Tamam, çıktığını bilmem yeter. Kayıt gelmeden sorayım, nasıl geçti?",
      "Çıkmışsın, ne güzel. Sana kolay mı geldi, zor mu?"],
    c: [["Rahattı","gun.kostum.son"],["Normal","gun.kostum.son"],["Zordu","gun.kostum.son"],["Çok zordu","gun.kostum.zor"]] },
  "gun.kostum.son": { g: "Koşu günü", b: "Kaydı gelmeyen koşunun kapanışı", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Not ettim. Kaydın gelince buna eklerim.",
      "Tamam, kaydı bekliyorum. Gerisi sabaha kalsın.",
      "Anladım, bunu koşunun yanına yazacağım.",
      "Tamam, saatin gönderince bir de nabzına bakarım."] },
  "gun.kostum.zor": { g: "Koşu günü", b: "Kaydı gelmeyen, çok zor geçen koşu", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Yorulmuşsun, bu akşam dinlen. Kheiron'la ben konuşurum, önündeki iki gün hafif geçsin.",
      "Bu koşu seni epey zorlamış. Bugün başka bir şey yapma, yarını hafif tutması için Kheiron'a söyleyeceğim."] },
  "gun.sonra": { g: "Koşu günü", b: "Daha sonra koşacağım", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Olur, acelesi yok. Kaçta çıkmayı düşünüyorsun?",
      "Tamam, gün daha bitmedi. Ne zaman çıkarsın?"],
    c: [["Bir saat içinde","gun.sonra.tamam"],["İki üç saat sonra","gun.sonra.tamam"],["Daha geç","gun.sonra.gec"]],
    not: "Hedefi düğme değil saat belirler: yeni saat olağanından çok geçse ve koşu sertse gun.sonra.gec, yoksa gun.sonra.tamam. Akşamın başındaki sert koşuda [İki üç saat sonra] da buna girebilir" },
  "gun.sonra.tamam": { g: "Koşu günü", b: "Yeni saat alındı", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Tamam, hatırlatmanı o saate aldım. İyi koşular.",
      "Oldu, o saatte hatırlatırım. Gerisi sana kalıyor.",
      "Tamam, o saatte seni bekliyorum. Hatırlatmasını kurdum."] },
  "gun.sonra.gec": { g: "Koşu günü", b: "Çok geç saatte sert koşu", k: "E", yer: "Eir'in penceresi", z: "Olağan saatinden çok geç ve koşu sert",
    s: [
      "Tamam, o saate göre hatırlatırım. O kadar geç sert koşmak uykunu kaçırabilir, Kheiron'un da bir önerisi olacak."] },
  "k.gec.sert": { g: "Koşu günü", b: "Kheiron, çok geçe kalan sert koşu", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Bu saatte sert koşu uykunu geciktirebilir. Bugün kolay koş, sert koşunu {yeniye} alayım."],
    c: [["Kolay koşayım","k.kolay.tamam"],["{Yeniye} al","k.alindi"],["Yine de sert koşacağım","k.sert.yine"]] },
  "k.sert.yine": { g: "Koşu günü", b: "Yine de sert koşacağım", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, koşun yazıldığı gibi kalıyor. İyi ısın, ağır gelirse son tekrarı bırak."] },
  "k.uzun.yine": { g: "Koşu günü", b: "Yine de uzun koşacağım", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, uzun koşun yazıldığı gibi kalıyor. Yavaş başla, ağır gelirse kısa kes."] },
  "gun.sabah.cikabildin": { g: "Koşu günü", b: "Gece geç koşacaktı, kayıt yok", k: "E", yer: "Eir'in satırı", z: "Ertesi sabah",
    s: [
      "Dün akşamki koşunu merak ettim. Çıkabildin mi?",
      "Dün geç çıkacaktın, kaydını göremedim. Koşabildin mi?"],
    c: [["Koştum, kaydı gelmedi","gun.kostum"],["Olmadı","dun.neden.ek"]] },
  "gun.kayit.esit": { g: "Koşu günü", b: "Kayıt bir gün gelmedi", k: "E", yer: "Eir'in satırı", z: "36 saat sonra, bir kez",
    s: [
      "Kaydın hâlâ gelmedi. Saatsiz mi koştun?",
      "O koşunun kaydı bana hiç ulaşmadı. Saatin yanında mıydı?",
      "Koşunun kaydını hâlâ bekliyorum. Saatini takmamış olabilir misin?"],
    c: [["Saatsiz koştum","gun.saatsiz"],["Kayıt saatte duruyor","gun.saatte"],["Koşamamıştım","gun.olmadi"]] },
  "gun.saatsiz": { g: "Koşu günü", b: "Saatsiz koştum", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Tamam, planında koşulmuş sayıyorum. Bundan sonra saatsiz koşarsan bir daha sormam."] },
  "gun.saatte": { g: "Koşu günü", b: "Kayıt saatte duruyor", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Saatinin kendi uygulamasını bir kez açarsan koşu bana da gelir. O zamana kadar koşmuş sayıyorum."] },
  "gun.olmadi": { g: "Koşu günü", b: "Koşamamıştım", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Sorun değil, söylediğin iyi oldu. Kheiron'la haftana yeniden bakarız."] },

  // ───────── Neden olmuyor
  "gun.neden": { g: "Neden olmuyor", b: "Bugün koşamayacağım", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Anladım, bugün olmuyor. Seni ne tuttu?",
      "Olur, her gün koşuya uymaz. Bugün seni ne engelledi?",
      "Tamam, bugünü geçelim. Nedenini bilirsem haftana faydası olur, ne oldu?",
      "Peki, sağlık olsun. Bugünü zorlaştıran ne oldu?",
      "Dert etme, olur böyle şeyler. Bugün araya ne girdi?",
      "Sorun değil, ben yine de sebebini merak ettim. Bugün ne oldu?",
      "Tamam, o zaman bugünü konuşalım. Koşuya çıkmanı zorlaştıran ne?"],
    c: "neden", ek: [["Hava kötü","neden.hava"]],
    not: "Hava kötü yalnız dikkat ya da tehlike kademesinde listede çıkar" },
  "neden.yalniz": { g: "Neden olmuyor", b: "Vakit ya da başka plan", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Anladım, bugün sıkışıksın. Bu yalnız bu haftaya mı özel, yoksa {gunler} genelde böyle mi?",
      "Peki, sorun değil. {Gunler} hep mi böyle geçiyor, yoksa bu haftaya mı denk geldi?",
      "Tamam, haber verdiğin iyi oldu. Yalnız bu hafta mı böyle, yoksa {gunler} sana hiç mi uymuyor?",
      "Olur böyle günler. {Gunler} sık sık böyle mi, yoksa yalnız bu hafta mı?",
      "Olur, koşu bekleyebilir. {Gunler} hep mi dolu, yoksa yalnız bu hafta mı?"],
    c: [["Yalnız bu hafta","neden.buhafta"],["{Gunler} genelde böyle","neden.genel"]] },
  "neden.yorgun": { g: "Neden olmuyor", b: "Yorgunum", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Yorgunluğu ciddiye almak iyidir. Bu haftaya mı özel, yoksa {gunleri} hep yorgun mu oluyorsun?",
      "Dinlenmek istemen çok doğal. {Gunler} hep böyle mi, yoksa bu hafta mı ağır geçti?",
      "Tamam, kendini zorlama. Yorgunluğun bu haftaya mı özel, yoksa {gunler} hep mi böyle?"],
    c: [["Yalnız bu hafta","neden.buhafta"],["{Gunler} genelde böyle","neden.genel"]] },
  "neden.buhafta": { g: "Neden olmuyor", b: "Yalnız bu hafta", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Tamam, bu hafta böyle olsun. Kheiron'la ben konuşurum, koşuna başka bir gün ararız.",
      "Anlaştık, {gunler} yine koşu günün olarak kalıyor. Bu seferki için sana uyan günü Kheiron'un kartında seçebilirsin.",
      "Olur böyle haftalar, için sıkılmasın. Haftanın kalanına Kheiron'la birlikte bakarız.",
      "Tamam, demek bir kerelik. Bunu düzenin diye defterime yazmıyorum.",
      "Anladım, bu hafta ağır gelmiş. Kheiron'a ben anlatırım, sen de sana uyan günü ona söyle."],
    not: "Gün seçmeye çağıran iki söz (ikinci ve beşinci) yalnız Kheiron'un kartında en az bir gün düğmesi çıkacaksa seçilir" },
  "neden.sorulmadan": { g: "Neden olmuyor", b: "\"Yalnız bu hafta mı\" sorulmadan kapanış", k: "E", yer: "Eir'in penceresi", z: "Haftası hep değişen ya da yarışa 14 gün ve az kalan",
    s: [
      "Tamam, haber verdiğin iyi oldu. Kheiron'la bakarız, koşuna uygun bir gün varsa kartında görürsün.",
      "Anladım, bugünü geçelim. Haftanın kalanını Kheiron'la yeniden konuşurum."] },
  "neden.genel": { g: "Neden olmuyor", b: "Genelde böyle", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Anladım, {gunler} sana göre değil. Kheiron'la konuşayım, koşuna daha rahat bir gün bulalım.",
      "Tamam, bunu defterime yazdım. Kheiron'la konuşacağım, koşuların sana daha uygun günlere gelsin.",
      "Tamam, {gunler} sana uymuyor, bunu unutmam. Haftanı buna göre kurmasını Kheiron'dan isterim."] },
  "neden.usen.isaret": { g: "Neden olmuyor", b: "Üşeniyorum, küçük bir işaret var", k: "E", yer: "Eir'in penceresi", z: "Bir güçlü ya da iki zayıf işaret",
    s: [
      "Belki de üşenmek değildir, {isaret}. Hâlâ olağan aralıkta ama Kheiron'dan bugünü hafif tutmasını isterim.",
      "Olabilir, {isaret}. Küçük bir fark ama bugünkü isteksizliğin bundan olabilir, kendine kızma.",
      "Bugün isteksiz olman boşuna olmayabilir, {isaret}. Büyük bir şey değil ama Kheiron'la bunu konuşacağım.",
      "Bir de şuna bak, {isaret}. Belki bedenin yorulduğunu senden önce fark etti."] },
  "neden.usen.adim": { g: "Neden olmuyor", b: "Üşeniyorum, ekip koşuyu zaten hafifletmiş", k: "E", yer: "Eir'in penceresi", z: "Ekip adımı 1 ve üstü",
    s: [
      "Belki üşenmek değildir, {isaret}. Kheiron da bugünü bu yüzden zaten hafif tuttu.",
      "Bugün isteksiz olman normal, {isaret}. Kheiron'un bugün için ne yazdığına bir bak, zaten seni zorlamıyor."] },
  "neden.usen.yok": { g: "Neden olmuyor", b: "Üşeniyorum, işaret yok", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Açıkça söylemen iyi oldu. {Bakilande} seni yoracak bir şey görmedim, istersen bir de Kheiron'un önerisine bak.",
      "Herkesin böyle günü olur, {bakilane} baktım, hepsi her zamanki gibi. Yorgunluktan değil gibi duruyor.",
      "Olur böyle günler. {Bakilande} yorgunluk görmedim, Kheiron'un da sana bir önerisi olacak.",
      "Peki, açık konuşman iyi. {Bakilande} dikkat çeken bir şey yok, belki de bugün yalnızca canın istemiyor.",
      "Anladım, bugün isteğin yok. {Bakilane} baktım, seni yoran bir şey bulamadım, bir de Kheiron'un ne dediğine bak."],
    not: "Yalnız gerçekten bakılmış ve olağan çıkmış değerler sayılır: \"Nabzında ve uykunda\", gece saat takmayanda \"Yükünde ve son koşunda\"" },
  "neden.usen.veriyok": { g: "Neden olmuyor", b: "Üşeniyorum, nabız verisi yok", k: "E", yer: "Eir'in penceresi", z: "Nabız ve HRV hiç yok",
    s: [
      "Açıkça söylemen iyi oldu. Elimde nabzın yok, o yüzden yorgun musun yoksa canın mı istemiyor, bilemem.",
      "Peki, söylediğin iyi oldu. Nabzını göremediğim için yorgun olup olmadığını söyleyemem, Kheiron haftana bakıp bir öneri verecek.",
      "Anladım, bugün isteğin yok. Saatinden nabız gelmediği için ben bir şey diyemem, Kheiron'un haftana göre bir önerisi olacak."] },
  "neden.usen.agri": { g: "Neden olmuyor", b: "Üşeniyorum, son 7 günde ağrı ya da hastalık var", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Birkaç gün önce ağrın olduğunu yazmıştın. Seni yine o mu tutuyor?",
      "Geçen günlerde bir ağrın vardı. Bugün seni durduran o olabilir mi?",
      "Geçen günkü ağrın aklıma geldi. Bugün seni tutan yine o mu?"],
    c: [["Evet","neden.agri"],["Hayır, üşeniyorum","neden.usen.agri.son"]] },
  "neden.usen.ilk": { g: "Neden olmuyor", b: "Üşeniyorum, ilk üç hafta", k: "E", yer: "Eir'in penceresi", z: "Saati var ama olağan nabzı daha bilinmiyor",
    s: [
      "Nabzının olağan hâlini daha öğreniyorum, o yüzden yorgun musun bilemem. Kheiron bu kez yalnız haftana bakıp bir öneri verecek.",
      "Seni daha yeni tanıyorum, bugünkü nabzına bakıp bir şey söylemek erken olur. Kheiron haftana bakıp sana bir şey önerecek."] },
  "neden.usen.hasta": { g: "Neden olmuyor", b: "Üşeniyorum, yeni hastalıktan kalkmış", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Hastalıktan yeni kalktın, isteksizliğin ondan olabilir. Kendini hâlâ halsiz hissediyor musun?"],
    c: [["Evet","neden.hasta"],["Hayır, üşeniyorum","neden.usen.agri.son"]] },
  "neden.usen.agri.son": { g: "Neden olmuyor", b: "Kapanış", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Tamam, yine de bugün seni zorlamak istemem. Kheiron'la ben konuşurum, koşun bugün beklesin.",
      "Olur, bugün üstüne gelmem. Daha yeni toparlandın, bir gün fazladan dinlenmek iyi gelir.",
      "Peki, bugün böyle olsun. Haftanın kalanına Kheiron'la bakarız, sen dinlen."] },
  "neden.agir": { g: "Neden olmuyor", b: "Bu koşu bana ağır geliyor", k: "E", yer: "Eir'in penceresi", z: "Yalnız sert koşu gününde",
    s: [
      "Bunu söylemen iyi oldu. Sana ağır gelen ne?",
      "Olabilir, sert koşu herkesin gözünü korkutur. Zor gelen kısmı hangisi?"],
    c: [["Bacaklarım yorgun","neden.yalniz.kapan"],["Tempoyu tutturamıyorum","neden.agir.tempo"],["Bir yerim ağrıyor","neden.agri"],["Aslında üşeniyorum","neden.usen.yok"]] },
  "neden.yalniz.kapan": { g: "Neden olmuyor", b: "Bacaklarım yorgun", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Bunu fark etmen iyi. Yorgun bacakla sert koşmanın faydası olmaz, Kheiron'la konuşayım, bu koşu birkaç gün beklesin."] },
  "neden.agir.tempo": { g: "Neden olmuyor", b: "Tempoyu tutturamıyorum", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Tempoyu her gün tutturmak kolay değil. Kheiron'a söyleyeyim, bugün senden tempo istemesin."] },
  "neden.hasta": { g: "Neden olmuyor", b: "Hastayım ya da ağrım var", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Geçmiş olsun. Hangisi seni rahatsız ediyor?",
      "Önce neyin olduğunu anlayayım. Hangisi seni rahatsız ediyor?"],
    c: [["Burnum ya da boğazım","neden.hasta.son"],["Ateş, öksürük ya da kas ağrısı","neden.ates"],["Midem bozuk","neden.mide"],["Yalnız halsizim","neden.halsiz"],["Bir yerim ağrıyor","neden.agri"],["Göğüs ağrısı, çarpıntı, bayılma","neden.acil"]],
    not: "Bu konuşmada \"geçmiş olsun\" dendiyse ikinci söz" },
  "neden.hasta.son": { g: "Neden olmuyor", b: "Burun ya da boğaz", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Bunu söylediğin için teşekkürler, kendine dikkat et. Kheiron'a söyleyeyim, bugün seni yormasın."] },
  "neden.ates": { g: "Neden olmuyor", b: "Ateş, öksürük ya da kas ağrısı", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Bu hâlde koşma, bugün dinlen. Göğsünde ağrı, nefes darlığı ya da çarpıntı olursa hemen acile git."] },
  "neden.acil": { g: "Neden olmuyor", b: "Göğüs ağrısı, çarpıntı, baş dönmesi ya da bayılma", k: "E", yer: "Eir'in penceresi", z: "Başka soru sorulmaz", sabit: 1,
    s: [
      "Bugün koşma. Şu an sürüyorsa hemen 112'yi ara ya da acile git, geçtiyse de bugün bir doktora görün."] },
  "neden.mide": { g: "Neden olmuyor", b: "Midem bozuk", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Miden bozukken koşma, bugün dinlen. Kusma ya da ishal su kaybettirir, içebildiğin kadar su iç, bir günden uzun sürerse doktora görün."] },
  "neden.halsiz": { g: "Neden olmuyor", b: "Yalnız halsizim", k: "E", yer: "Eir'in penceresi", z: "Bugün koşu yok, ertesi sabah hasta.belirsiz",
    s: [
      "Bugün dinlen, halsizken koşmak seni daha çok yorar. Yarın sabah nasıl olduğunu sorarım."] },
  "neden.agri": { g: "Neden olmuyor", b: "Bir yerim ağrıyor", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Bu ağrı seni ne kadar zorluyor?",
      "Önce ağrını anlayayım. Koşmana ne kadar engel oluyor?"],
    c: [["Hafif","agri.yer"],["Koşarken artıyor","agri.yer"],["Topallatıyor","agri.yer"]] },
  "neden.agri.son": { g: "Neden olmuyor", b: "Hafif ya da koşarken artan", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Tamam, bunu takip edeceğim ve yarın sabah yine soracağım. Bugün o ağrıyı zorlama, Kheiron'a da haber veriyorum."] },
  "neden.agri.topal": { g: "Neden olmuyor", b: "Topallatıyor", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Bununla koşulmaz, bugün ayağını zorlama. İki üç günde geçmezse bir doktora ya da fizyoterapiste görün."] },
  "agri.nokta": { g: "Neden olmuyor", b: "Kemik bölgesiyse", k: "E", yer: "Eir'in penceresi", z: "Ayak, kaval ya da kasık",
    s: [
      "Bir şey daha sorayım. Parmağınla bastırınca acıyan tek bir nokta var mı, ya da dinlenirken de ağrıyor mu?"],
    c: [["Evet","agri.gece.evet"],["Hayır","neden.agri.son"]],
    not: "Topallatıyorsa [Hayır] neden.agri.topal'e gider" },
  "agri.yer": { g: "Neden olmuyor", b: "Ağrının yeri", k: "E", yer: "Eir'in penceresi", z: "Yeni ağrıda bir kez, aynı ağrıda yeniden sorulmaz",
    s: [
      "Tam olarak neresi ağrıyor?",
      "Yerini de bileyim, ağrı tam nerende?"],
    c: [["Ayak ya da bilek","agri.nokta"],["Kaval ya da baldır","agri.nokta"],["Diz","agri.gece"],["Kalça ya da kasık","agri.nokta"],["Başka bir yer","agri.gece"]],
    not: "Bu ağrının yeri yazılmışsa atlanır, eksik kalan yalnız nokta ya da dinlenirken sorusuysa doğrudan o gelir" },
  "neden.hava": { g: "Neden olmuyor", b: "Hava kötü", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Haklısın, bu havada insanın içinden çıkmak gelmiyor. Kheiron'la ben konuşurum, bugünkü koşuna daha uygun bir zaman ararız. Yine de ona bir uğra, hangi günün sana uyduğunu en iyi sen bilirsin.",
      "Bu havada kimse seni zorlayamaz. Koşunu Kheiron'la konuşurum, sana uyan bir gün varsa kartında seçebilirsin.",
      "Tamam, bugünü geçelim, böyle havada evde olmak da güzel. Haftanın kalanına Kheiron'la bakarız."],
    sabit: 1,
    not: "İlk söz Kerem'in kendi cümlesinden (31 Aralık 12:29). Davet Kheiron'un kartında gün düğmesi varken geçerli, uyan gün tekse k.tekgun. Kaydırmak haftayı bozuyorsa neden.hava.bozuk" },
  "neden.hava.bozuk": { g: "Neden olmuyor", b: "Hava kötü, koşu kaydırılamıyor", k: "E", yer: "Eir'in penceresi", z: "Kaydırmak haftayı bozuyorsa neden.hava ve neden.hava.liste yerine",
    s: [
      "Haklısın, bu havada insanın içinden çıkmak gelmiyor. Kheiron'la ben konuşurum, sen de ona bir uğra, bugün için bir önerisi olabilir.",
      "Seni anlıyorum, böyle havada evden çıkmak zor. Kheiron'la konuşayım, koşuyu kaydıramazsak sana başka bir yol önersin."] },
  "neden.hava.liste": { g: "Neden olmuyor", b: "Hava kötü ya da karanlık", k: "E", yer: "Eir'in penceresi", z: "\"Başka bir şey var\" listesinden, karanlık için de geçerli",
    s: [
      "Haklısın, böyle bir günde çıkmak istememen çok normal. Kheiron'la konuşurum, koşuna daha uygun bir zaman ararız."] },
  "neden.gizli": { g: "Neden olmuyor", b: "Söylemek istemiyorum", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Olur, sormam. Kheiron'a yalnız koşunun olmadığını söylerim, sebebi sende kalır.",
      "Tamam, sende kalsın. Koşunun olmadığını bilmem yeter."] },

  // ───────── Kheiron'un kararı
  "k.isaret.sert": { g: "Kheiron'un kararı", b: "Küçük işaret, sert koşu", k: "K", yer: "Bugün kartı ve Bildirim", z: "Sabah nabzı ölçülen",
    s: [
      "Bugün sert koşu yok, {dk} dakika kolay koş yeter. Yarın sabah nabzına bakıp sert koşunun gününü öyle seçeceğim.",
      "Sert koşuyu bugünden kaldırdım, yerine {dk} dakikalık kolay bir koşu koydum. Gününü yarın sabahki nabzına göre söylerim.",
      "Bugün yalnız {dk} dakika, o da kolay. Sert koşu kaçmıyor, gününü yarın sabah nabzına bakıp söyleyeceğim."],
    c: [["Kolay koşarım","k.kolay.tamam"],["Bugün dinleneyim","k.dinlen"],["Yine de planı koşacağım","k.sert.yine"]] },
  "k.isaret.sert.nabizsiz": { g: "Kheiron'un kararı", b: "Küçük işaret, sabah nabzı yok", k: "K", yer: "Bugün kartı ve Bildirim", z: "Gece saat takmayan",
    s: [
      "Bugün sert koşu yok, {dk} dakika kolay koş yeter. Nasıl geçtiğine bakıp sert koşunun gününü yarın söylerim."],
    c: [["Kolay koşarım","k.kolay.tamam"],["Bugün dinleneyim","k.dinlen"],["Yine de planı koşacağım","k.sert.yine"]] },
  "k.isaret.uzun": { g: "Kheiron'un kararı", b: "Küçük işaret, uzun koşu", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Uzun koşuyu bugün yapmıyoruz, {dk} dakika kolay koşman yeter. Uzun koşunu {yeniye} koydum.",
      "Bugün uzun koşu yok, {dk} dakika kolay koş. {Yeniye} daha dinlenmiş olursun, uzun koşunu oraya koydum."],
    c: [["Kolay koşarım","k.kolay.tamam"],["Bugün dinleneyim","k.dinlen.uzun"],["Yine de planı koşacağım","k.uzun.yine"]],
    not: "Yeni gün en erken iki gün sonra" },
  "k.isaret.kolay": { g: "Kheiron'un kararı", b: "Küçük işaret, kolay koşu", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Bugünkü koşunu {dk} dakikaya indirdim. Rahat rahat koş, iyi gelmezse daha erken dön.",
      "Bugün {dk} dakika yeter. Zorlanırsan daha erken bırak.",
      "Koşunu kısalttım, {dk} dakika kolay. Bugün bundan fazlası gerekmiyor."],
    c: [["Tamam","k.kolay.tamam"],["Bugün dinleneyim","k.dinlen"]] },
  "k.kolay.tamam": { g: "Kheiron'un kararı", b: "Kolay koşmayı kabul edince", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Güzel. Sohbet edebileceğin hızda kal, gerisi yarının işi.",
      "Anlaştık, hızına bakma. Rahat rahat koş, bugün istediğim bu kadar.",
      "Tamam, nefesin rahat kalsın. Bugün yavaş gitmek doğru olan.",
      "İyi seçim. Bugün bu kadarı sana yeter."] },
  "k.dinlen": { g: "Kheiron'un kararı", b: "Bugün dinleneyim", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, bugün dinlen. {Adin} yerinde duruyor, gününü yarın söylerim.",
      "Peki, bugün koşu yok. Yarın sabah {adinin} gününü söylerim."] },
  "k.dinlen.uzun": { g: "Kheiron'un kararı", b: "Uzun koşu günü dinlenmek", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, bugün dinlen. Uzun koşun {yeniGun}, yeri hazır."] },
  "k.bedava": { g: "Kheiron'un kararı", b: "Üşenme, erteleme bir şey bozmuyor", k: "K", yer: "Bugün kartı ve Bildirim", z: "İkinci gün artık bozuyorsa",
    s: [
      "{Adini} yarın yaparsan haftan aynen duruyor. {SonrayaKalirsa} {otekine} yer kalmaz, o yüzden en geç yarın.",
      "Bugün olmasa da haftan bozulmuyor. {Adini} {yeniye} alabilirim, ondan sonrası {otekini} sıkıştırıyor.",
      "Bugün çıkmazsan bir şey kaybetmiyorsun, {adini} {yeniye} koyarım. Daha geçe kalırsa {otekinle} çakışıyor."],
    c: [["{Yeniye} al","k.alindi"],["Bugün çıkıyorum","k.cikiyor"]] },
  "k.bedava.iki": { g: "Kheiron'un kararı", b: "Üşenme, iki gün de boş", k: "K", yer: "Bugün kartı ve Bildirim", z: "Ertesi iki gün de bozmuyorsa",
    s: [
      "Haftanda yer var, {adini} {son} gününe kadar istediğin gün yapabilirsin. Ben şimdilik {yeniye} koyuyorum."],
    c: [["{Yeniye} al","k.alindi"],["Bugün çıkıyorum","k.cikiyor"]] },
  "k.bedava.iyi": { g: "Kheiron'un kararı", b: "Yarın gerçekten daha iyiyse", k: "K", yer: "Bugün kartı ve Bildirim", z: "Dün koşmuş, hava yarın uygun ya da yarın daha erken koşabilecekse",
    s: [
      "Dün koştun, bir gün ara verirsen bu sert koşuya daha dinlenmiş çıkarsın. Yarına alalım, haftanın geri kalanı değişmiyor.",
      "Yarın hava bu koşuya daha uygun görünüyor. {Adini} yarına alalım, haftanın geri kalanı değişmiyor."],
    c: [["Yarına al","k.alindi"],["Bugün çıkıyorum","k.cikiyor"]] },
  "k.kucuk": { g: "Kheiron'un kararı", b: "Üşenme, küçük bir kayma", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "{Yeniye} alabilirim ama o zaman {otekin} {otekiYeniye} kayıyor. Bugün çıkarsan hiçbiri yerinden oynamaz.",
      "Bugün çıkarsan haftan olduğu gibi kalır. {Yeniye} alırsam {otekin} {otekiYeniye} geçer, o da olur.",
      "{Adini} {yeniye} koyarsam {otekin} {otekiYeniye} geçiyor. Olur ama bugün çıkarsan düzenin hiç değişmez."],
    c: [["Bugün çıkıyorum","k.cikiyor"],["{Yeniye} al","k.kucuk.alindi"]] },
  "k.boz.sigmaz": { g: "Kheiron'un kararı", b: "Üşenme, koşu sığmıyor", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Yarına alırsam {otekine} yer kalmıyor, çünkü ikisinin arasında bir boş gün gerekiyor. Bugün çıkarsan ikisi de yerinde kalır.",
      "Bu koşuyu bugün yapmanı isterim, çünkü yarına kalırsa {otekini} çıkarmam gerekecek. İkisini de kaybetmeyelim.",
      "Bugünü boş geçersen {otekinin} yeri kalmıyor. Bu hafta ikisini de istiyorum, o yüzden bugün çıkmanı öneririm."],
    c: "bozan" },
  "k.kucuk.alindi": { g: "Kheiron'un kararı", b: "Küçük kaymada başka güne alınınca", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, {adini} {yeniye} aldım. {Otekin} da {otekiYeniye} geçti.",
      "{Adin} {yeniye}, {otekin} {otekiYeniye} geçti. Bugün dinlen."] },
  "k.boz.son": { g: "Kheiron'un kararı", b: "Üşenme, haftanın son günü", k: "K", yer: "Bugün kartı ve Bildirim", z: "Pazartesi ve salı da olmuyorsa",
    s: [
      "Bugün haftanın son günü, bu koşuyu kaydıracak yer kalmadı. Çıkmazsan bu hafta {plan} koşu yerine {olan} koşuyla biter.",
      "Haftanın son günü bugün. Çıkarsan {plan} koşuyu tamamlıyorsun, çıkmazsan {olan} koşuda kalıyorsun."],
    c: "bozan" },
  "k.boz.ara": { g: "Kheiron'un kararı", b: "Üşenme, ara uzuyor", k: "K", yer: "Bugün kartı ve Bildirim", z: "Plazma sınırı aşılıyorsa",
    s: [
      "Yarına kalırsa son koşunun üzerinden {n} gün geçmiş olacak. Kan hacmin aşağı yukarı bu kadar aradan sonra azalmaya başlıyor.",
      "Yarına kalırsa son koşunun üzerinden {n} gün geçmiş olacak. Arayı bu kadar uzatmadan kısa da olsa çık."],
    c: "bozan" },
  "k.boz.gun": { g: "Kheiron'un kararı", b: "Üşenme, öteki koşu alışılmadık güne düşüyor", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Yarına alırsam {otekin} {otekiYeniye} kalıyor, sense {otekiYenileri} hiç koşmuyorsun. Bugün çıkarsan o gün yine boş kalır."],
    c: "bozan" },
  "k.boz.gelecek": { g: "Kheiron'un kararı", b: "Üşenme, gelecek hafta eksiliyor", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Yarına alırsam gelecek haftanın ilk sert koşusuna yeterince ara kalmıyor. Bugün çıkarsan iki haftan da yerinde kalır."],
    c: "bozan" },
  "k.boz.dun": { g: "Kheiron'un kararı", b: "Dün bedavaydı, bugün son gün", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Dün yer vardı, bugün son gün. Yarına kalırsa {otekin} sığmıyor."],
    c: "bozan" },
  "k.boz.defter": { g: "Kheiron'un kararı", b: "Defterde \"çoğunda gerek yokmuş\" varsa öne gelen cümle", k: "K", yer: "Bugün kartı", z: "Yalnız bozan ertelemede, en az 5 sonuç birikince. Ardından k.boz.* sözünün ilk cümlesi gelir",
    s: [
      "Böyle dediğin son {n} günün {kSi} nabzın her zamanki gibiydi."],
    c: "bozan" },
  "k.ondk.evet": { g: "Kheiron'un kararı", b: "On dakika çıkarım", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Anlaştık, on dakika kolay koş. Devam etmek istersen kolay sürdür, istemezsen dön, koşmuş sayarım.",
      "Güzel, on dakika yeter. Açılırsan sürdür, açılmazsan dön, bugün yine de çıkmış olursun."] },
  "k.birak": { g: "Kheiron'un kararı", b: "Yine bugün olmayacak", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, bugünü bırakıyorum. Bu hafta {otekini} korudum, {adin} haftaya kendi gününde olacak.",
      "Peki, bugün kapandı. {Adini} {yeniye} koydum, haftanın geri kalanı yerinde.",
      "Peki, bugün kalsın. {Otekin} yerinde, ona odaklanalım.",
      "Tamam, ısrar etmiyorum. {Adini} bu hafta bıraktım, {otekin} duruyor."] },
  "k.cikiyor": { g: "Kheiron'un kararı", b: "Tamam, çıkıyorum", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Güzel, iyi koşular. Nasıl geçtiğine dönünce bakarız.",
      "İyi karar. İlk dakikalar ağır gelirse aldırma, birazdan açılırsın.",
      "Güzel, haftan olduğu gibi kalıyor. Kolay gelsin.",
      "Tamam, acele etme. Isınarak başla, gerisi kendiliğinden gelir.",
      "Anlaştık, yolun açık olsun. Dönünce konuşuruz."] },
  "k.kolaya": { g: "Kheiron'un kararı", b: "Sert yerine kolay koşayım", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Olur, {dk} dakika kolay koş. Bu hafta {adini} bırakıyorum, {otekin} yerinde."],
    not: "Bugünkü koşu zaten kolaysa düğme gösterilmez" },
  "k.alindi": { g: "Kheiron'un kararı", b: "Koşu başka güne alındı", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, {adini} {yeniye} aldım. Bugün dinlen.",
      "Oldu, {adin} artık {yeniGun}. Haftanın geri kalanı yerinde.",
      "Tamam, {adin} {yeniye} geçti. Bugünü dinlenerek geçir.",
      "{Adini} {yeniye} yazdım. Bugün koşuyu düşünme.",
      "Anlaştık, {yeniGun} koşuyorsun. Kalan koşuların aynı."] },
  "k.pazartesi": { g: "Kheiron'un kararı", b: "Gelecek haftaya geçiyor", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Bu hafta yer kalmadı ama {adini} {yeniye} alabilirim, gelecek haftan aynen duruyor. Sana uyar mı?"],
    c: [["{Yeniye} al","k.alindi"],["Bugün çıkıyorum","k.cikiyor"]] },
  "k.hickosmadi": { g: "Kheiron'un kararı", b: "Yeni gün hiç koşmadığı bir gün", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Son üç ayda {yenileri} hiç koşmadın. Bu hafta o gün sana uyar mı?"],
    c: [["Uyar","k.alindi"],["Uymaz","k.baska"]] },
  "k.engel": { g: "Kheiron'un kararı", b: "Vakit, plan ya da yorgunluk: yalnız bu hafta", k: "K", yer: "Bugün kartı ve Bildirim", z: "Vakit ya da başka plan. Yorgunlukta k.yorgun",
    s: [
      "Bu haftaki {adini} {yeniye} aldım, öteki koşuların yerinde. Sana daha uygun bir gün varsa aşağıdan seç.",
      "{Adini} {yeniye} koydum, başka hiçbir şey kaymadı. Gelecek hafta {gun} yine senin koşu günün.",
      "{Gun} bu hafta sana uymuyor, {adini} {yeniye} koydum. Ötekilere dokunmadım.",
      "Olur, bu hafta {adin} {yeniye} geçti. Gelecek hafta düzenin aynı."],
    c: [["Tamam",null],["{gunA} olsun","k.alindi"],["{gunB} olsun","k.alindi"],["Bu hafta olmasın","k.haftaya"]],
    not: "Gün düğmeleri yalnız haftanın dizilimini bozmayan, kapalı olmayan ve son 84 günde koşulmuş günlerden, en çok iki. Başka uyan gün yoksa bu söz yerine k.tekgun" },
  "k.engel.sigmaz": { g: "Kheiron'un kararı", b: "Yalnız bu hafta, sığmıyor", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Bu hafta {adini} bırakıyorum, {otekin} yerinde. Eksik kalanı tamamlamaya çalışma.",
      "{Adine} bu hafta yer yok, onu çıkardım. {Otekin} duruyor, bu kadarı yeter."],
    c: [["Tamam",null]] },
  "k.haftaya": { g: "Kheiron'un kararı", b: "Bu hafta olmasın", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, {adini} bu hafta bırakıyorum. Eksik kaldı diye öteki günlere fazlasını sıkıştırma.",
      "Peki, bu hafta {adin} yok. {Otekin} yerinde, haftaya düzenin aynı."] },
  "k.kapandi": { g: "Kheiron'un kararı", b: "Gün kapandı", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "{Gunleri} koşu günlerinden çıkardım, {adin} artık {yenileri} olacak. {Otekinin} yeri değişmedi.",
      "Bundan sonra {gunleri} sana koşu yazmıyorum. {Adin} {yeniye} geçti, haftanın geri kalanı aynı."],
    c: [["Tamam",null],["{YeniDa} olmaz","k.baska.kalici"]] },
  "k.baska": { g: "Kheiron'un kararı", b: "O gün de olmaz", k: "K", yer: "Bugün kartı", z: "Yalnız bu haftanın koşusu",
    s: [
      "Peki, başka günlere baktım. Hangisi sana uyar?"],
    c: [["{gunA}","k.alindi"],["{gunB}","k.alindi"],["Hiçbiri","k.haftaya"]] },
  "k.baska.kalici": { g: "Kheiron'un kararı", b: "Kapanan günün yerine", k: "K", yer: "Bugün kartı", z: "k.kapandi'den sonra",
    s: [
      "Peki, bundan sonrası için başka günlere baktım. Hangisi sana uyar?"],
    c: [["{gunA}","k.kapandi.yeni"],["{gunB}","k.kapandi.yeni"],["Hiçbiri","k.sayi"]] },
  "k.kapandi.yeni": { g: "Kheiron'un kararı", b: "Yeni gün kalıcı", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "{Adin} bundan sonra {yeniGun}. Haftanın geri kalanı aynı kaldı."] },
  "k.sayi": { g: "Kheiron'un kararı", b: "Koşular sığmıyor, sayı sorulur", k: "K", yer: "Bugün kartı", z: "Gün kalıcı kapandı, koşular sığmıyor",
    s: [
      "Kalan günlere {az} koşu rahat sığıyor. Haftada {aza} inelim mi?"],
    c: [["{Aza} inelim","k.sayi.indi"],["{Cok} kalsın, sığanı yaz","k.sayi.kaldi"]] },
  "k.sayi.dar": { g: "Kheiron'un kararı", b: "Gün kapanmadan sayı sorusu", k: "K", yer: "Bugün kartı", z: "\"Hep böyle\" denince ya da en az açık gün sınırında",
    s: [
      "Haftana {cok} koşu fazla geliyor olabilir. Bir süre {aza} inelim mi?"],
    c: [["{Aza} inelim","k.sayi.indi"],["{Cok} kalsın","k.sayi.kaldi2"]] },
  "k.sayi.indi": { g: "Kheiron'un kararı", b: "Sayı indi", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, haftada {az} koşu. Uzun koşun duruyor, istediğin zaman yeniden artırırız."] },
  "k.sayi.kaldi": { g: "Kheiron'un kararı", b: "Sayı kaldı", k: "K", yer: "Bugün kartı", z: "Sığan kadar koşu yazılır, soru 4 hafta gelmez",
    s: [
      "Olur, sayı aynı kalıyor. Sığan koşuları yazarım, dört hafta sonra yeniden bakarız."] },
  "k.kendi": { g: "Kheiron'un kararı", b: "Düzen sorusu iki kez cevapsız kaldı", k: "K", yer: "Bugün kartı ve Bildirim", z: "Karar 11",
    s: [
      "{Gun} koşuların dört haftanın üçünde olmadı, {adini} {yeniye} aldım. Yanlış anladıysam geri alırım.",
      "Son haftalarda {gunleri} koşu olmuyor. O yüzden {adini} {yeniye} geçirdim, istersen eski hâline döneriz."],
    c: [["Tamam",null],["Eskisi gibi kalsın","k.kendi.geri"]] },
  "k.kendi.geri": { g: "Kheiron'un kararı", b: "Eskisi gibi kalsın", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, {gun} yerinde kalıyor. Bunu bir daha kendim değiştirmem."] },
  "k.tempo": { g: "Kheiron'un kararı", b: "Tempoyu tutturamayana", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Bugün tempoyu unut. Tekrarlarda iki üç sözcük söyleyebildiğin zorlukta kal, iki tekrar yeter."],
    c: [["Tamam",null],["Bugün olmayacak","k.birak"]],
    not: "Eşik koşusunda \"nabzına göre koş\" denir. Kısa tekrarda nabız geç yükseldiği için his söylenir" },
  "k.hava": { g: "Kheiron'un kararı", b: "Hava kötü", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Hava için direnmem, {adini} {yeniye} aldım. Başka bir gün sana daha uygunsa aşağıdan seç.",
      "{Adini} {yeniye} koydum, tahmin o gün daha iyi görünüyor. İstersen başka bir gün de seçebilirsin.",
      "Tamam, bugün olmasın. {Adini} {yeniye} koydum, uymazsa aşağıdan değiştir."],
    c: [["Tamam",null],["Bantta koşacağım","k.bant"],["{gunA} olsun","k.alindi"],["{gunB} olsun","k.alindi"],["Bu hafta olmasın","k.haftaya"]],
    not: "\"Tahmin o gün daha iyi\" yalnız doğruysa. Gün düğmeleri yalnız haftanın dizilimini bozmayan, kapalı olmayan ve son 84 günde koşulmuş günlerden, en çok iki. Başka uyan gün yoksa bu söz yerine k.tekgun. Tahmini kötü olan günler de çıkmaz. Kaydırmak haftayı bozuyorsa k.hava.oner.*, öneri yapılmayan havada k.hava.yok" },
  "k.tekgun": { g: "Kheiron'un kararı", b: "Uyan tek gün var", k: "K", yer: "Bugün kartı ve Bildirim", z: "Hava, vakit ya da yorgunluktan sonra seçilecek ikinci bir gün yoksa",
    s: [
      "Bu hafta {adine} uyan tek gün {yeni}, onu oraya koydum. O gün de olmazsa bu hafta bırakırız."],
    c: [["Tamam",null],["{YeniDa} olmaz","k.haftaya"]] },
  "k.hava.oner.yagmur": { g: "Kheiron'un kararı", b: "Kaydırmak haftayı bozuyor, yağmur", k: "K", yer: "Bugün kartı ve Bildirim", z: "Yağmurun haber kademesi",
    s: [
      "Bu koşuyu başka güne alırsam haftanın geri kalanı bozuluyor. İnce bir yağmurluk giyip adımlarını kısa tutarsan bugün de rahat koşarsın. Yine de çıkmak istemezsen bu haftayı bir koşu eksik geçeriz.",
      "Bu hafta {adine} başka yer kalmadı. Siperli bir şapka takıp evine yakın kısa turlar atarsan ıslandığında hemen dönersin. İçinden gelmiyorsa bu haftayı bir koşu eksik geçeriz."],
    sabit: 1,
    c: [["Bugün çıkarım","k.hava.cikar"],["Bantta koşacağım","k.bant"],["Bugün çıkmayacağım","k.hava.eksik"]],
    not: "Bir kez söylenir. Yalnız kaydırmak haftayı bozuyorsa, hava tehlike kademesinde değilse ve ağrı, hastalık, bekleme günü ya da ekip adımı yoksa. Birinci söz yalnız Eir o gün yağmurluktan ya da kısa adımdan söz etmediyse, yoksa ikinci söz" },
  "k.hava.oner.kar": { g: "Kheiron'un kararı", b: "Kaydırmak haftayı bozuyor, hafif kar", k: "K", yer: "Bugün kartı ve Bildirim", z: "Karın haber kademesi",
    s: [
      "Bu koşuyu başka güne alırsam haftanın geri kalanı kayıyor. Temizlenmiş bir yolda, evine yakın kısa turlar atabilirsin. İçinden gelmiyorsa bu haftayı bir koşu eksik geçeriz."],
    sabit: 1,
    c: [["Bugün çıkarım","k.hava.cikar"],["Bantta koşacağım","k.bant"],["Bugün çıkmayacağım","k.hava.eksik"]],
    not: "Bir kez söylenir. Yalnız kaydırmak haftayı bozuyorsa, hava tehlike kademesinde değilse ve ağrı, hastalık, bekleme günü ya da ekip adımı yoksa" },
  "k.hava.oner.sicak": { g: "Kheiron'un kararı", b: "Kaydırmak haftayı bozuyor, sıcak", k: "K", yer: "Bugün kartı ve Bildirim", z: "Sıcağın dikkat kademesi",
    s: [
      "Bu koşuyu kaydırırsam haftanın geri kalanı bozuluyor. İstersen bugün yalnız {dk} dakika, sohbet edecek kadar yavaş koş. Çıkmak istemezsen bu haftayı bir koşu eksik geçeriz."],
    sabit: 1,
    c: [["Bugün çıkarım","k.hava.cikar"],["Bantta koşacağım","k.bant"],["Bugün çıkmayacağım","k.hava.eksik"]],
    not: "Bir kez söylenir. Yalnız kaydırmak haftayı bozuyorsa, hava tehlike kademesinde değilse ve ağrı, hastalık, bekleme günü ya da ekip adımı yoksa" },
  "k.hava.oner.soguk": { g: "Kheiron'un kararı", b: "Kaydırmak haftayı bozuyor, soğuk", k: "K", yer: "Bugün kartı ve Bildirim", z: "Soğuğun haber kademesi",
    s: [
      "Bu hafta {adine} başka yer kalmadı. İçeride ısınıp öyle çıkar, evine yakın turlar atarsan üşüdüğünde hemen dönersin. Çıkmak istemezsen bu haftayı bir koşu eksik geçeriz."],
    sabit: 1,
    c: [["Bugün çıkarım","k.hava.cikar"],["Bantta koşacağım","k.bant"],["Bugün çıkmayacağım","k.hava.eksik"]],
    not: "Bir kez söylenir. Yalnız kaydırmak haftayı bozuyorsa, hava tehlike kademesinde değilse ve ağrı, hastalık, bekleme günü ya da ekip adımı yoksa" },
  "k.hava.oner.ruzgar": { g: "Kheiron'un kararı", b: "Kaydırmak haftayı bozuyor, rüzgâr", k: "K", yer: "Bugün kartı ve Bildirim", z: "Rüzgârın dikkat kademesi",
    s: [
      "Bu koşuyu başka güne alınca haftanın geri kalanı bozuluyor. Üstüne oturan bir şey giyip hızına bakmadan koşarsan bu rüzgârda da rahat edersin. Çıkmak istemezsen bu haftayı bir koşu eksik geçeriz."],
    sabit: 1,
    c: [["Bugün çıkarım","k.hava.cikar"],["Bantta koşacağım","k.bant"],["Bugün çıkmayacağım","k.hava.eksik"]],
    not: "Bir kez söylenir. Yalnız kaydırmak haftayı bozuyorsa, hava tehlike kademesinde değilse ve ağrı, hastalık, bekleme günü ya da ekip adımı yoksa" },
  "k.hava.cikar": { g: "Kheiron'un kararı", b: "Bugün çıkarım", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Güzel, acele etmeden koş. Hava kötüleşirse yarıda dön, koşmuş sayarım.",
      "Anlaştık, yolun açık olsun. Rahat etmezsen erken dön, o kadarı da yeter."] },
  "k.hava.eksik": { g: "Kheiron'un kararı", b: "Bugün çıkmayacağım", k: "K", yer: "Bugün kartı", z: "Haftada koşu kaldıysa birinci söz, kalmadıysa ikinci",
    s: [
      "Tamam, bu haftayı bir koşu eksik geçiyoruz. {Otekin} yerinde, kaçanı öteki günlere ekleme.",
      "Olur, bugün evde kal. Haftaya düzenin aynı, eksik kalan koşuyu üstüne eklemiyorum."] },
  "k.hava.yok": { g: "Kheiron'un kararı", b: "Öneri yapılmayan hava, uyan başka gün yok", k: "K", yer: "Bugün kartı ve Bildirim", z: "Sağanak, yoğun kar, buz, kirli hava, sis ve karanlık",
    s: [
      "Hava için direnmem. Bu hafta {adine} başka yer kalmadı, o yüzden haftayı bir koşu eksik geçeriz."],
    c: [["Tamam",null],["Bantta koşacağım","k.bant"]] },
  "k.bant": { g: "Kheiron'un kararı", b: "Bantta koşacağım", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Olur, süren aynı kalsın. Bantta hızına değil nabzına bak, eğimi 0 ile 1 arasında tut."] },
  "k.agri.uzun": { g: "Kheiron'un kararı", b: "Hafif ağrı 14 günü geçti", k: "K", yer: "Bugün kartı", z: "Karar 12, yalnız hafif ağrıda, iki ağrısız güne kadar",
    s: [
      "Ağrın uzadığı için sert ve uzun koşuları kaldırdım. Hafif kaldıkça kolay koşabilirsin, arka arkaya ağrısız günlerden sonra ötekileri yeniden koyarım.",
      "Şimdilik yalnız kolay koşu var. Bu ağrı bir süre susunca sert koşulara döneriz."] },
  "k.agri.donen": { g: "Kheiron'un kararı", b: "Hafif ağrı bir ayda üç kez döndü", k: "K", yer: "Bugün kartı", z: "Karar 15, son ağrıdan sonra yedi ağrısız gün dolana kadar",
    s: [
      "Ağrın bir ayda üç kez döndü, bu yüzden bir hafta sert ve uzun koşu yazmıyorum. Kolay koşabilirsin, yedi gün ağrısız geçerse ötekiler geri gelir."] },
  "k.usen.iki": { g: "Kheiron'un kararı", b: "Üst üste ikinci üşenme, işaret yok", k: "K", yer: "Bugün kartı ve Bildirim", z: "Art arda iki koşu üşenmeyle kaçtıysa, haftada bir diretme sınırına girmez",
    s: [
      "Bugün {dk} dakika kolay koşman yeter. Kısa da olsa çıkarsan haftanın düzeni sürüyor.",
      "İki koşudur çıkmak zor geliyor, o yüzden bugünü {dk} dakikaya indirdim. Bitince gerisini konuşuruz."],
    c: [["Tamam, çıkıyorum","k.cikiyor"],["Bugün olmayacak","k.birak"]] },
  "k.uc.kez": { g: "Kheiron'un kararı", b: "Aynı koşu iki kez ertelendi", k: "K", yer: "Bugün kartı", z: "Üçüncü akşam sorulmaz",
    s: [
      "{Adini} iki kez kaydırdık, bu hafta artık bırakıyorum. {Otekin} yerinde, gözümüz onda."],
    c: [["Tamam",null]] },

  // ───────── Neden olmuyor
  "plan.olmuyor": { g: "Neden olmuyor", b: "Plandaki \"Bu gün olmuyor\" düğmesi", k: "E", yer: "Eir'in penceresi", z: "Koşu saatinden önce, sebep sorulmaz",
    s: [
      "Önceden söylemen iyi oldu. Yalnız bu hafta mı, yoksa {gunler} genelde böyle mi?",
      "Tamam, haber verdiğin için sağ ol. Bu haftaya mı özel, yoksa {gunleri} hiç mi olmuyor?"],
    c: [["Yalnız bu hafta","neden.buhafta"],["{Gunler} genelde böyle","neden.genel"]] },

  // ───────── Koşu günü
  "gun.bildirim.kes": { g: "Koşu günü", b: "Üç koşu günü cevap gelmedi", k: "E", yer: "Eir'in satırı", z: "Bir kez, uygulama açılınca",
    s: [
      "Seni bildirimlerle sıkmak istemem, şimdilik göndermiyorum. Uygulamayı açtığında buradayım."] },

  // ───────── Kheiron'un kararı
  "k.ertesi.usen": { g: "Kheiron'un kararı", b: "Cevap yok, gün döndü, koşu yerleştirildi", k: "K", yer: "Bugün kartı", z: "Ertesi sabah",
    s: [
      "Dünkü {adini} {yeniye} koydum. Haftanın geri kalanı yerinde duruyor."] },
  "k.bugun.olmaz": { g: "Kheiron'un kararı", b: "Öne alınamıyor", k: "K", yer: "Bugün kartı", z: "Son sert ya da uzun koşu dün ya da daha yakınsa",
    s: [
      "{Adini} bugüne almam erken olur, son sert günün üzerinden yeterince geçmedi. İstersen {dk} dakika kolay koş, plan yerinde kalsın."],
    c: [["Kolay koşarım","k.kolay.tamam"],["Vazgeçtim",null]] },
  "k.bugun.dun": { g: "Kheiron'un kararı", b: "Öne alınamıyor, dün koştu", k: "K", yer: "Bugün kartı", z: "Sıradaki sert ya da uzun koşu, haftada en çok 4 koşan",
    s: [
      "Dün koştun, {adine} dinlenmiş bacakla çıkman daha iyi olur. {Yeni} yerinde duruyor, istersen bugün {dk} dakika kolay koş.",
      "{Adini} bugüne alırsam dünkü koşunun üstüne biner. İçinden koşmak geliyorsa {dk} dakika kolay bir koşu yeter."],
    c: [["Kolay koşarım","k.kolay.tamam"],["Vazgeçtim",null]] },
  "k.bugun.uc": { g: "Kheiron'un kararı", b: "Öne alınamıyor, günlerdir üst üste koşuyor", k: "K", yer: "Bugün kartı", z: "Kolay koşuda da geçerli. Haftada en çok 4 koşan iki, 5 ve üstü koşan dört gündür üst üste koştuysa birinci söz. 5 ve üstü koşanda öne alınca beş günden uzun bir dizi oluşuyorsa ikinci söz",
    s: [
      "Birkaç gündür üst üste koşuyorsun, bugün bacakların dinlensin. {Adin} {yeniye} kalıyor.",
      "Bugün de koşarsan arada dinlenecek gün kalmıyor. {Adin} {yeniye} kalsın, bacakların da toparlansın."],
    c: [["Tamam",null]] },
  "k.bugun": { g: "Kheiron'un kararı", b: "Koşuyu öne almak istedi", k: "K", yer: "Bugün kartı", z: "\"Bugün koşabilirim\" düğmesi, bozmuyorsa. Bu hafta koşu kalmadıysa düğme görünmez. Ağrı, hastalık, bekleme, S.dur, dinlenme isteği ya da ekip adımı 1 ve üstünde düğme görünmez",
    s: [
      "Olur, {adini} bugüne aldım. {Yeni} artık boş.",
      "Uygun görünüyor, bugün çık. Haftanın geri kalanı yerinde."] },
  "k.yorgun.hafta": { g: "Kheiron'un kararı", b: "14 günde üç kez yorgun", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "İki haftada üç kez yorgun olduğunu söyledin. Bu hafta yalnız kolay koşu var, kilometren de biraz azalıyor."] },
  "k.yorgun": { g: "Kheiron'un kararı", b: "Yorgunum denince", k: "K", yer: "Bugün kartı ve Bildirim", z: "Sert ve uzun koşu en erken iki gün sonra",
    s: [
      "Bugün dinlen, {adini} {yeniye} koydum. Canın isterse yirmi dakika çok hafif koşabilirsin.",
      "{Adin} {yeniye} kaldı, yorgunken bir şey kazandırmaz. Bugün dinlenmek de antrenmanın parçası."],
    c: [["Tamam",null],["{gunA} olsun","k.alindi"],["{gunB} olsun","k.alindi"],["Bu hafta olmasın","k.haftaya"]],
    not: "Gün düğmeleri k.engel'deki kurala göre, sert ve uzun koşuda en erken iki gün sonrası. Uyan başka gün yoksa düğmeler çıkmaz, söz aynı kalır" },
  "k.dur.bitti": { g: "Kheiron'un kararı", b: "Durdurma bitti", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Yeniden başlıyoruz. İlk koşun {yeniGun}, {dk} dakika ve kolay, kötü hissedersen hemen dur."] },
  "k.dur": { g: "Kheiron'un kararı", b: "Sağlık durdurması", k: "K", yer: "Bugün kartı", z: "Göğüs ağrısı, bayılma, dinlenirken süren ağrı ya da \"Doktor ara ver dedi\"",
    s: [
      "Koşuların şimdilik durdu, önce bir doktorun seni görmesi gerekiyor. Koşabileceğini söylediğinde buradan devam ederiz."],
    c: [["Doktora göründüm, koşabilirim","k.dur.bitti"],["Doktor ara vermemi istedi","ara.doktor"]] },
  "dur.sor": { g: "Kheiron'un kararı", b: "Durdurma sürerken, haftada bir", k: "E", yer: "Eir'in satırı, sabah", z: "S.dur doluyken 7 günde bir. Sebep \"doktor ara ver dedi\" ise dur.sor.izin",
    s: [
      "Bir doktora görünmeni istemiştim. Görünebildin mi?",
      "Koşuların hâlâ duruyor. Doktora gidebildin mi?"],
    c: [["Evet, koşabilirim","dur.sor.evet"],["Evet, ara vermemi istedi","ara.doktor"],["Daha görünmedim","dur.sor.hayir"]] },
  "dur.sor.evet": { g: "Kheiron'un kararı", b: "Koşabilirim", k: "E", yer: "Eir'in satırı, sabah", z: "S.dur silinir, S.durSon = {ne, kalan: 2} yazılır",
    s: [
      "Buna çok sevindim. İlk koşunun gününü Kheiron'un kartında bulacaksın."] },
  "dur.sor.hayir": { g: "Kheiron'un kararı", b: "Daha görünmedim", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Anladım. Görünene kadar koşma, şikâyetin artarsa beklemeden bir doktora git.",
      "Olur, randevu bulmak zaman alabilir. O zamana kadar koşma, şikâyetin artarsa randevuyu bekleme."] },
  "dur.sor.izin": { g: "Kheiron'un kararı", b: "Doktor ara vermesini istemişti", k: "E", yer: "Eir'in satırı, sabah", z: "14 günde bir",
    s: [
      "Doktorun koşmana izin verdi mi?"],
    c: [["Evet, izin verdi","dur.sor.evet"],["Daha değil","dur.sor.bekle"]] },
  "dur.sor.bekle": { g: "Kheiron'un kararı", b: "Daha değil", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, acelesi yok. İzin çıkınca kartındaki düğmeye basman yeter."] },
  "dur.kosu": { g: "Kheiron'un kararı", b: "Durdurmadan sonraki ilk iki koşu", k: "E", yer: "Eir'in satırı", z: "S.durSon doluyken her koşudan sonra, \"koşun nasıldı\" yerine",
    s: [
      "Koşun bitti. Seni durduran şikâyet koşarken geri geldi mi?",
      "Bunu sormadan geçemem. Koşarken o şikâyeti yine hissettin mi?"],
    c: [["Hayır","hasta.ilkkosu.iyi"],["Evet","dur.kosu.evet"]],
    not: "Sebep göğüs, bayılma ya da nefes ise [Evet] hasta.ilkkosu.acil'e gider, ağrı ise dur.kosu.evet'e. İkisinde de S.dur yeniden açılır" },
  "dur.kosu.evet": { g: "Kheiron'un kararı", b: "Şikâyet geri geldi", k: "E", yer: "Eir'in satırı", z: "S.dur yeniden açılır",
    s: [
      "O zaman koşmayı bırak ve doktorunu yeniden ara. Ona koşarken geri geldiğini söyle."] },
  "k.agri.artan": { g: "Kheiron'un kararı", b: "Koşarken artan ağrı üçüncü gününde", k: "K", yer: "Bugün kartı", z: "Üç gün üst üste \"Koşarken artıyor\". Kapanır: iki sabah üst üste \"Geçti\" ya da doktor düğmesi, ilk koşu 20 dakika kolay",
    s: [
      "Ağrın üç gündür koşarken artıyor, o yüzden koşuları durdurdum. Bir hekim ya da fizyoterapist görsün, sonra devam ederiz."],
    c: [["Doktora göründüm, koşabilirim","k.dur.bitti"]] },

  // ───────── Sabah ve koşu sonrası
  "kosu.nasil": { g: "Sabah ve koşu sonrası", b: "Koşu bitti", k: "E", yer: "Eir'in satırı", z: "Koşudan sonra; gece bittiyse sabah",
    s: [
      "Bugünkü koşun sana nasıl geldi?",
      "Kaydına baktım, şimdi seni dinleyeyim. Koşu nasıldı?",
      "Ayağına sağlık. Bu koşu seni ne kadar zorladı?",
      "Nabzını gördüm ama nasıl hissettiğini göremem. Sana nasıl geldi?",
      "Koşun bana ulaştı. Sence kolay mıydı, zor muydu?",
      "Koşun bitti, soluklan biraz. Sonra bana nasıl geçtiğini söyler misin?",
      "Bugünkü {kosun} tamam. Sana nasıl geldi?",
      "Saatin kendi hikâyesini anlattı. Seninki nasıl, zor geldi mi?",
      "Bugünü de koştun. Rahat mıydı, zor mu geçti?"],
    c: "zorluk",
    not: "Mesafeyi söyleyen söz yalnız koşulan mesafe yazılana yakınsa çıkar ve koşulanı söyler" },
  "kosu.nasil.dun": { g: "Sabah ve koşu sonrası", b: "Dün gece geç biten koşu", k: "E", yer: "Eir'in satırı, sabah", z: "Bitişi 22:00 ve sonrası",
    s: [
      "Dün gece koşmuşsun, ayağına sağlık. Sana nasıl geldi?",
      "Dün geç bitirdin diye bu sabaha bıraktım. Koşun nasıldı?",
      "Günaydın. Dün geceki koşu seni ne kadar zorladı?",
      "Dün geceki koşun bana ulaştı. Bugün düşününce sana nasıl geliyor?",
      "Gece geç döndün, uyuyasın diye bekledim. Koşu nasıl geçti?",
      "Dün geceki {kosun} tamam. Zor muydu?",
      "Bu sabah önce dün geceyi sorayım. Koşarken rahat mıydın?"],
    c: "zorluk",
    not: "Dün geceki koşu sert ya da uzunsa [Zordu] kosu.zor.beklenen'e gider" },
  "kosu.nasil.uzun": { g: "Sabah ve koşu sonrası", b: "Haftanın uzun koşusu", k: "E", yer: "Eir'in satırı", z: "Uzun koşudan sonra",
    s: [
      "Uzun koşu tamam, ayağına sağlık. Seni ne kadar zorladı?",
      "Haftanın en uzunu bitti. Sana nasıl geldi?",
      "Uzun koşunu bitirdin. Zor muydu?",
      "Uzun koşu bitti, güzelce dinlen. Seni ne kadar yordu?",
      "{Km} km koştun, az değil. Zor muydu?"],
    c: "zorlukSert",
    not: "\"Az değil\" yalnız son 8 haftanın en uzunlarından biriyse" },
  "kosu.nasil.sert": { g: "Sabah ve koşu sonrası", b: "Sert koşu", k: "E", yer: "Eir'in satırı", z: "Sert koşudan sonra",
    s: [
      "Sert koşu bitti. Seni ne kadar zorladı?",
      "Haftanın sert koşusu tamam. Nasıl geçti?",
      "Bu kolay bir gün değildi. Sana ağır geldi mi?",
      "Sert koşuyu bitirdin, ayağına sağlık. Nasıldı?",
      "Zor olanı hallettin. Seni çok yordu mu?",
      "Bugünkü sert koşu sana nasıl geldi?"],
    c: "zorlukSert" },
  "kosu.nasil.enuzun": { g: "Sabah ve koşu sonrası", b: "Bugüne kadarki en uzun koşu", k: "E", yer: "Eir'in satırı", z: "Kayıtlardaki en uzun mesafe",
    s: [
      "Bu, bugüne kadarki en uzun koşun, ayağına sağlık. Sana nasıl geldi?"],
    c: "zorlukSert" },
  "kosu.nasil.ilk": { g: "Sabah ve koşu sonrası", b: "İlk koşu", k: "E", yer: "Eir'in satırı", z: "Kayıtlı ilk koşu",
    s: [
      "İlk koşunu gördüm, hoş geldin. Sana nasıl geldi?"],
    c: "zorlukSert" },
  "kosu.nasil.aradan": { g: "Sabah ve koşu sonrası", b: "Aradan sonraki ilk koşu", k: "E", yer: "Eir'in satırı", z: "7 günden uzun aradan sonra",
    s: [
      "Aradan sonra ilk koşun bitti, hoş geldin. Nasıl hissettin?",
      "Yeniden koştuğunu görmek güzel. Bu ilk koşu sana nasıl geldi?"],
    c: "zorlukSert" },
  "kosu.iyi": { g: "Sabah ve koşu sonrası", b: "Rahattı ya da normal", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Bunu duyduğuma sevindim, böyle sürsün.",
      "Güzel, bunu koşunun yanına not ettim.",
      "İyi, arada böyle günler de lazım.",
      "Ne güzel, şimdi dinlenme sırası sende.",
      "Tamam, bunu da yazdım. İyi dinlen.",
      "Ne iyi. Bunu nabzınla birlikte aklımda tutuyorum.",
      "Güzel, demek ki sana uygun bir koşuymuş."] },
  "kosu.ondk": { g: "Sabah ve koşu sonrası", b: "On dakika çıkıp döndü", k: "E", yer: "Eir'in satırı", z: "Zorluk sorulmaz, koşmuş sayılır",
    s: [
      "Çıkmışsın, bugün bu kadarı yeter.",
      "Çıkıp denedin, bu da iyi. Gerisi başka güne kalsın."] },
  "kosu.yarim.saat": { g: "Sabah ve koşu sonrası", b: "Saat kapandı", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Tamam, koşuyu bitirmiş sayıyorum. Mesafesini hesaplara katmam."] },
  "kosu.yarim": { g: "Sabah ve koşu sonrası", b: "Kayıt yazılanın yarısından kısa", k: "E", yer: "Eir'in satırı", z: "Kayıt planlanan mesafenin yarısından kısa. On dakikalık koşuda çıkmaz",
    s: [
      "Kaydın {km} kilometrede bitiyor. Koşu da orada mı bitti?"],
    c: [["Evet, orada bıraktım","kosu.yarim.neden"],["Hayır, saat kapandı","kosu.yarim.saat"]] },
  "kosu.yarim.neden": { g: "Sabah ve koşu sonrası", b: "Yarıda bıraktı", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Olur, her koşu sonuna kadar gitmez. Seni ne durdurdu?"],
    c: [["Vaktim yetmedi","tesekkur"],["Yorgun ya da uykusuzdum","kosu.neden.yorgun"],["Yan tarafıma sancı girdi","kosu.neden.sanci"],["Bir yerim ağrıdı","agri.simdi"],["Bilmiyorum","kosu.neden.bilmiyor"]] },
  "kosu.nasil.fazla": { g: "Sabah ve koşu sonrası", b: "Yazılandan belirgin uzun koştu", k: "E", yer: "Eir'in satırı", z: "En az yüzde 40 ve 2 km fazla",
    s: [
      "Bugün yazılandan uzun koştun. Sana nasıl geldi?",
      "Plandakinden fazlasını koşmuşsun. Zorladı mı?"],
    c: [["Rahattı","kosu.iyi"],["Normal","kosu.iyi"],["Zordu","kosu.fazla.zor"],["Çok zordu","kosu.neden"]] },
  "kosu.fazla.zor": { g: "Sabah ve koşu sonrası", b: "Yazılandan uzun koştu, zordu", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Yazılandan uzun koşunca zor gelmesi normal. Bir dahakine Kheiron'un yazdığı yerde bırakmayı dene."] },
  "kosu.zor.beklenen": { g: "Sabah ve koşu sonrası", b: "Zordu, zaten sert ya da uzun koşuydu", k: "E", yer: "Eir'in satırı", z: "Sert, uzun, ilk ya da aradan sonraki koşuda \"Zordu\"",
    s: [
      "Zor olması beklenen bir koşuydu, üstesinden gelmişsin.",
      "Bu koşunun zor gelmesi normal, şimdi dinlenmek hakkın.",
      "Zordu ama bitirdin, ayağına sağlık.",
      "Böyle bir koşu herkesi yorar, bunda bir sorun yok.",
      "Böyle koşular pek kolay geçmez. Not ettim, şimdi güzelce dinlen."] },
  "kosu.neden": { g: "Sabah ve koşu sonrası", b: "Kolay koşu zor ya da herhangi biri çok zor geldi", k: "E", yer: "Eir'in satırı", z: "5. sorunun eki",
    s: [
      "Bu kadar zorlanmanı beklemiyordum. Sence seni zorlayan neydi?",
      "Zor geçmiş, bunu konuşalım. Aklına gelen bir sebep var mı?",
      "Bunu merak ettim. Seni en çok ne zorladı?"],
    c: [["Yorgun ya da uykusuzdum","kosu.neden.yorgun"],["Az yemiştim","kosu.neden.az"],["Tok karnına koştum","kosu.neden.tok"],["Yan tarafıma sancı girdi","kosu.neden.sanci"],["Bir yerim ağrıdı","agri.simdi"],["Bilmiyorum","kosu.neden.bilmiyor"]],
    ek: [["Sıcaktı","kosu.neden.not"],["Yokuş çoktu","kosu.neden.not"],["Yanımdakine uydum","kosu.neden.uydum"]],
    not: "Sıcak ve yokuş yalnız o koşuda gerçekten varsa, \"Yanımdakine uydum\" yalnız hız olağandan %8 farklıysa eklenir; en çok biri" },
  "kosu.neden.yorgun": { g: "Sabah ve koşu sonrası", b: "Yorgun ya da uykusuzdum", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Bu çoğu şeyi açıklıyor. Koşunun yanına yazıyorum, tek koşuya bakıp formun düştü demeyeceğiz.",
      "O hâlde koşunun suçu yokmuş. Bunu yanına not ettim."] },
  "kosu.neden.az": { g: "Sabah ve koşu sonrası", b: "Az yemiştim", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Bacakların bu yüzden boş gelmiş olabilir. Koşunun yanına not ettim.",
      "Demek yakıtın azmış. Bunu yazıyorum, tek başına kötü bir işaret değil."] },
  "kosu.neden.tok": { g: "Sabah ve koşu sonrası", b: "Tok karnına koştum", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Dolu mideyle koşmak insanı ağırlaştırabiliyor. Bir dahaki sefere yemekle koşunun arasını biraz açmayı dene.",
      "Mide doluyken koşmak zor gelir, bu normal. Koşunun yanına yazdım."] },
  "kosu.neden.sanci": { g: "Sabah ve koşu sonrası", b: "Yan tarafıma sancı girdi", k: "E", yer: "Eir'in satırı", z: "İlk yayındaki sözlerle aynı",
    s: [
      "Yan sancısı çoğu koşucunun başına gelir, durduğun hâlde sürüyorsa bir doktora görün. Göğsüne yayılan ya da nefesini daraltan ağrıda bekleme, hemen acile git.",
      "Sancı girince yavaşla ve derin nefes al, durunca da geçmiyorsa bir doktora görün. Ağrı göğsüne yayılır ya da nefes darlığıyla gelirse hemen acile git.",
      "Bir dahakine öğünle koşunun arasını en az iki saat aç, sancı durunca geçmiyorsa bir doktora görün. Göğsün ağrır ya da nefesin daralırsa hemen acile git."] },
  "kosu.neden.not": { g: "Sabah ve koşu sonrası", b: "Sebep yazıldı", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Anladım, bunu koşunun yanına yazıyorum. Nabzına bakarken bunu da hesaba katacağız.",
      "Tamam, sebebi belliyse içim rahat. Koşunun yanına ekledim.",
      "Bunu bilmek iyi oldu. Tek koşuya bakıp hemen sonuç çıkarmayız."] },
  "kosu.neden.uydum": { g: "Sabah ve koşu sonrası", b: "Yanımdakine uydum", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Birlikte koşunca hız kolay değişiyor. Bunu koşunun yanına yazdım, hızına bakarken aklımızda olacak."] },
  "kosu.neden.bilmiyor": { g: "Sabah ve koşu sonrası", b: "Bilmiyorum", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Olur, her koşunun sebebi bulunmaz. Bir daha olursa yeniden bakarız.",
      "Tamam, bazen sebepsiz de ağır gelir. Bunu yalnız not ediyorum.",
      "Sorun değil. Uykuna ve nabzına bir de ben bakarım."] },
  "kosu.neden.ucuncu": { g: "Sabah ve koşu sonrası", b: "Aynı sebep üçüncü kez", k: "E", yer: "Eir'in satırı", z: "28 günde üç kez",
    s: [
      "Son haftalarda zor geçen üç koşunun üçünde de {sebep}. Önce bunun üstünde durursak koşuların da rahatlayabilir."] },
  "hasta.sabah": { g: "Sabah ve koşu sonrası", b: "Dün hastaydı", k: "E", yer: "Eir'in satırı, sabah", z: "Her sabah, geçene kadar",
    s: [
      "Günaydın, dün hastaydın. Bugün nasılsın?",
      "Geçmiş olsun, bugün biraz daha iyi misin?",
      "Seni merak ettim. Hastalığın geçti mi?",
      "Bu sabah kendini nasıl hissediyorsun?"],
    c: [["Geçti","hasta.gecti"],["Yalnız burnum ya da boğazım","hasta.burun"],["Ateş, öksürük ya da kas ağrım var","hasta.ates"],["Midem bozuk","neden.mide"],["Göğüs ağrısı, çarpıntı, bayılma","neden.acil"]] },
  "hasta.gecti": { g: "Sabah ve koşu sonrası", b: "Geçti", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Çok sevindim. Yine de birkaç gün kendini dinle, Kheiron da seni yavaş yavaş döndürecek.",
      "Buna sevindim. İyi hissetsen de bedeninin birkaç güne daha ihtiyacı olabilir, ilk koşularda acele etme."] },
  "hasta.burun": { g: "Sabah ve koşu sonrası", b: "Yalnız burun ya da boğaz", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, not ettim. Ateş ya da öksürük başlarsa koşma, hemen bana söyle.",
      "Daha kötüye gitmemesi iyi. Öksürük ya da ateş başlarsa hemen söyle."] },
  "hasta.ates": { g: "Sabah ve koşu sonrası", b: "Hâlâ ateş, öksürük ya da kas ağrısı", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Anladım, bugün de dinlen. Göğsünde ağrı, nefes darlığı ya da çarpıntı olursa hemen acile git.",
      "Bugün de koşu yok, iyileşmene bak. Nefesin daralır ya da göğsün ağrırsa hemen acile git."] },
  "hasta.uzun": { g: "Sabah ve koşu sonrası", b: "Üç gün ve daha uzun", k: "E", yer: "Eir'in satırı, sabah", z: "3. günden sonra",
    s: [
      "{N} gündür iyi değilsin. Ateşin sürüyorsa ya da düzelmiyorsan bugün bir doktora görün."] },
  "hasta.sessiz": { g: "Sabah ve koşu sonrası", b: "Hastalık sorusu iki gün cevapsız", k: "E", yer: "Eir'in satırı, sabah", z: "Ateş, öksürük, kas ağrısı ya da mide bozukluğunda, iki sabahtan sonra. Düğmelerle satırda kalır, yeniden sorulmaz. Burun ve boğazda çıkmaz",
    s: [
      "Hâlâ iyileşmediysen acele etme, iyileştiğinde buradan söylemen yeter. O zamana kadar koşu yazılmayacak."],
    c: [["İyileştim","hasta.gecti"],["Hâlâ hastayım","neden.hasta"]] },
  "hasta.belirsiz": { g: "Sabah ve koşu sonrası", b: "Dünkü cevap yarım kaldı ya da belli değildi", k: "E", yer: "Eir'in satırı, sabah", z: "belirsiz alanı doluysa ertesi sabah. İki sabah cevap yoksa hasta.sessiz gibi satırda kalır",
    s: [
      "Dün kendini iyi hissetmediğini söylemiştin. Bu sabah nasılsın?"],
    c: [["İyiyim, geçti","nabiz.iyi"],["Hastayım","neden.hasta"],["Bir yerim ağrıyor","neden.agri"]] },
  "hasta.ilkkosu": { g: "Sabah ve koşu sonrası", b: "Hastalıktan sonraki ilk koşu", k: "E", yer: "Eir'in satırı", z: "Zorunlu güvenlik sorusu",
    s: [
      "Hastalıktan sonraki ilk koşun bitti. Koşarken göğüs ağrısı, çarpıntı, baş dönmesi ya da olağandışı nefes darlığı oldu mu?"],
    c: [["Hayır","hasta.ilkkosu.iyi"],["Evet","hasta.ilkkosu.acil"]] },
  "hasta.ilkkosu.iyi": { g: "Sabah ve koşu sonrası", b: "Hayır", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Bunu duymak istiyordum. Bundan sonra adım adım gideriz."] },
  "hasta.ilkkosu.acil": { g: "Sabah ve koşu sonrası", b: "Evet", k: "E", yer: "Eir'in satırı", z: "", sabit: 1,
    s: [
      "Koşmayı bırak ve bugün bir doktora görün. Şu an sürüyorsa beklemeden 112'yi ara ya da acile git."] },
  "agri.sabah": { g: "Sabah ve koşu sonrası", b: "Dün ağrısı vardı", k: "E", yer: "Eir'in satırı, sabah", z: "İlk 3 gün her sabah, sonra 3 günde bir, 14. günden sonra haftada bir",
    s: [
      "Dün ağrın vardı, bu sabah nasıl?",
      "Dünkü ağrın bu sabah nasıl?",
      "Ağrını sorayım dedim. Bugün ne durumda?",
      "Bu sabah kalkınca ağrın var mıydı?"],
    c: [["Geçti","agri.gecti"],["Hafif, rahatsız etmiyor","agri.hafif"],["Koşarken artıyor","agri.artiyor"],["Topallatıyor","agri.topal"]],
    not: "\"Geçti\" dışındaki cevapta yer ya da dinlenirken sorusu eksikse önce o sorulur. Artan ya da topallatan ağrıda ilk \"Geçti\"den sonraki sabah da sorulur" },
  "agri.gecti": { g: "Sabah ve koşu sonrası", b: "Geçti", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Sevindim. Yarın da ağrısız uyanırsan içim daha rahat eder.",
      "Çok iyi. Geri gelirse beklemeden söyle.",
      "Güzel haber. Bir süre yine de gözüm üstünde.",
      "Oh, içim rahatladı. Yine de birkaç gün kendini dinle."] },
  "agri.sabah.ara": { g: "Sabah ve koşu sonrası", b: "Ağrı, seyrek sorulan günlerde", k: "E", yer: "Eir'in satırı, sabah", z: "Son kayıt dünkü değilse",
    s: [
      "Geçen gün yazdığın ağrı nasıl oldu?",
      "Ağrını birkaç gündür sormadım. Şimdi ne durumda?",
      "Şu ağrına bir daha bakalım. Sürüyor mu?"],
    c: [["Geçti","agri.gecti"],["Hafif, rahatsız etmiyor","agri.hafif"],["Koşarken artıyor","agri.artiyor"],["Topallatıyor","agri.topal"]],
    not: "Yer ve dinlenirken sorusu eksikse agri.sabah gibi" },
  "agri.simdi": { g: "Sabah ve koşu sonrası", b: "Geçmişte kalan ağrı", k: "E", yer: "Eir'in satırı", z: "Taramada ya da \"seni ne zorladı\" sorusunda ağrı söylenince",
    s: [
      "Geçmiş olsun. Şimdi nasıl, hâlâ ağrıyor mu?",
      "Bunu söylemen iyi oldu. Ağrın şu an ne durumda?"],
    c: [["Geçti","agri.gecti"],["Hafif, rahatsız etmiyor","agri.hafif"],["Koşarken artıyor","agri.artiyor"],["Topallatıyor","agri.topal"]],
    not: "Yer ve dinlenirken sorusu agri.sabah gibi. O günün ağrısı kayda yazılır, \"Geçti\" bugünü kapatır" },
  "agri.eski": { g: "Sabah ve koşu sonrası", b: "Tanışmada \"hâlâ ara sıra\" diyene, ilk sabah", k: "E", yer: "Eir'in satırı, sabah", z: "Bir kez, cevap gelene kadar ilk haftada sert ve uzun koşu yok",
    s: [
      "Ara sıra dönen bir sakatlıktan söz etmiştin. Bu sabah ağrın var mı?"],
    c: [["Yok","tarama.yok"],["Hafif, rahatsız etmiyor","agri.yer"],["Koşarken artıyor","agri.yer"],["Topallatıyor","agri.yer"]] },
  "agri.hafif": { g: "Sabah ve koşu sonrası", b: "Hafif", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, izliyorum. Koşarken artarsa ya da adımın bozulursa hemen dur.",
      "Hafif kalması iyi. Artarsa koşuyu bırak, bana da söyle.",
      "Anladım, hafif sürüyor. Bugün adımını dinle, değişirse bana söyle.",
      "Tamam. Değişmezse birkaç gün daha soracağım."] },
  "agri.artiyor": { g: "Sabah ve koşu sonrası", b: "Koşarken artıyor", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Bunu bilmem iyi oldu, Kheiron'dan bugünü kısa ve kolay tutmasını isterim. Koşarsan ağrı arttığı anda dur.",
      "Artan ağrıyla uzun ya da sert koşulmaz, bunu Kheiron'a söylüyorum. Bugün çıkarsan ağrı arttığı anda dur."] },
  "agri.topal": { g: "Sabah ve koşu sonrası", b: "Topallatıyor", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Bununla koşulmaz, bugün ayağını zorlama. İki üç günde geçmezse bir doktora ya da fizyoterapiste görün."] },
  "agri.gece": { g: "Sabah ve koşu sonrası", b: "Artan ya da topallatan ağrı ilk kez yazılınca", k: "E", yer: "Eir'in satırı, sabah", z: "2. sorunun eki",
    s: [
      "Bir şey daha sorayım. Dinlenirken ya da gece de ağrıyor mu?"],
    c: [["Evet","agri.gece.evet"],["Hayır","neden.agri.son"]],
    not: "Topallatıyorsa [Hayır] neden.agri.topal'e gider" },
  "agri.gece.evet": { g: "Sabah ve koşu sonrası", b: "Dinlenirken de ağrıyor", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "O zaman koşuyu bırak ve bu hafta bir doktora göster. Dinlenirken de süren ya da tek noktada acıyan ağrıyla beklemek doğru olmaz."] },
  "agri.uzun": { g: "Sabah ve koşu sonrası", b: "14 günü geçen ağrı", k: "E", yer: "Eir'in satırı, sabah", z: "Karar 12, haftada bir",
    s: [
      "Bu ağrı iki haftayı geçti. Hafif de olsa artık bir hekim ya da fizyoterapist görsün isterim.",
      "Ağrın hâlâ sürüyor. Bir uzmana göstermediysen bu hafta göstermeni öneririm."] },
  "agri.donen": { g: "Sabah ve koşu sonrası", b: "Dönüp gelen ağrı", k: "E", yer: "Eir'in satırı, sabah", z: "28 günde üç kez",
    s: [
      "Ağrın bir ay içinde üçüncü kez geri geldi. Her seferinde geçse de sebebini bir hekime ya da fizyoterapiste sormanı öneririm."] },
  "bugun.nasil": { g: "Sabah ve koşu sonrası", b: "Sert ya da uzun koşu sabahı", k: "E", yer: "Eir'in satırı, sabah", z: "7 günde bir",
    s: [
      "Bugün önünde {adin} var. Kendini nasıl hissediyorsun?",
      "Bugün haftanın önemli koşusu var. Bu sabah nasıl uyandın?",
      "{Adin} bugün. Bacakların ne durumda?"],
    c: [["Dinç","bugun.iyi"],["Her zamanki gibi","bugun.iyi"],["Yorgun","bugun.yorgun"],["Dinlenmek istiyorum","bugun.dinlen"]] },
  "bugun.iyi": { g: "Sabah ve koşu sonrası", b: "Dinç ya da her zamanki gibi", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Güzel. Yine de ilk on dakikada acele etme.",
      "Harika, iyi koşular."] },
  "bugun.yorgun": { g: "Sabah ve koşu sonrası", b: "Yorgun", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Bunu söylemen iyi oldu. Kheiron'a söyleyeyim, bugün seni zorlamasın.",
      "Tamam, bugün kendini zorlama. Kheiron'la konuşurum, gününü hafifletmeye bakarız."] },
  "bugun.dinlen": { g: "Sabah ve koşu sonrası", b: "Dinlenmek istiyorum", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Olur, bunun için bir sebep göstermen gerekmez. Bugün dinlen, Kheiron'a ben söylerim."] },
  "bacak": { g: "Sabah ve koşu sonrası", b: "Uzun ya da sert koşunun ertesi sabahı", k: "E", yer: "Eir'in satırı, sabah", z: "7 günde bir",
    s: [
      "Dünkü koşudan sonra bacakların nasıl?",
      "Merdivenler bu sabah nasıl geldi? Bacakların ne durumda?",
      "Dün iyi yoruldun. Bacakların toparlandı mı?"],
    c: [["Rahat","bacak.iyi"],["Ağır ama olağan","bacak.olagan"],["Çok ağır","bacak.agir"],["Tek bir yerim ağrıyor","neden.agri"]] },
  "bacak.iyi": { g: "Sabah ve koşu sonrası", b: "Rahat", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Ne güzel, çabuk toparlanmışsın."] },
  "bacak.olagan": { g: "Sabah ve koşu sonrası", b: "Ağır ama olağan", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Böyle bir koşudan sonra bu olağan. Birkaç güne hafiflemezse bana söyle."] },
  "bacak.agir": { g: "Sabah ve koşu sonrası", b: "Çok ağır", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Demek dün seni epey yormuş. Kheiron'la konuşayım, bugün bacakların biraz dinlensin."] },
  "uyku": { g: "Sabah ve koşu sonrası", b: "Saat kısa gece gösterdi, plan değişti", k: "E", yer: "Eir'in satırı, sabah", z: "7 günde bir",
    s: [
      "Saatin dün gece {saatUyku} uyuduğunu gösteriyor. Sana da öyle mi geldi?",
      "Bugünkü koşun kısa gecen yüzünden değişti. Gerçekten az mı uyudun?"],
    c: [["Evet, az uyudum","uyku.evet"],["Hayır, daha çok uyudum","uyku.hayir"]] },
  "uyku.evet": { g: "Sabah ve koşu sonrası", b: "Az uyudum", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Anladım, kısa bir gece olmuş. Bugün kendini zorlama."] },
  "uyku.hayir": { g: "Sabah ve koşu sonrası", b: "Daha çok uyudum", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Saat bazen yanılır, ben sana inanırım. Kheiron'a söyleyeyim, bugünkü koşuna bir daha baksın."] },
  "hafta": { g: "Sabah ve koşu sonrası", b: "Haftanın başı", k: "E", yer: "Eir'in satırı, sabah", z: "7 günde bir",
    s: [
      "Yeni hafta başladı. Bu hafta seni neler bekliyor?",
      "Bu haftan nasıl görünüyor?",
      "Haftaya başlarken sorayım, işlerin yoğun mu?"],
    c: [["Bu hafta sakin","hafta.sakin"],["Her zamanki gibi","hafta.sakin"],["Çok yoğun","hafta.yogun"]] },
  "hafta.sakin": { g: "Sabah ve koşu sonrası", b: "Sakin ya da olağan", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Güzel, planın olduğu gibi duruyor.",
      "Güzel, sana iyi haftalar."] },
  "hafta.yogun": { g: "Sabah ve koşu sonrası", b: "Çok yoğun", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Koşu dışındaki yorgunluk da birikir. Kheiron'la konuşurum, bu hafta kilometreni artırmasın."] },
  "k.hafta.yogun": { g: "Sabah ve koşu sonrası", b: "Kheiron, çok yoğun haftada", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Bu hafta kilometreni artırmıyorum, haftaya yeniden bakarız.",
      "Yoğun haftada yükü sabit tutuyorum. Koşularını yapman yeter, fazlasını istemiyorum."] },
  "tarama": { g: "Sabah ve koşu sonrası", b: "14 gündür ağrı yazılmadı", k: "E", yer: "Eir'in satırı, sabah", z: "14 günde bir; geçmiş sakatlığı olana 7",
    s: [
      "Bir süredir ağrıdan söz etmedin. Son bir haftada koşunu etkileyen bir ağrın oldu mu?",
      "Bunu ara ara soruyorum. Son günlerde koşarken bir yerin ağrıdı mı?"],
    c: [["Hayır","tarama.yok"],["Var ama koşabildim","agri.simdi"],["Koşumu kıstım","agri.simdi"],["Koşamadım","agri.simdi"]] },
  "tarama.yok": { g: "Sabah ve koşu sonrası", b: "Hayır", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Güzel, böyle sürsün."] },
  "dun.neden": { g: "Sabah ve koşu sonrası", b: "Dünkü koşu olmadı, akşam konuşulmadı", k: "E", yer: "Eir'in satırı, sabah", z: "Haftada en çok bir",
    s: [
      "Dünkü koşunun kaydını görmedim. Bir şey mi çıktı?",
      "Dün olmadı galiba. Sebebini bilirsem haftana faydası olur, ne oldu?",
      "Dün {adin} vardı, kaydı gelmedi. Seni ne tuttu?"],
    c: [["Vaktim yoktu ya da planım vardı","dun.yalniz"],["Yorgundum","dun.yorgun"],["Hastaydım ya da ağrım vardı","dun.hasta"],["Üşendim","dun.usen"],["Koştum, kaydı gelmedi","gun.kostum"],["Söylemek istemiyorum","neden.gizli"]] },
  "dun.hasta": { g: "Sabah ve koşu sonrası", b: "Dün hastaydım ya da ağrım vardı", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Geçmiş olsun. Bugün nasılsın?",
      "Demek ondanmış, geçmiş olsun. Bu sabah daha iyi misin?"],
    c: [["Geçti, iyiyim","hasta.gecti"],["Hâlâ hastayım","neden.hasta"],["Ağrım sürüyor","neden.agri"]] },
  "dun.usen": { g: "Sabah ve koşu sonrası", b: "Dün üşenmiş", k: "E", yer: "Eir'in satırı, sabah", z: "Dünkü üşenmeye diretilmez",
    s: [
      "Olur böyle günler, geçti gitti. Kheiron'la koşuna bu hafta başka bir yer ararız.",
      "Tamam, dün dünde kaldı. Kaçan koşuyu kafana takma, haftana Kheiron'la bakarız.",
      "Sorun değil, açık söylemen yeter. Kheiron'a söyleyeyim, yer varsa o koşuyu bu hafta bir güne koysun.",
      "Herkesin öyle akşamı olur, bunun için kendine kızma."] },
  "dun.yorgun": { g: "Sabah ve koşu sonrası", b: "Dün yorgundu", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Dinlenmen iyi olmuş. Bugün nasılsın, hâlâ yorgun musun?"],
    c: [["Dinlendim","nabiz.iyi"],["Hâlâ yorgunum","bugun.yorgun"]] },
  "dun.yalniz": { g: "Sabah ve koşu sonrası", b: "Dün vakti yoktu", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Anladım, dün olmamış. {Gunler} hep böyle mi geçiyor, yoksa bu haftaya mı denk geldi?",
      "Olur böyle günler. {Gunler} genelde dolu mu, yoksa yalnız bu hafta mı?"],
    c: [["Yalnız bu hafta","neden.buhafta"],["{Gunler} genelde böyle","neden.genel"]] },
  "dun.neden.ek": { g: "Sabah ve koşu sonrası", b: "Dün çıkamadım", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Dert etme, olur böyle şeyler. Dün seni ne tuttu?",
      "Sorun değil, dün geride kaldı. Araya ne girdi?"],
    c: [["Vaktim yoktu ya da planım vardı","dun.yalniz"],["Yorgundum","dun.yorgun"],["Hastaydım ya da ağrım vardı","dun.hasta"],["Üşendim","dun.usen"],["Söylemek istemiyorum","neden.gizli"]] },
  "usen.hakli": { g: "Sabah ve koşu sonrası", b: "İsteksiz çıkılan koşunun ertesi sabahı: işaret var", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Dün üşenmekte haklı olabilirsin. Kolay koşuda nabzın o hız için {m} atım yüksekti, bu sabah da normalinin {m2} atım üstünde.",
      "Dünkü isteksizliğin boşuna olmayabilir. Kolay koşuda nabzın o hız için {m} atım yüksekti, yorgun olabilirsin.",
      "Dün seni tutan şey yorgunluk olabilir. Nabzın hem koşuda hem bu sabah her zamankinden yüksek."] },
  "usen.gerekyok": { g: "Sabah ve koşu sonrası", b: "Ertesi sabah: işaret yok", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Dün isteksiz çıktın ama nabzın o hızda her zamanki gibiydi, bu sabah da normal. İyi ki çıkmışsın.",
      "Dün zor çıktın, koşarken nabzın rahattı. Bu kez yorgunluktan değilmiş gibi görünüyor.",
      "Dünkü koşuyu istekli çıktıklarınla karşılaştırdım, nabzında fark yok. Çıktığına değmiş.",
      "Dün istemeden çıktın ama nabzın koşuda da bu sabah da yerinde. Bunu aklımda tutuyorum."] },
  "usen.belirsiz": { g: "Sabah ve koşu sonrası", b: "Ertesi sabah: ayırt edilemedi", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Dünkü koşunu istekli çıktıklarınla karşılaştırdım. Bu kez ikisini ayırt edemedim, birkaç koşu sonra daha iyi bilirim.",
      "Dünkü nabzın ne belirgin yüksek ne de tam her zamanki gibi. Yorgun muydun, bu kez söyleyemem.",
      "Dün için kesin bir şey diyemiyorum. Birkaç koşu daha görünce daha iyi anlarız."] },
  "yaris.bitti": { g: "Sabah ve koşu sonrası", b: "Hedef yarıştan sonra", k: "E", yer: "Eir'in satırı", z: "Koşu sorusunun yerine",
    s: [
      "Yarışın bitti, ayağına sağlık. Senin için nasıl geçti?"],
    c: [["Beklediğimden iyi","yaris.iyi"],["Umduğum gibi","yaris.iyi"],["Umduğumdan kötü","yaris.kotu"],["Bitiremedim","yaris.yarim"]] },
  "yaris.iyi": { g: "Sabah ve koşu sonrası", b: "İyi geçti", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Ne güzel, bunun keyfini çıkar. Birkaç gün koşuyu düşünme."] },
  "yaris.kotu": { g: "Sabah ve koşu sonrası", b: "Umduğumdan kötü", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Üzüldüm, bunca emekten sonra insanın canı sıkılır. Önce dinlen, nedenine sonra birlikte bakarız."] },
  "yaris.yarim": { g: "Sabah ve koşu sonrası", b: "Bitiremedim", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Üzüldüm, bitirememek insanın canını sıkar. Ağrın ya da kötü hissettiğin bir an oldu mu?"],
    c: [["Ağrım var","neden.agri"],["Kötü hissettim","neden.hasta"],["Hayır, iyiyim","nabiz.iyi"]] },
  "tesekkur": { g: "Sabah ve koşu sonrası", b: "Kısa karşılık", k: "E", yer: "Eir'in satırı", z: "Başka karşılığı olmayan cevaplar",
    s: [
      "Teşekkürler, bunu aklımda tutacağım.",
      "Bunu bilmem iyi oldu.",
      "Tamam, not ettim.",
      "Söylediğin için sağ ol.",
      "Anladım, bunu unutmam.",
      "Güzel, seni biraz daha tanıdım."],
    not: "\"Hayır\", \"Böyle iyi\", \"Fark etmez\" gibi cevaplarda yalnız \"Tamam, not ettim.\"" },
  "kalsin": { g: "Sabah ve koşu sonrası", b: "Böyle kalsın", k: "E", yer: "Eir'in satırı", z: "Değişiklik istemeyen cevaplar",
    s: [
      "Olur, böyle kalsın.",
      "Tamam, olduğu gibi bırakalım."] },
  "satir.konustuk": { g: "Sabah ve koşu sonrası", b: "O gün sohbet yapıldıysa satırdaki söz", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Bugünkü konuşmamızı Kheiron'a anlattım.",
      "Bugün konuştuk, eklemek istediğin bir şey olursa buradayım.",
      "Bugün söylediklerin aklımda, Kheiron da biliyor."] },

  // ───────── Eir sezince
  "duzen.gun": { g: "Eir sezince", b: "Aynı gün hep kaçıyor", k: "E", yer: "Eir'in satırı, sabah", z: "Aynı güne konan son 4 koşunun 3'ü",
    s: [
      "Son dört {gun} gününün üçünde koşu olmadı, öteki günlerde ise düzenin yerinde. {Gun} sana uymuyor mu?",
      "Son dört {gun} gününün üçünde koşamadın. Bu gün sana göre değil mi?"],
    c: [["Uymuyor","neden.genel"],["Bu ara böyle, geçer","duzen.geccer"],["Öyle denk geldi","duzen.rastlanti"]] },
  "duzen.gun.uc": { g: "Eir sezince", b: "Üç hafta aynı güne \"yalnız bu hafta\"", k: "E", yer: "Eir'in satırı, sabah", z: "Üçü de aynı gün. Gün farklıysa duzen.uc",
    s: [
      "Üç haftadır {gunleri} araya bir şey giriyor. {Gunler} sana artık uymuyor mu?"],
    c: [["Uymuyor","neden.genel"],["Bu ara böyle, geçer","duzen.geccer"],["Öyle denk geldi","duzen.rastlanti"]] },
  "duzen.guntur": { g: "Eir sezince", b: "Hep kaçan gün ve koşu türü aynı", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Son dört {gun} gününün üçünde koşu olmadı, öteki günlerde ise düzenin yerinde. {GunMi} sana uymuyor, yoksa sert koşu mu ağır geliyor?"],
    c: [["{Gun} uymuyor","neden.genel"],["Sert koşu ağır geliyor","duzen.tur.neden"],["Bu ara böyle, geçer","duzen.geccer"],["Öyle denk geldi","duzen.rastlanti"]],
    not: "{gunMi}: pazartesi mi, salı mı" },
  "duzen.geccer": { g: "Eir sezince", b: "Bu ara böyle", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, demek geçici. Kheiron'la konuşurum, iki hafta o gün yalnız kısa ve kolay bir koşu olsun."] },
  "duzen.rastlanti": { g: "Eir sezince", b: "Öyle denk geldi", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Olabilir, denk gelmiştir. Bir süre bunu sormam."] },
  "k.buara": { g: "Eir sezince", b: "Kheiron, bu ara böyle", k: "K", yer: "Bugün kartı", z: "İki hafta",
    s: [
      "İki hafta {gunleri} yalnız 20 dakikalık kolay bir koşu koyuyorum. Sonra eski hâline döner."] },
  "duzen.tur": { g: "Eir sezince", b: "Aynı koşu türü hep kaçıyor", k: "E", yer: "Eir'in satırı, sabah", z: "5 öneride 3 kez, ötekilerin iki katı",
    s: [
      "Son beş sert koşunun üçü olmadı, kolay koşularında ise böyle bir şey yok. Sert koşularda zor gelen ne?"],
    c: "zorgelen" },
  "duzen.tur.neden": { g: "Eir sezince", b: "Sert koşu ağır geliyor", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Peki, sert koşulara bakalım. Onlarda sana zor gelen ne?"],
    c: "zorgelen" },
  "duzen.tur.uzun": { g: "Eir sezince", b: "Uzun koşu hep kaçıyor", k: "E", yer: "Eir'in satırı, sabah", z: "5 uzun koşunun 3'ü yok, ötekilerin iki katı. Kolay koşu için sorulmaz",
    s: [
      "Son beş uzun koşunun üçü olmadı, öteki koşuların ise yerinde. Uzun koşuda zor gelen ne?"],
    c: [["Vaktim yetmiyor","duzen.tur.uzun.son"],["Beni çok yoruyor","duzen.tur.uzun.son"],["Sıkılıyorum","duzen.tur.uzun.son"],["Başlamadan gözümde büyüyor","duzen.tur.uzun.son"],["Bilmiyorum","usen.alt.bilmiyor"]] },
  "duzen.tur.uzun.son": { g: "Eir sezince", b: "Karşılık", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, sebebini anladım. Kheiron'la konuşayım, uzun koşunu bir süre biraz kısa tutsun."] },
  "duzen.tur.son": { g: "Eir sezince", b: "Karşılık", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Anladım, bunun bir yolu var. Kheiron'la sert koşularını sana daha uygun hâle getirmeyi konuşacağım."] },
  "k.tur.tempo": { g: "Eir sezince", b: "Kheiron: tempoyu tutturamıyorum", k: "K", yer: "Bugün kartı", z: "Dört hafta",
    s: [
      "Dört hafta sert koşularını tempoyla değil süre ve zorlukla yazacağım. Tutturman gereken bir sayı yok."] },
  "duzen.tur.nefes.doktor": { g: "Eir sezince", b: "Kolay koşuda da nefes daralıyor", k: "E", yer: "Eir'in satırı, sabah", z: "Sağlık durdurması",
    s: [
      "O zaman önce bir doktora görün, o zamana kadar koşma. Göğüs ağrısı ya da ani nefes darlığı olursa hemen acile git."] },
  "duzen.tur.nefes": { g: "Eir sezince", b: "Nefesim yetmiyor", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Bunu iyi anlamam gerek. Kolay koşularda da nefesin daralıyor mu?"],
    c: [["Hayır, yalnız sert koşuda","duzen.tur.son"],["Evet, kolayda da","duzen.tur.nefes.doktor"]] },
  "duzen.tur.istemiyor": { g: "Eir sezince", b: "Şu ara hızlanmak istemiyorum", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Anladım, hızlanmak zorunda değilsin. Kheiron'a söyleyeyim, bir süre senden sert koşu istemesin."] },
  "k.tur.nefes": { g: "Eir sezince", b: "Kheiron: nefesim yetmiyor", k: "K", yer: "Bugün kartı", z: "Dört hafta",
    s: [
      "Dört hafta tekrarları kısaltıp aralarını uzatıyorum. Nefesin açıldıkça eski hâline getiririz."] },
  "k.tur.sikici": { g: "Eir sezince", b: "Kheiron: sıkılıyorum", k: "K", yer: "Bugün kartı", z: "Dört hafta",
    s: [
      "Dört hafta aynı işi gören başka koşular koyacağım. Hangisi hoşuna giderse onda kalırız."] },
  "k.tur.buyuk": { g: "Eir sezince", b: "Kheiron: gözümde büyüyor", k: "K", yer: "Bugün kartı", z: "Dört hafta",
    s: [
      "Tek tekrarla başlıyoruz, her hafta bir tane eklerim. İlkinden sonra bırakmak istersen bırak."] },
  "k.tur.istemiyor": { g: "Eir sezince", b: "Kheiron: şu ara hızlanmak istemiyorum", k: "K", yer: "Bugün kartı", z: "Dört hafta",
    s: [
      "Dört hafta sert koşu koymuyorum. Bu sürede hızın pek artmaz ama düzenin korunur, sonra yeniden konuşuruz."] },
  "k.tur.uzun": { g: "Eir sezince", b: "Uzun koşusu kaçan", k: "K", yer: "Bugün kartı", z: "Dört hafta",
    s: [
      "Uzun koşunu şimdilik {dk} dakikaya indirdim. Alıştıkça her hafta biraz uzatırım."] },
  "duzen.uc": { g: "Eir sezince", b: "Üç hafta üst üste \"yalnız bu hafta\"", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Üç haftadır araya bir şey giriyor. Bu aralar mı böyle, yoksa haftan hep mi dolu?"],
    c: [["Bu aralar böyle","duzen.uc.ara"],["Hep böyle","duzen.uc.hep"],["Öyle denk geldi","duzen.rastlanti"]] },
  "duzen.uc.ara": { g: "Eir sezince", b: "Bu aralar böyle", k: "E", yer: "Eir'in satırı, sabah", z: "Plan değişmez, 3 hafta sorulmaz",
    s: [
      "Tamam, geçici sayıyorum. Birkaç hafta sonra bir daha sorarım.",
      "Olur, böyle dönemler geçer. Birkaç hafta sonra yeniden konuşuruz."] },
  "duzen.uc.hep": { g: "Eir sezince", b: "Hep böyle", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "O zaman planın sana fazla geliyor olabilir. Haftada kaç koşunun sana uyduğunu Kheiron seninle konuşacak."] },
  "duzen.kaydir": { g: "Eir sezince", b: "Koşuları hep bir gün sonra yapıyor", k: "E", yer: "Eir'in satırı, sabah", z: "Kaçan 4 koşunun 3'ü ertesi gün",
    s: [
      "Koşularını çoğunlukla bir gün sonra yapıyorsun. Bu düzen sana daha mı iyi geliyor?"],
    c: [["Evet, plan da öyle olsun","duzen.kaydir.evet"],["Hayır, denk geldi","duzen.kaydir.hayir"]] },
  "duzen.kaydir.evet": { g: "Eir sezince", b: "Evet, plan da öyle olsun", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, sana iyi gelen buysa öyle olsun. Koşu günlerini buna göre yazmasını Kheiron'dan isterim."] },
  "duzen.kaydir.hayir": { g: "Eir sezince", b: "Hayır, denk geldi", k: "E", yer: "Eir'in satırı, sabah", z: "12 hafta sorulmaz, bir gün geciken koşuda \"dün neden olmadı\" da sorulmaz",
    s: [
      "Olur, günlerin yerinde kalsın. Bir gün gecikirse de sormam."] },
  "duzen.egilim": { g: "Eir sezince", b: "Kolay günde hep hızlı", k: "E", yer: "Eir'in satırı, sabah", z: "Son 5 kolay koşunun 4'ü yazılandan belirgin hızlı",
    s: [
      "Kolay günlerde yazılandan hızlı gidiyorsun, son beşinde dört kez oldu. Sebebi ne olabilir?"],
    c: [["Bu hız bana rahat geliyor","duzen.egilim.son"],["Farkında değildim","duzen.egilim.son"],["Yavaş koşmak zor geliyor","duzen.egilim.son"],["Öyle denk geldi","duzen.rastlanti"]] },
  "duzen.egilim.son": { g: "Eir sezince", b: "Karşılık", k: "E", yer: "Eir'in satırı, sabah", z: "Bundan sonra Kheiron kolay koşuyu nabızla yazabilir, def.egilim deftere girer",
    s: [
      "Tamam, şimdi anladım. Kolay koşularını hız yerine nabzına göre yazmak daha iyi olabilir, bunu Kheiron'la konuşacağım."] },
  "duzen.egilim.uzun": { g: "Eir sezince", b: "Uzun koşu hep yazılandan uzun", k: "E", yer: "Eir'in satırı, sabah", z: "Son 5 uzun koşunun 4'ü",
    s: [
      "Uzun koşuların yazılandan uzun bitiyor. Böyle mi istiyorsun, yoksa yol mu uzuyor?"],
    c: [["Böyle istiyorum","tesekkur"],["Yol uzuyor","tesekkur"]] },
  "k.kaydir": { g: "Eir sezince", b: "Kheiron, günler kaydı", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Koşularını birer gün sonraya aldım, artık {gunListe}. Uzunlukları aynı kaldı."] },
  "duzen.plansiz": { g: "Eir sezince", b: "Boş günlerde de koşuyor", k: "E", yer: "Eir'in satırı, sabah", z: "14 günde 4 plansız koşu",
    s: [
      "Boş günlerde de koşuyorsun. Haftada daha çok koşmak ister misin, yoksa bu günler boş mu kalsın?"],
    c: [["Daha çok koşmak isterim","duzen.plansiz.ekle"],["Boş kalsın","duzen.plansiz.bos"],["Canım isteyince koşuyorum","duzen.plansiz.can"]] },
  "duzen.plansiz.ekle": { g: "Eir sezince", b: "Daha çok koşmak isterim", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Güzel, demek daha çok koşmak istiyorsun. Haftana bir koşu daha sığar mı, Kheiron'la bakarız."] },
  "duzen.plansiz.bos": { g: "Eir sezince", b: "Boş kalsın", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, o günler boş kalsın. Bacakların zaten boş günlerde toparlanıyor."] },
  "duzen.plansiz.can": { g: "Eir sezince", b: "Canım isteyince", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "O zaman keyfine bak. Yalnız boş günlerde kolay koş, sert koşuna gücün kalsın."] },
  "k.sayi.artir": { g: "Eir sezince", b: "Kheiron, sayı artırma önerisi", k: "K", yer: "Bugün kartı", z: "Yük kuralları izin veriyorsa",
    s: [
      "Zaten bu kadar koşuyorsun, kilometreni de yavaş yavaş artırırım. Planını haftada {cok} koşuya çıkarayım mı?"],
    c: [["Evet","k.sayi.artti"],["Şimdilik kalsın","k.sayi.kaldi2"]] },
  "k.sayi.artti": { g: "Eir sezince", b: "Sayı arttı", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, haftada {cok} koşu. Yeni koşular kısa ve kolay başlayacak."] },
  "k.sayi.kaldi2": { g: "Eir sezince", b: "Şimdilik kalsın", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Olur, sayı aynı. Fikrin değişirse Ayarlar'dan artırabilirsin."] },
  "duzen.ac": { g: "Eir sezince", b: "Kapattığı günde koşuyor", k: "E", yer: "Eir'in satırı, sabah", z: "28 günde iki kez",
    s: [
      "{Gunleri} kapatmıştık ama iki kez koştun. {Gunler} artık sana uyuyor mu?"],
    c: [["Uyuyor, açılsın","duzen.ac.evet"],["Kapalı kalsın","duzen.ac.hayir"]] },
  "duzen.ac.evet": { g: "Eir sezince", b: "Uyuyor, açılsın", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Güzel, defterimi düzeltiyorum. {Gunler} yeniden koşu günün olabilir."] },
  "duzen.ac.hayir": { g: "Eir sezince", b: "Kapalı kalsın", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, kapalı kalsın. İstediğinde yine koşarsın."] },
  "duzen.bosgun": { g: "Eir sezince", b: "Hiç koşmadığı gün", k: "E", yer: "Eir'in satırı, sabah", z: "En az 20 koşu, o gün hiç yok",
    s: [
      "{Gunleri} hiç koşmamışsın. O gün senin için dolu mu, yoksa öyle mi denk geldi?"],
    c: [["Dolu","duzen.bosgun.dolu"],["Öyle denk geldi","duzen.rastlanti"]] },
  "duzen.bosgun.dolu": { g: "Eir sezince", b: "O gün dolu", k: "E", yer: "Eir'in satırı, sabah", z: "Gün kapanır, Kheiron konuşmaz",
    s: [
      "Anladım, {gunler} dolu. Bunu defterime yazdım, o gün senden koşu beklemeyiz."] },
  "duzen.ikinci": { g: "Eir sezince", b: "Aynı hafta ikinci gün de kapanmak isteniyor", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Bu hafta ikinci gün de olmadı. Bu aralar mı böyle, yoksa hep mi?"],
    c: [["Bu aralar böyle","duzen.ikinci.ara"],["Hep böyle","duzen.uc.hep"]] },
  "duzen.ikinci.ara": { g: "Eir sezince", b: "Bu aralar", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Olur, demek geçici bir dönem. Kheiron'a söyleyeyim, o günü iki hafta boş bıraksın."] },
  "usen.alt": { g: "Eir sezince", b: "28 günde üç kez üşenme", k: "E", yer: "Eir'in satırı, sabah", z: "Ağrı, hastalık ve işaretli günler sayılmaz",
    s: [
      "Son haftalarda koşuya çıkmak sana zor geliyor gibi. Ne değişse kolaylaşır?"],
    c: [["Koşular daha kısa olsa","usen.alt.son"],["Daha çeşitli olsa","usen.alt.son"],["Başka saatte olsa","usen.alt.saat"],["Bir süre hafif gitsek","usen.alt.son"],["Bilmiyorum","usen.alt.bilmiyor"]] },
  "usen.alt.son": { g: "Eir sezince", b: "Karşılık", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Bu denemeye değer. Kheiron'la konuşurum, birkaç hafta böyle gidip sana iyi geliyor mu bakarız."] },
  "usen.alt.saat": { g: "Eir sezince", b: "Başka saatte olsa", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Peki sana hangi saat daha kolay gelir?"],
    c: [["Sabah","usen.alt.son"],["Öğlen","usen.alt.son"],["Akşam","usen.alt.son"],["Gece","usen.alt.son"]] },
  "usen.alt.bilmiyor": { g: "Eir sezince", b: "Bilmiyorum", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Olur, hemen bulman gerekmiyor. Birkaç hafta daha bakar, yeniden sorarım."] },
  "k.alt.kisa": { g: "Eir sezince", b: "Kheiron: daha kısa olsa", k: "K", yer: "Bugün kartı", z: "Dört hafta",
    s: [
      "Dört hafta kolay koşularını {dk} dakikaya indiriyorum. Uzun koşun aynı kalıyor, sonra yeniden bakarız."] },
  "k.alt.cesit": { g: "Eir sezince", b: "Kheiron: daha çeşitli olsa", k: "K", yer: "Bugün kartı", z: "Dört hafta",
    s: [
      "Dört hafta birbirinden farklı koşular yazacağım. Hepsi aynı işe yarayacak."] },
  "k.alt.saat": { g: "Eir sezince", b: "Kheiron: başka saatte olsa", k: "K", yer: "Bugün kartı", z: "Dört hafta",
    s: [
      "Koşu saatini {saatDuz} yaptım. Dört hafta böyle deneyelim, kolaylaşmazsa eskisine döneriz."],
    not: "Sabah, öğlen, akşam, gece: koşucunun o dilimdeki ortanca saati, yoksa 07:00, 12:00, 19:00, 21:00" },
  "k.alt.hafif": { g: "Eir sezince", b: "Kheiron: bir süre hafif gitsek", k: "K", yer: "Bugün kartı", z: "İki hafta",
    s: [
      "İki hafta yalnız kolay koşu var, kilometren de biraz azalıyor. Sonra kaldığın yerden sürdürürüz."] },
  "k.ikihafta": { g: "Eir sezince", b: "Kheiron: gün iki haftalığına kapandı", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "İki hafta {gunleri} koşu yazmıyorum. Sonra o günü yeniden açarım."] },
  "k.uyku.duzelt": { g: "Eir sezince", b: "Kheiron: saat yanılmış", k: "K", yer: "Bugün kartı", z: "\"Daha çok uyudum\" dendiyse",
    s: [
      "Dün geceyi yeniden değerlendirdim. Bugün için {kosun} yazıyor."] },
  "duzen.saat": { g: "Eir sezince", b: "Hep iki saat geç çıkıyor", k: "E", yer: "Eir'in satırı, sabah", z: "\"Daha sonra\" dört kezin üçünde",
    s: [
      "Son koşularına hep planladığımızdan geç çıktın. Hatırlatmanı da o saate alayım mı?"],
    c: [["Alalım","duzen.saat.tamam"],["Böyle iyi","kalsin"]] },
  "duzen.saat.tamam": { g: "Eir sezince", b: "Hatırlatma saati değişti", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, hatırlatman artık o saatte gelecek."] },
  "k.deneme.kalsin": { g: "Eir sezince", b: "Kheiron: böyle kalsın", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Güzel, denediğimiz düzen artık senin planın. Bundan sonra böyle yazıyorum."] },
  "k.deneme.geri": { g: "Eir sezince", b: "Kheiron: eskisine dönelim", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Tamam, eski düzenine döndük. Denediğimize değdi, sana uymadığını artık biliyoruz."] },
  "k.deneme.baska": { g: "Eir sezince", b: "Kheiron: başka bir şey deneyelim", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Bu kez {yeniyi} deneyelim. Dört hafta sonra yine konuşuruz."] },
  "deneme.bitti": { g: "Eir sezince", b: "Dört haftalık deneme bitti", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Dört haftadır {deneme} deniyoruz, dört koşunun {nSi} yaptın. Nasıl devam edelim?"],
    c: [["Böyle kalsın","deneme.son"],["Eskisine dönelim","deneme.son"],["Başka bir şey deneyelim","deneme.son"]] },
  "nabiz.sebepsiz": { g: "Eir sezince", b: "Nabız sebepsiz yüksek", k: "E", yer: "Eir'in satırı, sabah", z: "Son günlerde sert koşu yok, uyku normal",
    s: [
      "Son günlerde seni yoracak bir koşu yok, nabzın yine de iki sabahtır yüksek. Sende bir değişiklik var mı?",
      "Nabzın iki sabahtır normalinin üstünde ama koşularında bir sebep bulamadım. Aklına gelen bir şey var mı?"],
    c: [["Hasta oluyorum galiba","nabiz.hasta"],["İşlerim çok yoğun","hafta.yogun"],["Gecem farklı geçti","nabiz.gece"],["Saatimi değiştirdim","nabiz.saat"],["Hayır, iyiyim","nabiz.iyi"]] },
  "deneme.son": { g: "Eir sezince", b: "Deneme cevabına karşılık", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, sana neyin iyi geldiğini en iyi sen bilirsin. Kheiron'la konuşurum, planın buna göre devam eder."] },
  "nabiz.hasta": { g: "Eir sezince", b: "Hasta oluyorum galiba", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Geçmiş olsun. Yalnız burnun ve boğazın mı rahatsız, yoksa ateş, öksürük ya da kas ağrın da var mı?"],
    c: [["Burnum ya da boğazım","neden.hasta.son"],["Ateş, öksürük ya da kas ağrısı","neden.ates"],["Midem bozuk","neden.mide"],["Göğüs ağrısı, çarpıntı, bayılma","neden.acil"],["Henüz belli değil","nabiz.belli"]] },
  "nabiz.belli": { g: "Eir sezince", b: "Henüz belli değil", k: "E", yer: "Eir'in satırı, sabah", z: "Bugün sert ve uzun koşu yok, ertesi sabah hasta.belirsiz. Hastalık sorusu yarıda bırakılırsa da aynı",
    s: [
      "Tamam, bugün kendini zorlama. Yarın sabah yeniden sorarım."] },
  "nabiz.gece": { g: "Eir sezince", b: "Gecem farklı geçti", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Geç yatmak, yolculuk ya da ağır geçen bir akşam nabzı böyle yükseltebilir. Yarın sabah da yüksekse yeniden sorarım."] },
  "nabiz.iyi": { g: "Eir sezince", b: "Hayır, iyiyim", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Bunu duyduğuma sevindim. Gün içinde bir şey değişirse yine buradan söyleyebilirsin."] },
  "nabiz.saat": { g: "Eir sezince", b: "Saatimi değiştirdim", k: "E", yer: "Eir'in satırı, sabah", z: "14 gün nabız karşılaştırması yapılmaz",
    s: [
      "Güle güle kullan. Yeni saatin ölçüsü farklı olabilir, seni onunla iki hafta yeniden öğreneceğim."] },
  "agir.bes": { g: "Eir sezince", b: "Koşular 5 gündür ağır", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Beş gündür koşuların sana ağır geliyor, nabzın da öyle söylüyor. Bir şey mi var?"],
    c: [["Ağrım var","neden.agri"],["Hasta gibiyim","nabiz.hasta"],["Çok yorgunum","bugun.yorgun"],["Hayır, iyiyim","nabiz.iyi"]] },
  "hafta.ilk": { g: "Eir sezince", b: "İlk tamamlanan hafta", k: "E", yer: "Eir'in satırı, sabah", z: "Yeni başlayana bir kez",
    s: [
      "İlk haftan tamam, yazılan bütün koşuları yaptın. Nasıl bir haftaydı?"],
    c: [["Rahattı","tesekkur"],["Tam bana göreydi","tesekkur"],["Zorladı","hafta.ilk.zor"]] },
  "hafta.ilk.zor": { g: "Eir sezince", b: "İlk hafta zorladı", k: "E", yer: "Eir'in satırı, sabah", z: "Bu hafta kilometre artmaz, bugünün koşusu değişmez",
    s: [
      "Normal, ilk haftalar ağır gelebilir. Kheiron'la konuşayım, bu hafta kilometreni artırmasın."] },
  "hafta.donus": { g: "Eir sezince", b: "Aradan sonra ilk tamamlanan hafta", k: "E", yer: "Eir'in satırı, sabah", z: "Pazartesi sabahı, bir kez",
    s: [
      "Aradan sonra ilk haftanı tamamladın. En zoru yeniden başlamaktı, onu da geçtin."] },
  "yorgun.uzun": { g: "Eir sezince", b: "Yorgunluk üç haftayı geçti", k: "E", yer: "Eir'in satırı, sabah", z: "Bir kez",
    s: [
      "Üç haftadır yorgun olduğunu söylüyorsun, bu koşudan fazlası olabilir. Bir doktora görünüp kan tahlili istemeni öneririm."] },
  "eski.bilgi": { g: "Eir sezince", b: "Defterdeki bilgi artık tutmuyor", k: "E", yer: "Eir'in satırı, sabah", z: "Saat: son 4 koşunun 3'ü defterdekinden 2 saat ve daha çok ayrı. Gün için duzen.ac, öteki konularda o konunun kendi sorusu",
    s: [
      "Koşu saatin değişmiş gibi, son koşuların hep {saatte} başladı. Artık bu saat mi sana uyuyor?"],
    c: [["Evet, artık böyle","tesekkur"],["Hayır, denk geldi","kalsin"]] },
  "yarim.sessiz": { g: "Eir sezince", b: "Koşunun nasıl geçtiği üç kez cevapsız", k: "E", yer: "Eir'in satırı", z: "Bir kez",
    s: [
      "Her koşudan sonra sormam seni sıkıyor olabilir. Bundan sonra yalnız uzun ve sert koşularda soracağım."] },

  // ───────── Seni tanımak için
  "tani.gun": { g: "Seni tanımak için", b: "Hafta içi, hafta sonu", k: "E", yer: "Eir'in satırı", z: "Her biri bir kez",
    s: [
      "Hafta içi mi daha rahat koşuyorsun, hafta sonu mu?"],
    c: [["Hafta içi","tesekkur"],["Hafta sonu","tesekkur"],["Fark etmez","tesekkur"]] },
  "tani.hava": { g: "Seni tanımak için", b: "Hava", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Herkesin sevmediği bir hava vardır. Seni hangisi evde tutuyor?"],
    c: [["Yağmur","tesekkur"],["Soğuk","tesekkur"],["Rüzgâr","tesekkur"],["Sıcak","tesekkur"],["Hiçbiri","tani.hava.hic"]] },
  "tani.hava.hic": { g: "Seni tanımak için", b: "Hiçbiri", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "O zaman hafif yağmurda seni rahatsız etmem. Tehlikeli bir hava olursa yine söylerim."] },
  "tani.olcu": { g: "Seni tanımak için", b: "Ölçü", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Uzun koşuyu kilometreyle mi takip etmek sana rahat geliyor, süreyle mi?"],
    c: [["Kilometre","tesekkur"],["Süre","tesekkur"],["Fark etmez","tesekkur"]] },
  "tani.sert": { g: "Seni tanımak için", b: "Sert koşuda neye bakıyor", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Sert koşuda saatinde en çok neye bakıyorsun?"],
    c: [["Tempo","tesekkur"],["Nabız","tesekkur"],["Hisse göre koşuyorum","tesekkur"]] },
  "tani.biri": { g: "Seni tanımak için", b: "Başkasıyla koşmak", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Belli bir günde biriyle koşuyor musun? Bilirsem o günü yerinden oynatmayız."],
    c: [["Evet, hafta içi","tani.biri.gun"],["Evet, hafta sonu","tani.biri.gun"],["Hayır","tesekkur"]] },
  "tani.biri.gun": { g: "Seni tanımak için", b: "Hangi gün", k: "E", yer: "Eir'in satırı", z: "O dilimin günleri düğme olur",
    s: [
      "Ne güzel. Hangi gün birlikte koşuyorsunuz?"],
    c: [["{gunA}","tesekkur"],["{gunB}","tesekkur"]] },
  "tani.yer": { g: "Seni tanımak için", b: "Nerede", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "En çok nerede koşuyorsun?"],
    c: [["Yol","tesekkur"],["Pist","tesekkur"],["Patika","tesekkur"],["Koşu bandı","tesekkur"]] },
  "tani.hatirlat": { g: "Seni tanımak için", b: "Hatırlatma", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Koşudan ne kadar önce hatırlatayım?"],
    c: [["Bir saat","tesekkur"],["İki saat","tesekkur"],["Sabahtan","tesekkur"],["Hatırlatma istemiyorum","tesekkur"]] },
  "tani.kotu": { g: "Seni tanımak için", b: "Kötü koşudan sonra", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Kötü geçen bir koşudan sonra sana ne iyi gelir?"],
    c: [["Nedenini bilmek","tesekkur"],["Kısa bir söz","tesekkur"],["Bir gün rahat bırakılmak","tesekkur"]] },
  "tani.kuvvet": { g: "Seni tanımak için", b: "Kuvvet", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Koşu dışında kuvvet çalışıyor musun?"],
    c: [["Düzenli","tesekkur"],["Ara sıra","tesekkur"],["Hayır","tesekkur"],["Bana önerme","tesekkur"]] },
  "tani.yaris": { g: "Seni tanımak için", b: "Yarış", k: "E", yer: "Eir'in satırı", z: "Ayarlar'da yarış yoksa",
    s: [
      "Aklında bir yarış var mı?"],
    c: [["Evet","tani.yaris.evet"],["Belki","tesekkur"],["Hayır","tesekkur"]] },
  "tani.yaris.evet": { g: "Seni tanımak için", b: "Evet", k: "E", yer: "Eir'in satırı", z: "[Ayarlar'ı aç]",
    s: [
      "Ne güzel. Gününü ve mesafesini Ayarlar'a yazarsan Kheiron planını ona göre kurar."] },
  "tani.yeni": { g: "Seni tanımak için", b: "Yeni koşu türü", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Yeni bir koşu türü denemeyi sever misin?"],
    c: [["Severim","tesekkur"],["Ara sıra","tesekkur"],["Bildiğim bana yeter","tesekkur"]] },
  "tani.hafta": { g: "Seni tanımak için", b: "Kötü haftadan sonra", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Bir hafta kötü geçince ertesi haftaya nasıl başlamak istersin?"],
    c: [["Kaldığım yerden","tesekkur"],["Hafif bir koşuyla","tesekkur"],["Sen seç","tesekkur"]] },
  "tani.iyigelen": { g: "Seni tanımak için", b: "Ne iyi geldi", k: "E", yer: "Eir'in satırı", z: "Kötü bir dönemden iyi çıkınca",
    s: [
      "Son iki haftada güzel toparlandın. Sence sana ne iyi geldi?"],
    c: [["Daha çok uyumak","tesekkur"],["Boş günler","tesekkur"],["Hafif koşular","tesekkur"],["İşlerin azalması","tesekkur"],["Bilmiyorum","tesekkur"]] },

  // ───────── Hava
  "hava.yagmur": { g: "Hava", b: "Yağmur var, daha uygun saat yok", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Haber: koşu saatinde yağış olasılığı en az %60 ve saatte 2,5 mm üstü",
    s: [
      "Tahmine göre koşu saatinde yağmur var, gün içinde daha uygun bir aralık da bulamadım. Kaygan yerlerde adımını kısaltırsan sorun yaşayacağını sanmıyorum, son karar senin.",
      "Koşu saatine yağmur denk geliyor, bütün gün de böyle sürecek gibi. İnce bir yağmurluk giyip dönünce hemen kurulanırsan rahat edersin, karar senin.",
      "Bugün yağmurlu bir koşu olabilir. Su birikintilerine ve yol çizgilerinin üstüne basmamaya çalış, çıkmak istemezsen de anlarım."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.yagmur.saat": { g: "Hava", b: "Yağmur var, aynı gün daha iyi saat var", k: "E", yer: "Bildirim ve Eir'in satırı", z: "",
    s: [
      "Koşu saatinde yağmur görünüyor ama {iyiSaat} civarı daha açık. İstersen koşunu oraya al, son karar senin.",
      "Yağmura yakalanmak istemezsen {iyiSaat} daha uygun duruyor. İkisi de olur, sen seç."],
    c: [["{iyiSaat} olsun","hava.saat.tamam"],["Aynı saatte koşarım","hava.ayni"],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.saat.tamam": { g: "Hava", b: "Yeni saat seçildi", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Tamam, hatırlatmanı {iyiSaat} için kurdum."] },
  "hava.ayni": { g: "Hava", b: "Aynı saatte koşarım", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Tamam, saatin aynı kalıyor. İyi koşular."] },
  "hava.yagmur.siddetli": { g: "Hava", b: "Şiddetli yağmur", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Dikkat: saatte 7,6 mm üstü",
    s: [
      "Koşu saatinde sağanak bekleniyor. Yollar su tutabilir, bugün çıkmasan da olur.",
      "Tahmin bugün çok sert bir yağmur gösteriyor. Çıkarsan kısa tut ve araçların seni göremeyebileceğini unutma, çıkmazsan kimse bir şey demez."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.firtina": { g: "Hava", b: "Gök gürültülü fırtına", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Tehlike", sabit: 1,
    s: [
      "{Saatte} gök gürültülü fırtına bekleniyor, o saatte dışarıda koşma. Gök gürültüsü duyarsan içeri gir ve son sesten sonra yarım saat bekle.",
      "{Saatte} fırtına ve şimşek bekleniyor, dışarı çıkma. Yoldayken gök gürlerse kapalı bir yere gir, ses kesildikten sonra yarım saat bekle.",
      "Koşu saatine gök gürültülü fırtına denk geliyor. O saatte dışarıda koşma, ağaç altı da güvenli değil."],
    c: [["Tamam",null]] },
  "hava.buz": { g: "Hava", b: "Yağıştan sonra don", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Dikkat",
    s: [
      "Gece yağış olmuş, hava da sıfırın altında, yollar buz tutmuş olabilir. Koşacaksan temizlenmiş bir yol seç, bulamazsan bir gün beklemek daha iyi."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.donanyagmur": { g: "Hava", b: "Donan yağmur", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Tehlike", sabit: 1,
    s: [
      "Donan yağmur bekleniyor, yollar bir anda buza dönebilir. Bugün dışarıda koşma."],
    c: [["Tamam",null]] },
  "hava.kar": { g: "Hava", b: "Hafif kar", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Haber",
    s: [
      "Koşu saatinde hafif kar görünüyor. Adımını kısa, hızını düşük tut, son karar senin.",
      "Karda koşmak güzeldir ama yavaş gitmek gerekir. Bugün saatine değil adımına bak."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.kar.yogun": { g: "Hava", b: "Yoğun kar", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Dikkat",
    s: [
      "Bugün yoğun kar bekleniyor. Yol temizlenmediyse koşuyu ertelemek akıllıca olur, çıkarsan yavaş ve kısa tut."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.soguk": { g: "Hava", b: "Çok soğuk", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Haber, soğuk dönemde bir kez",
    s: [
      "Bugün soğuk epey sert, hissedilen {derece}. Kat kat giyin, ellerini ve kulaklarını kapat, koşu bitince dışarıda bekleme."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.soguk.asiri": { g: "Hava", b: "Dondurucu soğuk", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Tehlike", sabit: 1,
    s: [
      "Hissedilen sıcaklık {derece}, açıkta kalan ten kısa sürede donabilir. Bugün dışarıda koşma."],
    c: [["Tamam",null]] },
  "hava.sicak": { g: "Hava", b: "Sıcak, daha uygun saat yok", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Dikkat",
    s: [
      "Koşu saatinde hissedilen {derece}, günün geri kalanı da serin değil. Yanına su al, yavaş koş, başın döner ya da sıcakta ürperirsen hemen bırak.",
      "Bugün sıcak, hissedilen {derece}. Nabzın her zamankinden yüksek çıkacak, tempoya bakma, suyunu yanına al.",
      "Bugün sıcak bir koşu olacak, hissedilen {derece}. Gölgeli bir yol seç, su iç, zorlanırsan yürümek de olur."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.sicak.saat": { g: "Hava", b: "Sıcak, aynı gün daha serin saat var", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Dikkat",
    s: [
      "Koşu saatinde hissedilen {derece} ama {iyiSaat} civarı daha serin. Koşunu oraya almanı öneririm."],
    c: [["{iyiSaat} olsun","hava.saat.tamam"],["Aynı saatte koşarım","hava.ayni"],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.sicak.asiri": { g: "Hava", b: "Aşırı sıcak", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Tehlike", sabit: 1,
    s: [
      "{Saatte} hissedilen sıcaklık {derece} olacak, bu sıcakta dışarıda koşma. Gün içinde başın döner ya da miden bulanırsa serin bir yere geç, bilincin bulanırsa 112 aranmalı."],
    c: [["Tamam",null]] },
  "hava.ruzgar": { g: "Hava", b: "Sert rüzgâr", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Dikkat",
    s: [
      "Rüzgâr bugün sert, ani esintiler saatte {hamle} kilometreyi bulabilir. Ağaçlı yollardan uzak dur, tempoyu da rüzgâra göre düşün.",
      "Bugün rüzgâr seni yavaşlatacak. Gidişte karşına alırsan dönüşün kolaylaşır, ağaç altlarından da uzak dur."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.ruzgar.asiri": { g: "Hava", b: "Fırtına kuvvetinde rüzgâr", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Tehlike", sabit: 1,
    s: [
      "Fırtına kuvvetinde rüzgâr bekleniyor, dallar kırılabilir. O saatte dışarıda koşma."],
    c: [["Tamam",null]] },
  "hava.kirli": { g: "Hava", b: "Hava kirli", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Haber",
    s: [
      "Havanın kalitesi bugün düşük. Astımın ya da kalp rahatsızlığın varsa koşuyu başka güne bırak, yoksa kolay koş ve boğazın yanarsa dön."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.kirli.cok": { g: "Hava", b: "Hava çok kirli", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Dikkat",
    s: [
      "Hava bugün epey kirli, sert koşu için uygun değil. Astımın ya da kalp rahatsızlığın varsa dışarıda koşma, yoksa kısa ve kolay tut."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.kirli.asiri": { g: "Hava", b: "Hava aşırı kirli", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Tehlike", sabit: 1,
    s: [
      "Hava bugün koşulamayacak kadar kirli. Dışarıda koşma, kapalı bir yerin varsa orada koş."],
    c: [["Tamam",null]] },
  "hava.sis": { g: "Hava", b: "Karanlıkta sis", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Haber",
    s: [
      "Koşu saatinde sis görünüyor, hava da karanlık olacak. Işıklı bir yol seç ve üstünde ışığı yansıtan bir şey olsun."],
    c: [["Tamam",null],["Bugün çıkmayacağım","neden.hava"]] },
  "hava.duzeldi": { g: "Hava", b: "Tahmin düzeldi, koşu kaydırılmıştı", k: "E", yer: "Eir'in satırı", z: "Aynı sağlık koşulu: ağrı, hastalık, bekleme, S.dur yok",
    s: [
      "Tahmin değişmiş, koşu saatinde hava artık daha iyi görünüyor. Bugün koşmak ister misin?",
      "Hava beklediğimden iyi olacak gibi. Kaydırdığımız koşuyu bugün yapmak ister misin?"],
    c: [["Bugün koşayım","hava.duzeldi.evet"],["Böyle kalsın","kalsin"]] },
  "hava.duzeldi.evet": { g: "Hava", b: "Bugün koşayım", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Güzel, bu havayı kaçırma. Koşunu bugüne alabilir mi, Kheiron'a soruyorum."] },
  "hava.sehir": { g: "Hava", b: "Seçili şehir koşulara uzak", k: "E", yer: "Eir'in satırı", z: "Bir kez",
    s: [
      "Son koşuların {sehir} dışında ama hava hâlâ oraya göre geliyor. Şehrini Hava sayfasından değiştirirsen seni havaya göre de uyarabilirim."] },
  "k.hava.tehlike.saat": { g: "Hava", b: "Kheiron, tehlikede aynı gün başka saat", k: "K", yer: "Bugün kartı", z: "Tehlike",
    s: [
      "Koşunu saat {iyiSaat} için yazdım, o saatte hava güvenli görünüyor. Bugün {saatte} dışarıda koşma.",
      "Bugün {iyiSaat} daha uygun görünüyor, koşun o saatte. {Saatte} dışarıda olma."],
    c: [["Tamam",null],["Bugün olmaz","k.hava"]],
    not: "Önerilen saat, kişinin aynı gün türünde (hafta içi, hafta sonu) koştuğu saatlerden seçilir. Bildirimi yoktur, haberi Eir verir" },
  "k.hava.tehlike.gun": { g: "Hava", b: "Kheiron, tehlikede başka gün", k: "K", yer: "Bugün kartı", z: "Tehlike",
    s: [
      "Bugün hava koşmaya uygun değil, {adini} {yeniye} aldım. Haftanın geri kalanı yerinde.",
      "Bugün dışarıda koşu yok. {Adin} {yeniye} geçti."],
    c: [["Tamam",null],["Bantta koşacağım","k.bant"]] },
  "k.hava.tehlike.yok": { g: "Hava", b: "Kheiron, tehlikede uyan başka gün yok", k: "K", yer: "Bugün kartı", z: "Tehlike",
    s: [
      "Bugün dışarıda koşu yok. Bu hafta {adine} başka yer de kalmadı, haftayı bir koşu eksik geçiyoruz."],
    c: [["Tamam",null],["Bantta koşacağım","k.bant"]] },
  "k.hava.nabiz": { g: "Hava", b: "Kheiron, dikkat kademesinde sert koşu", k: "K", yer: "Bugün kartı", z: "Dikkat",
    s: [
      "Bu havada tempoyu tutturmaya çalışma. Aynı zorlukta koş, {n} tekrar yeter."] },
  "karanlik": { g: "Hava", b: "Koşu ilk kez karanlığa kalıyor", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Mevsimde bir kez, karanlıkta koşmaya alışık olmayana",
    s: [
      "Bugün koşun karanlığa kalıyor. Işıklı bir yol seç, üstünde ışığı yansıtan bir şey olsun, kaldırım yoksa gelen araçları görecek tarafta koş."],
    c: [["Tamam",null]] },
  "k.hava.sicak.uzun": { g: "Hava", b: "Kheiron, sıcakta uzun koşu", k: "K", yer: "Bugün kartı", z: "Dikkat, daha serin saat yoksa",
    s: [
      "Bu sıcakta uzun koşuyu {km} kilometreye indirdim. Yanına su al, zorlanırsan orada bitir."] },

  // ───────── Günlük hayat
  "durum.liste": { g: "Günlük hayat", b: "Başka bir şey var", k: "E", yer: "Eir'in penceresi", z: "Eir'in penceresinde ve erteleme sorusunun altında",
    s: [
      "Dinliyorum, bugün ne var?",
      "Seni dinliyorum. Hangisi sana uyuyor?",
      "Tamam, bugün farklı bir durum var. Hangisi?"],
    c: [["Yoldayım ya da yola çıkıyorum","yol"],["Hava kötü ya da karanlık","neden.hava.liste"],["Aşı oldum","asi"],["Kan verdim","kan"],["Zor bir gün geçiriyorum","zorgun"],["Söylemek istemiyorum","neden.gizli"],["Ara vermek istiyorum","ara.sebep"],["Bu hafta bana soru sorma","sorma"]] },
  "yol": { g: "Günlük hayat", b: "Yoldayım", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "İyi yolculuklar. Ne zaman dönüyorsun?",
      "Yolun açık olsun. Dönüşün ne zaman?"],
    c: [["Bir iki güne","yol.kisa"],["Bir haftaya","yol.kisa"],["Daha uzun","yol.uzun"],["Daha çıkmadım","yol.gunler"]] },
  "yol.kisa": { g: "Günlük hayat", b: "Kısa yolculuk", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Tamam, dönene kadar koşu saatlerini sormam. Kheiron'a da yolda olduğunu söylerim."] },
  "yol.gunler": { g: "Günlük hayat", b: "Yolculuk daha başlamadı", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Önceden söylemen iyi oldu. Hangi günler yoksun?"],
    c: [["Gün düğmeleri","yol.kisa"]] },
  "yol.uzun": { g: "Günlük hayat", b: "Uzun yolculuk", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Epey uzunmuş. Koşuya da ara vermek ister misin, yoksa fırsat buldukça koşar mısın?"],
    c: [["Ara vereyim","ara.verdi"],["Fırsat buldukça koşarım","yol.firsat"]] },
  "yol.firsat": { g: "Günlük hayat", b: "Fırsat buldukça", k: "E", yer: "Eir'in penceresi", z: "14 gün yolda sayılır, sonra yol.dondu",
    s: [
      "Olur, çıktığın koşuları kendim görürüm. Koşu saatlerini sormam.",
      "Tamam, yolda koşu saatlerini sormam. Döndüğünde konuşuruz."] },
  "yol.dondu": { g: "Günlük hayat", b: "Yolculuk bitti mi", k: "E", yer: "Eir'in satırı, sabah", z: "yol.firsat'tan 14 gün sonra ve her 14 günde bir",
    s: [
      "Yolculuğun sürüyor mu, yoksa döndün mü?"],
    c: [["Döndüm","yol.dondu.evet"],["Hâlâ yoldayım","yol.firsat"]] },
  "yol.dondu.evet": { g: "Günlük hayat", b: "Döndüm", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Hoş geldin, önce bir soluklan. Haftana Kheiron'la yeniden bakarız."] },
  "k.yol": { g: "Günlük hayat", b: "Kheiron, yolculukta", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Yoldayken sert koşu yok. Fırsat bulursan 20 ile 30 dakika kolay koş, bulamazsan dert etme, dönünce devam ederiz."] },
  "saatfarki": { g: "Günlük hayat", b: "Telefonun saat dilimi değişti", k: "E", yer: "Eir'in satırı, sabah", z: "3 saat ve üstü, bir kez",
    s: [
      "Telefonunun saati {n} saat değişmiş. Yolda mısın?"],
    c: [["Evet, yoldayım","saatfarki.yol"],["Taşındım","saatfarki.tasindi"]] },
  "saatfarki.yol": { g: "Günlük hayat", b: "Yolda", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Bedenin yeni saate birkaç günde alışır, o zamana kadar uykun ve nabzın farklı gelebilir. Kheiron da bu günlerde seni zorlamayacak."] },
  "saatfarki.tasindi": { g: "Günlük hayat", b: "Taşındı", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Yeni yerin hayırlı olsun. Koşu saatlerini buraya göre öğreneceğim, Hava sayfasından şehrini de değiştirebilirsin."] },
  "k.saatfarki": { g: "Günlük hayat", b: "Kheiron, saat farkı", k: "K", yer: "Bugün kartı", z: "Doğuya saat başına 1 gün, batıya yarım, en çok 5",
    s: [
      "Yeni saate alışana kadar {n} gün yalnız kolay koşu var. {Adin} {yeniGun} seni bekliyor."] },
  "asi": { g: "Günlük hayat", b: "Aşı oldum", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Geçmiş olsun. Ateşin ya da halsizliğin var mı?"],
    c: [["Yok","asi.yok"],["Var","asi.var"]] },
  "asi.yok": { g: "Günlük hayat", b: "Yok", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Güzel. Kheiron'a söyleyeyim, birkaç gün kolay geçsin, kendini kötü hissedersen de bana söyle."] },
  "asi.var": { g: "Günlük hayat", b: "Var", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "O zaman bugün dinlen. Göğsünde ağrı, nefes darlığı ya da çarpıntı olursa hemen acile git."] },
  "k.asi": { g: "Günlük hayat", b: "Kheiron, aşıdan sonra", k: "K", yer: "Bugün kartı", z: "Bugün ve iki gün",
    s: [
      "Aşıdan sonra üç gün yalnız kolay koşu var. {Adini} {yeniye} koydum."] },
  "kan": { g: "Günlük hayat", b: "Kan verdim", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Çok güzel bir şey yapmışsın. Bugün dinlen, Kheiron'a ben haber veririm."] },
  "k.kan": { g: "Günlük hayat", b: "Kheiron, kan verdikten sonra", k: "K", yer: "Bugün kartı", z: "İki hafta",
    s: [
      "Bugün koşu yok. İki hafta sert koşularda tempo yerine zorluğa bak, bedenin verdiği kanı yerine koyarken aynı hız daha zor gelir."] },
  "k.kan.yaris": { g: "Günlük hayat", b: "Kheiron, yarışa az kala kan verdi", k: "K", yer: "Bugün kartı", z: "Dört hafta içinde yarış varsa",
    s: [
      "Yarışın dört haftadan yakın, o gün bacakların tam gücünde olmayabilir. Hedef süreni biraz rahat tut."] },
  "zorgun": { g: "Günlük hayat", b: "Zor bir gün geçiriyorum", k: "E", yer: "Eir'in penceresi", z: "Kheiron konuşmaz",
    s: [
      "Üzüldüm. Koşuyu bugün hiç düşünme, ben buradayım.",
      "Bugün koşu bekleyebilir. Kendine iyi bak, yarın istersen konuşuruz."] },
  "zorgun.uzun": { g: "Günlük hayat", b: "Zor günler 14 günde dört kez", k: "E", yer: "Eir'in satırı, sabah", z: "Bir kez",
    s: [
      "Bir süredir günlerin zor geçiyor. Yakın biriyle ya da bir uzmanla konuşmak iyi gelebilir, koşular da seni bekler."] },
  "sorma": { g: "Günlük hayat", b: "Bu hafta bana soru sorma", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Tamam, yedi gün sormam. Bir şey olursa beni burada bulursun."] },
  "ayakkabi": { g: "Günlük hayat", b: "Yeni ayakkabı", k: "E", yer: "Eir'in satırı", z: "Strava'da ilk kez görülen ayakkabı",
    s: [
      "Bu koşuda yeni bir ayakkabı vardı. Ayağına rahat geldi mi?",
      "Ayakkabını yenilemişsin, güle güle kullan. İlk koşuda rahat mıydı?"],
    c: [["Rahattı","ayakkabi.iyi"],["Bir yer vurdu","ayakkabi.vurdu"],["Ağrı yaptı","ayakkabi.agri"]] },
  "ayakkabi.iyi": { g: "Günlük hayat", b: "Rahattı", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Güzel, iyi bir seçim yapmışsın."] },
  "ayakkabi.vurdu": { g: "Günlük hayat", b: "Bir yer vurdu", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Birkaç koşu eskisiyle dönüşümlü giy. Aynı yer yine vurursa numarası ya da kalıbı sana uymuyor olabilir."] },
  "ayakkabi.agri": { g: "Günlük hayat", b: "Ağrı yaptı", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Şimdilik eskisine dön. Bu ağrıyı da not ediyorum, seni ne kadar zorluyor?"],
    c: [["Hafif","agri.yer"],["Koşarken artıyor","agri.yer"],["Topallatıyor","agri.yer"]] },
  "bant": { g: "Günlük hayat", b: "Yolu olmayan koşu", k: "E", yer: "Eir'in satırı", z: "GPS yoksa bir kez",
    s: [
      "Bu koşunun haritası yok. Bantta mı koştun?"],
    c: [["Evet","bant.evet"],["Hayır, GPS çekmedi","bant.hayir"]] },
  "bant.evet": { g: "Günlük hayat", b: "Evet", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Tamam. Bandın hızı saatindekiyle tutmayabilir, o yüzden bu koşuda süreye ve nabza bakacağız."] },
  "bant.hayir": { g: "Günlük hayat", b: "GPS çekmedi", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Anladım. Mesafesi biraz şaşmış olabilir, süresini ve nabzını sayıyorum."] },

  // ───────── Ara vermek
  "ara.sor": { g: "Ara vermek", b: "Bir haftadır koşu yok", k: "E", yer: "Eir'in satırı, sabah", z: "Son koşudan 7 gün ve olağan aralığın 1,5 katı geçti, iki plan günü boş",
    s: [
      "Bir haftadır koşu yok. Biraz ara mı vermek istersin?",
      "Koşular bir süredir durdu. Bu bilerek verdiğin bir ara mı?"],
    c: [["Evet, ara veriyorum","ara.sebep"],["Hayır, devam ediyorum","ara.hayir"]] },
  "ara.sebep": { g: "Ara vermek", b: "Sebebi", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Olur, dinlenmek de gerekir. Bu arayı ne için veriyorsun?"],
    c: [["Tatil ya da yoğunluk","ara.verdi"],["Hastayım","ara.hasta"],["Ağrım var","neden.agri"],["Doktor ara ver dedi","ara.doktor"],["Sadece dinlenmek","ara.verdi"]],
    not: "[Hastayım] ve [Ağrım var] denince de S.ara başlar, sebebi yazılır. Ağrı yolunun sonunda neden.agri.son yerine ara.agri söylenir" },
  "ara.sor.hasta": { g: "Ara vermek", b: "Son kayıt hastalık ya da ağrıysa", k: "E", yer: "Eir'in satırı, sabah", z: "\"Ara mı veriyorsun\" yerine",
    s: [
      "Bir süredir koşmadın, en son iyi değildin. Toparlandın mı?"],
    c: [["Evet, dönebilirim","ara.don.tamam"],["Daha değil","ara.don.hayir"]],
    not: "Son kayıt ağrıysa [Evet, dönebilirim] ara.don.agri'ye gider" },
  "ara.verdi": { g: "Ara vermek", b: "Ara başladı", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Tamam, bu süre senin. Sana koşu sormam, dönmek isteyince söylemen ya da koşuya çıkman yeter.",
      "Güzelce dinlen. Ben sessizce beklerim, hazır olunca Dönüyorum düğmesine basman yeter."] },
  "ara.hasta": { g: "Ara vermek", b: "Hasta", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Geçmiş olsun, önce iyileş. Göğüs ağrısı, nefes darlığı ya da çarpıntı olursa hemen acile git."] },
  "ara.agri": { g: "Ara vermek", b: "Ağrı yüzünden ara, kapanış", k: "E", yer: "Eir'in penceresi", z: "Ara hâlinde ağrı soruları bitince",
    s: [
      "Geçmiş olsun, acele etme. Bir hafta sonra ağrını yeniden sorarım."] },
  "ara.hayir": { g: "Ara vermek", b: "Devam ediyorum", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Sevindim. Sıradaki koşunu Kheiron'un kartında bulacaksın."] },
  "ara.doktor": { g: "Ara vermek", b: "Doktor ara ver dedi", k: "E", yer: "Eir'in penceresi", z: "Sağlık durdurması. S.ara yazılmaz, yalnız S.dur",
    s: [
      "Tamam, doktorun izin verene kadar sana koşu sormam. İzin çıkınca kartındaki düğmeye basman yeter."] },
  "k.ara": { g: "Ara vermek", b: "Kheiron, ara sürerken", k: "K", yer: "Bugün kartı", z: "Ara boyunca düğme kartta durur",
    s: [
      "Ara veriyorsun, şimdilik plan yok. Döndüğünde kaldığın yerden değil, bedeninin olduğu yerden başlarız."],
    c: [["Dönüyorum","ara.don.evet"]] },
  "ara.don": { g: "Ara vermek", b: "14, 28 ve 56. gün", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Aradan epey zaman geçti. Dönmeye hazır mısın?",
      "Seni merak ettim. Koşuya dönmek için iyi bir zaman mı?",
      "Uzun zamandır görüşmedik. Dönmek istersen buradayım."],
    c: [["Dönüyorum","ara.don.evet"],["Biraz daha","ara.don.hayir"]] },
  "ara.don.evet": { g: "Ara vermek", b: "Dönüyorum", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Döndüğüne sevindim. Ağrın ya da hastalığın var mı?"],
    c: [["Yok","ara.don.tamam"],["Ağrım var","neden.agri"],["Hastayım","neden.hasta"]],
    not: "Aranın sebebi ya da son kayıt ağrıysa [Yok] ara.don.agri'ye gider" },
  "ara.don.tamam": { g: "Ara vermek", b: "Yok", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Çok iyi. Kheiron seni yavaş yavaş döndürecek, acele etmek yok."] },
  "ara.don.hayir": { g: "Ara vermek", b: "Biraz daha", k: "E", yer: "Eir'in satırı, sabah", z: "",
    s: [
      "Tamam, istediğin kadar dinlen.",
      "Olur, acelesi yok. Bir süre sonra yeniden sorarım."],
    not: "\"Yeniden sorarım\" 56. günden sonra söylenmez" },
  "ara.don.agri.hayir": { g: "Ara vermek", b: "Yürürken ağrıyor", k: "E", yer: "Eir'in satırı, sabah", z: "Ara sürer, 7 gün sonra yeniden sorulur",
    s: [
      "O zaman koşu için erken. Yürürken ağrın sürüyorsa bir hekim ya da fizyoterapist görsün."] },
  "ara.don.agri": { g: "Ara vermek", b: "Ağrı yüzünden verilen aradan dönüş", k: "E", yer: "Eir'in satırı, sabah", z: "Aranın sebebi ya da son kayıt ağrı. Ara bir koşu kaydıyla bittiyse de sorulur",
    s: [
      "Önce şunu sorayım. Yarım saat ağrısız yürüyebiliyor musun?"],
    c: [["Evet","ara.don.tamam"],["Hayır","ara.don.agri.hayir"]] },
  "k.donus": { g: "Ara vermek", b: "Kheiron, dönüş planı", k: "K", yer: "Bugün kartı", z: "",
    s: [
      "Hoş geldin. {Ara} koşmadın, o yüzden ilk hafta yalnız kısa ve kolay koşuyoruz, sonrası sana göre artacak.",
      "İlk koşun {dk} dakika, kolay. Kendini iyi hissetsen de uzatma, önce bacakların yeniden alışsın."] },

  // ───────── Haftası değişen
  "pazar": { g: "Haftası değişen", b: "Pazar 19:00", k: "E", yer: "Bildirim ve Eir'in satırı", z: "Tanışmada \"Vardiyalı\" ya da \"Her hafta değişiyor\" diyene",
    s: [
      "Gelecek hafta hangi günlerin boş?",
      "Yeni haftan belli oldu mu? Boş günlerini işaretle, gerisini Kheiron kursun.",
      "Haftaya hangi günler koşabilirsin?",
      "Yarın yeni hafta başlıyor. Hangi günler sana uygun?"],
    c: [["Gün düğmeleri","pazar.tamam"],["Geçen haftaki gibi","pazar.tamam"],["Hiçbiri","pazar.hic"]] },
  "pazar.tamam": { g: "Haftası değişen", b: "Günler alındı", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Tamam, günlerini aldım. Haftan birazdan Kheiron'un kartında olur.",
      "Güzel, haftan belli oldu. Kheiron koşularını bu günlere dizecek.",
      "Teşekkürler, bu işimizi kolaylaştırıyor. Kheiron haftanı şimdi kuruyor."] },
  "pazar.hic": { g: "Haftası değişen", b: "Hiçbiri", k: "E", yer: "Eir'in satırı", z: "",
    s: [
      "Olur, dolu bir hafta demek. Araya bir boşluk çıkarsa kısa bir koşu da olur."] },
  "k.pazar": { g: "Haftası değişen", b: "Kheiron, haftayı kurdu", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Haftan hazır, {gunListe} koşuyorsun. Uzun koşu {uzunGun} günü.",
      "Boş günlerine göre dizdim, {gunListe} koşu var. En uzunu {uzunGun} gününe koydum.",
      "{GunListe} için koşularını yazdım. {UzunGun} günü uzun koşu var."] },
  "k.pazar.az": { g: "Haftası değişen", b: "Kheiron, gün az", k: "K", yer: "Bugün kartı ve Bildirim", z: "",
    s: [
      "Bu hafta {n} güne {az} koşu sığıyor. Uzun koşuyu korudum, kalanı gelecek haftaya bıraktım."] },

  // ───────── Eir'in defteri
  "def.bos": { g: "Eir'in defteri", b: "İlk gün, toprak boş", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Defterim daha boş. Konuştukça seni buraya yazacağım."],
    c: [["Birkaç şey anlatayım","tanis.1"]] },
  "def.gun.kapali": { g: "Eir'in defteri", b: "Söylediği gün, Kheiron koşuyu taşıdı", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "{Gunleri} işten geç çıktığını söyledin. Kheiron'a anlattım, {adini} {yeniye} aldı.",
      "{Gunler} sana uymuyormuş, bunu sen söyledin. O günden beri {gunleri} koşu yok."],
    not: "Sebep \"vakit\", \"yorgunluk\", \"başka plan\" ise cümle ona göre: \"işten geç çıktığını\" yalnız öyle söylediyse" },
  "def.gun.yorgun": { g: "Eir'in defteri", b: "O gün hep yorgun", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "{Gunleri} yorgun oluyorsun, bunu kendin söyledin. Kheiron o günü boş bırakıyor."] },
  "def.gun.bos": { g: "Eir'in defteri", b: "Hiç koşmadığı gün", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "{Gunleri} hiç koşmamıştın, sordum, dolu olduğunu söyledin. Kheiron o güne koşu yazmıyor."] },
  "def.gun.sessiz": { g: "Eir'in defteri", b: "Kheiron günü kendisi değiştirdi", k: "E", yer: "Eir'in defteri", z: "Karar 11",
    s: [
      "{Gun} koşuların dört haftanın üçünde olmadı. Kheiron bu yüzden {adini} {yeniye} aldı."] },
  "def.gunSecim": { g: "Eir'in defteri", b: "Hafta içi ya da sonu", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Hafta sonları daha rahat koştuğunu söyledin. Uzun koşunu bu yüzden hafta sonunda görüyorsun.",
      "Hafta içi koşmayı daha rahat bulduğunu söyledin. Koşularının çoğu o günlerde."] },
  "def.hava.kacmaz": { g: "Eir'in defteri", b: "Kaçmadığı zorluk: hava", k: "E", yer: "Eir'in defteri", z: "En az 5 fırsat, hiç kaçırma yok",
    s: [
      "Yağmurda bile çıkıyorsun. Hava kötü diye vazgeçtiğini hiç görmedim."] },
  "def.hava.cogu": { g: "Eir'in defteri", b: "Kaçmadığı zorluk: hava, çoğu kez", k: "E", yer: "Eir'in defteri", z: "5 fırsatın 4'ü",
    s: [
      "Yağmurlu günlerin çoğunda yine de koştun. Artık hafif yağmur için seni rahatsız etmem."] },
  "def.hava.sevmez": { g: "Eir'in defteri", b: "Sevmediği hava", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "{Havayi} sevmediğini söyledin. O günlerde sana önceden haber veririm."] },
  "def.saat": { g: "Eir'in defteri", b: "Saat", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Akşamları daha rahat çıkıyorsun, son üç ayda sabah yalnız {n} kez koştun.",
      "Koşularının çoğu {saatDuz} civarında başlıyor. Ben de sana o saate göre sesleniyorum."] },
  "def.saat.gece": { g: "Eir'in defteri", b: "Gece koşucusu", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Geceleri koşmayı seviyorsun. O yüzden koşunu akşamdan soruyor, nasıl geçtiğini sabaha bırakıyorum."] },
  "def.sevdigi": { g: "Eir'in defteri", b: "Sevdiği koşu", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "En sevdiğin koşuyu sordum, uzun ve sakin olanı seçtin. Kheiron seçme şansı olunca onu koyuyor.",
      "Tekrarlı koşuları seviyorsun. Zor bir haftadan sonra Kheiron'a önce onu hatırlatırım."] },
  "def.istek": { g: "Eir'in defteri", b: "Koşma sebebi", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Koşuya kafanı dinlemek için çıkıyorsun. Bunu aklımda tutuyorum.",
      "Daha uzun koşmak istiyorsun. Uzun koşun aksamasın diye en çok ona bakıyoruz.",
      "Hızlanmak istediğini söyledin. Sert koşular bu yüzden planında.",
      "Sağlıklı kalmak için koşuyorsun. Senin için düzen, hızdan önce geliyor."] },
  "def.yaris": { g: "Eir'in defteri", b: "Yarış", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "{Yaris} için hazırlanıyorsun. Gününe {n} hafta var, Kheiron haftalarını ona göre kuruyor."] },
  "def.erteleten": { g: "Eir'in defteri", b: "Erteleten şey", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Seni en çok vakit tutuyor, istek değil. Dar günlerde Kheiron kısa koşular yazıyor.",
      "Bazen üşendiğini açıkça söyledin. Böyle günlerde önce nabzına ve uykuna bakıyorum.",
      "Koşuyu pek ertelemediğini söyledin. Koşu olmadığı gün bu yüzden seni merak ediyorum."] },
  "def.sakat": { g: "Eir'in defteri", b: "Geçmiş sakatlık", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Sakatlanıp haftalarca koşamadığın bir dönem olduğunu söyledin. Aynısı olmasın diye ağrını arada soracağım.",
      "Eski sakatlığın hâlâ ara sıra kendini hatırlatıyormuş. Ağrını bu yüzden daha sık soruyorum."] },
  "def.agri.tarih": { g: "Eir'in defteri", b: "Geçen ağrı", k: "E", yer: "Eir'in defteri", z: "Ağrı bittikten sonra",
    s: [
      "{Ay} {n} gün ağrın oldu, sonra geçti. Geri gelirse beklemeden söyle."] },
  "def.tur.zor": { g: "Eir'in defteri", b: "Zor gelen tür", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Sert koşularda tempoyu tutturmak seni yoruyor. Kheiron şimdilik süre ve zorlukla yazıyor.",
      "Tekrarlar başlamadan gözünde büyüyor. Bu yüzden tek tekrarla başlıyoruz."] },
  "def.egilim": { g: "Eir'in defteri", b: "Eğilim", k: "E", yer: "Eir'in defteri", z: "Son 5'in 4'ünde",
    s: [
      "Kolay günlerde yazılandan hızlı gidiyorsun, bunu beş koşunun dördünde görmüştüm. Kheiron o koşuları artık nabızla yazıyor.",
      "Uzun koşuların yazılandan biraz uzun bitiyor. Ertesi gün bacaklarını bu yüzden soruyorum."] },
  "def.kaydir": { g: "Eir'in defteri", b: "Bir gün sonra koşuyor", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Koşularını bir gün sonra yapmak sana daha iyi geliyor. Kheiron günlerini buna göre kaydırdı."] },
  "def.usen": { g: "Eir'in defteri", b: "Üşenme sonuçları", k: "E", yer: "Eir'in defteri", z: "En az 5 karşılaştırma",
    s: [
      "Üşendiğin hâlde çıktığın {n} koşunun {kSi} nabzın yerindeydi. Demek ki çoğunda bedenin hazırmış.",
      "Üşendiğin günlerin çoğunda nabzın gerçekten yüksek çıktı. Böyle günlerde yorgunluğunu doğru söylüyormuşsun."] },
  "def.iyigelen": { g: "Eir'in defteri", b: "Ne iyi geldi", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Zor bir dönemden sonra sana iki boş gün iyi geldi. Benzer bir haftada Kheiron'a önce bunu söyleyeceğim.",
      "Toparlandığın haftalarda daha uzun uyumuşsun. Sana iyi gelen şey bu olabilir."] },
  "def.deneme": { g: "Eir'in defteri", b: "Biten deneme", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "{Yeniyi} dört hafta denedik, dört koşunun {nSi} yaptın. Öyle devam etmek istedin."] },
  "def.biri": { g: "Eir'in defteri", b: "Biriyle koşuyor", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "{Gunleri} biriyle koşuyorsun. Kheiron o günü yerinden oynatmıyor."] },
  "def.kuvvet": { g: "Eir'in defteri", b: "Kuvvet", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Koşu dışında kuvvet de çalışıyorsun. Ağır geçen bir günün sebebi her zaman koşu olmayabilir, bunu aklımda tutuyorum."] },
  "def.kotu": { g: "Eir'in defteri", b: "Kötü koşudan sonra", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Kötü bir koşudan sonra rahat bırakılmak istiyorsun. O gün üstüne gelmem.",
      "Kötü geçen koşunun nedenini bilmek istiyorsun. Birlikte bakıp sana açık açık söyleriz."] },
  "def.saatsiz": { g: "Eir'in defteri", b: "Saatsiz koşuyor", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Bazen saatini takmadan koşuyorsun. Öyle günlerde sözün bana yeter."] },
  "def.hafta": { g: "Eir'in defteri", b: "Haftası değişen", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Haftaların birbirine benzemiyor. Bu yüzden her pazar boş günlerini soruyorum.",
      "Günlerin birbirine uymuyor. Bu yüzden koşularını günlere bağlamıyoruz, uygun olduğun gün koşuyorsun."] },
  // ───────── Koşu kayıtlarından görülenler (eir-gordu.js). Kerem 31 Aralık 2026 15:08'de istedi, cümleler yayından önce onun onayına gider
  "def.g.ardi": { g: "Eir'in defteri", b: "Arka arkaya iki gün", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan, planı değiştirir",
    s: [
      "Arka arkaya iki gün koştuğunda ikinci gün nabzın aynı tempoda {n} atım yükseliyor. Kheiron bu yüzden koşularının arasına boş gün koymaya daha çok dikkat ediyor."] },
  "def.g.topar": { g: "Eir'in defteri", b: "Uzun ya da sert koşudan sonra", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan, ilki planı değiştirir",
    s: [
      "Uzun ya da sert koşudan iki gün sonra nabzın aynı tempoda hâlâ {n} atım yüksek. Kheiron bu yüzden araya bir gün daha koymaya çalışıyor.",
      "Uzun ya da sert koşudan sonra bir gün dinlenince nabzın yerine dönmüş oluyor, {n} koşuna baktım. Araya bir boş gün koymak sana yetiyor."] },
  "def.g.sicak": { g: "Eir'in defteri", b: "Sıcağın nabza etkisi", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan, ilki planı değiştirir",
    s: [
      "Hava 10 derece ısınınca aynı tempoda nabzın {n} atım yükseliyor. Kheiron sert ve uzun koşularını sıcak günlerden uzak tutuyor.",
      "Sıcak nabzını pek yükseltmiyor. Aynı tempoda serin günle sıcak gün arasında neredeyse fark yok."] },
  "def.g.kayma": { g: "Eir'in defteri", b: "Uzun koşunun sonu", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan, ilki planı değiştirir",
    s: [
      "Son üç uzun koşunun ikinci yarısında nabzın belirgin yükselmiş. Kheiron uzun koşunu bir süre daha uzatmıyor.",
      "Uzun koşularında nabzın sonuna kadar yerinde kalıyor, {n} koşuna baktım. Koştuğun mesafeyi rahat taşıyorsun."] },
  "def.g.tur": { g: "Eir'in defteri", b: "Alıştığı yol", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan, planı değiştirir",
    s: [
      "{n} koşun {uzunluk} km civarında bitmiş, belli ki alıştığın bir yol var. Buna yakın kolay koşularını Kheiron tam {uzunluk} km yazıyor."] },
  "def.g.ayak": { g: "Eir'in defteri", b: "Şimdiki ayakkabı", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "{ayakkabi} ile {yol} km koştun. Bu gidişle {sinir} km sınırına yaklaşık {ay} ay sonra varırsın.",
      "{ayakkabi} ile {yol} km koştun. {sinir} km sınırına {kalan} km var.",
      "{ayakkabi} ile {yol} km koştun, sınırın {sinir} km'ydi. Tabanına bir bak, incelmişse yenisini düşünme zamanı."] },
  "def.g.ayakeski": { g: "Eir'in defteri", b: "Eski ayakkabılar", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "Bıraktığın {ayakkabi} seni {yol} km taşımış.",
      "{NSoz} ayakkabı eskitmişsin, her biri ortalama {orta} km gitmiş. En çok yol yapan {ayakkabi} olmuş, {yol} km."] },
  "def.g.ayakiki": { g: "Eir'in defteri", b: "İki ayakkabı", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "Son üç ayda iki ayakkabıyı sırayla giymişsin. İyi bir alışkanlık, bacaklarına hep aynı yük binmiyor."] },
  "def.g.saat": { g: "Eir'in defteri", b: "Günün hangi saati", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan, saat notu yoksa",
    s: [
      "Son üç aydaki {n} koşunun {tanesine} akşam dokuzdan sonra çıkmışsın. Sen gece koşucususun.",
      "Son üç aydaki {n} koşunun {tanesine} sabah dokuzdan önce çıkmışsın. Sen sabah koşucususun."] },
  "def.g.gunler": { g: "Eir'in defteri", b: "Haftanın günleri", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "En çok {gun1} ve {gun2} koşuyorsun.",
      "En çok {gun1} ve {gun2} koşuyorsun. Son üç ayda {bosGun} hiç koşmamışsın.",
      "En çok {gun1} ve {gun2} koşuyorsun. Son üç ayda {bosGun} hiç koşmamışsın, Kheiron da oraya koşu yazmıyor."] },
  "def.g.uzungun": { g: "Eir'in defteri", b: "Uzun koşunun günü", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "Son bir yıldaki {n} uzun koşunun {tanesi} {gun} gününe denk gelmiş."] },
  "def.g.aralik": { g: "Eir'in defteri", b: "Koşuların arası", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "İki koşunun arası genelde {nSoz} gün. Son bir yılda arka arkaya iki gün yalnız {k} kez koşmuşsun.",
      "İki koşunun arası genelde {nSoz} gün. Son bir yılda {k} kez de arka arkaya iki gün koşmuşsun.",
      "İki koşunun arası genelde {nSoz} gün. Son bir yılda hiç arka arkaya iki gün koşmamışsın."] },
  "def.g.seri": { g: "Eir'in defteri", b: "Aksamayan haftalar", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "{n} haftadır koşmadan geçirdiğin tek bir hafta yok."] },
  "def.g.donus": { g: "Eir'in defteri", b: "Bir haftalık aradan sonra", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "Bir iki hafta ara verdiğin {n} seferde de dönüş koşularına baktım, nabzın pek değişmemiş. Kısa bir ara seni geriletmiyor.",
      "Bir haftadan uzun aradan sonra ilk koşunda nabzın aynı tempoda {n} atım yüksek oluyor. O gün acele etmene gerek yok."] },
  "def.g.adim": { g: "Eir'in defteri", b: "Adım sıklığı", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "Adımların sıklaşmış. Geçen yıl bu aylarda dakikada {a} adım atıyordun, şimdi {b}.",
      "Dakikada {b} adım atıyorsun, geçen yıl bu aylarda da böyleydi.",
      "Koşarken dakikada {b} adım atıyorsun."] },
  "def.g.yagmur": { g: "Eir'in defteri", b: "Yağmurda koşu", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "Son bir yılda {n} kez yağmurda koşmuşsun. Hava seni kolay kolay evde tutmuyor."] },
  "def.g.uclar": { g: "Eir'in defteri", b: "En soğuk ve en sıcak koşu", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "En soğuk koşunda hava {a} dereceymiş ({tarih}), en sıcağında {b} derece ({tarih2})."] },
  "def.g.duz": { g: "Eir'in defteri", b: "Yolun eğimi", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "Neredeyse hep düz yolda koşuyorsun. Yokuşlu bir yere gidersen nabzın hemen yükselir, şaşırma.",
      "Yokuşlu yerlerde koşuyorsun, her kilometrede yaklaşık {n} metre tırmanıyorsun. Tempon bu yüzden düz yoldakinden yavaş görünür."] },
  "def.g.toplam": { g: "Eir'in defteri", b: "Bütün koşular", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "Elimdeki ilk koşun {tarih} günü. O günden beri {n} koşuda {yol} km gittin, bu {saatSay} saat koşmak demek."] },
  "def.g.buyil": { g: "Eir'in defteri", b: "Bu yıl ve geçen yıl", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "Bu yıl {yol} km koştun, geçen yıl aynı güne kadar {once} km koşmuştun. Bu yıl daha çok yol aldın.",
      "Bu yıl {yol} km koştun, geçen yıl aynı güne kadar {once} km koşmuştun.",
      "Bu yıl {yol} km koştun, geçen yıl da aynı güne kadar neredeyse o kadar koşmuştun."] },
  "def.g.yogun": { g: "Eir'in defteri", b: "En yoğun ay", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "En çok koştuğun ay {ayAdi} olmuş, {n} koşuda {yol} km. Son dört haftada {son} km koştun."] },
  "def.g.enuzun": { g: "Eir'in defteri", b: "En uzun koşu", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "En uzun koşun {uzunluk} km, {tarih} günü. Son üç ayın en uzunu {son} km.",
      "En uzun koşun {uzunluk} km, {tarih} günü."] },
  "def.g.rekor": { g: "Eir'in defteri", b: "En iyi süre", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "{mesafe} için en iyi süren {sure}, {tarih} günü. Önceki yılların en iyisinden {fark} daha hızlı.",
      "{mesafe} için en iyi süren {sure}, {tarih} günü."] },
  "def.g.enara": { g: "Eir'in defteri", b: "En uzun ara", k: "E", yer: "Eir'in defteri", z: "Kayıtlardan",
    s: [
      "Koşuyu hiç bırakmamışsın. En uzun aran {n} gün sürmüş, o da {ayAdi} içinde.",
      "En uzun aran {n} gün sürmüş, {ayAdi} içinde başlamış. Sonra yine dönmüşsün."] },
  "def.dokun.kayit": { g: "Eir'in defteri", b: "Kayıtlardan görülen nota dokununca", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Bunu koşu kayıtlarından çıkardım, yeni koşular geldikçe kendim güncelliyorum. İstemezsen silebilirsin."],
    c: [["Kalsın",null],["Artık değil","def.degisti"],["Bunu sil","def.sil"]] },
  "ayak.sinir": { g: "Küçük sorular", b: "Ayakkabı sınırı geçti", k: "E", yer: "Eir'in satırı", z: "Ayakkabı Ayarlar'daki sınırı geçince, bir kez",
    s: [
      "{ayakkabi} ile {yol} km koştun, belirlediğin sınırı geçti. Tabanına bir bak, incelmişse yenisini düşünme zamanı."] },
  "def.dokun.soyledi": { g: "Eir'in defteri", b: "Nota dokununca, söylediyse", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Bunu {tarihte} söylemiştin. Hâlâ öyle mi?"],
    c: [["Evet, öyle",null],["Artık değil","def.degisti"],["Bunu sil","def.sil"]] },
  "def.dokun.gordu": { g: "Eir'in defteri", b: "Nota dokununca, koşulardan gördüyse", k: "E", yer: "Eir'in defteri", z: "",
    s: [
      "Bunu koşularından gördüm, sen de doğruladın. Değişen bir şey var mı?"],
    c: [["Hayır, aynı",null],["Artık değil","def.degisti"],["Bunu sil","def.sil"]] },
  "def.degisti": { g: "Eir'in defteri", b: "Artık değil", k: "E", yer: "Eir'in defteri", z: "Soru notun konusuna göre",
    s: [
      "Tamam, düzeltelim. {Gunler} artık sana uyuyor mu?",
      "Tamam, düzeltelim. Şimdi nasıl oluyor?"],
    not: "Düğmeler, bilgiyi öğreten sorudan gelir: gün notunda \"Uyuyor\" ve \"Uymuyor\", ötekilerde o sorunun kendi seçenekleri" },
  "def.sil": { g: "Eir'in defteri", b: "Bunu sil", k: "E", yer: "Eir'in defteri", z: "[Geri al]",
    s: [
      "Tamam, bunu defterimden sildim."] },
  "def.sil.plan": { g: "Eir'in defteri", b: "Plana etkisi olan notu silince", k: "E", yer: "Eir'in defteri", z: "[Geri al]",
    s: [
      "Tamam, bunu defterimden sildim. Kheiron da bundan sonra hesaba katmayacak."] },

  // ───────── Ayarlar
  "ay.baslik": { g: "Ayarlar", b: "Ayar başlığı", k: "A", yer: "Ayarlar", z: "Yeni ekip açıkken",
    s: [
      "Eir ne sıklıkta sorsun?"] },
  "ay.az": { g: "Ayarlar", b: "Az", k: "A", yer: "Ayarlar", z: "",
    s: [
      "Seni tanımak için pek soru sormaz, o yüzden daha yavaş tanır."] },
  "ay.denge": { g: "Ayarlar", b: "Dengeli", k: "A", yer: "Ayarlar", z: "Seçili gelir",
    s: [
      "Seni tanımak için haftada en çok iki soru sorar."] },
  "ay.sik": { g: "Ayarlar", b: "Sık", k: "A", yer: "Ayarlar", z: "",
    s: [
      "Eir'in seni daha iyi tanımasını istiyorsan bunu seç. Haftada en çok dört soru sorar, soracak bir şeyi yoksa sormaz."] },
  "ay.not": { g: "Ayarlar", b: "Alt not", k: "A", yer: "Ayarlar", z: "",
    s: [
      "Ağrı, hastalık ve koşu günü soruları her seçenekte gelir. Cevaplamadığın soru planını bozmaz."] },
  "ay.bildirim": { g: "Ayarlar", b: "Koşu günü bildirimi", k: "A", yer: "Ayarlar", z: "Açık gelir",
    s: [
      "Koşu günü bildirimi. Koşu saatin geçince Eir bir kez sorar, geceleri koşuyorsan çıkmadan önce sorar."] },
  "ay.hava": { g: "Ayarlar", b: "Hava haberleri", k: "A", yer: "Ayarlar", z: "Açık gelir",
    s: [
      "Hava haberleri. Kapatırsan yalnız fırtına, donan yağmur ve aşırı sıcak gibi tehlikeli havalar söylenir."] },
  "ay.ac": { g: "Ayarlar", b: "Yeni ekip açılınca", k: "A", yer: "Ayarlar", z: "",
    s: [
      "Eir artık koşu saatlerinde seninle konuşabilir. Sıklığını aşağıdan seçebilirsin."] },
  "ay.basta": { g: "Ayarlar", b: "Beni baştan tanı", k: "A", yer: "Eir'in defteri", z: "Defterin altında",
    s: [
      "Beni baştan tanı. Eir bütün notlarını siler ve seninle yeniden tanışır."] },
  "ay.basta.sor": { g: "Ayarlar", b: "Onay", k: "A", yer: "Eir'in defteri", z: "",
    s: [
      "Bütün notlar silinsin mi? Koşuların ve ağrı kayıtların kalır, planın yeniden tanışınca değişebilir."],
    c: [["Sil ve yeniden başla","tanis.ac"],["Vazgeç",null]],
    not: "Açılış sözü tanis.ac* koşullarına göre seçilir" },
  "ay.atla": { g: "Ayarlar", b: "Her sorunun altında", k: "A", yer: "Soru", z: "",
    s: [
      "Atla"] },
  "ay.degistir": { g: "Ayarlar", b: "Verilmiş cevabın yanında", k: "A", yer: "Soru", z: "",
    s: [
      "Değiştir"] },
  "ay.birdaha": { g: "Ayarlar", b: "Olağan soruların altında", k: "A", yer: "Soru", z: "Ağrı ve hastalıkta yok",
    s: [
      "Bunu bir daha sorma"] },
  "ay.sormadiklarim": { g: "Ayarlar", b: "Bir daha sorma denen konular", k: "A", yer: "Ayarlar", z: "Listede konu varsa, sıklık ayarının altında; dokununca konu geri açılır",
    s: [
      "Bir daha sorma dediklerin"] },
  "ay.birdaha.tamam": { g: "Ayarlar", b: "Bir daha sorma", k: "E", yer: "Eir'in satırı", z: "Konu S.eirSus listesine girer, cevap sayılır, karar 11'i başlatmaz",
    s: [
      "Tamam, bunu bir daha sormam. Fikrin değişirse Ayarlar'dan açabilirsin."] },
  "ay.kapat": { g: "Ayarlar", b: "Pencereyi kapatma", k: "A", yer: "Eir'in penceresi", z: "",
    s: [
      "Kapat"] },
  "ay.sonra": { g: "Ayarlar", b: "Tanışmada bırakma", k: "A", yer: "Eir'in penceresi", z: "",
    s: [
      "Sonra devam edelim"] },
  "ay.karar": { g: "Ayarlar", b: "Eir'in kapanışında, Kheiron'un kararı varsa", k: "A", yer: "Eir'in penceresi", z: "\"Kapat\" yerine",
    s: [
      "Kheiron'un kararına bak"] },
  "ay.sor": { g: "Ayarlar", b: "Hazır soruların düğmesi", k: "A", yer: "Eir'in penceresi", z: "",
    s: [
      "Eir'e sor"] },
  "ay.olmuyor": { g: "Ayarlar", b: "Plan satırındaki düğme", k: "A", yer: "Plan", z: "",
    s: [
      "Bu gün olmuyor"] },
  "ay.ara": { g: "Ayarlar", b: "Ara veriyorum düğmesi", k: "A", yer: "Plan", z: "ara.sebep'i açar",
    s: [
      "Ara veriyorum"] },
  "ay.bugun": { g: "Ayarlar", b: "Boş günde, sıradaki koşunun yanında", k: "A", yer: "Plan ve Bugün kartı", z: "",
    s: [
      "Bugün koşabilirim"] },

  // ───────── Eir'e sor
  "sor.ac": { g: "Eir'e sor", b: "Pencere açılınca", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Bana ne sormak istersin?",
      "Seni dinliyorum, neyi merak ettin?",
      "Aklında ne var?"] },
  "sor.kisaldi": { g: "Eir'e sor", b: "Bugünkü koşum neden kısaldı?", k: "E", yer: "Eir'in penceresi", z: "Kheiron bugünkü koşuyu kısalttıysa",
    s: [
      "Bugünü Kheiron kısalttı, sebebi {neden}. Yarın sabah yeniden bakacak."] },
  "sor.kalkti": { g: "Eir'e sor", b: "Bugün neden koşu yok?", k: "E", yer: "Eir'in penceresi", z: "Bugün boşsa",
    s: [
      "Bugün dinlenme günün. Dünkü koşudan sonra bacaklarına zaman gerekiyor, sıradaki koşun {yeniGun}.",
      "Kheiron bugünü boş bıraktı, sebebi {neden}. Sıradaki koşun {yeniGun}."],
    not: "\"Dünkü koşudan sonra\" yalnız dün koştuysa" },
  "sor.gun": { g: "Eir'e sor", b: "{Gun} neden boş?", k: "E", yer: "Eir'in penceresi", z: "Kapalı gün varsa",
    s: [
      "{Gunleri} koşamadığını söylemiştin. Artık uygunsa defterimden değiştirebilirsin."] },
  "sor.gun.kheiron": { g: "Eir'e sor", b: "Kheiron'un boşalttığı gün", k: "E", yer: "Eir'in penceresi", z: "Karar 11 ile değişen gün",
    s: [
      "{Gun} koşuların dört haftanın üçünde olmadı, Kheiron da o günü boş bıraktı. Artık uygunsa defterimden açabilirsin."] },
  "sor.agri": { g: "Eir'e sor", b: "Biraz ağrım var, koşayım mı?", k: "E", yer: "Eir'in penceresi", z: "Her zaman",
    s: [
      "Önce şunu bileyim, ağrın nasıl?"],
    c: [["Hafif","sor.agri.hafif"],["Koşarken artıyor","sor.agri.artan"],["Topallatıyor","agri.yer"],["Göğsümde","neden.acil"]],
    not: "Bu ağrının yeri yazılmamışsa önce agri.yer. Koşu yasaksa (S.dur, üç gün artan ağrı, bekleme günü) kapanış sor.durdu" },
  "sor.agri.hafif": { g: "Eir'e sor", b: "Hafif", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Hafifse kısa ve kolay koşabilirsin. Ağrı artarsa ya da adımın bozulursa hemen dur."] },
  "sor.agri.artan": { g: "Eir'e sor", b: "Koşarken artıyor", k: "E", yer: "Eir'in penceresi", z: "",
    s: [
      "Koşarken artan ağrıyla uzun ya da sert koşma. Bugün çıkarsan kısa tut, ağrı arttığı anda dur."] },
  "sor.hasta": { g: "Eir'e sor", b: "Hastayken koşabilir miyim?", k: "E", yer: "Eir'in penceresi", z: "Her zaman, koşu yasaksa yerine sor.durdu",
    s: [
      "Yalnız burnun akıyorsa kısa ve kolay koşu çoğu zaman olur. Ateşin, öksürüğün ya da kas ağrın varsa koşma."],
    c: [["Burnum ya da boğazım","neden.hasta.son"],["Ateş, öksürük ya da kas ağrısı","neden.ates"],["Midem bozuk","neden.mide"],["Göğüs ağrısı, çarpıntı, bayılma","neden.acil"],["Yalnız merak ettim","nabiz.iyi"]] },
  "sor.durdu": { g: "Eir'e sor", b: "Koşu yasakken \"koşayım mı\" sorusuna", k: "E", yer: "Eir'in penceresi", z: "S.dur, üç gün artan ağrı, ateş ya da bekleme günü. S.dur sürerken sor.kalkti ve sor.kacirdim yerine de bu",
    s: [
      "Şu an koşma, sebebi {neden}. Ne zaman koşabileceğini Kheiron kartında söyleyecek."] },
  "sor.yemek": { g: "Eir'e sor", b: "Koşudan önce yemek yiyeyim mi?", k: "E", yer: "Eir'in penceresi", z: "Koşu günü, koşudan önce",
    s: [
      "Büyük bir öğünle koşunun arasında en az iki saat olsun. Aç çıkmak istemiyorsan hafif bir şey yeter."] },
  "sor.gecyatis": { g: "Eir'e sor", b: "Dün az uyudum, koşayım mı?", k: "E", yer: "Eir'in penceresi", z: "Koşu günü, koşu yasak değilse",
    s: [
      "Kolay koşuysa çıkabilirsin, kendini kötü hissedersen dön. Sert ya da uzunsa Kheiron'un bu sabahki kararına bak."] },
  "sor.nabiz": { g: "Eir'e sor", b: "Nabzım bu sabah neden yüksek?", k: "E", yer: "Eir'in penceresi", z: "Sabah nabzı yüksekse",
    s: [
      "Yorgunluk, az uyku, stres ya da başlayan bir hastalık yükseltebilir. Hangisi olduğunu nabızdan bilemem, sende bir değişiklik var mı?"],
    c: [["Hasta gibiyim","nabiz.hasta"],["Yorgunum","bugun.yorgun"],["Az uyudum","uyku.evet"],["Hayır, iyiyim","nabiz.iyi"]] },
  "sor.kacirdim": { g: "Eir'e sor", b: "Kaçırdığım koşuyu telafi edeyim mi?", k: "E", yer: "Eir'in penceresi", z: "Bu hafta koşu kaçtıysa",
    s: [
      "Hayır, iki koşuyu bir güne sıkıştırma. Kheiron haftana yeniden baktı, sıradaki koşun {yeniGun}."] },
  "sor.yavas": { g: "Eir'e sor", b: "Kolay koşuda neden bu kadar yavaşım?", k: "E", yer: "Eir'in penceresi", z: "Kolay koşu günü",
    s: [
      "Kolay koşu yavaş olmalı, konuşabildiğin hız doğru hızdır. Bacakların sert koşu için böyle dinleniyor."] },
  "sor.one": { g: "Eir'e sor", b: "Yarınki koşuyu bugün yapabilir miyim?", k: "E", yer: "Eir'in penceresi", z: "Bugün boşsa, bu hafta koşu kaldıysa ve ağrı, hastalık, bekleme, dinlenme isteği, ekip adımı 1 ve üstü yoksa",
    s: [
      "Güzel, bugün boşsun demek. Koşunu öne almak uygun mu, Kheiron'a soruyorum."] },
  "sor.tanima": { g: "Eir'e sor", b: "Benim hakkımda ne biliyorsun?", k: "E", yer: "Eir'in penceresi", z: "Her zaman",
    s: [
      "Bildiğim her şey defterimde. Yanlış bir şey görürsen düzelt ya da sil."] },
  "sor.istemiyorum": { g: "Eir'e sor", b: "Bugün hiç koşasım yok", k: "E", yer: "Eir'in penceresi", z: "Koşu günü",
    s: [
      "Olur böyle günler. Seni ne tutuyor?"],
    c: "neden" },
  "sor.degisiklik": { g: "Eir'e sor", b: "Haftada daha az koşabilir miyim?", k: "E", yer: "Eir'in penceresi", z: "Her zaman",
    s: [
      "Elbette. Koşu sayını Ayarlar'dan değiştirebilirsin, Kheiron haftanı ona göre yeniden kurar."] },
  "sor.yok": { g: "Eir'e sor", b: "Aradığım soru yok", k: "E", yer: "Eir'in penceresi", z: "Listenin sonunda",
    s: [
      "Şimdilik yalnız bu soruları cevaplayabiliyorum. Sağlıkla ilgiliyse bir doktora sorman en doğrusu."] },
};
for (const [k, v] of Object.entries(S)) if (typeof v.c === "string") { if (!C[v.c]) throw Error("liste yok " + v.c + " " + k); v.liste = v.c; v.c = C[v.c]; }
// Hangi işte yapılır (plan 14). Sıra önemli: ilk uyan geçerli. Hedefi sonraki bir işte olan düğme o iş gelene kadar gösterilmez.
const IS = [
  [1, /^dun\.hasta$/], [6, /^hava\.ayni$/], [3, /^kalsin$|^agri\.eski$|^ay\.(ac$|baslik|az|denge|sik|not|birdaha|sormadiklarim)/],
  [2, /^duzen\.ikinci|^k\.ikihafta$|^duzen\.uc\.hep$|^yorgun\.uzun$/],
  [1, /^(kosu|hasta|agri|dur)\.|^k\.(dur|agri)|^neden\.(hasta|agri|ates|acil|mide|halsiz)|^gun\.(kostum|kayit|saatsiz|saatte|olmadi)|^nabiz\.(hasta|belli|iyi)$|^(agir\.bes|bugun\.yorgun|ara\.doktor|tesekkur|yarim\.sessiz)$|^tarama|^ay\.(atla|degistir|kapat)/],
  [3, /^(tanis|pazar|def|deneme|usen|ara|eski|hafta\.donus)|^k\.(tanis|pazar(\.|$)|deneme|kendi|buara|ikihafta|ara$|donus|alt)|^duzen\.(gun|uc|ac|geccer|rastlanti|bosgun|ikinci)|^ay\.(basta|sonra|ara)/],
  [4, /^(duzen|tani|uyku|bacak|bugun|hafta|nabiz|yorgun)|^k\.(tur|sayi\.artir|sayi\.artti|kaydir|hafta(\.|$)|uyku)/],
  [5, /^sor\.|^ay\.sor$/],
  [6, /^hava\.(yagmur|buz|kar|soguk$|sicak$|sicak\.saat|ruzgar$|kirli$|kirli\.cok|sis|duzeldi|sehir|saat)|^karanlik|^saatfarki|^ayak|^bant|^yaris|^k\.(hava\.nabiz|hava\.sicak|saatfarki)|^ay\.hava/],
  [2, /./],
];
for (const k in S) S[k].is = IS.find(x => x[1].test(k))[0];
if (typeof module !== 'undefined') module.exports = { S, C }; else root.EKIP.eirSoz = { S, C };
})(this);

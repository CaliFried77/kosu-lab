// Ekibin bütün adları ve sayıları. Karar değişince yalnız bu dosya değişir; öteki dosyalarda sayı ve ad yazılmaz.
(function (root) {
  const AYAR = {
    ad: { hoca: 'Kheiron', uyku: 'Hypnos', gece: 'Maat', yuk: 'Atlas', beden: 'Eir', gelisim: 'Atalanta' },
    is: { hoca: 'Ana antrenör', uyku: 'Uyku', gece: 'HRV ve dinlenik nabız', yuk: 'Yük', beden: 'Senin söylediklerin', gelisim: 'Gelişim' },
    sira: ['uyku', 'gece', 'yuk', 'beden', 'gelisim'],
    // net puan bu sınırlara ulaşınca adım: 1 nabza göre, 2 kısalt, 3 ertele, 4 dinlen
    adim: [2.5, 4, 6, 8],
    acik: 4, // antrenörün kendi önem puanı buna ulaşınca yorumu kendiliğinden açık gelir (adim: koşuyu kısaltma basamağı). Fren ve haftalık uyarı her zaman açık
    dinlenKok: 2, // 4. adım için en az bu kadar ayrı sebep gerekir (fren hariç)
    hafta: 6, // haftalık bir raporun puanı buna ulaşınca haftanın sert ve uzun koşuları kalkar
    hafizaGun: 45, // aynı söz bu kadar gün içinde yinelenmez (yeterli söz varsa); kayıt da bu kadar gün saklanır
    acilisGun: 21, // dünkü sözle ya da ekrandaki başka sözle aynı sözcükle başlayan söz sırasını bekler; yerine geçecek söz en az bu kadar gündür söylenmemiş olmalı
    // Koşu bu saatten gün dönene (04:00) kadar bittiyse o gece uykuya uygun sözler seçilir; beslenme kartının sınırıyla aynı sayı (besin.js GECE).
    // gecDegil: o saatte söylenmeyecekler, yani önünde daha bir akşam, bir öğleden sonra ya da bir öğün varmış gibi konuşan sözler; hepsi böyleyse yine söylenir. 'her akşam', 'akşam koşusu' gibi genel sözler kalır
    gecSaat: 22,
    gecDegil: /(?<!(her|bir|birkaç|iki|dört|erken|pazar|ilk) )akşam(?! koş|lar|ında|üst)|günün (geri )?kalan|gün içinde|gün bitmedi|iyi geçsin|sakin bir gün|öğleden|(bugün|rahat) kahve|kahven|bir şeyler ye|yemeği ye|öğünlerini büyüt|koşudan sonraya bırak|koşu saatini biraz ileri|saat onda yat|su iç|fazla iç|kahvaltı|öğlen |koşu bugün|güne (iyi|dengede)|uyandıysan|nasıl (uyandın|kalktı)|haftaya nasıl|bugünü (sakin|hafif|boş|sen|yine|de|ona)|bugünü düşün|bugüne odaklan|kalan gün için|günün tadını|ona göre harca|ona zaman var|kendine (iyi gelen|fazla iş|yüklenme)|bugün (de )?(kısa|dinlen|ağır kaldır|başka yük|hafiflet|bir iş|bir şey ekle|üstüne|ısrar|koşma|acele|yapılacak|hızı|kendinden|kendini dinle)/i,
    olguGun: 12, // aynı bilgi (olgu) bu kadar gün içinde başka sözle de yinelenmez
    bakGun: { bakYarisSonra: 2, bakEforSonra: 2, bakMesafeSonra: 2, bakAgriSonra: 2, bakNabizUzun: 4, bakGece: 2, bakYaris: 6, bakTuttu: 7, bakAsil: 12, bakOrta: 12, bakBasi: 13, bakTamam: 13, bakYarinBos: 12, bakDuzen: 21, bakGecen: 21, bakFazla: 21, bakSik: 21, bakUzunYok: 21 }, // Kheiron'un ek cümlesi: aynı konu bu kadar gün içinde yeniden açılmaz
    gunPay: 1, // gün içinde net puan bu kadar değişmeden karar değişmez
    ilgi: { sert: 1, long: 0.9, kolay: 0.6 }, // uyku ve gece raporunun bugünkü seans için ağırlığı
    kisisel: { n: 40, kat: 1.2 }, // kişinin kendi verisinde etki n koşuda anlamlı ve iki yarıda aynı yöndeyse ağırlık
    yumusat: { enAz: 4, pay: 0.4, enCok: 2 }, // önemi en az 4 olan iyi haber uyarıyı en çok bu kadar indirir; yalnız normal değerler hafifletmez
    inat: { gun: 45, kez: 4 }, // kolay nabız öğüdü bu kadar günde bu kadar kez söylendiyse artık başka yoldan anlatılır
    // Sert ve uzun koşunun beklediği günler (coach.js bekle; dayanakları plan.md'de). agri: arka arkaya ağrısız gün. yaris: [en az km, gün]. nabiz: Atalanta'nın 'agir'i bu kadar gün sürerse sert koşu durur
    uzunDk: 180, // bir koşunun en uzun süresi (dk); hedef yarışı maraton olana uygulanmaz
    uzunHedefsizDk: 120, // yarı maraton ya da daha uzun hedefi olmayanda planın uzun koşuyu uzattığı yer
    bekle: { agri: 2, yaris: [[40, 14], [20, 7], [4.8, 3]], nabiz: 10, kolayDk: 60 /* yarı maraton ve maratondan sonra kolay koşunun üst sınırı */ },
    fazlaGun: 6, // boş günde koşana bunu en çok bu kadar günde bir söyler
    arti: { antrenor: 2, guclu: 4 }, // iyi günde bir tekrar fazlası: en az iki iyi haber, biri en az bu puanda
    tanik: 1.5, // ortak sebepte ikinci antrenörün eklediği puan
    uyku: { pay15: 0.25 /* saatin hata payı: gece uyarısı sınırın 15 dakika altında başlar */, genel: 6, genelOnem: 2 /* haftalık ortalama 6 saatin altındaysa kişi alışık olsa da söylenir, plana karışmaz */, sinir: 6, alt: 5.5, ust: 7, pay: 1, taban: 3, egim: 1, enCok: 7, ust3: 2, haftaTaban: 4, haftaEgim: 3, haftaEnCok: 7.5, yeter: 7, iyi: 3, azVeri: 0.7, duzel: 0.5 },
    gece: { tekTavan: 2.4 /* tek sabahın HRV'si tek başına planı değiştirmez (adim[0] altı) */, hrvTaban: 3, hrvEgim: 2, ikiGece: 2, ikiGosterge: 2, enCok: 8, hrvHafta: 6.5, tekGece: 5.5, nabizTaban: 3, nabizEgim: 0.4, nabizHafta: 4.5, nabizHaftaEgim: 0.5, haftaEnCok: 7.5, beklenen: 0.5, tahminsiz: 0.6, yukselis: 5, normal: 2, ikili: 9 },
    yuk: { form: 9, tek: 5, tekCok: 7, tekGun: 3, sicrama: 3, donus: 7, hafif: 0.7 },
    beden: { dur: 10, temkin: 7, his: 6, kilo: 7, yorgunDoktor: 14 /* bu kadar gün üst üste yorgunsa her söz doktoru anar */ },
    gelisim: { sapma: 4, taban: 4, egim: 0.5, enCok: 5.5, iyiSapma: 3, iyi: 4, r2: 0.3, n: 10, ara: 7, yokus: 5, sicak: 24 },
    // çizimlerin hâli (durum.js): sınırı geçen her basamak bir sonraki çizim. hoca: tamamlanan hafta; yuk: en iyi 8 haftanın ortalama dakikası; beden: toplam koşu; gelisim: aynı hızda nabız düşüşü, atım; uyku: 7 gecenin olağandan farkı, saat
    durum: { hoca: [4, 12, 26, 52], yuk: [75, 150, 240], beden: [10, 50, 150, 300], gelisim: [4, 8], uyku: [-0.75, -0.25, 0], uykuSaat: [6, 6.5, 7] },
    // seansa etkisi
    kisalt: { uzun: 0.8, enAzUzun: 3, enAzTekrar: 2 },
    recDk: 30, // toparlanma koşusu bundan kısa önerilmez (alışkanlığı daha kısaysa o)
    kisaDk: { pay: 0.65, alt: 20, ust: 45 }, // hafifletilmiş kolay koşu: olağan sürenin üçte ikisi, dakika
    // Eir'in soruları (eir*.js). Karar yazanlar Kerem'in sözü, ötekiler bizim seçimimiz: arkalarında tek bir ölçülmüş değer yok
    eir: {
      gece: [22, 4], // bu saatler arasında soru yok
      kapali: [], // sorun çıkaran soru buraya adının başıyla yazılır (['tani.', 'uyku']) ve hiç sorulmaz; sağlık soruları kapanmaz
      kapanDk: 10, // yarıda bırakılan konuşma bu kadar dakika sonra kapanır
      sessiz: 14, // hastalıkta ve topallatan ağrıda bu kadar gün ses yoksa ara hâli
      hastaSabah: 2, burunGun: 7, // hastalık iki sabah sorulur; burun ve boğazda cevap yoksa bir hafta kısa ve kolay
      uzunAgri: 14, donen: [28, 3, 7], // karar 12 ve 15: 14 günü geçen ağrı; 28 günde 3 kez dönen ağrıda 7 ağrısız gün
      agriAra: [3, 7], // ağrı sorusu: ilk üç gün her sabah, sonra 3 günde bir, 14. günden sonra haftada bir
      durSor: 7, izinSor: 14, durDk: 20, // durdurmada 7 günde bir, doktor ara verdiyse 14 günde bir; dönüşte 20 dakika
      gunKapat: 7, enAzGun: 2, ikiHafta: 14, sayiSor: 28, ustUste: [2, 4, 5], // gün kapatma: 7 günde bir, en az iki gün açık; "bu aralar" iki hafta; koşu sayısı sorusu 28 günde bir; "Bugün koşabilirim"de üst üste gün sınırı (haftada 4'e kadar, 5 ve üstü, en uzun dizi)
      tahminSa: 12, asi: 3, kan: 14, // hava tahmini bu kadar saat geçerli; aşı günü ve iki gün kolay; kandan sonra tempo istenmeyen gün
      sormaSa: 2, enGec: 21.5, sohbet: 2, kesGun: 3, hepCikan: [8, 7], // koşu saatinden iki saat sonra, geç koşana en geç 21:30'da; haftada iki sohbet; üç koşu günü ses yoksa bildirim kesilir; son 8 koşu gününün 7'sinde koşan yalnız hatırlatılır
      kucuk: { nabiz: 2, zayif: 0.75, uyku: 0.75, yuk: 1.3, kosu: 4 }, // üşenince bakılan küçük işaret: iki sabah en az 2 atım ve 1 SS güçlü, 0,75 SS zayıf; iki gece en az 45 dakika az; haftalık yük 1,3 kat; son koşu 4 atım
      ara: { sor: 7, bos: 2, sik: 14, seyrek: 42, tekrar: 7, don: [14, 28, 56] }, // karar 9: 7 gün ve olağan aralığın 1,5 katı koşu yok, iki plan günü boş; 14 günde bir, iki kez hayır denince 42 günde bir; dönüş sorusu
      haber: { hafta: [1, 2], ayni: 4, donem: 28, alisma: [5, 3], mevsim: 90, sicakUzun: 0.8, once: 3 }, // hava haberi: haftada en çok bir haber, iki dikkat; aynı hava dört gün arayla; 14 günde benzer sıcakta (3 °C) beş koşu alışkındır; koşudan üç saat önce bildirilir
      ufak: { saat: 3, saatGun: 5, ayakkabi: 5, bant: 3 }, // saat farkı üç saat ve üstü, sert koşu en çok beş gün bekler; ayakkabısı yazılı beş koşudan sonra yenisi sorulur; bant üç kez aynı cevaptan sonra sorulmaz
      sor: 6, // Eir'e sor penceresinde en çok soru, "Aradığım soru yok" hariç
      tani: { once: 14, gun: 182, kotu: 3 }, // tanışmadan iki hafta sonra başlar, yirmi altı hafta geri gelmez
      gunluk: { saat: 14, nabizDun: 0.75 }, // saatini değiştireni on dört gün yeniden öğrenir
      ertesi: { gecSa: 21, dk: 20, gun: 120, kosu: 8, enAz: 2, hakli: 1.28, gerekyok: 0.5, ozetGun: 84 }, // isteksiz koşu en az sekiz benzer istekli koşuyla karşılaştırılır; sınırlar standart sapma cinsinden
      tur: { gun: 28, hafif: 14, kisa: 0.75, enAz: 15, hafifPay: 0.85, yineleme: 84, uzunPay: 0.7, son: 5, kac: 3, plansiz: 4 }, // dört haftalık değişiklik, hafif dönem iki hafta
      defter: { not: 20, silGun: 84, firsat: 5, agri: 3, usen: 5 }, // en çok yirmi not; silinen konu on iki hafta sorulmaz; hava sözü beş fırsattan, üşenme sözü beş karşılaştırmadan sonra
      // Koşu kayıtlarından görülenler (eir-gordu.js): enAz koşu; atim: aynı tempoda bu kadar atım fark plana girer; uzunKat, sertPay: ortancanın katı ve eşik nabzının payı. Eşikler bizim seçimimiz
      gordu: { enAz: 20, atim: 2, ardi: 5, topar: 10, uzunKat: 1.4, sertPay: 0.93, kayma: [0.03, 0.05], ayakIki: 4, yol: { n: 15, pay: 0.35, yukari: 0.05, asagi: 0.12 }, sicak: { n: 40, aralik: 12 } },
      tanis: { aralik: 3, pazarSa: 19 }, // yavaş yolda üç günde bir soru; haftası değişene pazar 19:00
      duzen: { gun: 120, son: 4, kac: 3, oteki: 3, sessiz: 84, ucAra: 21, ac: [28, 2], bosKosu: 20 }, buaraDk: 20, // aynı güne konan son 4 koşunun 3'ü olmadıysa sorulur, 12 hafta geçerli; kapalı günde 28 günde 2 koşu; en az 20 koşuda hiç koşulmayan gün
      sik: { az: 1, dengeli: 2, sik: 4 }, // Ayarlar'daki sıklık: haftada en çok bu kadar olağan soru
      tavan: 4, // haftada koşu ve sağlık dışında en çok bu kadar soru
      kayitSa: 36, seyrek: [5, 3], fazla: [0.4, 2], uydum: 0.08, ucuncu: [28, 3], // koşudan sonra: kayıt kaç saat beklenir; beş rahat koşudan sonra iki kerede bir, üç cevapsızdan sonra yalnız uzun ve sert; yazılandan fazla (pay ve km); başkasına uyunca hız farkı; aynı sebep kaç günde kaç kez
      tarama: [14, 7], // ağrı taraması; geçmiş sakatlığı olana 7 günde bir
    },
  };
  if (typeof module !== 'undefined') module.exports = AYAR; else (root.EKIP = root.EKIP || {}).ayar = AYAR;
})(this);

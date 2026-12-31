// Çizimlerin hikâyesi: "?" penceresinde açılır. kim: mitolojideki yeri (kaynakları plan.md'de), biz: burada neye baktığı, degisir: çizimin ne zaman değiştiği.
(function (root) {
  const HIKAYE = {
    hoca: { kim: 'Kheiron at adamların en bilgesiydi. Akhilleus\'u, Iason\'u ve hekim Asklepios\'u o yetiştirdi, öldüğünde Zeus onu yıldızların arasına koydu.',
      biz: 'Burada da seni yetiştiriyor. Uykuna, yorgunluğuna, haftana ve hedefine birlikte bakıp bugünkü koşuya karar veriyor.',
      degisir: 'Haftanın koşularını tamamladıkça gökyüzüne yeni yıldızlar ekleniyor. Ara versen de yanan yıldız sönmüyor.' },
    uyku: { kim: 'Hypnos uykunun tanrısı, omuzlarında kanatları olan genç bir adam. İlyada\'da Hera istedi diye Zeus\'u bile uyuttu. Eski bir şair onu Ay\'ın yoldaşı diye anlatır.',
      biz: 'Uykuna o bakıyor. Yeterince uyuyup uyumadığını başkasına göre değil, senin olağan uykuna göre anlıyor.',
      degisir: 'Üstünde yattığı hilal son yedi geceni gösteriyor. Az uyuduğun haftalarda içi karanlık kalıyor, uykunu aldıkça alttan yukarı ışıkla doluyor.' },
    gece: { kim: 'Maat eski Mısır\'da doğruluğun ve dengenin tanrıçasıydı. İnanışa göre ölen kişinin kalbi onun tüyüyle tartılırdı, kalbi hafif olanın yolu açıktı.',
      biz: 'Burada kalbini yargılamıyor, dinliyor. Gece nabzına ve HRV\'ne bakıp vücudunun dinlenip dinlenmediğini anlıyor.',
      degisir: 'Dinlenmişsen iki kefe aynı hizada duruyor. Yorgunluk kalbine ağır gelince o kefe iniyor, toparlanınca denge geri geliyor.' },
    yuk: { kim: 'Atlas bir Titan. Zeus\'a karşı savaşı kaybedince gökyüzünü taşımakla cezalandırıldı. Yani omzundaki küre dünya değil, gökyüzü.',
      biz: 'Yükten en iyi o anlıyor. Ne kadar koştuğuna ve bacaklarının buna alışıp alışmadığına bakıyor.',
      degisir: 'Başta tek dizi yerde, çünkü yük ona da ağır geliyor. Sen aylar içinde daha çok koşmaya alıştıkça ayağa kalkıyor, küresindeki yıldızlar da çoğalıyor. Ara verdin diye geri çökmüyor.' },
    beden: { kim: 'Eir eski İskandinav metinlerinde çok iyi bir hekim diye anılıyor. Hakkında bundan fazlası pek bilinmiyor, toprakta büyüttüğü filizi ona biz yakıştırdık.',
      biz: 'Nasıl hissettiğini o dinliyor. Yorgun, hasta ya da ağrılı olduğunu söylersen hiçbir ölçüm senin sözünün önüne geçmiyor.',
      degisir: 'Filiz her koşunla biraz büyüyor, sonunda çiçek açıyor. Dinlendiğin ya da hiçbir şey yazmadığın günlerde solmuyor.' },
    gelisim: { kim: 'Atalanta ölümlülerin en hızlı koşanıydı. Bir yarışta rakibi yoluna üç altın elma attı, elmaları almak için durunca yarışı kaybetti.',
      biz: 'Burada elmalar onu durdurmak için değil, emeğinin karşılığı olarak geliyor. Aynı hızda nabzının düşüp düşmediğine, yani gelişip gelişmediğine o bakıyor.',
      degisir: 'Eskiden zor gelen hız sana iyice kolaylaşınca bir elma daha kazanıyor, en çok üç elması oluyor. Kötü geçen bir hafta elmasını geri almıyor.' }
  };
  if (typeof module !== 'undefined') module.exports = HIKAYE; else (root.EKIP = root.EKIP || {}).hikaye = HIKAYE;
})(this);

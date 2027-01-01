// Testlerin ortak yardımcısı: istenen nabız kaymasını veren akış özeti (dec.ky). Uydurma sayılar; tempo, yokuş ve rüzgâr payı yok.
module.exports = (p, h1 = 150) => ({ h1, a: p * h1, v: 0, g: 0, v1: 2.8, v2: 2.8 });

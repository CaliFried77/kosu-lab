// Antrenörlerin tebeşir çizimleri. Her hâl üst üste binen saydam katmanlardır: [dosya, sınıf, dönme noktası x %, y %].
// Sınıf hareketin adıdır; duz: açık temada rengi ters çevrilmez, bal/sut/bitki: açık temadaki tonu (index.html).
// medya/e-<dosya>.webp kart boyu (276 px, sade çizgi), sonuna b eklenmişi hikâye penceresi (504 px, gölgeli). Üreten: EKIP/cizim/uret.py
(function (root) {
  const CIZIM = {
    hoca: [
      [['hoca-gr', 'duz ek-bal', 93.2, 11.0], ['hoca-g'], ['hoca-y1', 'vur ek-duz ek-bal', 93.2, 11.0], ['hoca-o', 'ok ek-duz', 76.2, 29.6], ['hoca-k', 'kiv ek-duz ek-bal', 96.3, 22.6]],
      [['hoca-gr', 'duz ek-bal', 93.2, 11.0], ['hoca-g'], ['hoca-y1', 'vur ek-duz ek-bal', 93.2, 11.0], ['hoca-y2', 'vur ek-duz ek-bal', 42.3, 10.2], ['hoca-o', 'ok ek-duz', 76.2, 29.6], ['hoca-k', 'kiv ek-duz ek-bal', 96.3, 22.6]],
      [['hoca-gr', 'duz ek-bal', 93.2, 11.0], ['hoca-g'], ['hoca-y1', 'vur ek-duz ek-bal', 93.2, 11.0], ['hoca-y2', 'vur ek-duz ek-bal', 42.3, 10.2], ['hoca-y3', 'vur ek-duz ek-bal', 23.3, 21.2], ['hoca-o', 'ok ek-duz', 76.2, 29.6], ['hoca-k', 'kiv ek-duz ek-bal', 96.3, 22.6]],
      [['hoca-gr', 'duz ek-bal', 93.2, 11.0], ['hoca-g'], ['hoca-y1', 'vur ek-duz ek-bal', 93.2, 11.0], ['hoca-y2', 'vur ek-duz ek-bal', 42.3, 10.2], ['hoca-y3', 'vur ek-duz ek-bal', 23.3, 21.2], ['hoca-y4', 'vur ek-duz ek-bal', 7.8, 8.7], ['hoca-o', 'ok ek-duz', 76.2, 29.6], ['hoca-k', 'kiv ek-duz ek-bal', 96.3, 22.6]],
      [['hoca-gr', 'duz ek-bal', 93.2, 11.0], ['hoca-g'], ['hoca-y1', 'vur ek-duz ek-bal', 93.2, 11.0], ['hoca-y2', 'vur ek-duz ek-bal', 42.3, 10.2], ['hoca-y3', 'vur ek-duz ek-bal', 23.3, 21.2], ['hoca-y4', 'vur ek-duz ek-bal', 7.8, 8.7], ['hoca-y5', 'vur ek-duz ek-bal', 9.9, 38.1], ['hoca-o', 'ok ek-duz', 76.2, 29.6], ['hoca-k', 'kiv ek-duz ek-bal', 96.3, 22.6]]],
    uyku: [
      [['uyku-c', 'duz ek-bal', 0.0, 0.0], ['uyku-g'], ['uyku-k', 'kan', 46.1, 53.0]],
      [['uyku-d1', 'dol1 ek-duz ek-sut', 0.0, 0.0], ['uyku-d2', 'dol2 ek-duz ek-sut', 0.0, 0.0], ['uyku-c', 'duz ek-bal', 0.0, 0.0], ['uyku-g'], ['uyku-k', 'kan', 46.1, 53.0]],
      [['uyku-d1', 'dol1 ek-duz ek-sut', 0.0, 0.0], ['uyku-d2', 'dol2 ek-duz ek-sut', 0.0, 0.0], ['uyku-d3', 'dol3 ek-duz ek-sut', 0.0, 0.0], ['uyku-d4', 'dol4 ek-duz ek-sut', 0.0, 0.0], ['uyku-c', 'duz ek-bal', 0.0, 0.0], ['uyku-g'], ['uyku-k', 'kan', 46.1, 53.0]],
      [['uyku-d1', 'dol1 ek-duz ek-sut', 0.0, 0.0], ['uyku-d2', 'dol2 ek-duz ek-sut', 0.0, 0.0], ['uyku-d3', 'dol3 ek-duz ek-sut', 0.0, 0.0], ['uyku-d4', 'dol4 ek-duz ek-sut', 0.0, 0.0], ['uyku-d5', 'dol5 ek-duz ek-sut', 0.0, 0.0], ['uyku-d6', 'dol6 ek-duz ek-sut', 0.0, 0.0], ['uyku-c', 'duz ek-bal', 0.0, 0.0], ['uyku-g'], ['uyku-k', 'kan', 46.1, 53.0]]],
    gece: [
      [['gece-agr', 'duz ek-bal', 39.6, 47.4], ['gece-ag'], ['gece-asr', 'sal ek-duz ek-bal', 14.4, 49.5], ['gece-ak', 'sal ek-duz', 14.4, 49.5], ['gece-arr', 'salt ek-duz ek-bal', 82.6, 49.6], ['gece-ar', 'salt', 82.6, 49.6]],
      [['gece-bgr', 'duz ek-bal', 39.6, 47.4], ['gece-bg'], ['gece-bsr', 'sal ek-duz ek-bal', 14.9, 53.0], ['gece-bk', 'sal ek-duz', 14.9, 53.0], ['gece-brr', 'salt ek-duz ek-bal', 82.7, 46.1], ['gece-br', 'salt', 82.7, 46.1]],
      [['gece-cgr', 'duz ek-bal', 39.6, 47.4], ['gece-cg'], ['gece-csr', 'sal ek-duz ek-bal', 15.6, 55.5], ['gece-ck', 'sal ek-duz', 15.6, 55.5], ['gece-crr', 'salt ek-duz ek-bal', 82.4, 43.6], ['gece-cr', 'salt', 82.4, 43.6]]],
    yuk: [
      [['yuk-agr', 'duz ek-bal', 50.0, 30.0], ['yuk-ag'], ['yuk-a1', 'isik ek-duz ek-bal', 50.0, 30.0]],
      [['yuk-agr', 'duz ek-bal', 50.0, 30.0], ['yuk-ag'], ['yuk-a1', 'isik ek-duz ek-bal', 50.0, 30.0], ['yuk-a2', 'isik2 ek-duz ek-bal', 50.0, 30.0]],
      [['yuk-bgr', 'duz ek-bal', 50.0, 21.4], ['yuk-bg'], ['yuk-b1', 'isik ek-duz ek-bal', 50.0, 21.4], ['yuk-b2', 'isik2 ek-duz ek-bal', 50.0, 21.4], ['yuk-b3', 'isik3 ek-duz ek-bal', 50.0, 21.4]],
      [['yuk-cgtr', 'duz ek-bal', 49.9, 15.3], ['yuk-cgt'], ['yuk-c1', 'isik ek-duz ek-bal', 49.9, 15.3], ['yuk-c2', 'isik2 ek-duz ek-bal', 49.9, 15.3], ['yuk-c3', 'isik3 ek-duz ek-bal', 49.9, 15.3], ['yuk-c4', 'isik2 ek-duz ek-bal', 49.9, 15.3]]],
    beden: [
      [['beden-1l', 'yapt ek-duz ek-bitki', 80.4, 82.3], ['beden-1r', 'yap ek-duz ek-bitki', 80.4, 82.3], ['beden-1s', 'duz ek-bitki', 80.4, 92.3], ['beden-g']],
      [['beden-2l', 'yapt ek-duz ek-bitki', 77.8, 77.6], ['beden-2r', 'yap ek-duz ek-bitki', 79.1, 85.5], ['beden-2s', 'duz ek-bitki', 78.4, 92.3], ['beden-g']],
      [['beden-3l', 'yapt ek-duz ek-bitki', 77.5, 78.1], ['beden-3r', 'yap ek-duz ek-bitki', 78.4, 77.8], ['beden-3m', 'yapt ek-duz ek-bitki', 79.1, 67.7], ['beden-3s', 'duz ek-bitki', 78.4, 92.3], ['beden-g']],
      [['beden-4l', 'yapt ek-duz ek-bitki', 78.2, 75.0], ['beden-4r', 'yap ek-duz ek-bitki', 78.2, 81.5], ['beden-4m', 'yapt ek-duz ek-bitki', 80.2, 56.9], ['beden-4n', 'yap ek-duz ek-bitki', 80.4, 62.9], ['beden-4s', 'duz ek-bitki', 78.4, 92.3], ['beden-g']],
      [['beden-5l', 'yapt ek-duz ek-bitki', 78.4, 69.6], ['beden-5r', 'yap ek-duz ek-bitki', 78.2, 78.5], ['beden-5m', 'yapt ek-duz ek-bitki', 80.6, 51.9], ['beden-5n', 'yap ek-duz ek-bitki', 80.5, 59.2], ['beden-5s', 'duz ek-bitki', 78.4, 92.3], ['beden-5c', 'acil ek-duz ek-bitki', 78.6, 36.7], ['beden-g']]],
    gelisim: [
      [['gelisim-g'], ['gelisim-s', 'sac', 58.6, 19.5], ['gelisim-k', 'duz ek-bal', 0.0, 0.0], ['gelisim-y'], ['gelisim-e1', 'hop ek-duz ek-bal', 89.8, 30.5]],
      [['gelisim-g'], ['gelisim-s', 'sac', 58.6, 19.5], ['gelisim-k', 'duz ek-bal', 0.0, 0.0], ['gelisim-e2', 'parla ek-duz ek-bal', 0.0, 0.0], ['gelisim-t'], ['gelisim-e1', 'duz ek-bal', 89.8, 30.5]],
      [['gelisim-g'], ['gelisim-s', 'sac', 58.6, 19.5], ['gelisim-k', 'duz ek-bal', 0.0, 0.0], ['gelisim-e2', 'duz ek-bal', 0.0, 0.0], ['gelisim-t'], ['gelisim-e4', 'parla ek-duz ek-bal', 0.0, 0.0], ['gelisim-e3', 'duz ek-bal', 0.0, 0.0]]]
  };
  if (typeof module !== 'undefined') module.exports = CIZIM; else (root.EKIP = root.EKIP || {}).cizim = CIZIM;
})(this);

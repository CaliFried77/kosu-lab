# Ana ekran sahnesi

Uygulamadaki koşu ve antrenör videolarının Blender 5.3 kaynağı. Çizimler ve kodlar bu projeye ait; insan bedeni ve kıyafetler MakeHuman'dan (CC0).

    blender -b --python-use-system-env --python k4/scene3.py -- mod=tam isik=gunduz gpu=HIP rt=1 w=1080 h=2380 sp=64 f=0,1 out=E:/kau-sahne/deneme/gunduz-%04d

Gerekenler: scipy, opencv-python-headless, pillow (PYTHONPATH ile). `mhdata/targets.npz` yalnız yeni beden kurarken gerekir, depoda yok.

Colab: `sahne/colab.ipynb` tek tıkla çizer (kaynağı `colab_yap.py`). Kareler Drive'daki `kau-sahne/kare6` klasöründe birikir, kopunca kaldığı yerden sürer.

Kıyafet benzetimi: `kumas.py er|ka gomlek|sort` koşucular için; `kumas_a.py ceket|esofman` ve ardından `kumas_paket.py` antrenör için. Stüdyo fotoğrafı: `foto.py`.

Telefondaki "Koşu biçimin" figürü (`app/medya/kosucu-er.bin`, `kosucu-ka.bin`): `sahne`nin bir kopyasında `node k4/motor.js kosucu-er.bin duruslar.json`, `tel.py er duruslar.json`, `kumas.py er gomlek`, `kumas.py er sort`, `gl4.py er` (kadında `ka`, şort yok). Kumaş böylece uygulamanın kendi koşusuna göre oturur.

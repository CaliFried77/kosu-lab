# colab.ipynb'yi üretir: python colab_yap.py colab.ipynb
import json,sys
C=[]
def md(s):C.append(dict(cell_type='markdown',metadata={},source=s))
def kod(s,**m):C.append(dict(cell_type='code',metadata=m,execution_count=None,outputs=[],source=s))
md('''# K.A.U sahne çizimi
1. Üst menüden **Çalışma zamanı → Çalışma zamanı türünü değiştir** de ve ekran kartı seç (varsa L4 ya da A100, yoksa T4).
2. **Çalışma zamanı → Tümünü çalıştır** de. Google Drive izni ister; kareler Drive'daki `kau-sahne` klasörüne yazılır.
3. Sekme açık kalsın. Bağlantı koparsa yeniden **Tümünü çalıştır** de: kaldığı kareden sürer.''')
kod('''#@title Hangi videolar çizilsin?
isler = "gunduz-kos-6,gece-kos-6,kapali-kos-6" #@param ["gunduz-an-6,gece-an-6,kapali-an-6", "gunduz-kos-6", "gece-kos-6", "kapali-kos-6", "gunduz-kos-6,gece-kos-6,kapali-kos-6"] {allow-input: true}
dal = "claude/project-thread-gu8he1" #@param {type:"string"}
from google.colab import drive
drive.mount('/content/drive')
import os
R = '/content/drive/MyDrive/kau-sahne'
os.makedirs(R, exist_ok=True)''',cellView='form')
kod('''#@title Hazırlık: Blender ve sahne dosyaları (birkaç dakika)
import re, subprocess, urllib.request, glob
def ol(k): subprocess.run(k, shell=True, check=True)
if not glob.glob('/content/blender-*/blender'):
    u = 'https://download.blender.org/release/Blender5.3/'
    ad = sorted(set(re.findall(r'blender-5\\.3\\.\\d+-linux-x64\\.tar\\.xz', urllib.request.urlopen(u).read().decode())), key=lambda s: int(s.split('.')[2].split('-')[0]))[-1]
    ol(f'cd /content && curl -fsSLO {u}{ad} && tar xf {ad} && rm {ad}')
B = glob.glob('/content/blender-*/blender')[0]
ol('apt-get -qq install -y libxi6 libxxf86vm1 libxfixes3 libxrender1 libgl1 libegl1 libxkbcommon0 libsm6 > /dev/null')
if not os.path.exists('/content/py/scipy'):
    v = re.search(r'python(3\\.\\d+)$', sorted(glob.glob(os.path.dirname(B) + '/5.*/python/bin/python3.*'), key=len)[0])[1]
    ol(f'pip install -q --target /content/py --python-version {v} --only-binary=:all: numpy scipy opencv-python-headless pillow imageio-ffmpeg')
if os.path.exists('/content/kosu'): ol(f'cd /content/kosu && git fetch -q --depth 1 origin {dal} && git checkout -q FETCH_HEAD')
else: ol(f'cd /content && git clone -q --depth 1 --filter=blob:none --sparse -b {dal} https://github.com/CaliFried77/kosu-lab kosu && cd kosu && git sparse-checkout set sahne')
K4 = '/content/kosu/sahne/k4'
# ekran kartı: OptiX varsa o, yoksa CUDA
t = "import bpy;p=bpy.context.preferences.addons['cycles'].preferences\\nfor k in('OPTIX','CUDA'):\\n    try:p.compute_device_type=k;p.refresh_devices()\\n    except Exception:continue\\n    if any(d.type==k for d in p.devices):print('KART',k,[d.name for d in p.devices if d.type==k]);break"
c = subprocess.run([B, '-b', '--python-expr', t], capture_output=True, text=True).stdout
assert 'KART' in c, 'Ekran kartı yok: Çalışma zamanı türünü değiştir menüsünden ekran kartı seç.'
GPU = re.search(r'KART (\\w+)', c)[1]
print(re.search(r'KART.*', c)[0])''',cellView='form')
kod('''#@title Gökyüzü levhaları (bir kez, birkaç dakika)
import shutil
e = {**os.environ, 'PYTHONPATH': '/content/py:' + K4}
os.makedirs(R + '/gok', exist_ok=True)
for i in {(x.split('-')[0], x.split('-')[1] == 'an') for x in isler.split(',')}:
    ad = f"gok_{i[0]}{'_an' if i[1] else ''}"
    kayit = f'{R}/gok/{ad}-6.exr'
    if not os.path.exists(kayit):
        b = ['yaw=40', 'fov=37', 'w=1280', 'h=1716'] if i[1] else ['w=1400', 'h=2380']
        subprocess.run([B, '-b', '--python-use-system-env', '--python-exit-code', '3', '--python', K4 + '/gok.py', '--', 'isik=' + i[0], 'sp=48', 'gpu=' + GPU, 'out=/content/' + ad, *b], cwd=K4, env=e, check=True, stdout=subprocess.DEVNULL)
        shutil.copy(f'/content/{ad}.exr', kayit)
    shutil.copy(kayit, f'{K4}/{ad}.exr')
    print(ad, 'hazır')''',cellView='form')
kod('''#@title Çizim (kaldığı yerden sürer)
import sys, threading, time
Y = '/content/kau'  # kareler önce burada çizilir, biten PNG Drive'a kopyalanır (ara dosyalar Drive çöpünü doldurmasın)
def dosyalar(k): return {os.path.relpath(p, k) for p in glob.glob(k + '/kare6/*/[0-9][0-9][0-9][0-9].png') + glob.glob(k + '/*-6.mp4') if not os.path.basename(p).startswith('yarim')}
def tasi(a, b, ne):
    for p in sorted(ne):
        os.makedirs(os.path.dirname(f'{b}/{p}'), exist_ok=True)
        shutil.copyfile(f'{a}/{p}', f'{b}/{p}.kopya'); os.replace(f'{b}/{p}.kopya', f'{b}/{p}')
os.makedirs(Y, exist_ok=True)
gerek = {x.replace('-6', '').replace('-kos', '') for x in isler.split(',')}
tasi(R, Y, {p for p in dosyalar(R) - dosyalar(Y) if p.endswith('.mp4') or p.split('/')[1] in gerek})
p = subprocess.Popen([sys.executable, '-u', K4 + '/../sira.py', Y, B, K4, GPU, isler], env={**os.environ, 'KAU_PY': '/content/py', 'TZ': 'Europe/Istanbul'}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
def yedek():
    while True:
        bitti = p.poll() is not None
        try:
            tasi(Y, R, dosyalar(Y) - dosyalar(R))
            for m in glob.glob(Y + '/*-6.mp4'):  # uzaktan indirilebilsin diye 8 MB'lık parçalar
                k = f"{R}/parca/{os.path.basename(m)}"
                if 'yarim' not in m and not os.path.exists(k + '.tamam'):
                    os.makedirs(R + '/parca', exist_ok=True)
                    with open(m, 'rb') as h:
                        for i, b in enumerate(iter(lambda: h.read(8 << 20), b'')): open(f'{k}.{i:02d}.bin', 'wb').write(b)
                    open(k + '.tamam', 'w').write(str(os.path.getsize(m)))
        except OSError as h: print('Drive kopyası bekliyor:', h); bitti = False
        if bitti: return
        time.sleep(20)
t = threading.Thread(target=yedek); t.start()
for s in iter(lambda: os.read(p.stdout.fileno(), 4096), b''): print(s.decode('utf-8', 'replace'), end='', flush=True)
t.join(); drive.flush_and_unmount()
print('Bitti. Videolar Drive içinde kau-sahne klasöründe.' if p.poll() == 0 else 'Çizim durdu, yukarıdaki son satıra bak.')''',cellView='form')
json.dump(dict(nbformat=4,nbformat_minor=5,metadata=dict(accelerator='GPU',colab=dict(gpuType='L4',provenance=[]),kernelspec=dict(name='python3',display_name='Python 3')),cells=[dict(c,id='h%d'%i) for i,c in enumerate(C)]),open(sys.argv[1],'w'),ensure_ascii=False,indent=1)

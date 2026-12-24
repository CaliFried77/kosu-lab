# Uzun çizim sırası: internetsiz, tek başına yürür; çökerse ya da bilgisayar kapanırsa kaldığı kareden sürer. Yalnız kendi başlattığı Blender'ı durdurur.
# python sira.py <kau-sahne> <blender.exe> <sahne/k4 kopyası>     sınama: python sira.py sina
import sys,os,time,subprocess,shutil,ctypes,socket,glob
ISLER=[('kapali',200,437,'deneme-kapali'),('gece',200,437,'deneme-gece'),('gunduz',0,2560,'gunduz-kos-5'),('gece',0,2560,'gece-kos-5'),('kapali',0,2560,'kapali-kos-5'),('gunduz-an',0,960,'gunduz-an-5'),('gece-an',0,960,'gece-an-5'),('kapali-an',0,960,'kapali-an-5')] # -an: antrenör ekranı
PARCA=640;TAKILMA=900;DENEME=6;BEKLE=60;BOS=8e9 # tek Blender'ın en çok karesi (bellek şişmesin); sn; ilerlemesiz deneme; sn; bayt
def tam(p):
    """yazımı yarıda kalmış (elektrik kesintisi) PNG sayılmaz"""
    try:
        with open(p,'rb') as h:h.seek(-12,2);return h.read()[4:8]==b'IEND'
    except OSError:return False
def tasi(a,b):
    for i in range(30):
        try:return os.replace(a,b)
        except PermissionError:
            if i==29:raise
            time.sleep(2)
def eksik(kl,a,b):
    e=[]
    for n in range(a,b):
        p=os.path.join(kl,'%04d.png'%n)
        if not tam(p):
            e.append(n)
            for x in(p,p[:-4]+'.exr'): # yarım kare: scene3 var sanıp atlamasın
                try:os.remove(x)
                except OSError:pass # yok ya da o an kilitli
    return e
def yurut(R,cizici,kodla,isler=ISLER):
    def yaz(ad,k,s): # Not Defteri ya da virüs taraması dosyayı tutuyorsa çizim durmasın
        try:
            with open(R+'/'+ad,k,encoding='utf-8') as h:h.write(s+'\n')
        except OSError:pass
    def say(s):s=time.strftime('%d.%m %H:%M ')+s;print(s,flush=True);yaz('gunluk.txt','a',s)
    def durum(s):yaz('durum.txt','w',time.strftime('%d.%m.%Y %H:%M  ')+s)
    sonuc=[]
    for isik,a,b,ad in isler:
        kl=R+'/kare/'+isik;os.makedirs(kl,exist_ok=True);mp=R+'/'+ad+'.mp4';bos=0
        if os.path.exists(mp):sonuc.append(ad+' hazır');continue
        while(e:=eksik(kl,a,b)):
            if shutil.disk_usage(R).free<BOS:say('DUR: diskte yer kalmadı');durum('DURDU: diskte yer kalmadı');return 1
            s=e[min(bos,len(e)-1)];t=min(b,s+PARCA);say('%s: %d kare kaldı, %d-%d çiziliyor'%(ad,len(e),s,t-1));p=cizici(isik,kl,s,t);n0=len(e);son=time.time();gor=-1
            while p.poll() is None:
                time.sleep(min(5,TAKILMA/4));k=len(glob.glob(kl+'/[0-9]*.png'))
                if k!=gor:gor=k;son=time.time();durum('%s: %d / %d kare. Biten: %s'%(ad,sum(os.path.exists(kl+'/%04d.png'%n) for n in range(a,b)),b-a,', '.join(sonuc) or 'yok'))
                if time.time()-son>TAKILMA:say('takıldı, yeniden başlatılıyor');p.kill();p.wait()
            kalan=len(eksik(kl,a,b));bos=bos+1 if kalan==n0 else 0
            if kalan and p.returncode:say('Blender %s koduyla kapandı, %d kare kaldı'%(p.returncode,kalan))
            if bos>=DENEME:break
            if bos:time.sleep(BEKLE)
        if eksik(kl,a,b):say(ad+' ATLANDI: %d denemede ilerlemedi'%DENEME);sonuc.append(ad+' EKSİK');continue
        if kodla(kl,a,b,R+'/yarim-'+ad+'.mp4')==0:tasi(R+'/yarim-'+ad+'.mp4',mp);say(ad+'.mp4 hazır');sonuc.append(ad+' hazır')
        else:say(ad+' videoya çevrilemedi');sonuc.append(ad+' ÇEVRİLEMEDİ')
    durum('BİTTİ. '+', '.join(sonuc));say('BİTTİ. '+', '.join(sonuc));return 0
def ana(R,blender,k4):
    kilit=socket.socket();kilit.bind(('127.0.0.1',47831)) # ikinci kopya açılırsa burada durur
    if os.name=='nt':
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000001) # yalnız bu program çalışırken uyutma; ayar değişmez
        b=ctypes.create_unicode_buffer(600);assert ctypes.windll.kernel32.GetShortPathNameW(R,b,600);R=b.value # cv2 "ş"li yola yazamıyor
    R=R.replace('\\','/');sys.path.insert(0,R+'/py');import imageio_ffmpeg;ff=imageio_ffmpeg.get_ffmpeg_exe();cev={**os.environ,'PYTHONPATH':os.pathsep.join([R+'/py',k4])}
    def cizici(isik,kl,s,t):
        with open(R+'/blender-son.txt','ab') as g:return subprocess.Popen([blender,'-b','--python-use-system-env','--python-exit-code','3','--python',k4+'/scene3.py','--','mod=tam','isik='+isik.split('-')[0],*(['var=an','h=1716'] if isik.endswith('-an') else ['h=2380']),'gpu=OPTIX','w=1080','sp=64','mb=1','shut=.4','png=1','f=%d:%d'%(s,t),'out='+kl+'/%04d'],cwd=k4,env=cev,stdout=g,stderr=g)
    def kodla(kl,a,b,ck):return subprocess.call([ff,'-nostdin','-y','-loglevel','error','-framerate','178/3','-start_number',str(a),'-i',kl+'/%04d.png','-frames:v',str(b-a),'-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','16','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',ck])
    yok=[x for x in['gok_%s%s.exr'%(i,s) for i in('gunduz','gece','kapali') for s in('','_an')]+['ceket_sim_an.npy','esofman_sim_an.npy'] if not os.path.exists(k4+'/'+x)];assert not yok,yok # eksikse sahne sessizce daha kötü çizilir
    return yurut(R,cizici,kodla,ISLER*3) # atlanan iş sona kalıp yeniden denenir
def sina():
    import tempfile;global TAKILMA,BEKLE,BOS,PARCA;TAKILMA=2;BEKLE=0;BOS=0;PARCA=10;R=tempfile.mkdtemp();c=[];os.makedirs(R+'/kare/a');open(R+'/kare/a/0003.png','wb').write(b'yarim')
    kod="import sys,time,os\nkl,s,t,k=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4])\nfor i in range(s,t):\n    p=kl+'/%04d.png'%i\n    if os.path.exists(p):continue\n    if k==0 and i==5:sys.exit(3)\n    if k==1 and i==7:time.sleep(60)\n    open(p,'wb').write(b'x'*20+b'\\0\\0\\0\\0IENDabcd')\n"
    def ciz(isik,kl,s,t):
        c.append((isik,s,t));return subprocess.Popen([sys.executable,'-c',kod if isik!='b' else 'raise SystemExit(3)',kl,str(s),str(t),str(len(c)-1)])
    def kodla(kl,a,b,ck):open(ck,'w').write(str(b-a));return 0
    isler=[('a',0,25,'bir'),('b',0,3,'iki'),('a',0,25,'uc')];assert yurut(R,ciz,kodla,isler)==0
    assert c[:4]==[('a',0,10),('a',5,15),('a',7,17),('a',17,25)] and [x[0] for x in c[4:]]==['b']*DENEME,c # çöktü, takıldı, sürdü; umutsuz iş sırayı durdurmadı
    assert open(R+'/bir.mp4').read()=='25' and os.path.exists(R+'/uc.mp4') and not os.path.exists(R+'/iki.mp4') and 'iki EKSİK' in open(R+'/durum.txt',encoding='utf-8').read()
    n=len(c);yurut(R,ciz,kodla,isler);assert [x[0] for x in c[n:]]==['b']*DENEME;shutil.rmtree(R);print('TAMAM')
if __name__=='__main__':sys.exit(sina() if sys.argv[1:]==['sina'] else ana(*sys.argv[1:4]))

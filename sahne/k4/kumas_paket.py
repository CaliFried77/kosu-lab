# Antrenörün ceket ve eşofman benzetimi tek küçük dosyada (an_kumas.npz): konumlar 0,1 mm'ye yuvarlanıp kareden kareye fark olarak saklanır. python kumas_paket.py: *_an.npy → an_kumas.npz
import numpy as np,os
K=os.path.dirname(os.path.abspath(__file__));P=K+'/an_kumas.npz'
def ac(n):
    """n: ceket|esofman → dinlenme köşeleri, yüzler, kareler (NT,köşe,3), kemik ağırlıkları"""
    z=np.load(P);return z[n+'_r'],z[n+'_f'].astype(int),np.cumsum(z[n+'_s'],axis=0,dtype='i2')/1e4,z[n+'_w']
if __name__=='__main__':
    d={};A={}
    for n in('ceket','esofman'):
        g=lambda a:np.load(K+'/%s_%s_an.npy'%(n,a));s=A[n]=g('sim');assert np.abs(s).max()<3.2;q=np.round(s*1e4).astype('i2');d[n+'_s']=np.diff(q,axis=0,prepend=np.zeros_like(q[:1]));d[n+'_r']=g('r').astype('f4');d[n+'_f']=g('f').astype('u2');d[n+'_w']=g('w').astype('f4')
    np.savez_compressed(P,**d)
    for n in A:assert np.abs(ac(n)[2]-A[n]).max()<1e-4
    print('TAMAM',os.path.getsize(P))

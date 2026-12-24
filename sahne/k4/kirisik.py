# Etekte kalça kıvrımına kancalanan sert kırışıkları yumuşat: bele doğru azalan ağırlıkla komşu ortalaması, etek ucu yalnız kendi boyunca.
import numpy as np
def yumusat(res,v,f,n=20,z0=1.02,z1=1.2):
    """res: (kare,köşe,3) benzetim; v: dinlenme köşeleri; z0 altında tam, z1 üstünde sıfır etki"""
    ue,ct=np.unique(np.sort(np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]),1),axis=0,return_counts=True);bd=np.zeros(len(v),bool);bd[ue[ct==1].ravel()]=1
    q=np.concatenate([ue,ue[:,::-1]]);kn=np.concatenate([ct,ct])==1;q=q[~bd[q[:,0]]|kn];c=np.bincount(q[:,0],minlength=len(v))[None,:,None];d=res.astype(float);k=np.clip((z1-v[:,2])/(z1-z0),0,1)[None,:,None]*.5
    for _ in range(n):
        s=np.zeros_like(d);np.add.at(s,(slice(None),q[:,0]),d[:,q[:,1]]);d=d*(1-k)+s/c*k
    return d
if __name__=='__main__': # tek köşelik diken erimeli, üst beden değişmemeli, düz etek ucu yerinde kalmalı
    g=np.arange(400).reshape(20,20);f=np.stack([g[:-1,:-1],g[1:,:-1],g[1:,1:],g[:-1,1:]],-1).reshape(-1,4);v=np.stack([np.repeat(np.arange(20),20)*.01,np.zeros(400),np.tile(np.arange(20),20)*.03+.8],1)
    r=v[None].copy();r[0,g[10,4],1]=.02;r[0,g[10,18],1]=.02;y=yumusat(r,v,f);assert abs(y[0,g[10,4],1])<.004 and y[0,g[10,18],1]==.02 and np.allclose(y[0,g[8:12,0],2],.8,atol=2e-3);print('TAMAM')

# EXR → PNG: ışık çevresindeki hava parıltısı (hesapla), ışık taşması, filmik eğri. post2.py gece|gunduz|kapali dosya…
import bpy,sys,os,math,re,numpy as np,cv2
from multiprocessing import Pool
from PIL import Image
I=sys.argv[1];L=32*2.77*120/178;import json
PRM=dict(gece=dict(exp=1.30,sat=1.04,bloom=.85,air=.030),gunduz=dict(exp=.95,sat=1.16,bloom=.22,air=0),kapali=dict(exp=1.35,sat=1.08,bloom=.22,air=0))[I]
PRM.update({k:float(v) for k,v in (a.split('=') for a in os.environ.get('PO','').split())})
CAM={k:float(v) for k,v in (a.split('=') for a in os.environ.get('CAM','').split())}
def load(p):im=bpy.data.images.load(os.path.abspath(p));w,h=im.size;a=np.empty(w*h*im.channels,'f4');im.pixels.foreach_get(a);bpy.data.images.remove(im);return a.reshape(h,w,-1)[::-1,:,:3].copy()
def air(w,h,n,yaw=-40,cx=0,cy=-6.,cz=1.6,fov=52,sh=.13,lx=3.2,yon=-1):
    """beyaz LED başlıkların havada bıraktığı parıltı: görüş ışını boyunca 1/r² toplamı"""
    q=6;ww,hh=w//q,h//q;yy,xx=np.mgrid[0:hh,0:ww].astype('f4');t=math.tan(math.radians(fov/2));u=((xx+.5)/ww-.5)*2*t*w/h;v=((.5-(yy+.5)/hh)*2+2*sh)*t;a=math.radians(yaw);d=np.stack([math.sin(a)+u*math.cos(a),math.cos(a)-u*math.sin(a),v],-1);d/=np.linalg.norm(d,axis=-1,keepdims=True)
    o=np.array([cx,cy,cz],'f4');out=np.zeros((hh,ww),'f4')
    for k in range(-9,6):
        p=np.array([lx+k*L/4-yon*(n%1280)/1280*L,-.35,6.98],'f4')
        if np.linalg.norm(p-o)>45:continue
        T=np.linspace(1.5,45,100,dtype='f4');dt=T[1]-T[0]
        for s in T:x=o+d*s;r=x-p;r2=(r*r).sum(-1)+.05;c=np.clip(-r[...,2]/np.sqrt(r2)+.15,0,1.15)/1.15;out+=np.where(x[...,2]>0,c/r2,0)*dt*np.exp(-s*.02)
    return cv2.resize(out,(w,h),interpolation=cv2.INTER_CUBIC)
def tone(a,n,cam,seed=3,grain=.004):
    h,w=a.shape[:2];k=h/844
    if PRM['air']:a=a+air(w,h,n,**cam)[...,None]*np.array([.80,.90,1.],'f4')*PRM['air']
    a=a*PRM['exp'];L0=a.max(-1,keepdims=True);hi=a*np.clip((L0-.7)/np.maximum(L0,1e-6),0,1)*np.minimum(1,12/np.maximum(L0,1e-6));a=a*np.minimum(1,9/np.maximum(L0,1e-6));b=np.zeros_like(a)
    for s,wt in((1.5,.35),(5,.22),(16,.16),(48,.12),(120,.07)):
        q=max(1,int(s*k/4));z=cv2.resize(hi,(w//q,h//q),interpolation=cv2.INTER_AREA) if q>1 else hi;z=cv2.GaussianBlur(z,(0,0),s*k/q);b+=wt*(cv2.resize(z,(w,h),interpolation=cv2.INTER_LINEAR) if q>1 else z)
    a=a+b*PRM['bloom'];x=a*.8;y=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1);l=y@np.array([.2126,.7152,.0722],'f4');y=l[...,None]+(y-l[...,None])*PRM['sat']
    if I=='gunduz':y=np.clip(y,0,1);y=y+.10*(y*y*(3-2*y)-y)
    if I=='gece':y=y+np.array([.000,.003,.007],'f4')*(1-np.clip(l*4,0,1))[...,None]
    o=np.where(y<=.0031308,12.92*y,1.055*np.clip(y,1e-6,None)**(1/2.4)-.055);r=np.random.default_rng(seed).normal(0,1,(h,w)).astype('f4');o+=r[...,None]*grain*(1.1-l[...,None]);return (np.clip(o,0,1)*255+.5).astype('u1')
if __name__=='__main__':
    for p in sys.argv[2:]:
        c=json.load(open(p[:-4]+'.json'));n=c.pop('n');Image.fromarray(tone(load(p),n,{**c,**CAM})).save(p[:-4]+'.png')

# Ara kareler: her karenin geometrisi bilindiği için birkaç karede bir çizilen arka plan kesin hareketle taşınır (yol, arabalar); görünmeyen yer öbür kareden gelir.
import numpy as np,cv2,math
CYC=2.77*120/178;ADIM=CYC/40 # koşucunun bir karede aldığı yol (m)
ARV=(12.5,-13.5,11.8,-12.2) # scene3.py ARB: yön × hız
class Kam:
    def __init__(s,c,an=False):
        s.T=math.tan(math.radians(c['fov']/2));s.A=math.radians(c['yaw']);s.SH=c['sh'];s.CZ=c['cz'];y=c['yon'];s.D=np.array([0,0 if an else -y*ADIM]+[(v-(0 if an else y*2.77))/2.77*ADIM for v in ARV],'f4')
def ize(K,h,w):yy,xx=np.mgrid[0:h,0:w].astype('f4');return xx,yy,((xx+.5)/w-.5)*2*K.T*w/h,((.5-(yy+.5)/h)*2+2*K.SH)*K.T
R=lambda a,x,y,m=cv2.INTER_LINEAR:cv2.remap(a,x,y,m,borderMode=cv2.BORDER_REPLICATE)
def sinif(g):return np.clip(np.round(g[...,1]).astype(int)//3,0,5)
def yuzey(g):return np.round(g[...,1]).astype(int)%3
def tasi(K,g,tau):
    """n anındaki pikselin tau kare sonraki yeri ve uzaklığı"""
    h,w=g.shape[:2];xx,yy,u,v=ize(K,h,w);d=np.where(g[...,0]>0,g[...,0],1e5);s=K.D[sinif(g)]*tau*(g[...,0]>0);d2=np.maximum(d+s*math.sin(K.A),.05);u2=(u*d+s*math.cos(K.A))/d2;v2=v*d/d2
    return ((u2/(2*K.T*w/h)+.5)*w-.5).astype('f4'),((.5-(v2/K.T-2*K.SH)/2)*h-.5).astype('f4'),d2.astype('f4')
def yakin(g,r=2):d=np.where(g[...,0]>0,g[...,0],1e5).astype('f4');return cv2.erode(d,np.ones((2*r+1,2*r+1),'u1')) # kenar yumuşatması arka plana sızmasın
def lg(a):return np.clip(255*(np.log2(np.maximum(a.max(-1),1e-4))+11)/14,0,255).astype('u1')
def akis(a,b):d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);d.setFinestScale(0);d.setPatchSize(12);d.setPatchStride(4);d.setVariationalRefinementIterations(8);return d.calc(lg(a),lg(b),None)
def ara(K,a,b,ga,gb,G,ts,adim,islak=False):
    """a,b görüntü (adim kare arayla); ga,gb onların, G ara karelerin geometrisi; ts oranları"""
    h,w=a.shape[:2];xx,yy,_,v=ize(K,h,w);na,nb=[(yakin(g),yakin(g,5)) for g in(ga,gb)];da,db=[np.where(g[...,0]>0,g[...,0],1e5).astype('f4') for g in(ga,gb)];sa,sb=[sinif(g).astype('f4') for g in(ga,gb)];o=[];F=(akis(a,b),akis(b,a)) if islak else None
    for t,g in zip(ts,G):
        S=[];sg=sinif(g)
        for im,n,dd,cl,tau,wt in((a,na,da,sa,-adim*t,1-t),(b,nb,db,sb,adim*(1-t),t)):
            x,y,d=tasi(K,g,tau);ic=((x>=-.5)&(x<=w-.5)).astype('f4');on,on5=[R(q,x,y,cv2.INTER_NEAREST) for q in n];ay=R(dd,x,y,cv2.INTER_NEAREST);tol=.04*d+.12
            gor=np.where(on>d-tol,1,.02)*np.where(on5>d*.8-tol,1,.2)*np.where(np.abs(ay-d)<tol+.02*d,1,np.where((ay>5e3)&(d>5e3),1,.02))*np.where((R(cl,x,y,cv2.INTER_NEAREST)>=2)==(sg>=2),1,.05)*ic+1e-4;S.append((R(im,x,y,cv2.INTER_LINEAR),wt*gor))
        (A_,wa),(B_,wb)=S;c=((A_*wa[...,None]+B_*wb[...,None])/(wa+wb)[...,None])
        if F: # ıslak zeminde yansımalar geometriyle değil akışla taşınır
            f,k=F;ft=-(1-t)*t*f+t*t*k;gt=(1-t)*(1-t)*f-t*(1-t)*k;P=R(a,xx+ft[...,0],yy+ft[...,1]);Q=R(b,xx+gt[...,0],yy+gt[...,1]);e=P*(1-t)+Q*t;m=cv2.erode((yuzey(g)==1).astype('u1'),np.ones((9,9),'u1')).astype('f4');E=lambda p,q:cv2.GaussianBlur(np.abs(np.log2(p+.02)-np.log2(q+.02)).sum(-1).astype('f4'),(0,0),4);m*=1/(1+np.exp((E(P,Q)-E(A_,B_))*20));m=cv2.GaussianBlur(m,(0,0),3)[...,None];c=c*(1-m)+e*m
        dd=np.log(np.where(g[...,0]>0,g[...,0],1e5).astype('f4'));k3=np.ones((3,3),'u1');ke=((cv2.dilate(dd,k3)-cv2.erode(dd,k3))>.15).astype('f4');k7=np.ones((7,7),'u1');ke*=cv2.erode((cv2.erode(cv2.dilate(dd,k7),k7)-dd<.1).astype('u1'),k3);ke=cv2.GaussianBlur(ke,(0,0),.8)[...,None];ke=np.minimum(1,ke*1.6);l=np.log2(np.maximum(c,1e-4));c=c*(1-ke)+np.exp2(cv2.GaussianBlur(l,(0,0),.75))*ke
        o.append(np.maximum(c,0).astype('f4'))
    return o

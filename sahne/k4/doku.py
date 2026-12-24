# Levha, bayrak, uyarı dokuları (PIL ile çizilir)
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,math,glob,os
D=os.path.dirname(os.path.abspath(__file__));r=np.random.default_rng(5)
def font(sz,bold=True,serif=True):
    for p in (['/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'] if serif else [])+['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',D+'/../bl/mona-l.ttf']:
        if os.path.exists(p):return ImageFont.truetype(p,sz)
def noise(w,h,s,k):return np.asarray(Image.fromarray((r.random((max(2,h//s),max(2,w//s)))*255).astype('u1')).resize((w,h),Image.BICUBIC),'f4')/255*k
def levha():
    w,h=1024,760;n=noise(w,h,90,.5)+noise(w,h,12,.25)+noise(w,h,3,.25);a=np.stack([226-46*n,190-52*n,134-56*n],-1);im=Image.fromarray(a.clip(0,255).astype('u1'));d=ImageDraw.Draw(im);b=(52,30,16)
    d.rectangle((0,0,w,h),outline=b,width=34);d.rounded_rectangle((62,62,w-62,h-62),40,outline=b,width=6)
    for x,y in((62,62),(w-62,62),(62,h-62),(w-62,h-62)):
        for q in(34,22):d.ellipse((x-q,y-q,x+q,y+q),outline=b,width=5)
        d.ellipse((x-9,y-9,x+9,y+9),fill=b)
    f=font(58)
    for i,t in enumerate(('Gökyüzü sonsuz görünür,','Ufuk uzak bir davet.','İnsan yürüdükçe anlar,','Hayat umutla devam eder.')):
        x0,y0,x1,y1=d.textbbox((0,0),t,font=f);d.text(((w-x1)/2,170+i*110),t,font=f,fill=(34,18,8))
    im.save(D+'/levha.png')
def bayrak():
    G=600;w,h=900,600;im=Image.new('RGB',(w*2,h*2),(227,10,23));d=ImageDraw.Draw(im);s=2;c=(.5*G*s,.5*G*s);R=.25*G*s;d.ellipse((c[0]-R,c[1]-R,c[0]+R,c[1]+R),fill='white');c2=(c[0]+.0625*G*s,c[1]);R=.2*G*s;d.ellipse((c2[0]-R,c2[1]-R,c2[0]+R,c2[1]+R),fill=(227,10,23));R=.125*G*s;sx=c2[0]-.2*G*s+G*s/3+R
    P=[]
    for i in range(10):q=R*(1 if i%2==0 else .382);a=math.pi+i*math.pi/5;P.append((sx+q*math.cos(a),c[1]+q*math.sin(a)))
    d.polygon(P,fill='white');im.resize((w,h),Image.LANCZOS).save(D+'/bayrak.png')
def uyari():
    w,h=420,640;im=Image.new('RGB',(w,h),(236,234,230));d=ImageDraw.Draw(im);b=(70,40,60);d.ellipse((160,60,260,160),outline=b,width=8);d.ellipse((185,85,235,135),fill=b)
    for i,(t,s) in enumerate((('LÜTFEN YERLERE',40),('ÇÖP ATMAYINIZ',44),('KADIKÖY BELEDİYESİ',28))):
        f=font(s,serif=False);x0,y0,x1,y1=d.textbbox((0,0),t,font=f);d.text(((w-x1)/2,(230,300,440)[i]),t,font=f,fill=b)
    for y in(380,405):d.line((90,y,330,y),fill=b,width=4)
    im.save(D+'/uyari.png')
levha();bayrak();uyari()

# Tişört baskıları: baski_sirt.png, baski_gogus.png (R: mürekkep, G: vurgu çizgisi). Yazı tipi uygulamanınki (Mona Sans, OFL). baski.py mona.woff2 mona-ext.woff2
import sys,io,math,numpy as np;from fontTools.ttLib import TTFont;from PIL import Image,ImageDraw,ImageFont
TF=[]
for p in sys.argv[1:3]:f=TTFont(p);f.flavor=None;b=io.BytesIO();f.save(b);TF.append((set(f.getBestCmap()),b.getvalue(),[a.axisTag for a in f['fvar'].axes]))
def yt(px,wght=800,wdth=100):
    o=[]
    for h,b,ax in TF:q=ImageFont.truetype(io.BytesIO(b),px);q.set_variation_by_axes([dict(wght=wght,wdth=wdth).get(a,0) for a in ax]);o.append((h,q))
    return lambda c:next((q for h,q in o if ord(c) in h),o[0][1])
def yaz(d,s,cx,y,fnt,ara=0,**k):
    w=[d.textlength(c,font=fnt(c)) for c in s];x=cx-(sum(w)+ara*(len(s)-1))/2
    for c,q in zip(s,w):d.text((x,y),c,font=fnt(c),**k);x+=q+ara
N=1024;I=Image.new('L',(N,N),0);d=ImageDraw.Draw(I);yaz(d,'KADIKÖY · YALOVA',N/2,70,yt(58,700,110),13,fill=255);yaz(d,'K.A.U',N/2,110,yt(430,900,75),-6,fill=255);yaz(d,'KOŞU ANALİZ UYGULAMASI',N/2,850,yt(50,650,100),9,fill=255)
V=Image.new('L',(N,N),0);d=ImageDraw.Draw(V);x=np.linspace(70,N-70,400);u=(x-70)/(N-140);y=750-70*np.exp(-((u-.30)/.09)**2)-120*np.exp(-((u-.52)/.07)**2)-50*np.exp(-((u-.74)/.08)**2)+14*np.sin(u*21) # yükselti profili
d.line(list(zip(x,y)),fill=255,width=15,joint='curve');d.ellipse((x[-1]-20,y[-1]-20,x[-1]+20,y[-1]+20),fill=255);Image.merge('RGB',(I,V,Image.new('L',(N,N),0))).resize((512,512),3).save('baski_sirt.png')
I=Image.new('L',(256,128),0);d=ImageDraw.Draw(I);yaz(d,'K.A.U',128,14,yt(92,900,75),0,fill=255);Image.merge('RGB',(I,Image.new('L',(256,128),0),Image.new('L',(256,128),0))).save('baski_gogus.png')

# Yalova Kadıköy, Selimandıra deresi kıyısındaki yürüyüş ve bisiklet yolu. Eksenler: x kuzey, y batı (dere yönü), z yukarı. isik=gece|gunduz|kapali
import bpy,sys,json,math,random,os,time;from yard import *;import insancik as IN,bitki as B_;from mathutils import Vector,noise
A=dict(a.split('=') for a in sys.argv[1:] if '=' in a);gf=lambda k,d:float(A.get(k,d))
ISIK=A.get('isik','gunduz');NIGHT=ISIK=='gece';DAY=ISIK=='gunduz';RUN=A.get('run','1')=='1';W=int(A.get('w',390));Hh=int(A.get('h',860));SP=int(A.get('sp',24));OUT=A.get('out','s');YON=int(A.get('yon',-1))
CYC=2.77*120/178;L0=32*CYC;L=2*L0;AN_=A.get('var')=='an';NF=960 if AN_ else 2560;MOD=A.get('mod','tam');UZAK=not AN_;D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection;R=np.random.default_rng(11);rn=random.Random(7)
ROAD=bpy.data.objects.new('yol',None);C.objects.link(ROAD)
def road(o,per=None):
    # kamera döngüde bir L yol alır ve sola 75° görür: uzaktaki parça ne kadar derindeyse o kadar çok kopya ister, yoksa ufuktaki ağaçlar döngü başında birden belirir. per: parçanın tekrar aralığı
    p=per or L;y=o.location.y+(max(v.co.y for v in o.data.vertices) if o.type=='MESH' else 0);on=max(2*L0,3.8*(y+3)) if UZAK else 2*L0;o.parent=ROAD;x=o.location.x
    for k in range(-math.ceil((L+on)/p),1 if not AN_ else math.ceil(2*L0/p)):
        if k:q=o.copy();q.location.x=x+k*p;C.objects.link(q);q.parent=ROAD
    return o
def road0(o):return road(o,L0)
WET=ISIK=='kapali';FZ=.40;WZ=-1.95;YF=2.45;YK=18.6 # karşı kıyı kotu, su kotu, çit, karşı duvar
def per(q,sc=(1,1,1)):
    """x'te L ile tekrar eden konum: silindire sarılır"""
    s=q.n('SeparateXYZ',{0:q.n('TexCoord').outputs[3]}).outputs;rc=L/(2*math.pi);an=q.m('DIVIDE',s[0],rc);r=q.m('ADD',rc*sc[0],q.m('MULTIPLY',s[1],sc[1]))
    return q.n('CombineXYZ',{0:q.m('MULTIPLY',q.m('COSINE',an),r),1:q.m('MULTIPLY',q.m('SINE',an),r),2:q.m('MULTIPLY',s[2],sc[2])}).outputs[0],s
def nz(q,v,sc,d=4.,r=.55):return q.n('TexNoise',{'Vector':v,'Scale':sc,'Detail':d,'Roughness':r}).outputs[0]
def dim(c,k):return tuple(k*x for x in c)
# ------------------------------------------------ zemin: yürüyüş yolu taşları, bisiklet yolu asfaltı
g=mat('zemin',(.2,.2,.2),.8,Specular_IOR_Level=.4);q=G(g);cv,s=per(q);X,Y=s[0],s[1]
band=lambda a,b,e=.004:q.m('MULTIPLY',q.step(Y,a-e,a+e),q.step(Y,b+e,b-e))
big,med,fine,gran=nz(q,cv,.7,5.),nz(q,cv,5.,5.),nz(q,cv,70.,3.),nz(q,cv,230.,2.)
br=q.n('TexBrick',{'Vector':q.n('TexCoord').outputs[3],'Scale':1.,'Mortar Size':.0045,'Mortar Smooth':.25,'Brick Width':L/600,'Row Height':.1165});br.offset=.5;br.inputs['Color1'].default_value=(0,0,0,1);br.inputs['Color2'].default_value=(1,1,1,1);br.inputs['Mortar'].default_value=(.5,.5,.5,1);tint=q.n('SeparateColor',{0:br.outputs[0]}).outputs[0];mor=br.outputs[1]
k=1. if DAY else .5 if WET else .55
crm=q.mix(tint,dim((.50,.445,.375),k),dim((.36,.315,.265),k));red=q.mix(tint,dim((.33,.115,.085),k),dim((.22,.075,.058),k));gry=q.mix(tint,dim((.15,.138,.124),k),dim((.105,.097,.088),k))
rb=q.m('MAXIMUM',band(-4.66,-4.08),band(-1.53,-.95));gb=band(-2.98,-2.63);tas=q.mix(gb,q.mix(rb,crm,red),gry);tas=q.mix(q.m('MULTIPLY',q.step(med,.42,.72),.45),tas,dim((.20,.17,.13),k));tas=q.mix(mor,tas,dim((.10,.085,.06),k));tas=q.mix(q.m('MULTIPLY',mor,q.step(nz(q,cv,1.3,4.),.56,.68)),tas,dim((.07,.10,.025),k)) # derz, yer yer yosunlu
asp=q.mix(q.step(gran,.36,.66),dim((.105,.10,.097),k),dim((.235,.225,.215),k));toz=q.m('MULTIPLY',q.m('MULTIPLY',q.step(Y,.55,1.5),q.step(med,.25,.6)),.75 if not WET else .35);asp=q.mix(toz,asp,dim((.27,.205,.14),k));asp=q.mix(q.m('MULTIPLY',q.step(big,.38,.7),.4),asp,dim((.12,.115,.11),k))
vr=q.n('TexVoronoi',{'Vector':q.n('VectorMath',{0:cv,1:q.n('CombineXYZ',{0:q.m('MULTIPLY',fine,.05),1:q.m('MULTIPLY',nz(q,cv,9.,4.),.5),2:0.}).outputs[0]},operation='ADD').outputs[0],'Scale':.62},feature='DISTANCE_TO_EDGE').outputs[0];asp=q.mix(q.m('MULTIPLY',q.m('MULTIPLY',q.step(vr,.0065,.0035),q.step(big,.50,.56)),.75),asp,dim((.035,.032,.03),k)) # ince çatlaklar
AS=q.step(Y,-.955,-.945);wl=q.m('MAXIMUM',band(-.95,-.80,.006),band(.15,.30,.006));wl=q.m('MULTIPLY',wl,q.step(nz(q,cv,26.,6.,.7),.33,.42));col=q.mix(AS,tas,asp);col=q.mix(q.m('MULTIPLY',wl,.9),col,dim((.56,.54,.50),k if not NIGHT else .7));q.set('Base Color',col)
if WET:wr=q.n('MapRange',{0:big,1:.40,2:.60,3:.07,4:.42}).outputs[0]
else:wr=q.m('ADD',.62 if NIGHT else .72,q.m('MULTIPLY',med,.25))
q.set('Roughness',wr);ht=q.m('ADD',q.m('MULTIPLY',q.m('SUBTRACT',1.,AS),q.m('SUBTRACT',1.,mor)),q.m('ADD',q.m('MULTIPLY',tint,.12),q.m('MULTIPLY',gran,q.m('MULTIPLY',AS,.45))));q.bump(q.m('ADD',ht,q.m('MULTIPLY',fine,.2)),.55,.008)
road(npm('zemin',[(0,-4.66,0),(L,-4.66,0),(L,1.56,0),(0,1.56,0)],[(0,1,2,3)],g))
con=mat('beton',(.3,.28,.25),.85);q=G(con);cv,s=per(q);n1=nz(q,cv,9.,6.);q.set('Base Color',q.mix(n1,dim((.20,.185,.165),k),dim((.40,.37,.33),k)));q.bump(nz(q,cv,60.,4.),.3,.006)
cur=mat('bordur',(.12,.12,.12),.8);q=G(cur);cv,s=per(q);q.set('Base Color',q.mix(nz(q,cv,7.,5.),dim((.075,.072,.07),k),dim((.19,.18,.17),k)));q.bump(nz(q,cv,70.,4.),.3,.005)
v,f=join([boxg(i*L0/60+.004,(i+1)*L0/60-.004,1.55,1.70,-.2,.13) for i in range(60)]);road0(bev(mesh_('bordur',v,f,cur),.02))
v,f=join([boxg(i*L0/60+.004,(i+1)*L0/60-.004,-4.86,-4.66,-.2,.12) for i in range(60)]);road0(bev(mesh_('bordur2',v,f,con),.025))
soil=mat('toprak',(.10,.07,.045),1.);q=G(soil);cv,s=per(q);q.set('Base Color',q.mix(nz(q,cv,14.,6.),dim((.055,.038,.025),k),dim((.17,.12,.075),k)));q.bump(nz(q,cv,30.,5.),.8,.03)
n=480;m=6;v=[(i*L/n,1.68+.9*j/m,.07+.03*math.sin(j/m*math.pi)+.02*math.sin(i*2*math.pi*27/n)*math.sin(j)) for i in range(n+1) for j in range(m+1)];road(mesh_('toprak',v,[(i*(m+1)+j,(i+1)*(m+1)+j,(i+1)*(m+1)+j+1,i*(m+1)+j+1) for i in range(n) for j in range(m)],soil,True))
v,f=boxg(0,L,2.55,2.82,-3,.06);road(mesh_('kanal_ust',v,f,con))
# park tarafı
gr=mat('cimen_yer',(.05,.07,.02),1.);road(npm('park',[(0,-40,-.0),(L,-40,-.0),(L,-4.8,.05),(0,-4.8,.05)],[(0,1,2,3)],gr))
# ------------------------------------------------ bitki malzemeleri
def yap(n,a,b,rough=.45,tr=.35,cn='c'):
    """yaprak: renk çeşitliliği + arkadan geçen ışık"""
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'];q=G(m);c=q.n('Attribute',attribute_name=cn).outputs[2];kk=1. if DAY else .8;cl=q.mix(c,dim(a,kk),dim(b,kk));q.set('Base Color',cl);p.inputs['Roughness'].default_value=rough if not WET else .25;p.inputs['Specular IOR Level'].default_value=.35
    if tr:
        tl=q.n('BsdfTranslucent',{0:q.mix(.5,cl,dim((min(1,b[0]*2.),min(1,b[1]*2.),b[2]*.9),kk))});mx=q.n('MixShader',{0:tr});t.links.new(p.outputs[0],mx.inputs[1]);t.links.new(tl.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],t.nodes['Material Output'].inputs[0])
    return m
M_gul=yap('gul_yaprak',(.018,.045,.010),(.065,.14,.028),.35);M_kir=yap('gul_kirmizi',(.42,.004,.012),(.66,.012,.030),.55,.2);M_bey=yap('gul_beyaz',(.66,.64,.55),(.86,.85,.80),.55,.25);M_sap=mat('sap',(.05,.05,.02),.8)
M_yas=yap('yasemin',(.09,.13,.018),(.30,.33,.055),.4,.4);M_yc=yap('yasemin_c',(.86,.83,.70),(.86,.83,.70),.6,.3);M_ot=yap('ot',(.045,.09,.015),(.16,.22,.05),.6,.35)
def bput(n,Q,m):return road(npm(n,Q[0],Q[1],m,False,c=Q[2]))
LX=[gf('lx',3.2)+i*L0/4 for i in range(4)]
import yolboyu as YB;YB.kenar(globals())
# ------------------------------------------------ çit
kc=1. if not NIGHT else .8;steel=mat('cit',dim((.010,.072,.064),kc),.38,Specular_IOR_Level=.5);q=G(steel);cv,s=per(q);q.set('Base Color',q.mix(nz(q,cv,6.,5.),dim((.008,.058,.052),kc),dim((.014,.095,.083),kc)))
b=L0/30;P=[boxg(i*b-.04,i*b+.04,YF-.04,YF+.04,0,1.24) for i in range(30)]+[boxg(i*b+j*b/14-.021,i*b+j*b/14+.021,YF-.007,YF+.007,.13,1.08) for i in range(30) for j in range(1,14)]+[boxg(-.04,L0-.04,YF-.022,YF+.022,z,z+.045) for z in(.10,1.07)];v,f=join(P);road0(bev(mesh_('cit',v,f,steel),.004,1))
# ------------------------------------------------ yay lambalar
dark=mat('direk',(.030,.036,.044),.42,Metallic=.3,Specular_IOR_Level=.5);blk=mat('ferforje',(.008,.008,.009),.5);wht=mat('harf',(.75,.75,.72),.6);YL=2.06
led=emis('led',(.86,.93,1),gf('led',60)) if NIGHT else mat('led',(.85,.85,.82),.3)
fnt=bpy.data.fonts.load(D+'/DejaVuSans-Bold.ttf')
def img(n,p,r=.6,e=0.):m=mat(n,(1,1,1),r);q=G(m);t=q.n('TexImage',{0:q.n('UVMap').outputs[0]});t.image=bpy.data.images.load(D+'/'+p);q.set('Base Color',q.mix(0.,t.outputs[0],(0,0,0)) if DAY else q.mix(.25,t.outputs[0],(0,0,0)));return m
def quad(n,p0,ux,uz,m,nu=1,uv=True):
    p0,ux,uz=map(np.array,(p0,ux,uz));o=npm(n,[p0,p0+ux,p0+ux+uz,p0+uz],[(0,1,2,3)],m);o.data.uv_layers.new(name='uv').data.foreach_set('uv',[0,0,1,0,1,1,0,1]);return o
def yaz(s,loc,sz,rot,m):
    c=bpy.data.curves.new('y',type='FONT');c.body=s;c.font=fnt;c.size=sz;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.002;o=bpy.data.objects.new('yazi',c);C.objects.link(o);o.location=loc;o.rotation_euler=rot;c.materials.append(m);return o
SIDE=-1 # harfler ve levha yoldan gelene bakar: kamera güneye bakarken kuzey yüzü
def yay(t):t=math.radians(t);return(YL-2.83*(1-math.cos(t)),3.25+3.83*math.sin(t))
BAY=[]
for li,x in enumerate(LX):
    v,f=join([tube([(x,YL,0),(x,YL,.03)],.15,20),tube([(x,YL,.02),(x,YL,3.22)],.08,24),tube([(x,YL,3.22),(x,YL,3.27)],[.08,.04],24),tube([(x,*yay(t)) for t in np.linspace(0,75,26)],np.linspace(.040,.024,26),12)]);road0(smo(mesh_('direk',v,f,dark)))
    y1,z1=yay(75);dy,dz=-math.cos(math.radians(18)),math.sin(math.radians(18));T=np.linspace(0,1,14);hv=[];hf=[]
    for t in T:
        w=.095*math.sin(math.pi*min(1,.12+t*.88))**.55+.004;hh=.026*(1-.5*t)+.004;c=np.array([x,y1+dy*.62*t,z1+dz*.62*t])
        for j in range(12):a=2*math.pi*j/12;hv.append(tuple(c+[w*math.cos(a),-dz*hh*math.sin(a)*-1*0,hh*math.sin(a)]))
    for i in range(13):
        for j in range(12):hf.append((i*12+j,i*12+(j+1)%12,(i+1)*12+(j+1)%12,(i+1)*12+j))
    hf+=[tuple(range(12)),tuple(range(156,168))];road0(smo(mesh_('kafa',hv,hf,dark)))
    p=lambda t,u:(x+u,y1+dy*.62*t,z1+dz*.62*t-.030);o=road0(mesh_('led',[p(.18,-.055),p(.18,.055),p(.78,.05),p(.78,-.05)],[(0,1,2,3)],led))
    if NIGHT:
        l=bpy.data.lights.new('led','AREA');l.shape='RECTANGLE';l.size=.16;l.size_y=.45;l.energy=gf('ledw',850);l.color=(.84,.92,1);l.spread=math.radians(150);o=bpy.data.objects.new('ledl',l);C.objects.link(o);o.location=(x,y1+dy*.3,z1+dz*.3-.05);o.rotation_euler=(math.radians(8),0,0);road0(o)
    for sd,rz_ in((1,math.pi/2),(-1,-math.pi/2)): # direkteki dikey yazı
        for i,h in enumerate('KADIKÖY BELEDİYESİ'):
            if h!=' ':
                o=yaz(h,(x+sd*.081,YL,3.02-i*.098),.085,(math.pi/2,0,rz_),wht);road0(o)
    if li%2==0: # ferforje kol, kuş, asılı levha
        z=3.0;y0=YL-.07;P=[tube([(x,y0,z),(x,y0-1.02,z)],.012,8),tube([(x,y0-1.0,z),(x,y0-1.12,z)],[.022,.001],8)]
        sc=[(x,y0-.05-.20*(1-t)*1.0*math.cos(t*7)-.20,z+.17-.13*(1-t*.7)*math.sin(t*7)*1.0-.0) for t in np.linspace(0,1,40)];P.append(tube(sc,.008,6));P.append(tube([(x,y0,z+.34),(x,y0-.18,z+.30),(x,y0-.40,z+.12),(x,y0-.52,z)],.009,6));P+=[tube([(x,y0-a,z),(x,y0-a,z-.09)],.005,5) for a in(.24,.86)];v,f=join(P);road0(smo(mesh_('kol',v,f,blk)))
        w_,h_=.80,.60;v,f=boxg(x-.018,x+.018,y0-.55-w_/2,y0-.55+w_/2,z-.09-h_,z-.09);road0(mesh_('levha',v,f,blk));lv=img('levha','levha.png')
        road0(quad('levha_k',(x+.0195,y0-.55-w_/2,z-.09-h_),(0,w_,0),(0,0,h_),lv));road0(quad('levha_g',(x-.0195,y0-.55+w_/2,z-.09-h_),(0,-w_,0),(0,0,h_),lv))
        kus=[elg((x,y0-.78,z+.105),(.035,.085,.045),14,10),elg((x,y0-.865,z+.165),(.027,.034,.029),12,8),tube([(x,y0-.89,z+.165),(x,y0-.945,z+.155)],[.011,.001],6),tube([(x,y0-.71,z+.09),(x,y0-.58,z+.055)],[.024,.006],6),tube([(x-.01,y0-.78,z+.07),(x-.01,y0-.78,z)],.004,5),tube([(x+.01,y0-.78,z+.07),(x+.01,y0-.78,z)],.004,5)];v,f=join(kus);road0(smo(mesh_('kus',v,f,blk),60))
    else: # bayrak: 45° eğik küçük direk
        z=3.08;p0=np.array([x,YL-.07,z]);dv=np.array([0,-math.sin(math.radians(45)),math.cos(math.radians(45))]);v,f=join([tube([p0,p0+dv*1.35],.013,8),elg(tuple(p0+dv*1.37),(.022,.022,.022),10,8)]);road0(smo(mesh_('bdirek',v,f,mat('krom',(.6,.6,.62),.3,Metallic=.9))));BAY.append((p0+dv*1.32,dv))
# bayrak kumaşı: kare kare dalgalanır (döngüyle uyumlu)
fm=yap('bayrak_k',(1,1,1),(1,1,1),.6,.0);q=G(fm);t_=q.n('TexImage',{0:q.n('UVMap').outputs[0]});t_.image=bpy.data.images.load(D+'/bayrak.png');q.set('Base Color',q.mix(0. if DAY else .3,t_.outputs[0],(0,0,0)));nu,nv=30,18
o=npm('bayrak',np.zeros(((nu+1)*(nv+1),3)),[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)],fm,True,c=np.zeros((nu+1)*(nv+1)));uv=[]
for p in o.data.polygons:
    for l_ in p.loop_indices:vi=o.data.loops[l_].vertex_index;uv+=[(vi%(nu+1))/nu,1-(vi//(nu+1))/nv]
o.data.uv_layers.new(name='uv').data.foreach_set('uv',uv);FL=[road0(o)];q=o.copy();q.data=o.data;q.location.x=L0/2;C.objects.link(q);road0(q);q_=None
def bayrak(n):
    """hafif rüzgâr: uçkur direğe bağlı, kumaş aşağı sarkarak dalgalanır"""
    t=2*math.pi*n/NF*2;P0,dv=BAY[0];g_=.62;V=[];k_=min(max((n-NF+120)/120,0),1);ek=.8*math.pi*k_*k_*(3-2*k_) # 12,6 tur son 120 karede 13'e tamamlanır, yoksa bayrak başa dönerken atlıyor
    for j in range(nv+1):
        for i in range(nu+1):
            u=i/nu;w=j/nv;a=P0-dv*w*g_;s_=u*g_*1.5;ph=u*6.5+w*1.2-t*9;am=.085*u**.8*(1+.25*math.sin(t*2+1));V.append(tuple(a+np.array([-(s_*.80)*1.0,-.10*s_+am*math.sin(ph)*.9,-.52*s_-.10*s_*s_+am*.30*math.cos(ph*.7-ek)])))
    FL[0].data.vertices.foreach_set('co',np.array(V,'f4').ravel());FL[0].data.update()
uy=img('uyari','uyari.png',.5);x=26.4;n=28;v=[(x+.21*math.cos(2*math.pi*i/n),YF-.032,.80+.30*math.sin(2*math.pi*i/n)) for i in range(n)];o=mesh_('uyari',v,[tuple(range(n))],uy);o.data.uv_layers.new(name='uv').data.foreach_set('uv',sum([[.5+.5*math.cos(2*math.pi*i/n),.5+.5*math.sin(2*math.pi*i/n)] for i in range(n)],[]));road(o)
# ------------------------------------------------ dere
sm=mat('su',(.2,.15,.09),.05,Specular_IOR_Level=.5);q=G(sm);cv,s=per(q,(1,1,1));Y=s[1];kum=nz(q,cv,.32,5.,.6);kiyi=q.m('MAXIMUM',q.step(Y,YK-2.4,YK-.2),q.step(Y,4.6,3.0));kx=q.m('ADD',kum,q.m('MULTIPLY',kiyi,.30));ks_=q.step(kx,.665,.69)
wv=[];mp=q.n('Mapping',{0:cv});mp.inputs['Scale'].default_value=(1.,1.,1.)
for i in range(2):wv.append(q.n('TexNoise',{'Vector':mp.outputs[0],'Scale':2.6,'Detail':5.,'Roughness':.6},noise_dimensions='4D'))
WM=q.n('Value');mx=q.n('Mix',{0:WM.outputs[0],2:wv[0].outputs[0],3:wv[1].outputs[0]},data_type='FLOAT').outputs[0]
kd=1. if DAY else .5;q.set('Base Color',q.mix(ks_,q.mix(q.step(kx,.35,.62),dim((.045,.037,.020),kd),dim((.17,.125,.07),kd)),q.mix(nz(q,cv,4.,6.),dim((.36,.28,.19),kd),dim((.50,.40,.28),kd))))
q.set('Roughness',q.m('ADD',.045,q.m('MULTIPLY',ks_,.8)));q.bump(q.m('MULTIPLY',mx,q.m('SUBTRACT',1.,ks_)),.55,.10)
road(npm('su',[(0,2.8,WZ),(L,2.8,WZ),(L,YK,WZ),(0,YK,WZ)],[(0,1,2,3)],sm))
dw=mat('duvar',(.3,.26,.22),.9);q=G(dw);cv,s=per(q);Z=s[2];X=s[0];an=q.m('DIVIDE',X,L/(2*math.pi));lk=q.n('CombineXYZ',{0:q.m('MULTIPLY',q.m('COSINE',an),L/2),1:q.m('MULTIPLY',q.m('SINE',an),L/2),2:q.m('MULTIPLY',Z,.10)}).outputs[0];ak=nz(q,lk,3.4,4.,.65)
top=q.step(Z,WZ+.2,FZ);kir=q.m('MULTIPLY',q.step(ak,.44,.66),q.m('ADD',.35,q.m('MULTIPLY',top,.6)));base=q.mix(nz(q,cv,2.2,6.),dim((.23,.195,.16),k),dim((.34,.295,.245),k));base=q.mix(kir,base,dim((.075,.062,.05),k));base=q.mix(q.m('MULTIPLY',q.step(Z,WZ+.55,WZ+.05),.7),base,dim((.13,.10,.06),k))
jn=q.step(q.m('ABSOLUTE',q.m('SUBTRACT',q.m('FRACT',q.m('DIVIDE',X,L/48)),.5)),.4955,.4985);base=q.mix(q.m('MULTIPLY',jn,.7),base,dim((.05,.045,.04),k));q.set('Base Color',base);q.bump(q.m('SUBTRACT',nz(q,cv,16.,5.),q.m('MULTIPLY',jn,.8)),.4,.02)
v,f=boxg(0,L,YK,YK+.35,WZ-.5,FZ+.06);road(mesh_('duvar',v,f,dw))
v,f=join([cylg((x,YK-.012,WZ+z),(x,YK+.02,WZ+z),.045,12) for x,z in((4.1,1.0),(11.6,1.25),(19.2,.95),(26.4,1.2),(34.,1.1),(41.3,.9),(49.,1.2),(56.2,1.05))]);road0(mesh_('barbakan',v,f,mat('delik',(.01,.01,.01),1.)))
v,f=join([boxg(x-.02,x+.42,YK-.13,YK-.10,z,z+.03) for x in(21.9,) for z in np.arange(WZ+.3,FZ,.3)]+[boxg(x-.02,x+.02,YK-.13,YK+.02,WZ+.2,FZ+.5) for x in(21.9,22.3)]);road(mesh_('merdiven',v,f,mat('pas',(.05,.035,.025),.7)))
b=L0/30;P=[boxg(i*b-.03,i*b+.03,YK+.12,YK+.18,FZ,FZ+1.02) for i in range(30)]+[boxg(i*b+j*b/14-.015,i*b+j*b/14+.015,YK+.142,YK+.158,FZ+.12,FZ+.92) for i in range(30) for j in range(1,14)]+[boxg(-.03,L0-.03,YK+.13,YK+.17,FZ+z,FZ+z+.04) for z in(.10,.90)];v,f=join(P);road0(mesh_('cit2',v,f,steel))
# ------------------------------------------------ karşı kıyı: çiçeklik, beyaz döşeme, yapı, Termal yolu, çınarlar
RY0,RY1=43.,52.;cim=mat('cimen',(.06,.09,.02),1.);q=G(cim);cv,s=per(q);kk=1. if DAY else .6;q.set('Base Color',q.mix(nz(q,cv,1.2,8.,.7),dim((.05,.085,.018),kk),dim((.17,.19,.06),kk)));q.bump(nz(q,cv,25.,4.),1.,.05)
road(npm('karsi',[(0,YK+.3,FZ),(L,YK+.3,FZ),(L,230,FZ),(0,230,FZ)],[(0,1,2,3)],cim))
cak=mat('cakil',(.5,.48,.45),.95);q=G(cak);cv,s=per(q);q.set('Base Color',q.mix(nz(q,cv,30.,4.),dim((.42,.40,.37),kk),dim((.62,.60,.56),kk)));road(npm('cakil',[(31.,19.6,FZ+.012),(49.,19.6,FZ+.012),(49.,31.5,FZ+.012),(31.,31.5,FZ+.012)],[(0,1,2,3)],cak))
asf=mat('asfalt2',(.10,.10,.10),.8 if not WET else .2);road(npm('termal',[(0,RY0,FZ+.02),(L,RY0,FZ+.02),(L,RY1,FZ+.02),(0,RY1,FZ+.02)],[(0,1,2,3)],asf));v,f=join([boxg(0,L,RY0-.25,RY0,FZ-.1,FZ+.16),boxg(0,L,RY1,RY1+.25,FZ-.1,FZ+.16)]);road(mesh_('bordur3',v,f,con))
sr=mat('serit',(.7,.7,.66),.6);v,f=join([boxg(i*L/20,i*L/20+2.6,(RY0+RY1)/2-.06,(RY0+RY1)/2+.06,FZ+.02,FZ+.026) for i in range(20)]+[boxg(0,L,y-.06,y+.06,FZ+.02,FZ+.026) for y in(RY0+.45,RY1-.45)]);road(mesh_('serit',v,f,sr))
M_sar=yap('sari_cit',(.42,.32,.012),(.72,.58,.03),.5,.3);M_yes=yap('yesil_cit',(.03,.07,.012),(.10,.19,.03),.4,.3);M_mor=yap('mor_cit',(.05,.010,.022),(.13,.024,.045),.5,.25);M_kz=yap('kizil_cit',(.10,.035,.02),(.22,.09,.04),.5,.25)
for nm,x0,x1,y0,y1,h,m,d,lf,rf in(('mor',2.,27.,20.2,21.7,.50,M_mor,420,.06,.12),('yesil',1.,28.,22.6,23.8,.62,M_yes,360,.065,.10),('sari',49.6,59.4,20.6,23.4,.72,M_sar,360,.065,.14),('sari2',3.,29.,25.6,27.6,.74,M_sar,300,.07,.14),('yesil2',30.,49.,33.4,35.,.85,M_yes,200,.08,.12),('kizil',26.6,31.,20.4,24.6,1.25,M_kz,330,.07,.25),('yesil3',32.6,41.,19.5,20.0,.42,M_yes,420,.05,.22),('mor2',50.,59.,25.4,27.,.6,M_mor,300,.065,.12),('kizil2',20.,28.,32.,35.4,1.5,M_kz,200,.085,.3)):bput(nm,B_.hedge(x0,x1,y0,y1,FZ,h,R,d,lf,rf),m)
# sık gül çalıları ve küçük ağaç: yapının güney yanını kapatır
wh=mat('panel',dim((.80,.81,.80),1. if not NIGHT else .7),.55);q=G(wh);X=q.n('SeparateXYZ',{0:q.n('TexCoord').outputs[3]}).outputs[0];q.bump(q.step(q.m('ABSOLUTE',q.m('SUBTRACT',q.m('FRACT',q.m('MULTIPLY',X,1.)),.5)),.485,.5),.5,.01)
rf_=mat('cati',(.035,.034,.036),.45,Metallic=.4);q=G(rf_);X=q.n('SeparateXYZ',{0:q.n('TexCoord').outputs[3]}).outputs[0];q.bump(q.m('SINE',q.m('MULTIPLY',X,2*math.pi/.25)),.6,.03);cam_=mat('cam',(.02,.025,.03),.08) if not NIGHT else emis('cam',(1,.72,.40),gf('cam',1.1));cer=mat('cerceve',(.85,.85,.84),.4)
bx0,bx1,by0,by1,H1,H2=33.6,42.6,23.4,28.6,FZ+2.75,FZ+3.85;ym=(by0+by1)/2;v,f=boxg(bx0,bx1,by0,by1,FZ,H1);road(mesh_('yapi',v,f,wh));road(mesh_('kalkan',[(x,y,z) for x in(bx0,bx1) for y,z in((by0,H1),(by1,H1),(ym,H2))],[(0,1,2),(3,5,4)],mat('kalkan',(.05,.05,.053),.6)))
ov=.35;zr=lambda y:H2+.05-(H2-H1)/((by1-by0)/2)*abs(y-ym);v=[(x,y,zr(y)+t) for t in(0,.07) for x in(bx0-ov,bx1+ov) for y in(by0-ov,ym,by1+ov)];road(mesh_('cati',v,[(6,9,10,7),(7,10,11,8),(0,1,4,3),(1,2,5,4),(0,3,9,6),(2,8,11,5),(0,6,7,1),(1,7,8,2),(3,4,10,9),(4,5,11,10)],rf_))
P=[];Q=[]
for x in(34.6,37.0,40.9):Q.append(boxg(x-.62,x+.62,by0-.03,by0+.01,FZ+.95,FZ+2.15));P+=[boxg(x-.55,x-.03,by0-.045,by0-.031,FZ+1.02,FZ+2.08),boxg(x+.03,x+.55,by0-.045,by0-.031,FZ+1.02,FZ+2.08)]
Q.append(boxg(38.5,39.5,by0-.03,by0+.01,FZ,FZ+2.15));P.append(boxg(38.62,39.38,by0-.045,by0-.031,FZ+1.0,FZ+2.05))
for y in(24.6,27.2):Q.append(boxg(bx1-.01,bx1+.03,y-.5,y+.5,FZ+.95,FZ+2.15));P.append(boxg(bx1+.031,bx1+.045,y-.43,y+.43,FZ+1.02,FZ+2.08))
v,f=join(Q);road(mesh_('cerceve',v,f,cer));v,f=join(P);road(mesh_('camlar',v,f,cam_));v,f=join([boxg(35.7,36.4,by0-.32,by0-.02,FZ+1.9,FZ+2.4)]);road(bev(mesh_('klima',v,f,cer),.03))
P=[]
for x,y in((35.,21.8),(37.6,21.6),(40.4,22.)):
    P+=[boxg(x-.4,x+.4,y-.4,y+.4,FZ+.70,FZ+.74),cylg((x,y,FZ),(x,y,FZ+.7),.03,8),cylg((x,y,FZ),(x,y,FZ+.03),.24,14)]
    for dx in(-.68,.68):P+=[boxg(x+dx-.2,x+dx+.2,y-.2,y+.2,FZ+.42,FZ+.46),boxg(x+dx*1.28-.02,x+dx*1.28+.02,y-.2,y+.2,FZ+.42,FZ+.86)]+[cylg((x+dx+a,y+b_,FZ),(x+dx+a,y+b_,FZ+.44),.014,6) for a in(-.17,.17) for b_ in(-.17,.17)]
v,f=join(P);road(mesh_('masa',v,f,mat('masa',(.03,.03,.035),.5)))
# ağaçlar
bark=mat('kabuk',(.13,.10,.075),.95);q=G(bark);tc=q.n('TexCoord').outputs[3];q.set('Base Color',q.mix(nz(q,tc,3.,6.),dim((.07,.055,.04),kk),dim((.24,.20,.15),kk)))
M_ag=[yap('cinar%d'%i,a,b,.5,.35) for i,(a,b) in enumerate((((.030,.062,.014),(.135,.215,.042)),((.040,.074,.016),(.170,.245,.050)),((.026,.052,.014),(.105,.175,.040))))]
TT=[B_.tree(21+i,H=h,W=w,trunk=.26,base=bs,n=nn,nl=300,leaf=lf,shape=sh) for i,(h,w,bs,nn,lf,sh) in enumerate(((14.5,7.2,.20,84,.24,'cinar'),(16.5,6.2,.16,84,.24,'cinar'),(12.,6.6,.22,64,.23,'cinar'),(17.5,5.0,.10,84,.22,'kavak'),(5.2,4.4,.16,44,.13,'cinar')))]
TM=[]
for i,((bv,bf),Q) in enumerate(TT):a=mesh_('govde%d'%i,bv,bf,bark,True);b=npm('tac%d'%i,Q[0],Q[1],M_ag[i%3],False,c=Q[2]);a.hide_render=b.hide_render=True;TM.append((a.data,b.data))
def agac(i,x,y,s,rz_):
    for me in TM[i]:o=bpy.data.objects.new('agac',me);C.objects.link(o);o.location=(x,y,FZ-.1);o.scale=(s,s,s*R.uniform(.92,1.08));o.rotation_euler[2]=rz_;road(o)
for i,x,y,s in((1,31.6,40.8,.95),(0,36.4,40.9,.95),(3,41.4,40.3,.95),(2,46.,41.,1.05),(0,51.6,40.8,1.0),(1,34.,55.5,.95),(2,41.8,56.,1.05),(0,49.9,55.2,1.0),(3,54.4,56.4,.85)):agac(i,x+R.uniform(-.5,.5),y,s,R.uniform(0,6.28))
for x,y,s in((46.6,26.2,.92),(29.6,29.6,1.),(44.8,30.6,.8),(24.3,37.6,.7),(9.4,37.9,.62),(16.,38.6,.72),(3.,54.6,.7),(12.,55.6,.6),(20.,54.4,.7),(26.,57.,.9),(7.,66.,.8),(16.5,70.,.8),(25.,80.,1.),(1.,84.,1.)):agac(4,x,y,s,R.uniform(0,6.28))
for i in range(52):agac(rn.choice((0,2,4,4)),i*L/52+R.uniform(-1,1),R.uniform(150,215),R.uniform(.42,.62),R.uniform(0,6.28))
YB.karsi(globals())
# yol lambaları (sarı) ve evler
gal=mat('galvaniz',(.42,.44,.45),.45,Metallic=.6);sod=emis('sodyum',(1,.56,.16),gf('sod',140)) if NIGHT else mat('sodyum',(.7,.68,.6),.3)
for x,y,dr in((6.0,RY0-.9,1),(6.0+L0/4,RY1+.9,-1),(6.0+L0/2,RY0-.9,1),(6.0+3*L0/4,RY1+.9,-1)):
    h=8.6;v,f=join([tube([(x,y,FZ),(x,y,FZ+h)],[.10,.055],12),tube([(x,y,FZ+h-.1),(x,y+dr*.5,FZ+h+.28),(x,y+dr*1.7,FZ+h+.42)],[.04,.035,.03],8),elg((x,y+dr*2.,FZ+h+.44),(.16,.40,.085),14,8)]);road0(smo(mesh_('ydirek',v,f,gal)));v,f=elg((x,y+dr*2.05,FZ+h+.385),(.13,.30,.055),12,8);road0(mesh_('yampul',v,f,sod))
    if NIGHT:
        l=bpy.data.lights.new('sod','AREA');l.shape='RECTANGLE';l.size=.5;l.size_y=.3;l.energy=gf('sodw',8000);l.color=(1,.54,.17);l.spread=math.radians(168);o=bpy.data.objects.new('sodl',l);C.objects.link(o);o.location=(x,y+dr*2.05,FZ+h+.30);road0(o)
hv=[mat('ev%d'%i,dim(c,kk),.9) for i,c in enumerate(((.62,.55,.44),(.66,.62,.56),(.55,.40,.28)))];kir_=mat('kiremit',dim((.36,.13,.07),kk),.9);cm2=emis('cam2',(1,.70,.36),gf('cam2',1.6)) if NIGHT else mat('cam2',(.05,.06,.07),.1)
for i,(x,y,w,dp,h) in enumerate(((9.,128.,10.,9.,5.8),(25.,140.,9.,8.,5.6),(40.,96.,9.,8.,5.8),(55.,122.,10.,9.,5.8))):
    v,f=boxg(x-w/2,x+w/2,y,y+dp,FZ,FZ+h);road(mesh_('ev',v,f,hv[i%3]));z=FZ+h;road(mesh_('dam',[(x-w/2-.5,y-.5,z),(x+w/2+.5,y-.5,z),(x+w/2+.5,y+dp+.5,z),(x-w/2-.5,y+dp+.5,z),(x-w/4,y+dp/2,z+1.9),(x+w/4,y+dp/2,z+1.9)],[(0,1,5,4),(2,3,4,5),(0,4,3),(1,2,5),(0,3,2,1)],kir_));P=[boxg(x-w/2+1.1+j*2.1,x-w/2+2.1+j*2.1,y-.04,y+.02,FZ+1.+fl*2.9,FZ+2.3+fl*2.9) for j in range(int((w-1)/2.1)) for fl in range(int(h//2.9)) if not NIGHT or rn.random()<.55]
    if P:v,f=join(P);road(mesh_('evcam',v,f,cm2))
# ------------------------------------------------ arabalar (Termal yolu): kesitten gövde
def araba(kind,c):
    """uzunluk ~4.3 m, +x öne bakar"""
    P=dict(sedan=[(-2.15,.55,.92),(-1.95,.42,1.02),(-1.35,.38,1.06),(-.75,.36,1.45),(.15,.36,1.47),(.95,.38,1.02),(1.75,.42,.90),(2.12,.50,.72)],hb=[(-1.95,.50,1.0),(-1.85,.40,1.25),(-1.45,.38,1.50),(-.6,.36,1.54),(.2,.36,1.50),(.95,.38,1.05),(1.65,.42,.92),(1.98,.50,.74)])[kind];v=[];f=[];e=bpy.data.objects.new('araba',None);C.objects.link(e);pt=mat('kaporta',c,.25,Metallic=.3,Coat_Weight=.6);n=9
    for x,zb,zt in P:
        w=.86 if abs(x)<1.7 else .78
        for i in range(n):
            t=i/(n-1);z=zb+(zt-zb)*t;belt=.95;q_=w*(1-.06*(1-t)) if z<belt else w-(z-belt)*.42;v.append((x,-q_,z))
        for i in range(n)[::-1]:
            t=i/(n-1);z=zb+(zt-zb)*t;belt=.95;q_=w*(1-.06*(1-t)) if z<belt else w-(z-belt)*.42;v.append((x,q_,z))
    m_=2*n
    for i in range(len(P)-1):
        for j in range(m_):f.append((i*m_+j,i*m_+(j+1)%m_,(i+1)*m_+(j+1)%m_,(i+1)*m_+j))
    f+=[tuple(range(m_)),tuple(range((len(P)-1)*m_,len(P)*m_))[::-1]];o=smo(mesh_('kas',v,f,pt),50);o.parent=e
    gl=mat('acam',(.01,.012,.015),.05,Coat_Weight=.5);z0,z1=1.0,1.40;xs_=(-1.25,-.72,.12,.78) if kind=='sedan' else (-1.75,-1.45,.15,.80);V=[]
    for sg in(-1,1):
        for a,b_ in((0,.5),(.5,1)):
            xa,xb=xs_[0]+(xs_[3]-xs_[0])*a,xs_[0]+(xs_[3]-xs_[0])*b_;ta,tb=xs_[1]+(xs_[2]-xs_[1])*a,xs_[1]+(xs_[2]-xs_[1])*b_;y=lambda z:sg*(.86-(z-.95)*.42+.012);V.append(([(xa+.05,y(z0),z0),(xb-.05,y(z0),z0),(tb-.04,y(z1),z1),(ta+.04,y(z1),z1)],[(0,1,2,3)]))
    a,b_=P[4],P[5];V.append(([(b_[0]-.02,-.74,b_[2]+.03),(b_[0]-.02,.74,b_[2]+.03),(a[0]+.08,.60,a[2]-.02),(a[0]+.08,-.60,a[2]-.02)],[(0,1,2,3)]));V[-1]=([(x+.03,y,z+.02) for x,y,z in V[-1][0]],V[-1][1]);v,f=join(V);o=mesh_('kcam',v,f,gl);o.parent=e
    tyre=mat('lastik',(.012,.012,.012),.8);v,f=join([cylg((x,sg*.70,.32),(x,sg*.88,.32),.32,20) for x in(-1.30,1.32) for sg in(-1,1)]);o=smo(mesh_('tek',v,f,tyre));o.parent=e;v,f=join([cylg((x,sg*.86,.32),(x,sg*.89,.32),.20,14) for x in(-1.30,1.32) for sg in(-1,1)]);o=mesh_('jant',v,f,gal);o.parent=e
    hd=emis('far',(1,.95,.85),gf('far',70)) if NIGHT else mat('far',(.8,.8,.8),.1);rd=emis('stop',(1,.03,.02),gf('stop',14)) if NIGHT else mat('stop',(.35,.01,.01),.2);fx,rx_=P[-1][0],P[0][0]
    v,f=join([boxg(fx-.10,fx+.01,sg*.60-.15,sg*.60+.15,.60,.72) for sg in(-1,1)]);o=mesh_('farlar',v,f,hd);o.parent=e;v,f=join([boxg(rx_-.01,rx_+.08,sg*.62-.13,sg*.62+.13,.72,.88) for sg in(-1,1)]);o=mesh_('stoplar',v,f,rd);o.parent=e
    if NIGHT:
        l=bpy.data.lights.new('farl','SPOT');l.energy=gf('farw',900);l.color=(1,.94,.84);l.spot_size=math.radians(56);l.spot_blend=.7;l.shadow_soft_size=.1;o=bpy.data.objects.new('farl',l);C.objects.link(o);o.location=(fx+.05,0,.66);o.rotation_euler=(math.pi/2-.07,0,-math.pi/2);o.parent=e
    return e
# (yön, şerit y, hız m/sn, kamera önünden geçtiği an 0-1)
ARB=[(araba('hb',(.60,.62,.64)),1,RY0+2.3,12.5,gf('a1',.22)),(araba('sedan',(.05,.06,.075)),-1,RY1-2.3,13.5,gf('a2',.55)),(araba('hb',(.45,.03,.03)),1,RY0+2.3,11.8,gf('a3',.80)),(araba('sedan',(.66,.66,.64)),-1,RY1-2.3,12.2,gf('a4',.98))]
ARB=[(e,yn,y,v,ph/2) for e,yn,y,v,ph in ARB]+[(araba(k_,c_),yn,RY0+2.3 if yn>0 else RY1-2.3,v,ph) for k_,c_,yn,v,ph in(('sedan',(.10,.14,.30),1,12.,.60),('hb',(.75,.74,.70),-1,13.,.72),('sedan',(.30,.31,.33),1,12.8,.87))]
PK=[]
for c_,x_ in(((.55,.10,.05),71.),((.70,.70,.68),88.),((.12,.13,.15),109.),((.62,.62,.6),6.),((.10,.16,.30),12.4),((.30,.32,.34),24.5),((.50,.06,.04),56.)):
    q=araba('hb' if x_<20 else 'sedan',c_);q.location=(x_,RY0+.35-1.3,FZ+.02);q.rotation_euler[2]=math.pi;PK.append(q)
park_=araba('hb',(.30,.34,.40));park_.location=(47.6,38.2,FZ+.02);park_.rotation_euler[2]=math.pi
def duran(e):
    # duran arabalar: farları kapalı, yolla birlikte kayar
    for o in list(e.children):
        if o.type=='LIGHT':bpy.data.objects.remove(o);continue
        for i,m_ in enumerate(o.data.materials):
            if NIGHT and m_.name.startswith(('far','stop')):o.data.materials[i]=mat('sonuk',(.25,.1,.1) if m_.name.startswith('stop') else (.5,.5,.5),.2)
    e.parent=ROAD
    for k in range(-4 if UZAK else -2,1 if UZAK else 2):
        if not k:continue
        q=e.copy();q.location.x+=k*L;C.objects.link(q);q.parent=ROAD
        for o in e.children:p=o.copy();C.objects.link(p);p.parent=q
for e in PK+[park_]:duran(e)
def arabalar(n):
    for e,yn,y,v,ph in ARB:
        t=((n/NF-ph+.5)%1-.5)*NF*CYC/40/2.77;hz=yn*v-(0 if AN_ else YON*2.77);x=XC-gf('abak',45)+hz*t+(0 if AN_ else YON*L*n/NF);dx=yn*v*CYC/40/2.77;e.location=(x,y,FZ+.02)
        if not AN_: # kare içi hareket eğrisi (bulanıklık için)
            if not e.animation_data:dogru(e,0,lambda n:0.)
            fc=egri(e)[0];fc.keyframe_points[0].co=(n-1,x-dx);fc.keyframe_points[1].co=(n+1,x+dx);fc.update()
        e.rotation_euler[2]=0 if yn>0 else math.pi
# ------------------------------------------------ uzak: yeşil tepe ve mavi dağlar (güneyden batıya)
haze=(.010,.014,.022) if NIGHT else (.42,.58,.80) if DAY else (.50,.55,.58)
def serit(nm,d,e0,seed,c,kz,det):
    """kameradan d uzaklıkta, az: güneyden batıya açı; e0(az): sırt yüksekliği (derece)"""
    v=[];f=[];N=360;nj=8
    for i in range(N+1):
        az=-40+200*i/N;a=math.radians(az);h=d*math.tan(math.radians(max(.15,e0(az)+det*(noise.noise(Vector((az*.55,seed,0)))*.5+noise.noise(Vector((az*1.7,seed,3)))*.22+noise.noise(Vector((az*5.,seed,5)))*.07))))
        for j in range(nj+1):t=j/nj;dd=d*(1+.35*t);v.append((-math.cos(a)*dd,math.sin(a)*dd,-3+(h+3)*math.sin(t*math.pi/2)))
    for i in range(N):
        for j in range(nj):a=i*(nj+1)+j;f.append((a,a+nj+1,a+nj+2,a+1))
    m=mat(nm,dim(c,1-kz),1.);b=m.node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=(*haze,1);b.inputs['Emission Strength'].default_value=kz*(1. if DAY else .8 if WET else 1.);q=G(m);n_=nz(q,q.n('TexCoord').outputs[3],.03 if d<2000 else .0025,9.,.68);q.set('Base Color',q.mix(q.step(n_,.40,.60),dim(c,(1-kz)*.55),dim(c,(1-kz)*1.5)));o=mesh_(nm,v,f,m,True);return o
gs=lambda az,c,w,h:h*math.exp(-((az-c)/w)**2)
serit('dag3',9000,lambda a:4.1+gs(a,28,9,1.2)+gs(a,45,7,1.9)+gs(a,57,7,1.2)+gs(a,8,8,.8),3,(.05,.08,.04),.60 if DAY else .74 if WET else .6,1.5);serit('dag2',6000,lambda a:3.0+gs(a,38,6,2.1)+gs(a,53,6,1.5),8,(.05,.085,.035),.38 if DAY else .55 if WET else .35,1.3);serit('tepe',900,lambda a:1.1+gs(a,66,12,4.2)+gs(a,95,20,2.4),13,(.055,.095,.028),.12 if DAY else .34 if WET else 0,1.0)
if NIGHT: # tepelerdeki köy ışıkları
    v=[];f=[]
    for i in range(90):
        az=rn.uniform(18,75);d=880 if az>48 else 5900;el=rn.uniform(.25,1.1 if d>1000 else 1.9);a=math.radians(az);r=d*.00042*rn.uniform(.6,1.2);c=np.array([-math.cos(a)*d,math.sin(a)*d,d*math.tan(math.radians(el))]);u=np.array([math.sin(a),math.cos(a),0])*r;w=np.array([0,0,r]);k_=len(v);v+=[c-u-w,c+u-w,c+u+w,c-u+w];f.append((k_,k_+1,k_+2,k_+3))
    mesh_('koy',v,f,emis('koy',(1,.68,.34),gf('koy',3.)))
# ------------------------------------------------ yol hareketi
ROAD.location.x=gf('kay',216)*L0/1280 if AN_ else 0
RIG=bpy.data.objects.new('kamera_takimi',None);C.objects.link(RIG) # yol durur, kamera takımı (kamera, koşucular, dağlar, dolgu ışığı) ilerler: her karede yalnız birkaç nesne değişir
def bulutkay(u): # son %14'te başa kaymamış kopyaya yumuşak geçer: döngü ekinde sıçrama yok
    if not os.path.exists(LEV):return
    w=min(max((u-.86)/.14,0),1);KAY[0].outputs[0].default_value=LK*u;KAY[1].outputs[0].default_value=LK*(u-1);KAY[2].outputs[0].default_value=w*w*(3-2*w)
def egri(o):a=o.animation_data.action;return a.fcurves if hasattr(a,'fcurves') else a.layers[0].strips[0].channelbags[0].fcurves
def dogru(o,i,f):
    """o.location[i] = f(kare): doğrusal, sonsuza uzar"""
    for n in(0,1000):o.location[i]=f(n);o.keyframe_insert('location',index=i,frame=n)
    for fc in egri(o):
        fc.extrapolation='LINEAR'
        for k_ in fc.keyframe_points:k_.interpolation='LINEAR'
if not AN_:dogru(RIG,0,lambda n:YON*L*n/NF)
def ilerle(n):
    if AN_:RIG.location.x=0
for o in S.objects:
    if o.name in('dag3','dag2','tepe','koy'):o.parent=RIG
# ------------------------------------------------ gökyüzü ve ışık
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;t=w.node_tree;bg=t.nodes['Background']
class WG(G):
    def __init__(s,t):s.t=t;s.b=bg
q=WG(t);gen=q.n('TexCoord').outputs[0];sp_=q.n('SeparateXYZ',{0:gen}).outputs
def ramp(x,pts):
    ra=t.nodes.new('ShaderNodeValToRGB');t.links.new(x,ra.inputs[0]);e=ra.color_ramp.elements;e[0].position=pts[0][0];e[0].color=(*pts[0][1],1);e[1].position=pts[-1][0];e[1].color=(*pts[-1][1],1)
    for p,c in pts[1:-1]:k_=e.new(p);k_.color=(*c,1)
    return ra.outputs[0]
def bulut(sc,a,b,loc,str_=(1,1,2.6)):mp=q.n('Mapping',{0:gen});mp.inputs['Scale'].default_value=str_;mp.inputs['Location'].default_value=loc;return q.step(q.n('TexNoise',{'Vector':mp.outputs[0],'Scale':sc,'Detail':9.,'Roughness':.58,'Distortion':.15}).outputs[0],a,b)
Z=sp_[2]
if NIGHT:
    base=ramp(Z,[(0,(.040,.040,.042)),(.03,(.026,.031,.040)),(.10,(.0125,.020,.033)),(.28,(.0055,.012,.024)),(.6,(.0022,.006,.0135)),(1,(.0012,.0035,.009))]);cl=q.m('MULTIPLY',bulut(2.2,.55,.80,(3,1,0)),.35);c=q.mix(cl,base,(.020,.026,.036));st=q.n('TexVoronoi',{'Vector':gen,'Scale':190.});s1=q.m('MULTIPLY',q.step(st.outputs[0],.045,.02),q.m('POWER',q.n('SeparateXYZ',{0:st.outputs[1]}).outputs[0],6.));s1=q.m('MULTIPLY',s1,q.step(Z,.10,.45));c=q.mix(q.m('MULTIPLY',s1,.5),c,(.45,.5,.6))
elif DAY:
    base=ramp(Z,[(0,(.66,.80,.93)),(.04,(.54,.73,.93)),(.14,(.35,.59,.90)),(.38,(.18,.42,.82)),(1,(.07,.22,.62))]);el=q.m('MULTIPLY',q.step(Z,.045,.09),q.step(Z,.24,.13));m1=q.m('MULTIPLY',bulut(5.2,.555,.66,(gf('bl',4.2),2.1,0)),el);sh_=bulut(5.2,.60,.80,(gf('bl',4.2),2.1,-.10));c=q.mix(q.m('MULTIPLY',m1,.92),base,q.mix(sh_,(1.0,.99,.97),(.62,.70,.82)))
else:
    base=ramp(Z,[(0,(.62,.66,.68)),(.05,(.55,.60,.63)),(.3,(.44,.49,.53)),(1,(.36,.41,.46))]);c=q.mix(q.m('MULTIPLY',bulut(1.6,.35,.75,(2,0,0)),.75),base,(.72,.75,.77));c=q.mix(q.m('MULTIPLY',bulut(3.1,.5,.8,(7,3,0)),.35),c,(.30,.345,.385))
q.t.links.new(c,bg.inputs[0]);bg.inputs[1].default_value=gf('sky',1.25 if NIGHT else .80 if DAY else .85)
if WET:t.links.new(q.m('MULTIPLY',gf('sky',.80),q.m('ADD',1.,q.m('MULTIPLY',q.n('LightPath').outputs['Is Diffuse Ray'],gf('dol',.9)))),bg.inputs[1]) # kapalı hava: göğün gerçek parlaklığı yolu aydınlatır, görüntüde patlamaz
LEV=A.get('gok',D+'/gok_%s%s.exr'%(ISIK,'_an' if AN_ else ''))
if os.path.exists(LEV): # hacimli bulut levhası (gok.py): kamera ve yansıma ışınları görür; yön → levhadaki yer, ufka doğru pus
    yw=math.radians(gf('yaw',-40 if AN_ else -57));tv=math.tan(math.radians(gf('fov',38 if AN_ else 71))/2);ix_,iy_,iz_=sp_[0],sp_[1],sp_[2] # antrenörde 38 (kamera 37): görüntü %1 yukarı kayık, levha tepede yetmeyip çizgi çizgi uzuyordu
    il=q.m('ADD',q.m('MULTIPLY',ix_,math.sin(yw)),q.m('MULTIPLY',iy_,math.cos(yw)));yn_=q.m('ADD',q.m('MULTIPLY',ix_,math.cos(yw)),q.m('MULTIPLY',iy_,-math.sin(yw)));im_=bpy.data.images.load(LEV);im_.colorspace_settings.name='Linear Rec.709';asp_=im_.size[0]/im_.size[1]
    uu=q.m('ADD',.5,q.m('DIVIDE',yn_,q.m('MULTIPLY',il,2*tv*asp_)));vv=q.m('ADD',.5,q.m('DIVIDE',q.m('MAXIMUM',iz_,.012),q.m('MULTIPLY',il,2*tv)));LK=.044 if AN_ else .055;LK=LK/asp_ if asp_-W/Hh>2*LK else 0. # bulutlar gerçek rüzgâr hızında kayar; levha görüntüden geniş değilse durur (yol 1400x2380, antrenör 1280x1716)
    KAY=[t.nodes.new('ShaderNodeValue') for _ in range(3)] # iki kopyanın kayması ve aralarındaki geçiş (bulutkay)
    def lev(k):tl=t.nodes.new('ShaderNodeTexImage');tl.image=im_;tl.extension='EXTEND';t.links.new(q.n('CombineXYZ',{0:q.m('ADD',uu,k.outputs[0]),1:vv}).outputs[0],tl.inputs[0]);return tl.outputs[0]
    lv_=q.mix(KAY[2].outputs[0],lev(KAY[0]),lev(KAY[1]))
    on_=q.m('MULTIPLY',q.step(il,.15,.35),q.m('MULTIPLY',q.step(uu,-.6,-.1),q.step(uu,1.6,1.1)));lp=q.n('LightPath').outputs;gorur=q.m('MAXIMUM',lp['Is Camera Ray'],lp['Is Glossy Ray']);pus=q.step(iz_,.0,.10 if DAY else .13);ufk=(.60,.75,.90) if DAY else (.50,.54,.57) if WET else (.030,.032,.038);gkl=q.mix(q.m('ADD',.12,q.m('MULTIPLY',pus,.88)),ufk,lv_)
    if NIGHT:gkl=q.mix(q.m('MULTIPLY',s1,.5),gkl,(.45,.5,.6))
    gc=1/gf('gokb',1.25 if NIGHT else .80 if DAY else .80);ob=[l_.from_socket for l_ in bg.inputs[0].links][0];gk2=q.n('Mix',{0:1.,6:gkl,7:(gc,gc,gc,1)},data_type='RGBA',blend_type='MULTIPLY').outputs[2];q.t.links.new(q.mix(q.m('MULTIPLY',on_,gorur),ob,gk2),bg.inputs[0])
if DAY: # açık gölge: gerçekte ağaç, duvar ve yoldan yansıyan ışık da doldurur; yalnız mavi gökle gölge koyu ve mavi kalıyordu
    dr=q.n('LightPath').outputs['Is Diffuse Ray'];ob=bg.inputs[0].links[0].from_socket;t.links.new(q.mix(q.m('MULTIPLY',dr,gf('golr',.45)),ob,(.62,.60,.56)),bg.inputs[0]);t.links.new(q.m('MULTIPLY',gf('sky',.80),q.m('ADD',1.,q.m('MULTIPLY',dr,gf('gol',.8)))),bg.inputs[1])
sun=bpy.data.lights.new('gunes','SUN');o=bpy.data.objects.new('gunes',sun);C.objects.link(o)
def gun(az,el):a,e_=math.radians(az),math.radians(el);d=Vector((math.cos(a)*math.cos(e_),math.sin(a)*math.cos(e_),math.sin(e_)));o.rotation_euler=d.to_track_quat('Z','Y').to_euler() # az: kuzeyden batıya
if NIGHT:sun.energy=.03;sun.color=(.55,.75,1);sun.angle=.02;gun(30,45)
elif DAY:sun.energy=gf('sun',5.6);sun.color=(1,.90,.76);sun.angle=.012;gun(gf('saz',-150),gf('sel',46))
else:sun.energy=.25;sun.color=(.9,.95,1);sun.angle=.8;gun(60,50)
if NIGHT: # park tarafındaki lambaların yumuşak dolgusu
    l=bpy.data.lights.new('dolgu','AREA');l.size=6;l.energy=gf('dolgu',60);l.color=(.80,.90,1);o=bpy.data.objects.new('dolgu',l);C.objects.link(o);o.parent=RIG;o.location=(3,-13,5.5);o.rotation_euler=(Vector((0,0,1.))-o.location).to_track_quat('-Z','Y').to_euler();o.visible_glossy=False;o.visible_camera=False
# ------------------------------------------------ koşucu ve kamera
OB=[];KS_=[];KK=None;KED=None;ry=gf('ry',1.22 if AN_ else .25);yon_=0 if (YON>0 or AN_) else math.pi;kim_=A.get('kim','er,ka' if RUN else '')
def kosan(kim,x,y,faz,s_=1.):e=bpy.data.objects.new(kim,None);C.objects.link(e);e.parent=RIG;e.location=(x,y,0);e.rotation_euler[2]=yon_;e.scale=(s_,)*3;OB.extend(IN.build(dict(tis=(.38,.395,.41)) if NIGHT and kim=='er' else {},kim,faz,parent=e));KS_.append((e,x))
if MOD not in('arka','geo','sal'):
    if 'er' in kim_:kosan('er',gf('ex',.30 if AN_ else -.12),gf('ey',.05 if AN_ else .92),0)
    if 'ka' in kim_:kosan('ka',gf('kx',-.55 if AN_ else .12),gf('ky',-1.05 if AN_ else -.40),13,.935)
    if AN_ and A.get('hoca','1')=='1':
        import anb,antrenor as AT,pickle
        ts_=[None];e=bpy.data.objects.new('hoca',None);C.objects.link(e);e.location=(gf('hx',0),gf('hy',1.22),0);e.rotation_euler[2]=math.radians(gf('hr',265));R0=pickle.load(open(D+'/an.pkl','rb'))[0];hoca_e=e;import kedi;ke=bpy.data.objects.new('kedi_e',None);C.objects.link(ke);ke.location=(gf('kex',-.78),gf('key',1.30),0);ke.rotation_euler[2]=math.radians(gf('ker',285));KED=kedi.build(ke)
NC_=gf('nc',414) # koşucuların antrenörün yanından geçtiği kare
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);C.objects.link(co);S.camera=co;co.parent=RIG;yaw=math.radians(gf('yaw',-40 if AN_ else -57));fov=gf('fov',37 if AN_ else 71);tx=math.tan(math.radians(fov/2))*W/Hh;az=yaw+math.atan(gf('su',.11 if AN_ else 0)*2*tx);dd=gf('d',8.2 if AN_ else 5.);XC=-dd*math.sin(az);YC=ry-dd*math.cos(az)
if 'cx' in A:XC,YC=gf('cx',0),gf('cy',0)
co.location=(XC,YC,gf('cz',1.6 if AN_ else 1.9));co.rotation_euler=(math.pi/2,0,-yaw);c.sensor_fit='VERTICAL';c.sensor_height=24;c.angle_y=math.radians(fov);c.shift_y=gf('sh',.01 if AN_ else 0);c.clip_end=30000
if gf('fs',0)>0:c.dof.use_dof=True;c.dof.aperture_fstop=gf('fs',0);c.dof.focus_distance=gf('fd',dd)
S.render.engine='CYCLES';y=S.cycles;y.samples=SP;y.use_denoising=True;y.denoiser='OPENIMAGEDENOISE';y.use_adaptive_sampling=True;y.adaptive_threshold=.02;y.sample_clamp_indirect=4;y.max_bounces=5;y.transparent_max_bounces=4;y.use_light_tree=not AN_;y.caustics_reflective=False;y.caustics_refractive=False
S.render.use_persistent_data=True
if A.get('gpu'): # HIP / HIP-RT; ekran kartı yoksa durur, sessizce işlemciye düşmez
    pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type=A['gpu'];pr.refresh_devices();dv=[d for d in pr.devices if d.type==A['gpu']];assert dv,'ekran kartı yok'
    for d in pr.devices:d.use=d.type==A['gpu']
    if hasattr(pr,'use_hiprt'):pr.use_hiprt=A.get('rt','1')=='1'
    y.device='GPU';y.denoising_use_gpu=True;print('AYGIT',[d.name for d in dv],flush=True)
if A.get('mb','0')=='1':S.render.use_motion_blur=True;S.render.motion_blur_shutter=gf('shut',.5)
if A.get('bo'):z_=[float(x) for x in A['bo'].split(',')];S.render.use_border=True;S.render.use_crop_to_border=False;S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=z_[0],z_[1],1-z_[3],1-z_[2]
S.render.resolution_x=W;S.render.resolution_y=Hh;S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_depth='16'
f_=A.get('f','0');FR=[n for q in f_.split(',') for n in(range(*[int(x) for x in q.split(':')]) if ':' in q else [int(q)])]
if AN_ and KK is None and MOD not in('arka','geo','sal') and A.get('hoca','1')=='1':ts_=[n/60 for n in FR];KK=anb.build([AT.dur(R0,AT.poz(R0,t)) for t in ts_],ts_,parent=hoca_e,sim=os.path.exists(D+'/ceket_sim_an.npy') and os.path.exists(D+'/esofman_sim_an.npy'))
# ------------------------------------------------ katmanlar: kat = yalnız insanlar + gölgeleri (saydam), ayna = ıslak zemindeki yansımaları, geo = uzaklık ve hangi parçayla kaydığı
insan_=set(OB)|({o for o in bpy.data.objects if KK and o.parent==hoca_e})|({o for o in bpy.data.objects if o.name.startswith('k_') and KED} if KED else set())
if MOD in('kat','ayna','golge'):
    S.render.film_transparent=True;S.render.image_settings.color_mode='RGBA'
    for o in S.objects:
        if o.type=='MESH' and (o not in insan_ or MOD=='golge'):o.visible_camera=False
    if MOD=='golge': # düz gri zeminin aydınlanması: insanlı / insansız (kisi=0) oranı renkli gölgeyi verir (gölge tutucu gece lambalarında yanlış çıkıyordu)
        tt=mat('tutucu',(.4,.4,.4),1.,Specular_IOR_Level=0.);v,f=join([([(-14,-7,.002),(14,-7,.002),(14,1.55,.002),(-14,1.55,.002)],[(0,1,2,3)]),([(-14,1.545,.002),(14,1.545,.002),(14,1.545,.132),(-14,1.545,.132)],[(0,1,2,3)]),([(-14,1.545,.132),(14,1.545,.132),(14,1.70,.132),(-14,1.70,.132)],[(0,1,2,3)])]);mesh_('tutucu',v,f,tt).parent=RIG
        for o in S.objects:
            if o.name.split('.')[0] in('zemin','bordur') or (o in insan_ and A.get('kisi')=='0'):o.hide_render=True
    if MOD=='ayna':co.location.z*=-1;c.shift_y*=-1
if MOD=='geo':
    m=bpy.data.materials.new('geo');m.cycles.emission_sampling='NONE';m.use_nodes=True;t_=m.node_tree;t_.nodes.clear();q=G.__new__(G);q.t=t_;ou=t_.nodes.new('ShaderNodeOutputMaterial');em=t_.nodes.new('ShaderNodeEmission');cv,s_=per(q);cb=q.n('CombineColor',{0:q.n('CameraData').outputs['View Z Depth'],1:q.n('SeparateColor',{0:q.n('ObjectInfo').outputs['Color']}).outputs[0],2:nz(q,cv,.7,5.)});t_.links.new(cb.outputs[0],em.inputs[0]);t_.links.new(em.outputs[0],ou.inputs['Surface']);[(me.materials.clear(),me.materials.append(m)) for me in bpy.data.meshes];bg.inputs[1].default_value=0;[t.links.remove(l_) for l_ in list(bg.inputs[1].links)]
    def sinif(o):
        while o:
            if o==ROAD:return 1
            for i,a_ in enumerate(ARB):
                if o==a_[0]:return 2+i
            o=o.parent
        return 0
    for o in S.objects:k_=sinif(o);o.color=(3*k_+(1 if o.name.split('.')[0]=='zemin' else 2 if o.name.startswith('su') else 0),0,0,1) # 3·sınıf + (zemin, su)
    y.samples=1;y.use_denoising=False;y.use_adaptive_sampling=False;y.max_bounces=0;y.filter_width=.01;y.pixel_filter_type='BOX';y.sample_clamp_indirect=0;S.render.use_motion_blur=False;c.dof.use_dof=False
if MOD=='sal': # rüzgâr: her pikselin bitkiyle ne kadar salınacağı (m) ve uzaklığı
    m=bpy.data.materials.new('sal');m.cycles.emission_sampling='NONE';m.use_nodes=True;t_=m.node_tree;t_.nodes.clear();q=G.__new__(G);q.t=t_;ou=t_.nodes.new('ShaderNodeOutputMaterial');em=t_.nodes.new('ShaderNodeEmission');s_=q.n('SeparateXYZ',{0:q.n('NewGeometry').outputs[0]}).outputs;fl=q.n('SeparateColor',{0:q.n('ObjectInfo').outputs['Color']}).outputs[0];uz=q.step(s_[1],6.,8.);am=q.m('ADD',q.m('MULTIPLY',uz,q.m('MULTIPLY',q.step(s_[2],1.2,15.),.20)),q.m('MULTIPLY',q.m('SUBTRACT',1.,uz),q.m('MULTIPLY',q.step(s_[2],.05,1.5),.022)));t_.links.new(q.n('CombineColor',{0:q.m('MULTIPLY',fl,am),1:q.n('CameraData').outputs['View Z Depth'],2:0.}).outputs[0],em.inputs[0]);t_.links.new(em.outputs[0],ou.inputs['Surface']);[(me.materials.clear(),me.materials.append(m)) for me in bpy.data.meshes];bg.inputs[1].default_value=0;[t.links.remove(l_) for l_ in list(bg.inputs[1].links)]
    for o in S.objects:
        b_=any(k_ in (x.name if x else '') for x in getattr(o.data,'materials',()) or () for k_ in('sap','cinar','_cit','yap','gul','cicek','yasemin','ot','dal','kavak'));o.color=(float(b_),0,0,1)
        if o.type=='MESH' and o.users_collection:print('SAL',int(b_),o.name.split('.')[0],[x.name for x in o.data.materials if x][:3]) if o.name.count('.')==0 else None
    y.samples=4;y.use_denoising=False;y.use_adaptive_sampling=False;y.max_bounces=0;S.render.use_motion_blur=False;c.dof.use_dof=False
if A.get('png')=='1': # her kare çizilince arka planda ton eşlenip PNG olur, EXR silinir
    from concurrent.futures import ThreadPoolExecutor;import cv2;sys.argv=['x',ISIK];import post3;IS=ThreadPoolExecutor(int(A.get('is','3')));KUY=[];cv2.setNumThreads(2)
    def tonla(a,fn,n,cam):
        p=fn[:-4]+'.png';ok=cv2.imwrite(p+'.y.png',post3.tone(a,n,cam)[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,3]);assert ok and a.max()>0,fn;os.replace(p+'.y.png',p);os.remove(fn);os.remove(fn[:-4]+'.json')
S.frame_start=-5;S.frame_end=NF+5;print('KURULDU',round(time.process_time(),1),'yüz',sum(len(m.polygons) for m in bpy.data.meshes),flush=True)
for n in FR:
    fn=(OUT%n if '%' in OUT else OUT)+'.exr'
    if (os.path.exists(fn) or os.path.exists(fn[:-4]+'.png')) and '%' in OUT:continue
    if A.get('yalniz')=='araba': # görüşte araba (geceyse farı) yoksa kare gerekmez
        def gor(e):dx,dy=e.location.x-XC,e.location.y-YC;z_=dx*math.sin(yaw)+dy*math.cos(yaw);u_=dx*math.cos(yaw)-dy*math.sin(yaw);r_=z_*math.tan(math.radians(fov/2))*W/Hh;yn=1 if e.rotation_euler[2]==0 else -1;ile=(14 if NIGHT else 3);return -r_-(ile if yn>0 else 3)<u_<r_+(ile if yn<0 else 3)
        arabalar(n)
        if not any(gor(a_[0]) for a_ in ARB):continue
    t0=time.time()
    if OB:IN.setframe(OB,n)
    u=(n%NF)/NF;T=NF/60;wv[0].inputs['W'].default_value=u*T*.5+10;wv[1].inputs['W'].default_value=(u-1)*T*.5+10;WM.outputs[0].default_value=u;bulutkay(u);bayrak(n);ilerle(n);arabalar(n)
    if AN_:
        for e,x0 in KS_:e.location.x=x0+(n-NC_)*CYC/40
        if KK:anb.setf(KK,FR.index(n))
        if KED:kedi.setf(KED,n/60,kedi.bak(n/60))
    S.frame_set(n);S.render.filepath=os.path.abspath(fn);bpy.ops.render.render(write_still=True);json.dump(dict(n=n,yaw=math.degrees(yaw),cx=XC,cy=YC,cz=co.location.z,fov=fov,sh=c.shift_y,lx=LX[0]+(ROAD.location.x if AN_ else 0),yon=0 if AN_ else YON),open(fn[:-4]+'.json','w'));print('KARE',n,round(time.time()-t0,1),flush=True)
    if A.get('png')=='1':
        KUY.append(IS.submit(tonla,post3.load(fn),os.path.abspath(fn),n,dict(yaw=math.degrees(yaw),cx=XC,cy=YC,cz=co.location.z,fov=fov,sh=c.shift_y,lx=LX[0]+(ROAD.location.x if AN_ else 0),yon=0 if AN_ else YON)))
        while len(KUY)>4:KUY.pop(0).result()
if A.get('png')=='1':[k_.result() for k_ in KUY];print('BITTI',flush=True)

# Kaldırımın dibinde oturan sarman kedi: başı koşucuları izler, kuyruğunun ucu oynar. +x öne bakar, 1 birim = 1 m. kedi.py cikti: deneme karesi
import sys,os,math,numpy as np;K=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[K];sys.path.append(K+'/../k3');sys.path.append(K+'/../sk')
import bpy;from yard import *;from mathutils import Matrix,Vector
smin=lambda a,b,k:np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k)
def el(p,c,r):q=(p-np.array(c))/np.array(r);n=np.linalg.norm(q,axis=-1);return (n-1)*min(r)*np.where(n<1,1,1.)
def kap(p,a,b,ra,rb):a,b=np.array(a,float),np.array(b,float);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def yuz(fn,lo,hi,s=.0035):
    p=K+'/kedi_%s.npz'%fn.__name__ # hazır ağ varsa skimage gerekmez; biçim değişirse dosyayı sil
    if os.path.exists(p):z=np.load(p);return z['v'].astype(float),z['f']
    from skimage.measure import marching_cubes;ax=[np.arange(a,b,s) for a,b in zip(lo,hi)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1);v,f,_,_=marching_cubes(fn(g),0,spacing=(s,)*3);v=v+np.array(lo);f=f[:,::-1];np.savez_compressed(p,v=v.astype('f4'),f=f.astype('i4'));return v,f
def govde(p):
    y=np.abs(p[...,1:2]);q=np.concatenate([p[...,:1],y,p[...,2:]],-1);d=kap(p,(-.055,0,.095),(.030,0,.200),.060,.045);d=smin(d,el(p,(.046,0,.172),(.034,.040,.055)),.03);d=smin(d,kap(p,(.035,0,.205),(.052,0,.262),.038,.031),.03)
    d=smin(d,el(q,(-.050,.044,.066),(.072,.040,.066)),.025);d=smin(d,kap(q,(.052,.026,.150),(.066,.025,.020),.021,.0125),.018);d=smin(d,el(q,(.078,.025,.011),(.021,.0135,.0115)),.012);return smin(d,el(q,(.028,.056,.012),(.036,.0145,.0125)),.015)
def bas(p):
    y=np.abs(p[...,1:2]);q=np.concatenate([p[...,:1],y,p[...,2:]],-1);d=el(p,(.012,0,.030),(.043,.044,.038));d=smin(d,el(q,(.036,.018,.017),(.018,.018,.014)),.014);d=smin(d,el(p,(.050,0,.014),(.014,.014,.012)),.012);d=smin(d,kap(p,(-.004,0,-.006),(.005,0,.02),.031,.034),.02)
    k=(q-np.array((.004,.025,.058)))*np.array((2.1,1,1));e=kap(k,(0,0,0),(0,.010,.032),.0165,.0015)*.6;return smin(d,e,.008)
def kuyruk(t,T=16.):
    """yerde öne kıvrılmış kuyruk; ucu arada bir kalkar. t saniye"""
    w=2*math.pi/T;at=lambda a,s:math.exp(-(((t-a+T/2)%T-T/2)/s)**2);u=.35+.25*math.sin(w*3*t)+.9*(at(2.2,.35)+at(5.4,.4)+at(9.6,.3)+at(13.2,.4));P=[]
    for i in range(22):
        s=i/21;a=math.pi+s*2.75;r=.105+.02*s;uc=max(0,s-.55)/.45;x,y=-.030+r*math.cos(a)*1.05,-(r*math.sin(a))*-1*.92;P.append((x+.012*uc*math.sin(w*5*t),y,.016+.075*uc**1.6*max(0,u)))
    return P,[.0165*(1-.35*(i/21)**2) for i in range(22)]
def post(ad,koordinat='rest'):
    m=mat(ad,(.5,.22,.07),.75,Sheen_Weight=.5);q=G(m);r=q.n('Attribute',attribute_name='rest').outputs[1];s=q.n('SeparateXYZ',{0:r}).outputs;n=q.n('TexNoise',{'Vector':r,'Scale':26.,'Detail':3.}).outputs[0];b=q.n('Attribute',attribute_name='beyaz').outputs[2]
    st=q.step(q.m('SINE',q.m('ADD',q.m('ADD',q.m('MULTIPLY',s[2],300.),q.m('MULTIPLY',s[0],-150.)),q.m('MULTIPLY',n,9.))),.05,.75);c=q.mix(st,(.52,.24,.080),(.33,.120,.032));q.set('Base Color',q.mix(b,c,(.78,.74,.68)));ince=q.n('TexNoise',{'Vector':r,'Scale':420.,'Detail':3.}).outputs[0];q.bump(ince,.8,.003);return m
def koy(ad,v,f,m,by):
    o=mesh_(ad,v,[tuple(int(j) for j in x) for x in f],m,True);a=o.data.attributes.new('rest','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',np.asarray(v,'f4').ravel());o.data.attributes.new('beyaz','FLOAT','POINT').data.foreach_set('value',np.asarray(by(np.asarray(v)),'f4'));return o
adim=lambda x,a,b:np.clip((x-a)/(b-a),0,1)
def build(parent=None):
    m=post('kedi_tuy');e=bpy.data.objects.new('kedi',None);bpy.context.collection.objects.link(e);e.parent=parent
    v,f=yuz(govde,(-.15,-.11,-.006),(.12,.11,.31));g=koy('k_govde',v,f,m,lambda v:np.maximum(adim(v[:,0]-.35*(v[:,2]-.12)*(v[:,2]<.12),.052,.068)*(np.abs(v[:,1])<.035),adim(v[:,2],.032,.022)*(v[:,0]>.0)));g.parent=e
    h=bpy.data.objects.new('k_basm',None);bpy.context.collection.objects.link(h);h.parent=e;h.location=(.055,0,.262);v,f=yuz(bas,(-.06,-.07,-.045),(.08,.07,.11),.0025);b=koy('k_bas',v,f,m,lambda v:adim(v[:,0]+(.012-v[:,2])*.9,.040,.050)*(v[:,2]<.028));b.parent=h
    gz=mat('kedi_goz',(.35,.42,.06),.06);q=G(gz);s=q.n('SeparateXYZ',{0:q.n('TexCoord').outputs[3]}).outputs;q.set('Base Color',q.mix(q.step(q.m('ABSOLUTE',s[1]),.0024,.0016),(.45,.50,.10),(.005,.005,.005)))
    for sg in(-1,1):
        v,f=elg((0,0,0),(.0045,.0072,.0070),14,10);o=mesh_('k_goz',v,f,gz,True);o.parent=h;o.location=(.0475,sg*.0185,.0335);o.rotation_euler[2]=sg*.42
    v,f=elg((.0635,0,.0195),(.0035,.0050,.0035),10,8);o=mesh_('k_burun',v,f,mat('kedi_burun',(.35,.10,.08),.4),True);o.parent=h
    P,r=kuyruk(0);v,f=tube(P,r,10);k=koy('k_kuyruk',v,f,m,lambda v:np.repeat(np.arange(len(v))>=len(v)-30,1).astype(float));k.parent=e
    a=np.zeros((len(v),3),'f4');L=np.linspace(0,.35,22);a[:,2]=np.repeat(L,len(v)//22+1)[:len(v)];k.data.attributes['rest'].data.foreach_set('vector',a.ravel());return dict(e=e,h=h,k=k,g=g)
def setf(KD,t,bak):
    """bak: başın yana dönüşü (derece, + kedinin solu)"""
    P,r=kuyruk(t);v,_=tube(P,r,10);KD['k'].data.vertices.foreach_set('co',np.asarray(v,'f4').ravel());KD['k'].data.update();KD['h'].rotation_euler=(math.radians(bak*.10),math.radians(3*math.sin(t*2*math.pi/8)-2),math.radians(bak));n=1+.012*math.sin(2*math.pi*t/2);KD['g'].scale=(1,n,1)
def bak(t):
    """başın dönüşü: gelen koşuculara (kedinin sağı) bakar, geçerken izler, sonra önüne döner"""
    from scipy.interpolate import PchipInterpolator as PI;T=(0,1.6,2.1,3.6,4.2,5.9,6.7,7.5,8.6,9.3,11.6,12.2,14.2,14.9,16);V=(8,8,-20,-20,-52,-46,0,44,48,20,20,-6,-6,8,8);return float(PI(T,V)(t%16))
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection;mesh_('z',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],mat('z',(.30,.29,.28),.9));KD=build();setf(KD,2.2,0)
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.68,.85,1);l=bpy.data.lights.new('g','SUN');l.energy=3.4;l.color=(1,.93,.82);l.angle=.03;lo=bpy.data.objects.new('g',l);C.objects.link(lo);lo.rotation_euler=(.6,.5,0)
    c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);C.objects.link(co);S.camera=co;c.angle=math.radians(16);S.render.engine='CYCLES';S.cycles.samples=16;S.cycles.use_denoising=True;S.render.resolution_x=S.render.resolution_y=360;fs=[]
    for i,(a,b_) in enumerate(((0,0),(45,0),(90,0),(150,0),(20,-50),(20,55))):
        setf(KD,1.1*i,b_);t=math.radians(a);d=Vector((math.cos(t),math.sin(t),.22)).normalized();co.location=Vector((0,0,.165))+d*1.45;co.rotation_euler=d.to_track_quat('Z','Y').to_euler();fn='%s_%d.png'%(sys.argv[1],i);S.render.filepath=os.path.abspath(fn);bpy.ops.render.render(write_still=True);fs.append(fn)
    from PIL import Image;M=Image.new('RGB',(1080,720))
    for i,f in enumerate(fs):M.paste(Image.open(f).convert('RGB'),((i%3)*360,(i//3)*360))
    M.save(sys.argv[1]+'.png')

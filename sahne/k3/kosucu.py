# Koşucunun Blender nesneleri: kare kare köşe önbelleği (PC2) + malzemeler. Kare n = döngü fazı n/40.
import bpy,pickle,json,struct,os,numpy as np,sys
K3=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,K3);import rig,mesh
MHD=K3+'/../mh/x/usr/share/makehuman/data/'
def pc2(fn,a):
    a=np.asarray(a,'<f4')
    with open(fn,'wb') as h:h.write(struct.pack('<12siiffi',b'POINTCACHE2\0',1,a.shape[1],0.,1.,a.shape[0]));h.write(a.tobytes())
def frames(pose='p40.json',sim=''):
    """parça → (dinlenme köşeleri, yüzler, uv, 40+4 kare)"""
    R,P=pickle.load(open(K3+'/mesh.pkl','rb'));PO=json.load(open(K3+'/'+pose))['poses'];MS=[rig.pose(R,p,lift=.02) for p in PO];N=len(PO);out={}
    BN=rig.BONES;J=R.J
    v,f,W=P['ten'];ft=W[:,[BN.index(b) for b in('ayak.R','ayak.L','parmak.R','parmak.L')]].sum(1)
    hid=(ft>.35)|(v[:,2]<.2)&(ft+W[:,[BN.index('baldir.R'),BN.index('baldir.L')]].sum(1)>.9)  # ayakkabı ve çorabın içi
    tor=(np.abs(v[:,1])<.19)&(v[:,2]>.86)&(v[:,2]<1.44)&(W[:,[BN.index(b) for b in('okol.R','okol.L','el.R','el.L','ukol.R','ukol.L')]].sum(1)<.3)
    F=f[~(hid|tor)[f].all(1)]
    z=np.load(MHD+'3dobjs/base.npz');uv,fu=z['texco'],z['fuvs'][mesh.mh.quads(mesh.mh.B,['body'])][~(hid|tor)[f].all(1)]
    def put(n,v,f,W,uv=None,fu=None):
        u,ix=np.unique(f,return_inverse=True);out[n]=(v[u],ix.reshape(f.shape),None if uv is None else uv[fu].reshape(-1,2),np.array([rig.dq(v[u],W[u],M) for M in MS]))
    put('ten',v,F,W,uv,fu);put('goz',*P['goz'][:3])
    for n in('ayakkabi','sac','kas'):
        v,f,W,uv,fu=P[n]
        if n=='ayakkabi':  # taban köpüğü: altta dışa taşan, biraz kalın
            v=v.copy()
            for sg in(-1,1):
                s_=(sg*v[:,1]>0)&(v[:,2]<.06);c=np.array([.085,sg*.197]);d=v[:,:2]-c;k=np.clip((.034-v[:,2])/.006,0,1)*.0055;d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6);v[s_,:2]+=(d*k[:,None])[s_]
        put(n,v,f,W,uv,fu)
    for n in('gomlek','sort'):
        out[n]=(np.load(K3+'/%s_r.npy'%n),np.load(K3+'/%s_f.npy'%n),None,tuck(n,np.load(K3+'/%s_r.npy'%n),np.load(K3+'/%s_f.npy'%n),np.load(K3+'/%s_sim%s.npy'%(n,sim))))
    r,f,_,fr=out['sort'];k=(r[f][:,:,2]<1.0).any(1);u,ix=np.unique(f[k],return_inverse=True);out['sort']=(r[u],ix.reshape(-1,4),None,fr[:,u])  # belin üstü zaten tişörtün altında
    return R,out
def tuck(n,v,f,fr):
    """bel: şort tişörtün altında kalsın"""
    k=np.clip((v[:,2]-.945)/.035,0,1)*-.034 if n=='sort' else np.clip((1.06-v[:,2])/.05,0,1)*.010
    out=fr.copy()
    for i,p in enumerate(fr):
        a,b,c,d=(p[f[:,j]] for j in range(4));fn=np.cross(c-a,d-b);vn=np.zeros_like(p)
        for j in range(4):np.add.at(vn,f[:,j],fn)
        vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9);out[i]=p+vn*k[:,None]
    return out
def mat(n,c,r=.6,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    return m
class G:
    """kısa düğüm yazımı"""
    def __init__(s,m):s.t=m.node_tree;s.b=s.t.nodes['Principled BSDF']
    def n(s,k,ins={},**a):
        q=s.t.nodes.new('ShaderNode'+k)
        for x,v in a.items():setattr(q,x,v)
        for i,v in ins.items():
            if hasattr(v,'is_output'):s.t.links.new(v,q.inputs[i])
            else:q.inputs[i].default_value=v
        return q
    def m(s,op,a,b=0.,c=0.,cl=False):q=s.n('Math',{0:a,1:b,2:c},operation=op,use_clamp=cl);return q.outputs[0]
    def mix(s,f,a,b):
        q=s.n('Mix',{},data_type='RGBA')
        for i,v in((0,f),(6,a),(7,b)):
            if hasattr(v,'is_output'):s.t.links.new(v,q.inputs[i])
            else:q.inputs[i].default_value=v if i==0 else (*v,1)
        return q.outputs[2]
    def set(s,n,o):s.t.links.new(o,s.b.inputs[n])
    def step(s,x,a,b):q=s.n('MapRange',{0:x,1:a,2:b});return q.outputs[0]
    def bump(s,h,st=.3,d=.002):q=s.n('Bump',{'Height':h,'Strength':st,'Distance':d});s.set('Normal',q.outputs[0])
def materials(V):
    M={}
    m=M['ten']=mat('ten',(.5,.28,.19),.42,Subsurface_Weight=.12,Subsurface_Scale=.02);g=G(m);im=bpy.data.images.load(MHD+'skins/textures/young_lightskinned_male_diffuse2.png');t=g.n('TexImage',{});t.image=im
    h=g.n('HueSaturation',{'Color':t.outputs[0],'Saturation':V.get('tsat',1.0),'Value':V.get('tval',.8)});g.set('Base Color',h.outputs[0]);m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value=(1,.3,.15)
    r=g.n('Attribute',attribute_name='rest').outputs[1];ns=g.n('TexNoise',{'Vector':r,'Scale':90.,'Detail':4.}).outputs[0];g.set('Roughness',g.m('MULTIPLY_ADD',ns,.25,V.get('trough',.28)));g.bump(ns,.12,.002)
    # göz: iris ve göz bebeği rest konumundan
    M['goz']=mat('goz',(.75,.72,.68),.12)
    for n,c in(('sac',(.028,.018,.013)),('kas',(.03,.02,.015))):
        m=M[n]=mat(n,c,.5);g=G(m);r=g.n('Attribute',attribute_name='rest').outputs[1];w=g.n('Mapping',{0:r});w.inputs['Scale'].default_value=(60,240,60);ns=g.n('TexNoise',{'Vector':w.outputs[0],'Scale':1.2,'Detail':5.}).outputs[0]
        if n=='sac':g.bump(ns,1.,.012);g.set('Base Color',g.mix(ns,(.01,.007,.006),tuple(1.9*x for x in c)))
    # tişört: açık gri koşu kumaşı, omuzda ince renk şeridi, sırtta yansıtıcı çizgi
    m=M['gomlek']=mat('gomlek',V.get('tis',(.50,.53,.56)),.82,Sheen_Weight=.25);g=G(m);r=g.n('Attribute',attribute_name='rest').outputs[1];s=g.n('SeparateXYZ',{0:r}).outputs;ax=g.m('ABSOLUTE',s[1])
    vz=g.n('TexVoronoi',{'Vector':r,'Scale':420.}).outputs[0];g.bump(vz,.25,.0012)
    col=V.get('tis',(.50,.53,.56));acc=V.get('serit',(.85,.10,.02))
    sl=g.m('SUBTRACT',g.m('ADD',ax,g.m('MULTIPLY',s[2],.55)),1.045);ln=g.m('MULTIPLY',g.step(sl,-.006,-.004),g.step(sl,.010,.008)) # reglan dikişi
    neck=g.step(s[2],1.545,1.549);side=g.m('MULTIPLY',g.step(ax,.0,.001),0.)
    c1=g.mix(ln,col,acc);c1=g.mix(neck,c1,acc);g.set('Base Color',c1)
    # şort: koyu, yan şeritli
    sc=V.get('sort',(.018,.022,.03));m=M['sort']=mat('sort',sc,.62,Sheen_Weight=.15);g=G(m);r=g.n('Attribute',attribute_name='rest').outputs[1];s=g.n('SeparateXYZ',{0:r}).outputs
    J_=.02;xx=g.m('ABSOLUTE',g.m('SUBTRACT',s[0],.03));ay=g.m('ABSOLUTE',s[1]);st=g.m('MULTIPLY',g.step(xx,.013,.011),g.step(ay,.12,.13));g.set('Base Color',g.mix(st,sc,V.get('sortserit',(.55,.57,.6))));vz=g.n('TexNoise',{'Vector':r,'Scale':300.}).outputs[0];g.bump(vz,.12,.001)
    # ayakkabı: üst turuncu örgü, bağcık bölgesi, beyaz taban, koyu dış taban; bilek üstü çorap
    m=M['ayakkabi']=mat('ayakkabi',(.9,.12,.02),.5);g=G(m);r=g.n('Attribute',attribute_name='rest').outputs[1];s=g.n('SeparateXYZ',{0:r}).outputs;cr=g.n('Attribute',attribute_name='corap').outputs[2]
    up=V.get('pabuc',(.95,.13,.02));vz=g.n('TexVoronoi',{'Vector':r,'Scale':260.}).outputs[0];base=g.mix(g.step(vz,.1,.6),up,tuple(.55*x for x in up))
    yc=g.m('SUBTRACT',g.m('ABSOLUTE',s[1]),.195);lx=g.m('MULTIPLY',g.step(g.m('ABSOLUTE',yc),.022,.019),g.m('MULTIPLY',g.step(s[0],.062,.068),g.step(s[0],.155,.148)));stp=g.m('MULTIPLY',lx,g.step(g.m('SINE',g.m('MULTIPLY',s[0],480.)),.1,.35));base=g.mix(lx,base,tuple(.35*x for x in up));base=g.mix(stp,base,(.8,.8,.78))
    heel=g.step(g.m('ADD',s[0],g.m('MULTIPLY',s[2],-.35)),-.062,-.068);base=g.mix(heel,base,(.05,.05,.06))
    top=g.m('ADD',.030,g.m('MULTIPLY',g.step(s[0],.05,-.04),.010));base=g.mix(g.step(g.m('SUBTRACT',s[2],top),.0012,-.0012),base,(.86,.85,.82));base=g.mix(g.step(s[2],.0075,.0055),base,(.03,.03,.035))
    base=g.mix(cr,base,V.get('corap',(.72,.73,.74)));g.set('Base Color',base);g.set('Roughness',g.m('MULTIPLY_ADD',cr,.4,.42));g.bump(vz,.3,.0015)
    return M
def build(V={},pose='p40.json',sim='',parent=None):
    R,O=frames(pose,sim);M=materials(V);obs=[]
    for n,(v,f,uv,fr) in O.items():
        me=bpy.data.meshes.new(n);me.from_pydata(fr[0].tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',[True]*len(f));a=me.attributes.new('rest','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',v.astype('f4').ravel())
        if uv is not None:me.uv_layers.new(name='uv').data.foreach_set('uv',uv.astype('f4').ravel())
        if n=='ayakkabi':
            _,l=mesh.comp(v,f);c=np.zeros(len(v),'f4')
            for i in np.unique(l):c[l==i]=float((l==i).sum()<400)
            me.attributes.new('corap','FLOAT','POINT').data.foreach_set('value',c)
        o=bpy.data.objects.new('k_'+n,me);bpy.context.collection.objects.link(o);me.materials.append(M[n]);fn=K3+'/pc_%s%s.pc2'%(n,sim);pc2(fn,np.concatenate([fr[-2:],fr,fr[:3]]))
        c=o.modifiers.new('mc','MESH_CACHE');c.cache_format='PC2';c.filepath=fn;c.frame_start=-2
        if n!='kas':s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=1
        if parent:o.parent=parent
        obs.append(o)
    return obs
def setframe(obs,n):
    """n: genel kare; önbelleği içinde bulunulan döngüye hizala"""
    for o in obs:o.modifiers['mc'].frame_start=(n//40)*40-2

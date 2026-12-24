# Koşucuların Blender nesneleri (er, ka): kare kare köşe önbelleği (PC2) + malzemeler. Kare n = döngü fazı n/40.
import bpy,pickle,json,os,numpy as np,sys
K=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,K);sys.path.append(K+'/../k3');import rig,insan,mh
from kosucu import pc2,mat,G
D=mh.D
def rx(p,c,ax,ay):
    """p'yi c çevresinde x (yana) ve y (öne-arkaya) ekseninde döndür; açı dizileri nokta başına"""
    q=p-c;ca,sa=np.cos(ax),np.sin(ax);q=np.stack([q[:,0],q[:,1]*ca-q[:,2]*sa,q[:,1]*sa+q[:,2]*ca],1);ca,sa=np.cos(ay),np.sin(ay);return c+np.stack([q[:,0]*ca+q[:,2]*sa,q[:,1],-q[:,0]*sa+q[:,2]*ca],1)
def frames(kim,MS=None,sim=True,poz=''):
    """parça → (dinlenme köşeleri, yüzler, uv, kareler)"""
    R,P=pickle.load(open(K+'/%s.pkl'%kim,'rb'));out={};BN=rig.BONES
    if MS is None:import hareket;MS=hareket.kemikler(kim)
    v,f,W=P['ten'];w=lambda *b:W[:,[BN.index(q) for q in b]].sum(1)
    ft=w('ayak.R','ayak.L','parmak.R','parmak.L');hid=(ft>.35)|(v[:,2]<.2)&(ft+w('baldir.R','baldir.L')>.9);arm=w('okol.R','okol.L','el.R','el.L','ukol.R','ukol.L')
    hid|=(v[:,2]>(.86 if kim=='er' else .27))&(v[:,2]<1.40)&(arm<.3)&(np.abs(v[:,1])<.3)
    kp=~hid[f].all(1);F=f[kp];z=np.load(D+'3dobjs/base.npz');uv,fu=z['texco'],z['fuvs'][mh.quads(mh.B,['body'])][kp]
    def put(n,v,f,W,uv=None,fu=None,fn=None):
        u,ix=np.unique(f,return_inverse=True);out[n]=(v[u],ix.reshape(f.shape),None if uv is None else uv[fu].reshape(-1,2),np.array([rig.dq(v[u] if fn is None else fn(v[u],i),W[u],M) for i,M in enumerate(MS)]))
    put('ten',v,F,W,uv,fu);put('goz',*P['goz'][:3])
    v,f,W,uv,fu=P['ayakkabi'];v=v.copy()
    for sg in(-1,1): # taban köpüğü: altta dışa taşan, biraz kalın
        c=v[(sg*v[:,1]>0)&(v[:,2]<.06),:2].mean(0);s_=(sg*v[:,1]>0)&(v[:,2]<.06);d=v[:,:2]-c;k=np.clip((.034-v[:,2])/.006,0,1)*.0055;d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6);v[s_,:2]+=(d*k[:,None])[s_]
    put('ayakkabi',v,f,W,uv,fu);put('kas',*P['kas'])
    if kim=='ka': # at kuyruğu adımla yana ve aşağı yukarı sallanır
        N=len(MS)
        def kuy(v,i):
            c=np.array([-.085,0,1.70]);dd=np.linalg.norm(v-c,axis=1);t=np.clip((c[0]+.01-v[:,0])/.02,0,1)*np.clip((c[2]+.03-v[:,2])/.03,0,1)*np.clip(dd/.22,0,1.2);ph=2*np.pi*i/N;return rx(v,c,t*.30*np.sin(ph-1.1),t*(.16+.20*np.cos(2*ph-1.9)))
        put('sac',*P['sac'],fn=kuy)
        v,f,W=P['tayt'];put('tayt',v,f,W);r,f,_,fr=out['tayt'];out['tayt']=(r,f,None,sis(fr,f,.004))
    else:put('sac',*P['sac'])
    for n in('gomlek','sort'):
        if n not in P:continue
        g=lambda a:np.load(K+'/%s_%s_%s.npy'%(n,a,kim)).astype(int if a=='f' else float) # dosyada küçük tür
        r,f=g('r'),g('f');fr=g('sim') if sim else np.array([rig.dq(r,g('w'),M) for M in MS]);out[n]=(r,f,None,fr)
    if 'sort' in out:
        r,f,_,fr=out['sort'];k=np.clip((r[:,2]-.93)/.03,0,1)*-.012;fr=sis(fr,f,k);q=(r[f][:,:,2]<.955).any(1);u,ix=np.unique(f[q],return_inverse=True);r,f,fr=r[u],ix.reshape(-1,4),fr[:,u];out['sort']=(r,f,None,etek(fr,r,f,20))
    if sim:
        r,f,_,fr=out['gomlek'];a=out['tayt' if kim=='ka' else 'sort'];q,af=a[3],a[1];son=1. if kim=='ka' else np.clip((.965-a[0][:,2])/.035,0,1) # kesilen belin kenarında itme söner
        if kim=='ka':q,af=bol(*bol(q,af))
        out['gomlek']=(r,f,None,etek(ustte(fr,f,q,af,.009,r[:,2]<1.10,son),r,f))
    return R,out
def bol(v,f):
    """her dörtgeni dörde böl (doğrusal); v: (kare,n,3)"""
    e=np.sort(np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]),1);u,ix=np.unique(e,axis=0,return_inverse=True);n,m=v.shape[1],len(f);ix=ix.reshape(4,m)+n;c=np.arange(m)+n+len(u)
    return np.concatenate([v,(v[:,u[:,0]]+v[:,u[:,1]])/2,v[:,f].mean(2)],1),np.concatenate([np.stack([f[:,i],ix[i],c,ix[(i-1)%4]],1) for i in range(4)])
def nrml(p,f):
    a,b,c,d=(p[f[:,j]] for j in range(4));fn=np.cross(c-a,d-b);vn=np.zeros_like(p)
    for j in range(4):np.add.at(vn,f[:,j],fn)
    return vn/np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9)
def ustte(fr,f,alt,af,d,sec,son=1.):
    """üst giysi alt giysinin en az d dışında kalsın; sec: hangi köşeler. İtme komşulara yumuşar"""
    from scipy.spatial import cKDTree;out=fr.copy();e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);cn=np.bincount(e.ravel(),minlength=fr.shape[1])[:,None]
    for i,p in enumerate(fr):
        q=alt[i];n=nrml(q,af);dd,j=cKDTree(q).query(p);s=((p-q[j])*n[j]).sum(1);k=np.where(sec&(dd<.07),np.maximum(0,d-s),0.)[:,None];k=k*(son[j][:,None] if np.ndim(son) else son)*np.clip(((n[j]*nrml(p,f)).sum(1)-.3)/.4,0,1)[:,None];w=k*n[j] # alttaki kumaşın kıvrımı ters bakıyorsa itme: kanca gibi iz bırakıyordu
        for _ in range(3):
            a=np.zeros_like(w);np.add.at(a,e[:,0],w[e[:,1]]);np.add.at(a,e[:,1],w[e[:,0]]);y=.5*w+.5*a/cn;w=np.where(k>0,np.where((np.linalg.norm(y,axis=1)>np.linalg.norm(w,axis=1))[:,None],y,w),y)
        out[i]=p+w
    return out
def etek(fr,r,f,n=6):
    """etek ucundaki sivri çentikleri komşu ortalamasıyla yumuşat (kenar köşeleri yalnız kenar boyunca)"""
    e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);u,ct=np.unique(np.sort(e,1),axis=0,return_counts=True);bd=np.zeros(len(r),bool);bd[u[ct==1].ravel()]=1;kn=u[~(bd[u[:,0]]^bd[u[:,1]])|bd[u].all(1)];kn=np.concatenate([kn[(ct==1)[np.arange(len(u))[~(bd[u[:,0]]^bd[u[:,1]])|bd[u].all(1)]]|~bd[kn].any(1)],u[(bd[u[:,0]]^bd[u[:,1]])]])
    w=np.clip((r[:,2].min()+.055-r[:,2])/.03,0,1)[:,None];out=fr.copy()
    for _ in range(n):
        a=np.zeros_like(out);c=np.zeros(len(r))
        for i,j in((0,1),(1,0)):
            q=kn[~(bd[kn[:,i]]&~bd[kn[:,j]])] # kenar köşesi içeriden etkilenmez
            np.add.at(a,(slice(None),q[:,i]),out[:,q[:,j]]);np.add.at(c,q[:,i],1)
        out=out+(a/np.maximum(c,1)[None,:,None]-out)*w*.6
    return out
def sis(fr,f,k):
    """köşeleri normal boyunca k kadar it"""
    out=np.empty_like(fr);k=np.broadcast_to(np.asarray(k,float),(fr.shape[1],))[:,None]
    for i,p in enumerate(fr):
        a,b,c,d=(p[f[:,j]] for j in range(4));fn=np.cross(c-a,d-b);vn=np.zeros_like(p)
        for j in range(4):np.add.at(vn,f[:,j],fn)
        out[i]=p+vn/np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9)*k
    return out
VR=dict(er=dict(tis=(.62,.645,.67),serit=(.80,.16,.04),sort=(.020,.030,.055),sortserit=(.55,.57,.60),pabuc=(.95,.16,.03),sac=(.028,.018,.013),deri='young_lightskinned_male_diffuse2.png',tval=.86,tsat=.95),
        ka=dict(tis=(.60,.17,.14),serit=(.36,.085,.07),tayt=(.012,.013,.017),pabuc=(.80,.80,.78),sac=(.060,.030,.016),deri='young_lightskinned_female_diffuse2.png',tval=.92,tsat=.95))
def materials(kim,V,R,O):
    M={};V={**VR[kim],**V};rst=lambda g:g.n('Attribute',attribute_name='rest').outputs[1]
    m=M['ten']=mat('ten',(.5,.28,.19),.45,Subsurface_Weight=.12,Subsurface_Scale=.02);g=G(m);t=g.n('TexImage',{});t.image=bpy.data.images.load(D+'skins/textures/'+V['deri']);h=g.n('HueSaturation',{'Color':t.outputs[0],'Saturation':V['tsat'],'Value':V['tval']});g.set('Base Color',h.outputs[0]);g.b.inputs['Subsurface Radius'].default_value=(1,.3,.15);ns=g.n('TexNoise',{'Vector':rst(g),'Scale':90.,'Detail':4.}).outputs[0];g.set('Roughness',g.m('MULTIPLY_ADD',ns,.25,.36));g.bump(ns,.12,.002)
    # göz: iris ve göz bebeği dinlenme konumundan
    v=O['goz'][0];l=v[v[:,1]>0];c=(l.min(0)+l.max(0))/2;m=M['goz']=mat('goz',(.70,.67,.63),.12);g=G(m);s=g.n('SeparateXYZ',{0:rst(g)}).outputs;a=g.m('SUBTRACT',g.m('ABSOLUTE',s[1]),float(c[1]));b=g.m('SUBTRACT',s[2],float(c[2])-.0008);d=g.m('SQRT',g.m('ADD',g.m('MULTIPLY',a,a),g.m('MULTIPLY',b,b)));g.set('Base Color',g.mix(g.step(d,.0030,.0026),g.mix(g.step(d,.0066,.0061),(.70,.67,.63),(.09,.045,.02)),(.004,.004,.004)))
    for n,c in(('sac',V['sac']),('kas',tuple(1.1*x for x in V['sac']))):
        m=M[n]=mat(n,c,.48);g=G(m)
        if n=='sac':w=g.n('Mapping',{0:rst(g)});w.inputs['Scale'].default_value=(60,240,60) if kim=='er' else (45,45,14);ns=g.n('TexNoise',{'Vector':w.outputs[0],'Scale':1.2 if kim=='er' else 5.,'Detail':5.}).outputs[0];g.bump(ns,1. if kim=='er' else .7,.012 if kim=='er' else .006);g.set('Base Color',g.mix(ns,tuple(.4*x for x in c),tuple(1.9*x for x in c)))
    J=R.J;col,acc=V['tis'],V['serit'];m=M['gomlek']=mat('gomlek',col,.85,Sheen_Weight=.2);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;ax=g.m('ABSOLUTE',s[1])
    A,B=J['shoL'],J['elbL'];dv=(B-A);L2=float(dv@dv);boy=.60 if kim=='er' else .52
    tk=g.m('ADD',g.m('MULTIPLY',g.m('SUBTRACT',ax,float(A[1])),float(dv[1]/L2)),g.m('MULTIPLY',g.m('SUBTRACT',s[2],float(A[2])),float(dv[2]/L2)));kol=g.step(ax,.21,.22)
    ln=lambda x,a,w:g.step(g.m('ABSOLUTE',g.m('SUBTRACT',x,a)),w,w*.6)
    hem=float(O['gomlek'][0][:,2].min());dik=g.m('MAXIMUM',g.m('MULTIPLY',kol,ln(tk,boy-.065,.006)),ln(s[2],hem+.022,.0014)) # etek ve kol ağzı dikişi
    nk=g.m('ADD',s[2],g.m('MULTIPLY',g.m('ABSOLUTE',s[0]),.0));yaka=g.step(g.m('SUBTRACT',s[2],g.m('MULTIPLY',ax,-.35)),float(J['boy'][2])+.035,float(J['boy'][2])+.039)
    c1=g.mix(g.m('MULTIPLY',dik,.45),col,tuple(.35*x for x in col));omz=g.m('MULTIPLY',ln(g.m('SUBTRACT',tk,g.m('MULTIPLY',s[0],0.)),.02,.035),kol) if kim=='er' else 0.
    c1=g.mix(yaka,c1,acc);g.set('Base Color',c1);vz=g.n('TexVoronoi',{'Vector':r,'Scale':420.}).outputs[0];g.bump(g.m('SUBTRACT',vz,g.m('MULTIPLY',dik,1.5)),.25,.0012)
    if 'sort' in O:
        sc=V['sort'];m=M['sort']=mat('sort',sc,.70,Sheen_Weight=.12);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;hp=float(J['hipR'][0]);xx=g.m('ABSOLUTE',g.m('SUBTRACT',s[0],hp+.01));ay=g.m('ABSOLUTE',s[1]);z0=float(O['sort'][0][:,2].min());st=g.m('MULTIPLY',g.step(xx,.0075,.006),g.step(ay,.14,.15));dk=g.step(g.m('ABSOLUTE',g.m('SUBTRACT',s[2],z0+.025)),.0016,.0010)
        g.set('Base Color',g.mix(g.m('MULTIPLY',dk,.5),g.mix(st,sc,V['sortserit']),tuple(3.*x for x in sc)));g.bump(g.n('TexNoise',{'Vector':r,'Scale':300.}).outputs[0],.12,.001)
    if 'tayt' in O:
        tc=V['tayt'];m=M['tayt']=mat('tayt',tc,.55,Sheen_Weight=.1);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;st=g.m('MULTIPLY',g.step(g.m('ABSOLUTE',g.m('SUBTRACT',s[2],.31)),.012,.010),g.step(s[0],.035,.030));g.set('Base Color',g.mix(st,tc,(.45,.46,.48)));g.bump(g.n('TexNoise',{'Vector':r,'Scale':500.}).outputs[0],.08,.001)
    # ayakkabı: örgü üst, bağcık, köpük taban; bilek üstü çorap
    yo=float(np.abs(O['ayakkabi'][0][O['ayakkabi'][0][:,2]<.05,1]).mean());m=M['ayakkabi']=mat('ayakkabi',(.9,.12,.02),.5);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;cr=g.n('Attribute',attribute_name='corap').outputs[2]
    up=V['pabuc'];vz=g.n('TexVoronoi',{'Vector':r,'Scale':260.}).outputs[0];base=g.mix(g.step(vz,.1,.6),up,tuple(.55*x for x in up))
    yc=g.m('SUBTRACT',g.m('ABSOLUTE',s[1]),yo);lx=g.m('MULTIPLY',g.step(g.m('ABSOLUTE',yc),.022,.019),g.m('MULTIPLY',g.step(s[0],.062,.068),g.step(s[0],.155,.148)));stp=g.m('MULTIPLY',lx,g.step(g.m('SINE',g.m('MULTIPLY',s[0],480.)),.1,.35));base=g.mix(lx,base,tuple(.35*x for x in up));base=g.mix(stp,base,(.8,.8,.78) if kim=='er' else (.55,.14,.12))
    heel=g.step(g.m('ADD',s[0],g.m('MULTIPLY',s[2],-.35)),-.062,-.068);base=g.mix(heel,base,(.05,.05,.06) if kim=='er' else (.55,.14,.12))
    top=g.m('ADD',.030,g.m('MULTIPLY',g.step(s[0],.05,-.04),.010));base=g.mix(g.step(g.m('SUBTRACT',s[2],top),.0012,-.0012),base,(.86,.85,.82));base=g.mix(g.step(s[2],.0075,.0055),base,(.03,.03,.035));base=g.mix(cr,base,(.72,.73,.74));g.set('Base Color',base);g.set('Roughness',g.m('MULTIPLY_ADD',cr,.4,.42));g.bump(vz,.3,.0015)
    return M
def build(V={},kim='er',faz=0,parent=None,MS=None,sim=True,ad=''):
    """faz: kaç kare önden gider"""
    R,O=frames(kim,MS,sim);M=materials(kim,V,R,O);obs=[]
    for n,(v,f,uv,fr) in O.items():
        fr=np.roll(fr,-faz,0);me=bpy.data.meshes.new(n);me.from_pydata(fr[0].tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',[True]*len(f));a=me.attributes.new('rest','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',v.astype('f4').ravel())
        if uv is not None:me.uv_layers.new(name='uv').data.foreach_set('uv',uv.astype('f4').ravel())
        if n=='ayakkabi':
            _,l=insan.comp(v,f);c=np.zeros(len(v),'f4')
            for i in np.unique(l):c[l==i]=float((l==i).sum()<400)
            me.attributes.new('corap','FLOAT','POINT').data.foreach_set('value',c)
        o=bpy.data.objects.new('k_%s_%s'%(kim,n),me);bpy.context.collection.objects.link(o);me.materials.append(M[n]);fn=K+'/pc/%s_%s%s_%d.pc2'%(n,kim,ad,os.getpid());os.makedirs(K+'/pc',exist_ok=True);pc2(fn,np.concatenate([fr[-2:],fr,fr[:3]]))
        c=o.modifiers.new('mc','MESH_CACHE');c.cache_format='PC2';c.filepath=fn;c.frame_start=-2
        if n!='kas':s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=1
        if parent:o.parent=parent
        obs.append(o)
    return obs
from kosucu import setframe

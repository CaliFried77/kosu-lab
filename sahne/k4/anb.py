# Antrenörün Blender nesneleri: beden, eşofman, şapka + klasör, kronometre, düdük. Kare n (0–959), önbellek 60 kare/sn
import bpy,pickle,os,sys,math,numpy as np;K=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,K);import rig,mh,insan,antrenor as AN,insancik as IN;from kosucu import mat,G,pc2;from yard import *
D=mh.D
def materials(R,O):
    M={};rst=lambda g:g.n('Attribute',attribute_name='rest').outputs[1];ln=lambda g,x,a,w:g.step(g.m('ABSOLUTE',g.m('SUBTRACT',x,a)),w,w*.7);J=R.J
    m=M['ten']=mat('a_ten',(.5,.28,.19),.45,Subsurface_Weight=.12,Subsurface_Scale=.02);g=G(m);t=g.n('TexImage',{});t.image=bpy.data.images.load(D+'skins/textures/middleage_lightskinned_male_diffuse.png');h=g.n('HueSaturation',{'Color':t.outputs[0],'Saturation':1.05,'Value':.82});s=g.n('SeparateXYZ',{0:rst(g)}).outputs
    ns=g.n('TexNoise',{'Vector':rst(g),'Scale':420.,'Detail':2.}).outputs[0];z0=float(J['bas'][2]);sak=g.m('MULTIPLY',g.m('MULTIPLY',g.step(s[2],z0+.055,z0+.030),g.step(s[0],.035,.055)),g.step(ns,.40,.62));g.set('Base Color',g.mix(g.m('MULTIPLY',sak,.38),h.outputs[0],(.09,.075,.065)));g.b.inputs['Subsurface Radius'].default_value=(1,.3,.15);g.bump(ns,.10,.002) # kısa kirli sakal
    v=O['goz'][0];l=v[v[:,1]>0];c=(l.min(0)+l.max(0))/2;m=M['goz']=mat('a_goz',(.70,.67,.63),.12);g=G(m);s=g.n('SeparateXYZ',{0:rst(g)}).outputs;a=g.m('SUBTRACT',g.m('ABSOLUTE',s[1]),float(c[1]));b=g.m('SUBTRACT',s[2],float(c[2]));d=g.m('SQRT',g.m('ADD',g.m('MULTIPLY',a,a),g.m('MULTIPLY',b,b)));g.set('Base Color',g.mix(g.step(d,.0030,.0026),g.mix(g.step(d,.0066,.0061),(.70,.67,.63),(.08,.045,.022)),(.004,.004,.004)))
    M['kas']=mat('a_kas',(.05,.04,.035),.6);m=M['sac']=mat('a_sac',(.16,.15,.14),.55);g=G(m);w=g.n('Mapping',{0:rst(g)});w.inputs['Scale'].default_value=(60,60,300);ns=g.n('TexNoise',{'Vector':w.outputs[0],'Scale':1.5,'Detail':4.}).outputs[0];g.set('Base Color',g.mix(ns,(.05,.045,.04),(.34,.32,.30)))
    # eşofman üstü: lacivert, fermuar, dik yaka, kolda çift beyaz şerit
    col=(.020,.042,.085);wh=(.62,.64,.66);acc=(.85,.42,.06);m=M['ceket']=mat('a_ceket',col,.62,Sheen_Weight=.2);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;ax=g.m('ABSOLUTE',s[1]);A,B=J['shoL'],J['elbL'];dv=B-A;L2=float(dv@dv)
    tk=g.m('ADD',g.m('MULTIPLY',g.m('SUBTRACT',ax,float(A[1])),float(dv[1]/L2)),g.m('MULTIPLY',g.m('SUBTRACT',s[2],float(A[2])),float(dv[2]/L2)));nx=float(-dv[2]/L2**.5);nz=float(dv[1]/L2**.5) # kolun dış yanı
    kol=g.step(tk,.02,.05);xx=g.m('SUBTRACT',s[0],float(A[0]));ust=g.step(g.m('ADD',g.m('MULTIPLY',g.m('SUBTRACT',ax,float(A[1])),nx),g.m('MULTIPLY',g.m('SUBTRACT',s[2],float(A[2])),nz)),0.,.01);st=g.m('MULTIPLY',g.m('MULTIPLY',kol,ust),g.m('MAXIMUM',ln(g,xx,-.010,.0055),ln(g,xx,.012,.0055)))
    on=g.step(s[0],float(J['gog'][0]),float(J['gog'][0])+.02);fer=g.m('MULTIPLY',ln(g,s[1],0.,.0045),on);ferk=g.m('MULTIPLY',ln(g,s[1],0.,.010),on);hem=float(O['ceket'][0][:,2].min());lst=g.step(s[2],hem+.055,hem+.050);yk=g.step(s[2],float(J['boy'][2])+.004,float(J['boy'][2])+.008);seam=ln(g,g.m('SUBTRACT',s[2],g.m('MULTIPLY',ax,.10)),1.36,.0022)
    c=g.mix(g.m('MULTIPLY',lst,.35),col,(.005,.01,.02));c=g.mix(yk,c,(.012,.026,.055));c=g.mix(st,c,wh);c=g.mix(g.m('MULTIPLY',seam,on),c,acc);c=g.mix(ferk,c,(.006,.012,.025));c=g.mix(fer,c,(.45,.46,.48));g.set('Base Color',c);vz=g.n('TexNoise',{'Vector':r,'Scale':260.}).outputs[0];rb=g.m('MULTIPLY',lst,g.m('SINE',g.m('MULTIPLY',g.m('ARCTAN2',s[1],s[0]),220.)));mp=g.n('Mapping',{0:r});mp.inputs['Scale'].default_value=(5.,9.,17.);kv=g.n('TexNoise',{'Vector':mp.outputs[0],'Scale':1.6,'Detail':3.,'Roughness':.45,'Distortion':.8}).outputs[0];g.bump(g.m('ADD',g.m('MULTIPLY',kv,14.),g.m('ADD',vz,g.m('MULTIPLY',rb,.8))),.30,.0020)
    col=(.018,.024,.036);m=M['esofman']=mat('a_esofman',col,.66,Sheen_Weight=.15);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;hx=g.m('ADD',float(J['hipR'][0]),g.m('MULTIPLY',g.m('SUBTRACT',float(J['hipR'][2]),s[2]),float((J['ankR'][0]-J['hipR'][0])/(J['hipR'][2]-J['ankR'][2]))));xx=g.m('SUBTRACT',s[0],hx);dis=g.step(g.m('ABSOLUTE',s[1]),.13,.14);st=g.m('MULTIPLY',dis,g.m('MAXIMUM',ln(g,xx,-.010,.0055),ln(g,xx,.012,.0055)));g.set('Base Color',g.mix(st,col,wh));g.bump(g.n('TexNoise',{'Vector':r,'Scale':260.}).outputs[0],.12,.0015)
    m=M['sapka']=mat('a_sapka',(.022,.045,.09),.75,Sheen_Weight=.3);g=G(m);r=rst(g);s=g.n('SeparateXYZ',{0:r}).outputs;an=g.m('ARCTAN2',s[1],g.m('SUBTRACT',s[0],float(np.mean(O['sapka'][0][:,0]))));dk=g.step(g.m('ABSOLUTE',g.m('SINE',g.m('MULTIPLY',an,3.))),.035,.02);g.set('Base Color',g.mix(g.m('MULTIPLY',dk,.6),(.022,.045,.09),(.006,.012,.025)));g.bump(g.m('MULTIPLY',dk,-1.),.4,.002);M['siper']=mat('a_siper',(.022,.045,.09),.7)
    yo=float(np.abs(O['ayakkabi'][0][O['ayakkabi'][0][:,2]<.05,1]).mean());m=M['ayakkabi']=mat('a_ayakkabi',(.62,.63,.64),.5);g=G(m);s=g.n('SeparateXYZ',{0:rst(g)}).outputs;c=g.mix(g.step(s[2],.034,.032),(.40,.42,.45),(.82,.82,.80));c=g.mix(g.step(s[2],.0075,.0055),c,(.03,.03,.035));g.set('Base Color',c)
    return M
def frames(MS,ts,sim=True):
    R,P=pickle.load(open(K+'/an.pkl','rb'));out={};v,f,W=P['ten'];BN=rig.BONES;w=lambda *b:W[:,[BN.index(q) for q in b]].sum(1);hid=(v[:,2]<1.44)&(w('el.R','el.L')<.02);kp=~hid[f].all(1);z=np.load(D+'3dobjs/base.npz');uv,fu=z['texco'],z['fuvs'][mh.quads(mh.B,['body'])][kp]
    def put(n,v,f,W,uv=None,fu=None,add=None):
        u,ix=np.unique(f,return_inverse=True);out[n]=(v[u],ix.reshape(f.shape),None if uv is None else uv[fu].reshape(-1,2),np.array([rig.dq(v[u]+(0 if add is None else add[u]*AN.kirp(ts[i])),W[u],M) for i,M in enumerate(MS)],'f4'))
    put('ten',v,f[kp],W,uv,fu,P['kirp']);put('goz',*P['goz'])
    for n in('ayakkabi','sac','kas','sapka','siper'):put(n,*P[n][:3])
    for n in('ceket','esofman'):
        if sim:
            g=lambda a:np.load(K+'/%s_%s_an.npy'%(n,a));r_,f_,fr=g('r'),g('f'),g('sim')[[int(round(t*60))%AN.NT for t in ts]]
            if n=='ceket': # benzetimde kollar gövdeye yapışıyor: kollar iskeletten, gövdenin kıvrımları benzetimden
                w_=g('w');k=np.clip((w_[:,[BN.index(b) for b in('ukol.R','ukol.L','okol.R','okol.L','el.R','el.L')]].sum(1)-.01)/.20,0,1);k=(k*k*(3-2*k))[None,:,None];fr=fr*(1-k)+np.array([rig.dq(r_,w_,M) for M in MS])*k
            out[n]=(r_,f_,None,fr.astype('f4'))
        else:put(n,*P[n])
    if sim: # ceket eşofmanın belinin üstünde kalır
        r,f,_,fr=out['esofman'];q=(r[f][:,:,2]<.985).any(1);u,ix=np.unique(f[q],return_inverse=True);out['esofman']=(r[u],ix.reshape(-1,4),None,fr[:,u]);a=out['esofman'];r,f,_,fr=out['ceket'];out['ceket']=(r,f,None,IN.ustte(fr,f,a[3],a[1],.008,r[:,2]<1.12,np.clip((.99-a[0][:,2])/.035,0,1)).astype('f4'))
    return R,out
def esya():
    """klasör (sol el), kronometre (sağ el), düdük ve ipi (göğüs): yerel eksende"""
    o={};br=mat('klasor',(.22,.12,.055),.6);pp=mat('kagit',(.86,.85,.82),.8);ml=mat('metal',(.6,.6,.62),.25,Metallic=1.);bk=mat('siyah',(.015,.015,.018),.35);yl=mat('krono',(.75,.45,.03),.4);ink=mat('yazi_k',(.06,.10,.25),.9)
    v,f=boxg(-.115,.115,-.16,.16,-.0035,0);a=bev(mesh_('klasor',v,f,br),.003);v,f=boxg(-.102,.102,-.150,.135,.0002,.0022);b=mesh_('kagit',v,f,pp);v,f=join([boxg(-.045,.045,.128,.158,.002,.012),cylg((-.04,.128,.012),(.04,.128,.012),.006,10)]);c=bev(mesh_('mandal',v,f,ml),.002)
    P=[boxg(-.085,-.085+(.17 if i%4 else .10)*(.6+.4*((i*37)%10)/10),.105-i*.020-.0022,.105-i*.020,.0023,.0026) for i in range(12)];v,f=join(P);d=mesh_('satir',v,f,ink);o['klasor']=[a,b,c,d]
    v,f=join([cylg((0,0,-.008),(0,0,.008),.030,28)]);a=smo(bev(mesh_('krono',v,f,yl),.004));v,f=cylg((0,0,.0082),(0,0,.0088),.023,28);b=mesh_('ekran',v,f,mat('ekran',(.45,.52,.44),.2));v,f=join([cylg((0,.029,0),(0,.040,0),.006,10),cylg((.018,.024,0),(.025,.033,0),.004,8),cylg((-.018,.024,0),(-.025,.033,0),.004,8)]);c=mesh_('dugme',v,f,bk);o['krono']=[a,b,c];return o
def build(MS,ts,parent=None,sim=True):
    R,O=frames(MS,ts,sim);M=materials(R,O);obs=[];n0=len(MS)
    for n,(v,f,uv,fr) in O.items():
        me=bpy.data.meshes.new(n);me.from_pydata(fr[0].tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',[True]*len(f));a=me.attributes.new('rest','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',v.astype('f4').ravel())
        if uv is not None:me.uv_layers.new(name='uv').data.foreach_set('uv',uv.astype('f4').ravel())
        o=bpy.data.objects.new('a_'+n,me);bpy.context.collection.objects.link(o);me.materials.append(M[n]);o['fr']=0;obs.append((o,fr))
        if n!='kas':s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=1
        if n=='siper':s=o.modifiers.new('k','SOLIDIFY');s.thickness=.004
        if parent:o.parent=parent
    # boyun ipi: göğüs yüzeyini izleyen halka
    J=R.J;bl=mat('ip',(.55,.05,.03),.7);b=J['boy'];pts=[]
    cv=O['ceket'][0]
    def yuz(y,z):q=cv[(cv[:,0]>J['gog'][0])];return q[np.argmin((q[:,1]-y)**2+(q[:,2]-z)**2),0]+.010
    for t in np.linspace(0,1,15):
        y=.075*(1-t)**.8;zz=b[2]-.02-(.20)*t;pts.append((yuz(y,zz),y,zz))
    xx=np.array([q[0] for q in pts]);xx=np.polyval(np.polyfit(np.linspace(0,1,15),xx,3),np.linspace(0,1,15))+.006;pts=[(x_,q[1],q[2]) for x_,q in zip(xx,pts)]
    pr=[(q[0],-q[1],q[2]) for q in pts[::-1]][1:];v,f=tube(np.array(pts+pr),.003,6);ip=mesh_('ip',v,f,bl);e=pts[-1];v,f=join([cylg((e[0]+.006,-.010,e[2]-.025),(e[0]+.006,.010,e[2]-.025),.012,16),boxg(e[0]+.002,e[0]+.012,-.004,.004,e[2]-.022,e[2]+.002),boxg(e[0]+.008,e[0]+.036,-.008,.008,e[2]-.022,e[2]-.013)]);du=smo(bev(mesh_('duduk',v,f,mat('duduk',(.7,.7,.72),.2,Metallic=1.)),.002));ES=esya();T=dict(ip=[ip,du],**ES)
    for q in T.values():
        for o in q:
            if parent:o.parent=parent
    return dict(R=R,obs=obs,T=T,MS=MS,ts=ts)
def setf(K_,i):
    from mathutils import Matrix;M=K_['MS'][i];R=K_['R'];J=R.J
    for o,fr in K_['obs']:o.data.vertices.foreach_set('co',fr[i].ravel());o.data.update()
    mw=lambda A:Matrix([list(map(float,r)) for r in A])
    for o in K_['T']['ip']:o.matrix_basis=mw(M['gogus'])
    # klasör: sol avucun üstünde, yüzü antrenöre dönük
    w=(M['el.L']@np.r_[J['midL'],1])[:3];up=rig.N(np.array([-.52,.02,.86]));y=rig.N(np.array([.86,.05,.50])-up*(np.array([.86,.05,.50])@up));x=np.cross(y,up);A=np.eye(4);A[:3,0],A[:3,1],A[:3,2]=x,y,up;A[:3,3]=w+up*.030+x*.045+y*.03
    for o in K_['T']['klasor']:o.matrix_basis=mw(A)
    H=M['el.R'];d=rig.N(H[:3,:3]@rig.N(J['midR']-J['wriR']));ac=rig.N(H[:3,:3]@rig.N(J['indR']-J['litR']));pn=np.cross(ac,d);c=(H@np.r_[(J['midR']*.8+J['wriR']*.2),1])[:3]+pn*.030+d*.012;y=rig.N(ac*.8+d*.6);z=rig.N(pn-y*(pn@y));A=np.eye(4);A[:3,0],A[:3,1],A[:3,2]=np.cross(y,z),y,z;A[:3,3]=c
    for o in K_['T']['krono']:o.matrix_basis=mw(A)
if __name__=='__main__':
    ts=[float(x) for x in sys.argv[2].split(',')];AC=[float(x) for x in sys.argv[3].split(',')];from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection;mesh_('z',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],mat('z',(.30,.29,.28),.9));R=pickle.load(open(K+'/an.pkl','rb'))[0];KK=build([AN.dur(R,AN.poz(R,t)) for t in ts],ts,sim=os.environ.get('SIM','0')=='1')
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.68,.85,1);w.node_tree.nodes['Background'].inputs[1].default_value=.9;l=bpy.data.lights.new('g','SUN');l.energy=3.4;l.angle=.03;lo=bpy.data.objects.new('g',l);C.objects.link(lo)
    c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);C.objects.link(co);S.camera=co;c.sensor_fit='VERTICAL';c.angle_y=math.radians(float(os.environ.get('FOV',18)));S.render.engine='CYCLES';y=S.cycles;y.samples=14;y.use_denoising=True;y.max_bounces=3;S.render.resolution_x=int(os.environ.get('W',360));S.render.resolution_y=int(os.environ.get('H',680));S.view_settings.view_transform='AgX';zz=float(os.environ.get('Z',.92));fs=[]
    for i in range(len(ts)):
        setf(KK,i)
        for a in AC:
            t=math.radians(a);d=Vector((math.sin(t),-math.cos(t),.10)).normalized();co.location=Vector((0.05,0,zz))+d*6.6;co.rotation_euler=d.to_track_quat('Z','Y').to_euler();s=math.radians(a-50);lo.rotation_euler=Vector((math.sin(s),-math.cos(s),.9)).to_track_quat('Z','Y').to_euler();fn=sys.argv[1]+'_%02d_%03d.png'%(i,a);S.render.filepath=os.path.abspath(fn);bpy.ops.render.render(write_still=True);fs.append(fn)
    from PIL import Image;im=[Image.open(f).convert('RGB') for f in fs];n=int(os.environ.get('N',len(AC)));w_,h_=im[0].size;Mm=Image.new('RGB',(w_*n,h_*((len(im)+n-1)//n)))
    for i,m in enumerate(im):Mm.paste(m,((i%n)*w_,(i//n)*h_))
    Mm.save(sys.argv[1]+'.png')

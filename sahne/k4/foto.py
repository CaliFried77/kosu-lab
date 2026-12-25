# Koşucunun stüdyo fotoğrafı: foto.py kim=er f=0 az=-60,0 z=1.62 h=.42 w=300 px=420 sim=0 out=  (az 0: önden, +: soldan; h: görünen yükseklik m)
import bpy,sys,math,numpy as np,os;import insancik as IN;from yard import *;from mathutils import Vector
A=dict(a.split('=') for a in sys.argv[1:] if '=' in a);kim=A.get('kim','er');bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection
IN.SAHNE=A.get('sahne','');e=bpy.data.objects.new('e',None);C.objects.link(e);OB=IN.build({},kim,0,parent=e,sim=A.get('sim','0')=='1',ad='_f%d'%os.getpid());mesh_('z',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],mat('z',(.30,.29,.28),.9))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(.60,.72,.88,1);b.inputs[1].default_value=.9;l=bpy.data.lights.new('g','SUN');l.energy=3.4;l.angle=.03;l.color=(1,.93,.82);lo=bpy.data.objects.new('g',l);C.objects.link(lo)
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);C.objects.link(co);S.camera=co;c.sensor_fit='VERTICAL';h=float(A.get('h',2.1));z=float(A.get('z',.92));d=float(A.get('d',4.));c.angle_y=2*math.atan(h/2/d);px=int(A.get('px',420));S.render.resolution_y=px;S.render.resolution_x=int(float(A.get('en',.75))*px)
S.render.engine='CYCLES';y=S.cycles;y.samples=int(A.get('sp',24));y.use_denoising=True;y.max_bounces=4;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';fs=[]
for f in A.get('f','0').split(','):
    f=int(f);IN.setframe(OB,f);S.frame_set(f);x0=float(A.get('x',0))
    if h<1:hb=IN.bas_yeri(kim,f);x0,yy,zz=hb
    else:yy,zz=0,z
    for a in A.get('az','0').split(','):
        t=math.radians(float(a));v=Vector((math.cos(t),math.sin(t),float(A.get('yk',.05)))).normalized();co.location=Vector((x0,yy,zz))+v*d;co.rotation_euler=v.to_track_quat('Z','Y').to_euler();s=t+math.radians(float(A.get('is',50)));lo.rotation_euler=Vector((math.cos(s),math.sin(s),.9)).to_track_quat('Z','Y').to_euler();fn='%s_%d_%s.png'%(A['out'],f,a);S.render.filepath=os.path.abspath(fn);bpy.ops.render.render(write_still=True);fs.append(fn)
from PIL import Image;im=[Image.open(f).convert('RGB') for f in fs];[os.remove(f) for f in fs];n=int(A.get('n',len(im)));w_,h_=im[0].size;m=Image.new('RGB',(w_*n,h_*((len(im)+n-1)//n)));[m.paste(q,((i%n)*w_,(i//n)*h_)) for i,q in enumerate(im)];m.save(A['out']+'.png')

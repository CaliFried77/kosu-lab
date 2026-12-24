# bak.py cikti kareler acilar [modul]: koşucuyu tek başına, düz zeminde yakından gösterir
import sys,os,math;K=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,K);sys.path.insert(0,os.environ.get('MOD',K+'/../k3'))
import bpy;from yard import *;from mathutils import Vector
sys.path.insert(0,os.environ.get('MOD',K+'/../k3'));import importlib;ks=importlib.import_module(os.environ.get('KS','kosucu'))
out=sys.argv[1];FR=[int(x) for x in sys.argv[2].split(',')];AC=[float(x) for x in sys.argv[3].split(',')];kw=eval(os.environ.get('KW','{}'))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection
mesh_('z',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],mat('z',(.30,.29,.28),.9));OB=ks.build({},**kw)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.68,.85,1);w.node_tree.nodes['Background'].inputs[1].default_value=.8
l=bpy.data.lights.new('g','SUN');l.energy=3.6;l.color=(1,.93,.82);l.angle=.03;o=bpy.data.objects.new('g',l);C.objects.link(o)
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);C.objects.link(co);S.camera=co;c.sensor_fit='VERTICAL';c.angle_y=math.radians(float(os.environ.get('FOV',18)));S.render.engine='CYCLES';y=S.cycles;y.samples=int(os.environ.get('SP',16));y.use_denoising=True;y.max_bounces=3;S.render.use_persistent_data=True
S.render.resolution_x=int(os.environ.get('W',420));S.render.resolution_y=int(os.environ.get('H',760));S.render.image_settings.file_format='PNG';S.view_settings.view_transform='AgX';zz=float(os.environ.get('Z',.93));fs=[]
for f in FR:
    ks.setframe(OB,f);S.frame_set(f)
    for a in AC: # 0: yandan (sağ), 90: önden, 180: soldan, 270: arkadan
        t=math.radians(a);d=Vector((math.sin(t),-math.cos(t),.10)).normalized();co.location=Vector((0,0,zz))+d*6.6;co.rotation_euler=d.to_track_quat('Z','Y').to_euler();s=math.radians(a-50);o.rotation_euler=Vector((math.sin(s),-math.cos(s),.9)).to_track_quat('Z','Y').to_euler();fn='%s_%02d_%03d.png'%(out,f,a);S.render.filepath=os.path.abspath(fn);bpy.ops.render.render(write_still=True);fs.append(fn)
from PIL import Image;im=[Image.open(f).convert('RGB') for f in fs];n=int(os.environ.get('N',len(AC)));w_,h_=im[0].size;M=Image.new('RGB',(w_*n,h_*((len(im)+n-1)//n)))
for i,m in enumerate(im):M.paste(m,((i%n)*w_,(i//n)*h_))
M.save(out+'.png')

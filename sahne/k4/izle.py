# Koşuyu denetleme: yan, arka, ön görünüş; 8 evre yan yana. izle.py kim=er sim=0 yon=yan|arka|on out=
import bpy,sys,math,numpy as np;import insancik as IN,hareket as H,rig,pickle;from yard import *
A=dict(a.split('=') for a in sys.argv[1:] if '=' in a);kim=A.get('kim','er');bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection
MS=H.kemikler(kim) if A.get('eski','0')=='0' else None;n=int(A.get('n',8));sp_=float(A.get('ar',1.25));fz=[int(x) for x in A['f'].split(',')] if 'f' in A else [i*40//n for i in range(n)];n=len(fz)
az=dict(yan=0,arka=90,on=-90,capraz=57,onc=140)[A.get('yon','yan')];e0=bpy.data.objects.new('d',None);C.objects.link(e0);pc=[]
for i,k in enumerate(fz):
    e=bpy.data.objects.new('e%d'%i,None);C.objects.link(e);e.parent=e0
    obs=IN.build({},kim,k,parent=e,MS=MS,sim=A.get('sim','0')=='1',ad='_z%d'%i);a=math.radians(az);e.rotation_euler[2]=-a;e.location=((i-(n-1)/2)*sp_,0,0)
    v,f=join([boxg(-.5,.5,-.3,.3,-.02,0)]+[boxg(x-.01,x+.01,-.3,.3,0,.002) for x in np.arange(-.5,.5,.1)]);o=mesh_('z',v,f,mat('z',(.45,.45,.45),.9));o.parent=e
IN.setframe([o for o in bpy.data.objects if o.name.startswith('k_')],0) if hasattr(IN,'setframe') else None
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.85,1);l=bpy.data.lights.new('s','SUN');l.energy=2.5;l.angle=.1;o=bpy.data.objects.new('s',l);C.objects.link(o);o.rotation_euler=(.7,.3,0)
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);C.objects.link(co);S.camera=co;co.location=(0,-20,.92);co.rotation_euler=(math.pi/2,0,0);c.type='ORTHO';hh=float(A.get('hh',2.0));c.ortho_scale=max(n*sp_,hh);px=int(A.get('px',150));S.render.resolution_x=int(n*sp_*px);S.render.resolution_y=int(hh*px)
if 'cz' in A:co.location.z=float(A['cz'])
S.render.engine='CYCLES';y=S.cycles;y.samples=int(A.get('sp',6));y.use_denoising=True;y.max_bounces=2;S.view_settings.view_transform='Standard';S.render.image_settings.file_format='PNG';S.render.filepath=A.get('out','izle')+'.png';S.frame_set(0);bpy.ops.render.render(write_still=True)

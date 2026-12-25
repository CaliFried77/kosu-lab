# Gökyüzü levhası: gerçek hacimli bulut (Cycles), sahne kamerasının baktığı yöne bir kez çizilir. gok.py isik=gunduz|kapali|gece w= h= sp= out=
import bpy,sys,math;from yard import mat,G
A=dict(a.split('=') for a in sys.argv[1:] if '=' in a);gf=lambda k,d:float(A.get(k,d));I=A.get('isik','gunduz');W,H=int(A.get('w',270)),int(A.get('h',595))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection
OV=I=='kapali';NI=I=='gece';z0,z1=(1100,2300) if OV else (1300,3000)
bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.scale=(70000,70000,z1-z0);o.location=(-22000,14000,(z0+z1)/2);bpy.ops.object.transform_apply(location=True,scale=True)
m=bpy.data.materials.new('bulut');m.use_nodes=True;t=m.node_tree;t.nodes.clear();q=G.__new__(G);q.t=t;ou=t.nodes.new('ShaderNodeOutputMaterial');v=t.nodes.new('ShaderNodeVolumePrincipled');t.links.new(v.outputs[0],ou.inputs['Volume']);v.inputs['Anisotropy'].default_value=.45;v.inputs['Color'].default_value=(1,1,1,1)
P=q.n('TexCoord').outputs[3];hz=q.m('DIVIDE',q.m('SUBTRACT',q.n('SeparateXYZ',{0:P}).outputs[2],z0),z1-z0)
nz=lambda sc,d,loc,r=.55:q.n('TexNoise',{'Vector':q.n('Mapping',{0:P,1:loc}).outputs[0],'Scale':sc,'Detail':d,'Roughness':r}).outputs[0]
kap=nz(1/gf('oba',3000 if OV else 3200),2.,(gf('tx',900 if OV else 9000),gf('ty',300 if OV else 4000),0));iri=nz(1/gf('kum',1100),3.,(0,5000,0));uzk=q.n('VectorMath',{0:P},operation='LENGTH').outputs[1];ince=nz(1/330,q.m('SUBTRACT',6.,q.m('MAXIMUM',0.,q.m('LOGARITHM',q.m('DIVIDE',uzk,9000.),2.))),(700,0,90),.62) # uzakta ince ayrıntı azalır: ufukta yatay çizgi yapıyordu
if OV: # kapalı: kesintisiz tabaka, altı kabarık
    s=q.m('ADD',q.m('MULTIPLY',kap,1.),q.m('ADD',q.m('MULTIPLY',iri,.9),q.m('MULTIPLY',ince,.35)));pr=q.m('SUBTRACT',s,q.m('SUBTRACT',gf('esik',1.27),q.m('MULTIPLY',hz,gf('kal',.7))));d=q.m('MULTIPLY',q.step(pr,0.,.12),gf('yog',.03))
else: # tabanı düz, tepesi karnabahar
    s=q.m('ADD',q.m('MULTIPLY',kap,1.5),q.m('ADD',q.m('MULTIPLY',iri,.85),q.m('MULTIPLY',ince,.45)));pr=q.m('SUBTRACT',s,q.m('ADD',gf('esik',1.50),q.m('MULTIPLY',hz,gf('kal',.6))));d=q.m('MULTIPLY',q.m('MULTIPLY',q.step(pr,0.,.10),q.step(hz,0.,.05)),gf('yog',.05))
t.links.new(d,v.inputs['Density'])
if I=='gunduz':t.links.new(q.m('MULTIPLY',d,gf('dol',.03)),v.inputs['Emission Strength']);v.inputs['Emission Color'].default_value=(.93,.98,1.06,1) # sekme sayısı sınırlı olunca kalın bulutun içi mor leke gibi kararıyordu
o.data.materials.clear();o.data.materials.append(m)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];q=G.__new__(G);q.t=w.node_tree;Z=q.n('SeparateXYZ',{0:q.n('TexCoord').outputs[0]}).outputs[2]
ra=w.node_tree.nodes.new('ShaderNodeValToRGB');w.node_tree.links.new(Z,ra.inputs[0]);pts=[(0,(.66,.80,.93)),(.04,(.54,.73,.93)),(.14,(.35,.59,.90)),(.38,(.18,.42,.82)),(1,(.07,.22,.62))] if I=='gunduz' else [(0,(.55,.62,.68)),(.3,(.5,.6,.72)),(1,(.4,.55,.75))] if OV else [(0,(.040,.040,.042)),(.03,(.026,.031,.040)),(.10,(.0125,.020,.033)),(.28,(.0055,.012,.024)),(.6,(.0022,.006,.0135)),(1,(.0012,.0035,.009))]
e=ra.color_ramp.elements;e[0].position,e[0].color=0,(*pts[0][1],1);e[1].position,e[1].color=1,(*pts[-1][1],1)
for p,c in pts[1:-1]:e.new(p).color=(*c,1)
w.node_tree.links.new(ra.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=gf('sky',.9 if OV else 1.25 if NI else .8)
from mathutils import Vector
def gun(az,el):a,e_=math.radians(az),math.radians(el);return Vector((math.cos(a)*math.cos(e_),math.sin(a)*math.cos(e_),math.sin(e_)))
l=bpy.data.lights.new('g','SUN');l.energy=gf('sun',9. if OV else .10 if NI else 5.6);l.angle=.01;l.color=(.62,.78,1) if NI else (1,.93,.84);so=bpy.data.objects.new('g',l);C.objects.link(so);so.rotation_euler=gun(gf('saz',-150),gf('sel',46)).to_track_quat('Z','Y').to_euler()
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);C.objects.link(co);S.camera=co;co.location=(0,0,1.9);co.rotation_euler=(math.pi/2,0,math.radians(gf('yaw',57)));c.sensor_fit='VERTICAL';c.sensor_height=24;c.angle_y=math.radians(gf('fov',71));c.clip_end=200000
S.render.engine='CYCLES';y=S.cycles;y.samples=int(A.get('sp',16));y.use_denoising=True;y.max_bounces=12;y.volume_bounces=int(A.get('vb',8));y.sample_clamp_indirect=10
for k,x in(('volume_max_steps',int(A.get('st',256))),('volume_step_rate',gf('sr',1.)),('volume_biased',A.get('bi','0')=='1')):
    if hasattr(y,k):setattr(y,k,x)
if A.get('gpu'):
    pr_=bpy.context.preferences.addons['cycles'].preferences;pr_.compute_device_type=A['gpu'];pr_.refresh_devices();y.device='GPU'
    for d_ in pr_.devices:d_.use=d_.type==A['gpu']
S.render.use_border=True;S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=0,1,.495,1;S.render.resolution_x=W;S.render.resolution_y=H;S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_depth='16';S.render.filepath=A.get('out','gok')+'.exr'
import time;t0=time.time();bpy.ops.render.render(write_still=True);print('GOK',round(time.time()-t0,1))

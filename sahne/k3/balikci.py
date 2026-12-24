import mh,rig,mesh,numpy as np
c0=mh.shape(.3,.85);sh=mh.cloth('clothes/shoes01/shoes01',c0);R=rig.Rest(c0,sh['co'][:,1].min());c=mh.curl(c0,1.);W=mh.weights()
q=lambda x,y:dict(x=x,y=y)
def leg(hx,ax,k):return dict(hip=q(hx,.915),knee=q(ax*.5+k,.50),ankle=q(ax,.09),fa=0.,ta=0.)
P=dict(pelvis=q(0,.915),lean=.10,R=leg(0,-.06,.05),L=leg(0,.09,.07),aR=dict(shoulder=q(0,1.4),elbow=q(.02,1.12),wrist=q(.24,1.13)),aL=dict(shoulder=q(0,1.4),elbow=q(.12,1.13),wrist=q(.33,1.25)))
M=rig.pose(R,P,opt=dict(ay=.12,abd=.25,inn=.30))
Rz=np.array([[0,-1,0],[1,0,0],[0,0,1.]]) # +x bakan → +y (deniz)
rt=lambda v:v@Rz.T
B=mh.B;f=B['fvert'];o={}
ft=W[:,[rig.BONES.index(b) for b in('ayak.R','ayak.L','parmak.R','parmak.L','baldir.R','baldir.L','but.R','but.L','pelvis','bel','gogus','omuz.R','omuz.L','ukol.R','ukol.L')]].sum(1);F=f[mh.quads(B,['body'])];F=F[(ft[F]<.6).all(1)]
def put(n,v,f,W):u,i=np.unique(f,return_inverse=True);o[n+'_v']=rt(rig.dq(v[u],W[u],M));o[n+'_f']=i.reshape(f.shape)
put('ten',R.g(c),F,W)
z=mh.cloth('clothes/male_casualsuit05/male_casualsuit05',c0);v=R.g(z['co']);n,l=mesh.comp(v,z['f']);print([(int((l==i).sum()),v[l==i,2].min().round(2),v[l==i,2].max().round(2)) for i in range(n)])
top=v[z['f']][:,:,2].min(1);lab=l[z['f'][:,0]];mx=np.array([v[l==i,2].max() for i in range(n)]);mn=np.array([v[l==i,2].min() for i in range(n)]);pant=mn[lab]<.3
put('mont',v,z['f'][~pant],z['W']);put('pant',v,z['f'][pant],z['W']);put('ayak',R.g(sh['co']),sh['f'],sh['W'])
z=mh.cloth('hair/short04/short04',c0);v=R.g(z['co']);ctr=v.mean(0);v=ctr+(v-ctr)*np.array([1.07,1.07,1.06]);v[:,2]=np.maximum(v[:,2],1.665+.02*0);put('bere',v,z['f'],z['W'])
o['el']=rt((M['el.L']@np.r_[(R.J['midL']+R.J['wriL'])/2,1])[:3][None])[0];np.savez('balikci.npz',**o);print(o['el'])

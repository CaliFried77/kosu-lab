# Telefondaki figürün kumaşı uygulamanın kendi koşu motoruyla benzetilir. Bu klasörün bir KOPYASINDA çalışır (er.pkl ve er_kemik.npz'nin yerine yazar): tel.py er|ka duruslar.json; sonra kumas.py, gl4.py
import os,sys,json,pickle,numpy as np;K=os.path.dirname(os.path.abspath(__file__));KIM=sys.argv[1];MS=json.load(open(sys.argv[2]));assert not os.path.exists(K+'/../../.git'),'depoda değil, kopyada çalıştır'
sys.path[:0]=[K];import rig;sys.path.append(K+'/../k3');import gl;R,P=pickle.load(open(K+'/%s.pkl'%KIM,'rb'));J,f=gl.short(R,P);R.J=J;gl.rest(R)
P={k:(f(v[0],v[2]),)+tuple(v[1:]) if isinstance(v,tuple) else v for k,v in P.items()};pickle.dump((R,P),open(K+'/%s.pkl'%KIM,'wb'));M=np.zeros((40,len(rig.BONES),4,4));M[:,:,3,3]=1
for i,m in enumerate(MS):
    for j,b in enumerate(rig.BONES):M[i,j,:3,:3]=m[b]['R'];M[i,j,:3,3]=m[b]['t']
np.savez(K+'/%s_kemik.npz'%KIM,M=M)

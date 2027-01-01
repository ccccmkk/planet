from rbx import *
L=[('idle','m_idle_neutral_01',1,181,0),('idle2','m_idle_look_around_01',None,None,0),('idlef','f_idle_neutral_01',1,181,0),('walk','m_walk_neutral_01',None,None,1),('walkf','f_walk_neutral_01',None,None,1),('run','m_run_neutral',None,None,1),('runf','f_run_neutral',None,None,1),('talk','m_gestic_talk_neutral_01',60,300,0),('talkf','f_gestic_talk_neutral_01',60,300,0),('excited','m_gestic_talk_excited_01',60,300,0),('wave','m_wave_01',None,None,2),('cheer','m_cheer_01',30,210,0),('dance','m_dancing_neutral',30,270,0),('work','m_work_table',20,200,0),('workm','m_work_mid',20,200,0),('sit','m_sit_chair_idle_neutral_01',1,150,0)]
H={};Qs=[];Ls=[];o=0
for n,f,a,b,cy in L:
    Q,P,N,T,d=clip(f,a,b,20 if cy==1 else 12)
    if cy!=2:  # 끝을 처음에 이어 붙인다
        K=max(2,int(N*(.22 if cy==0 else .15)))
        for i in range(K+1):
            k=i/K;k=k*k*(3-2*k);j=N-K+i
            q0=Q[0].copy();s=(q0*Q[j]).sum(1)<0;q0[s]*=-1;x=Q[j]*(1-k)+q0*k;Q[j]=x/np.linalg.norm(x,axis=1,keepdims=True);P[j]=P[j]*(1-k)+P[0]*k
    H[n]=[o,N,round(T,3),round(d,3)];o+=N+1;Qs.append(Q);Ls.append(P);print(n,N,round(T,2),round(d,2),P[:,1].mean().round(3))
pack(OUT+'p/clips.bin',{'c':H,'n':len(KEEP)},{'q':np.round(np.concatenate(Qs)*32767).astype('<i2').ravel(),'l':np.round(np.concatenate(Ls)*8192).astype('<i2').ravel()});print(os.path.getsize(OUT+'p/clips.bin')//1024)
